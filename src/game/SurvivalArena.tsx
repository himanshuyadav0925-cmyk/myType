import { useCallback, useEffect, useRef, useState, type ChangeEvent, type CompositionEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchUserSettings,
  submitGameSession,
  upsertUserSettings,
  type SubmitGameSessionInput,
} from '@/services/supabase';
import type { PreferredTheme, SessionSubmissionResult } from '@/types';
import { spaceAudio } from './audio';
import {
  loadAudioPrefs,
  loadGraphicsQuality,
  saveAudioPrefs,
  saveGraphicsQuality,
} from './preferences';
import {
  evaluateSessionBadges,
  updatePersonalBest,
  type PersonalBestRecord,
  type SessionBadge,
} from './progression';
import { SurvivalSimulation, type SurvivalHudSnapshot } from './survivalStore';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import type { GraphicsQuality } from './components/SpaceEnvironment';
import {
  GameOverOverlay,
  IntroOverlay,
  LaunchOverlay,
  PauseOverlay,
  type SaveStatus,
} from './components/GameOverlays';
import './SurvivalArena.css';

const INPUT_SENTINEL = '\u200B';

function createSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const noHover = window.matchMedia?.('(hover: none)').matches ?? false;
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
  return coarsePointer || (noHover && window.innerWidth <= 1024) || mobileUa;
}

function isFullscreenApiSupported(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
}

export function SurvivalArena() {
  const navigate = useNavigate();
  const { user, isConfigured, refreshProfile } = useAuth();
  const simRef = useRef<SurvivalSimulation | null>(null);
  if (!simRef.current) {
    simRef.current = new SurvivalSimulation();
  }
  const sim = simRef.current;

  const [hud, setHud] = useState<SurvivalHudSnapshot>(() => sim.getSnapshot());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => loadAudioPrefs()?.soundEnabled ?? true
  );
  const [musicEnabled, setMusicEnabled] = useState<boolean>(
    () => loadAudioPrefs()?.musicEnabled ?? true
  );
  const [quality, setQuality] = useState<GraphicsQuality>(
    () => loadGraphicsQuality() ?? (detectMobileDevice() ? 'low' : 'high')
  );
  const [playIntro, setPlayIntro] = useState(true);
  const [introActive, setIntroActive] = useState(false);
  const [showPauseSettings, setShowPauseSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  const [personalBest, setPersonalBest] = useState<PersonalBestRecord | null>(null);
  const [isNewBestScore, setIsNewBestScore] = useState(false);
  const [isNewBestWpm, setIsNewBestWpm] = useState(false);
  const [sessionBadges, setSessionBadges] = useState<SessionBadge[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submissionRewards, setSubmissionRewards] = useState<SessionSubmissionResult | null>(null);
  const [settingsSyncError, setSettingsSyncError] = useState<string | null>(null);
  const [mobileInputValue, setMobileInputValue] = useState(INPUT_SENTINEL);
  const savedRunRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const submissionIdRef = useRef<string>(createSubmissionId());
  const lastMatchPayloadRef = useRef<SubmitGameSessionInput | null>(null);
  const preferredThemeRef = useRef<PreferredTheme>('nebula_dark');
  const settingsLoadedRef = useRef(false);
  const soundTouchedRef = useRef(false);
  const musicTouchedRef = useRef(false);
  const pendingAudioSyncRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  const musicEnabledRef = useRef(musicEnabled);
  soundEnabledRef.current = soundEnabled;
  musicEnabledRef.current = musicEnabled;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const bossLabelRef = useRef<HTMLDivElement | null>(null);
  const enemyLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const isComposingRef = useRef(false);
  const lastBackspaceAtRef = useRef(0);
  const lastKeyCharRef = useRef<{ char: string; ts: number } | null>(null);
  const fullscreenSupported = isFullscreenApiSupported();

  // Subscribe to simulation HUD snapshots
  useEffect(() => {
    return sim.subscribe(setHud);
  }, [sim]);

  // Track browser fullscreen state (handles Esc exiting fullscreen gracefully)
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      setFullscreenError(null);
    };
    onFullscreenChange();
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Lock viewport overscroll (prevents mobile pull-to-refresh / rubber-band bounce while playing)
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';
    return () => {
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, []);

  // Track mobile soft-keyboard height via visualViewport so the typing console stays visible above it
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const updateKeyboardOffset = () => {
      const el = containerRef.current;
      if (!el) return;
      const offset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      el.style.setProperty('--arena-kb-offset', `${offset}px`);
    };
    updateKeyboardOffset();
    vv.addEventListener('resize', updateKeyboardOffset);
    vv.addEventListener('scroll', updateKeyboardOffset);
    return () => {
      vv.removeEventListener('resize', updateKeyboardOffset);
      vv.removeEventListener('scroll', updateKeyboardOffset);
      containerRef.current?.style.removeProperty('--arena-kb-offset');
    };
  }, []);

  // Throttle passive HUD snapshot emission on ECO/low quality while keeping keystroke emits instant
  useEffect(() => {
    sim.setHudEmitInterval(quality === 'low' ? 110 : 70);
  }, [sim, quality]);

  // Pause active gameplay & suspend Web Audio cleanly when tab/app goes into the background
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        spaceAudio.setAppHidden(true);
        if (sim.phase === 'active') {
          setShowPauseSettings(false);
          sim.pause();
        }
      } else {
        spaceAudio.setAppHidden(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [sim]);

  // Ensure fullscreen exits cleanly if user leaves the play route via browser back
  useEffect(() => {
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // Apply persisted local audio preferences immediately on mount
  useEffect(() => {
    spaceAudio.setEnabled(soundEnabledRef.current);
    spaceAudio.setMusicEnabled(musicEnabledRef.current);
  }, []);

  const persistAudioSettings = useCallback(
    (nextSound: boolean, nextMusic: boolean) => {
      if (!user || !isConfigured) return;
      if (!settingsLoadedRef.current) {
        // Defer remote upsert until preferred_theme has loaded so we never overwrite it
        pendingAudioSyncRef.current = true;
        return;
      }

      upsertUserSettings(user.id, {
        sound_enabled: nextSound,
        music_enabled: nextMusic,
        preferred_theme: preferredThemeRef.current,
      }).then(({ error }) => {
        if (error) {
          setSettingsSyncError(`Audio sync failed: ${error}`);
        } else {
          setSettingsSyncError(null);
        }
      });
    },
    [user, isConfigured]
  );

  // Respect user's saved sound, music & theme preferences from Supabase settings
  useEffect(() => {
    settingsLoadedRef.current = false;
    soundTouchedRef.current = false;
    musicTouchedRef.current = false;
    pendingAudioSyncRef.current = false;
    setSettingsSyncError(null);

    if (!user || !isConfigured) return;
    let active = true;
    fetchUserSettings(user.id).then(({ data, error }) => {
      if (!active) return;
      if (error) {
        // Keep settingsLoadedRef false so local toggles never overwrite an unknown remote theme
        setSettingsSyncError(`Could not load saved audio preferences: ${error}`);
        return;
      }

      if (data) {
        preferredThemeRef.current = data.preferred_theme;
      }
      settingsLoadedRef.current = true;

      const resolvedSound = soundTouchedRef.current
        ? soundEnabledRef.current
        : (data?.sound_enabled ?? soundEnabledRef.current);
      const resolvedMusic = musicTouchedRef.current
        ? musicEnabledRef.current
        : (data?.music_enabled ?? musicEnabledRef.current);

      soundEnabledRef.current = resolvedSound;
      musicEnabledRef.current = resolvedMusic;
      setSoundEnabled(resolvedSound);
      setMusicEnabled(resolvedMusic);
      spaceAudio.setEnabled(resolvedSound);
      spaceAudio.setMusicEnabled(resolvedMusic);
      saveAudioPrefs({ soundEnabled: resolvedSound, musicEnabled: resolvedMusic });

      if (pendingAudioSyncRef.current) {
        pendingAudioSyncRef.current = false;
        upsertUserSettings(user.id, {
          sound_enabled: resolvedSound,
          music_enabled: resolvedMusic,
          preferred_theme: preferredThemeRef.current,
        }).then(({ error: syncErr }) => {
          if (!active) return;
          if (syncErr) setSettingsSyncError(`Audio sync failed: ${syncErr}`);
          else setSettingsSyncError(null);
        });
      }
    });
    return () => {
      active = false;
    };
  }, [user, isConfigured]);

  // Reset & blur hidden mobile keyboard cleanly when paused/idle/game-over
  useEffect(() => {
    if (hud.phase !== 'active' || introActive) {
      setMobileInputValue(INPUT_SENTINEL);
      isComposingRef.current = false;
      mobileInputRef.current?.blur();
    }
  }, [hud.phase, introActive]);

  // Synchronize ambient music bed with gameplay phase (ducks softly on pause, stops on idle/exit)
  useEffect(() => {
    if (introActive || hud.phase === 'active') {
      spaceAudio.setMusicActive(true);
      spaceAudio.setMusicDuck(false);
    } else if (hud.phase === 'paused') {
      spaceAudio.setMusicActive(true);
      spaceAudio.setMusicDuck(true);
    } else {
      spaceAudio.setMusicActive(false);
    }
  }, [hud.phase, introActive]);

  useEffect(() => {
    return () => {
      spaceAudio.setMusicActive(false);
    };
  }, []);

  const executeSessionSave = useCallback(
    (payload: SubmitGameSessionInput) => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setSaveStatus('saving');
      setSaveError(null);

      submitGameSession(payload).then(({ data, error }) => {
        isSubmittingRef.current = false;
        // Ignore stale responses if the player started a new run while this request was in flight
        if (payload.client_submission_id !== submissionIdRef.current) return;
        if (error) {
          setSaveStatus('error');
          setSaveError(error);
        } else {
          setSaveStatus('saved');
          setSubmissionRewards(data);
          refreshProfile();
        }
      });
    },
    [refreshProfile]
  );

  // Compute local Personal Best + earned session badges & persist verified session on Game Over
  useEffect(() => {
    if (hud.phase !== 'completed') {
      savedRunRef.current = false;
      return;
    }

    if (savedRunRef.current) return;
    savedRunRef.current = true;

    const pbResult = updatePersonalBest(hud);
    setPersonalBest(pbResult.record);
    setIsNewBestScore(pbResult.isNewScore);
    setIsNewBestWpm(pbResult.isNewWpm);
    setSessionBadges(evaluateSessionBadges(hud));

    if (!user || !isConfigured) {
      lastMatchPayloadRef.current = null;
      setSaveStatus('skipped');
      setSaveError(null);
      return;
    }

    const payload: SubmitGameSessionInput = {
      game_mode: 'survival',
      wpm: hud.wpm,
      accuracy: hud.accuracy,
      score: hud.score,
      enemies_destroyed: hud.enemiesDestroyed,
      duration_seconds: Math.max(1, Math.round(hud.elapsedSeconds)),
      bosses_defeated: hud.bossesDefeated,
      client_submission_id: submissionIdRef.current,
    };
    lastMatchPayloadRef.current = payload;
    setSubmissionRewards(null);
    executeSessionSave(payload);
  }, [
    hud.phase,
    hud.wpm,
    hud.accuracy,
    hud.score,
    hud.enemiesDestroyed,
    hud.bossesDefeated,
    hud.elapsedSeconds,
    user,
    isConfigured,
    executeSessionSave,
  ]);

  const handleRetrySave = useCallback(() => {
    if (!user || !isConfigured || !lastMatchPayloadRef.current || isSubmittingRef.current) return;
    executeSessionSave(lastMatchPayloadRef.current);
  }, [user, isConfigured, executeSessionSave]);

  const focusArena = useCallback(() => {
    window.requestAnimationFrame(() => {
      containerRef.current?.focus({ preventScroll: true });
    });
  }, []);

  /**
   * Focuses the hidden mobile typing input synchronously inside a user gesture
   * (required by iOS Safari to open the soft keyboard).
   */
  const focusTypingInput = useCallback(() => {
    if (sim.phase !== 'active') return;
    const input = mobileInputRef.current;
    if (!input) return;
    input.focus({ preventScroll: true });
  }, [sim]);

  /** Dedupes rapid Backspace firing from both keydown and sentinel deletion. */
  const triggerBackspaceUnlock = useCallback(() => {
    const now = performance.now();
    if (now - lastBackspaceAtRef.current < 120) return;
    lastBackspaceAtRef.current = now;
    sim.handleKey('Backspace');
  }, [sim]);

  /** Dispatches ASCII letter input while preventing duplicate keydown + input events. */
  const dispatchLetter = useCallback(
    (rawChar: string, source: 'keydown' | 'input') => {
      if (sim.phase !== 'active' || rawChar.length !== 1 || !/[a-zA-Z]/.test(rawChar)) return;
      const char = rawChar.toLowerCase();
      const now = performance.now();
      const prev = lastKeyCharRef.current;
      if (source === 'input' && prev && prev.char === char && now - prev.ts < 80) {
        return;
      }
      if (source === 'keydown') {
        lastKeyCharRef.current = { char, ts: now };
      }
      sim.handleKey(char);
    },
    [sim]
  );

  const processInputValue = useCallback(
    (rawValue: string) => {
      // If user deleted the sentinel character via mobile soft keyboard Backspace
      if (rawValue.length === 0) {
        triggerBackspaceUnlock();
        setMobileInputValue(INPUT_SENTINEL);
        return;
      }

      const cleaned = rawValue.replaceAll(INPUT_SENTINEL, '');
      for (const ch of cleaned) {
        if (/[a-zA-Z]/.test(ch)) {
          dispatchLetter(ch, 'input');
        }
      }
      setMobileInputValue(INPUT_SENTINEL);
    },
    [dispatchLetter, triggerBackspaceUnlock]
  );

  const handleMobileInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (sim.phase !== 'active') {
        setMobileInputValue(INPUT_SENTINEL);
        return;
      }

      const nextValue = e.target.value;
      const nativeEvent = e.nativeEvent as InputEvent | undefined;
      if (nativeEvent?.isComposing || isComposingRef.current) {
        // Keep raw value while IME composition is active (emitted cleanly on compositionEnd)
        setMobileInputValue(nextValue);
        return;
      }

      processInputValue(nextValue);
    },
    [sim, processInputValue]
  );

  const handleMobileCompositionStart = useCallback(() => {
    isComposingRef.current = true;
  }, []);

  const handleMobileCompositionEnd = useCallback(
    (e: CompositionEvent<HTMLInputElement>) => {
      isComposingRef.current = false;
      if (sim.phase !== 'active') {
        setMobileInputValue(INPUT_SENTINEL);
        return;
      }
      processInputValue(e.currentTarget.value);
    },
    [sim, processInputValue]
  );

  const handleMobileKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLInputElement>) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (sim.phase === 'active') {
          e.preventDefault();
          setShowPauseSettings(false);
          sim.pause();
        } else if (sim.phase === 'paused') {
          e.preventDefault();
          if (showPauseSettings) setShowPauseSettings(false);
          else {
            setShowPauseSettings(false);
            sim.resume();
          }
        }
        return;
      }

      if (sim.phase !== 'active') return;

      if (e.key === 'Tab') {
        e.preventDefault();
        sim.handleKey('Tab');
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        triggerBackspaceUnlock();
        setMobileInputValue(INPUT_SENTINEL);
        return;
      }

      // Let onChange/onInput own printable A–Z characters when mobile input is focused
      // so desktop physical keys inside the input AND Android Gboard (Unidentified/229)
      // never double-fire.
    },
    [sim, showPauseSettings, triggerBackspaceUnlock]
  );

  const handleClearLock = useCallback(() => {
    sim.releaseLock();
  }, [sim]);

  const handleSwitchTarget = useCallback(() => {
    sim.cycleTarget();
  }, [sim]);

  const finishIntro = useCallback(() => {
    setIntroActive(false);
    sim.start();
    focusArena();
  }, [sim, focusArena]);

  const handleResume = useCallback(() => {
    spaceAudio.unlock();
    setShowPauseSettings(false);
    sim.resume();
    focusArena();
  }, [sim, focusArena]);

  // Keyboard listener for intro skip, real-time targeting & pause (desktop path preserved exactly)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Ignore keys inside other inputs, and let mobileInputRef handle its own events
      if (
        target &&
        (target === mobileInputRef.current ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Allow skipping the cinematic intro with Space, Enter, or Escape
      if (introActive) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          finishIntro();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (sim.phase === 'active') {
          e.preventDefault();
          setShowPauseSettings(false);
          sim.pause();
        } else if (sim.phase === 'paused') {
          e.preventDefault();
          if (showPauseSettings) {
            setShowPauseSettings(false);
          } else {
            handleResume();
          }
        }
        return;
      }

      if (sim.phase !== 'active') return;

      if (e.key === 'Tab') {
        e.preventDefault();
        sim.handleKey('Tab');
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        triggerBackspaceUnlock();
        return;
      }

      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        e.preventDefault();
        dispatchLetter(e.key, 'keydown');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sim, introActive, showPauseSettings, finishIntro, handleResume, triggerBackspaceUnlock, dispatchLetter]);

  const handleLaunch = useCallback(() => {
    // Unlock Web Audio synchronously inside the user tap/click gesture (required on iOS Safari)
    spaceAudio.unlock();
    setSaveStatus('idle');
    setSaveError(null);
    setSubmissionRewards(null);
    setShowPauseSettings(false);
    savedRunRef.current = false;
    isSubmittingRef.current = false;
    lastMatchPayloadRef.current = null;
    submissionIdRef.current = createSubmissionId();
    if (playIntro) {
      setIntroActive(true);
    } else {
      sim.start();
    }
    focusArena();
  }, [sim, playIntro, focusArena]);

  const handleInstantRestart = useCallback(() => {
    spaceAudio.unlock();
    setIntroActive(false);
    setShowPauseSettings(false);
    setSaveStatus('idle');
    setSaveError(null);
    setSubmissionRewards(null);
    savedRunRef.current = false;
    isSubmittingRef.current = false;
    lastMatchPayloadRef.current = null;
    submissionIdRef.current = createSubmissionId();
    sim.start();
    focusArena();
  }, [sim, focusArena]);

  const handlePauseToggle = useCallback(() => {
    if (sim.phase === 'active') {
      setShowPauseSettings(false);
      sim.pause();
    } else if (sim.phase === 'paused') {
      handleResume();
    }
  }, [sim, handleResume]);

  const handleToggleSound = useCallback(() => {
    const next = !soundEnabledRef.current;
    soundTouchedRef.current = true;
    soundEnabledRef.current = next;
    setSoundEnabled(next);
    spaceAudio.setEnabled(next);
    saveAudioPrefs({ soundEnabled: next, musicEnabled: musicEnabledRef.current });
    persistAudioSettings(next, musicEnabledRef.current);
  }, [persistAudioSettings]);

  const handleToggleMusic = useCallback(() => {
    const next = !musicEnabledRef.current;
    musicTouchedRef.current = true;
    musicEnabledRef.current = next;
    setMusicEnabled(next);
    spaceAudio.setMusicEnabled(next);
    saveAudioPrefs({ soundEnabled: soundEnabledRef.current, musicEnabled: next });
    persistAudioSettings(soundEnabledRef.current, next);
  }, [persistAudioSettings]);

  const handleToggleQuality = useCallback(() => {
    setQuality((prev) => {
      const next: GraphicsQuality = prev === 'high' ? 'low' : 'high';
      saveGraphicsQuality(next);
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    setFullscreenError(null);
    if (!fullscreenSupported) {
      setFullscreenError('Fullscreen mode is not supported in this browser.');
      return;
    }

    try {
      if (!document.fullscreenElement) {
        const el = containerRef.current ?? document.documentElement;
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setFullscreenError('Browser blocked fullscreen toggle. Try pressing F11 or clicking again.');
    } finally {
      focusArena();
    }
  }, [fullscreenSupported, focusArena]);

  const handleExitToDashboard = useCallback(async () => {
    setIntroActive(false);
    setShowPauseSettings(false);
    sim.resetToIdle();
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore exit rejections and continue navigating cleanly
      }
    }
    navigate('/dashboard');
  }, [sim, navigate]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="arena-shell arena-fullscreen"
      aria-label="myType Survival Mode Fullscreen 3D Arena"
      onClick={(e) => {
        if (hud.phase !== 'active' || introActive) return;
        const target = e.target as HTMLElement | null;
        if (target && target.closest('button, a, [role="dialog"]')) return;
        focusTypingInput();
      }}
    >
      {/* Hidden mobile-friendly text input for Android Gboard & iOS Safari */}
      <input
        ref={mobileInputRef}
        type="text"
        inputMode="text"
        enterKeyHint="done"
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-label="Type enemy words"
        className="arena-hidden-input"
        value={mobileInputValue}
        onChange={handleMobileInputChange}
        onCompositionStart={handleMobileCompositionStart}
        onCompositionEnd={handleMobileCompositionEnd}
        onKeyDown={handleMobileKeyDown}
      />

      <GameCanvas
        sim={sim}
        isActive={hud.phase === 'active'}
        quality={quality}
        introActive={introActive}
        bossLabelRef={bossLabelRef}
        enemyLabelRefs={enemyLabelRefs}
        onIntroComplete={finishIntro}
      />

      {!introActive && (hud.phase === 'active' || hud.phase === 'paused') && (
        <GameHUD
          hud={hud}
          soundEnabled={soundEnabled}
          musicEnabled={musicEnabled}
          quality={quality}
          isFullscreen={isFullscreen}
          fullscreenSupported={fullscreenSupported}
          bossLabelRef={bossLabelRef}
          enemyLabelRefs={enemyLabelRefs}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleQuality={handleToggleQuality}
          onToggleFullscreen={handleToggleFullscreen}
          onPauseToggle={handlePauseToggle}
          onFocusInput={focusTypingInput}
          onClearLock={handleClearLock}
          onSwitchTarget={handleSwitchTarget}
        />
      )}

      {introActive && <IntroOverlay onSkip={finishIntro} />}

      {!introActive && hud.phase === 'idle' && (
        <LaunchOverlay
          quality={quality}
          playIntro={playIntro}
          isFullscreen={isFullscreen}
          fullscreenSupported={fullscreenSupported}
          fullscreenError={fullscreenError}
          onToggleQuality={handleToggleQuality}
          onToggleIntro={() => setPlayIntro((prev) => !prev)}
          onToggleFullscreen={handleToggleFullscreen}
          onStart={handleLaunch}
          onExitToDashboard={handleExitToDashboard}
        />
      )}

      {!introActive && hud.phase === 'paused' && (
        <PauseOverlay
          hud={hud}
          showSettings={showPauseSettings}
          soundEnabled={soundEnabled}
          musicEnabled={musicEnabled}
          quality={quality}
          playIntro={playIntro}
          isFullscreen={isFullscreen}
          fullscreenSupported={fullscreenSupported}
          fullscreenError={fullscreenError}
          settingsSyncError={settingsSyncError}
          onResume={handleResume}
          onRestart={handleInstantRestart}
          onOpenSettings={() => setShowPauseSettings(true)}
          onCloseSettings={() => setShowPauseSettings(false)}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleQuality={handleToggleQuality}
          onToggleIntro={() => setPlayIntro((prev) => !prev)}
          onToggleFullscreen={handleToggleFullscreen}
          onExitToDashboard={handleExitToDashboard}
        />
      )}

      {!introActive && hud.phase === 'completed' && (
        <GameOverOverlay
          hud={hud}
          personalBest={personalBest}
          isNewBestScore={isNewBestScore}
          isNewBestWpm={isNewBestWpm}
          sessionBadges={sessionBadges}
          saveStatus={saveStatus}
          saveError={saveError}
          rewards={submissionRewards}
          onRetrySave={handleRetrySave}
          onRestart={handleInstantRestart}
          onExitToDashboard={handleExitToDashboard}
        />
      )}
    </div>
  );
}

export default SurvivalArena;
