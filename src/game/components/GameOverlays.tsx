import {
  ArrowLeft,
  Award,
  CheckCircle2,
  LogOut,
  Maximize2,
  Minimize2,
  Music,
  Music2,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Settings,
  ShieldAlert,
  SkipForward,
  Sparkles,
  TriangleAlert,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BrandLogo } from '@/components/common';
import { Button } from '@/components/ui';
import type { SessionSubmissionResult } from '@/types';
import type { SurvivalHudSnapshot } from '../survivalStore';
import type { PersonalBestRecord, SessionBadge } from '../progression';
import type { GraphicsQuality } from './SpaceEnvironment';
import { formatDuration } from '@/utils';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'skipped';

interface LaunchOverlayProps {
  quality: GraphicsQuality;
  playIntro: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  fullscreenError: string | null;
  onToggleQuality: () => void;
  onToggleIntro: () => void;
  onToggleFullscreen: () => void;
  onStart: () => void;
  onExitToDashboard: () => void;
}

export function LaunchOverlay({
  quality,
  playIntro,
  isFullscreen,
  fullscreenSupported,
  fullscreenError,
  onToggleQuality,
  onToggleIntro,
  onToggleFullscreen,
  onStart,
  onExitToDashboard,
}: LaunchOverlayProps) {
  return (
    <div className="arena-overlay arena-overlay-launch arena-overlay-enter">
      {/* Subtle standalone top chrome on launch screen */}
      <div className="arena-launch-chrome">
        <button
          type="button"
          className="arena-chrome-btn"
          onClick={onExitToDashboard}
          aria-label="Exit to Dashboard"
        >
          <ArrowLeft size={16} />
          <span>Dashboard</span>
        </button>

        {fullscreenSupported && (
          <button
            type="button"
            className="arena-chrome-btn"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        )}
      </div>

      <div className="arena-overlay-card glass-card arena-card-enter">
        <BrandLogo variant="concept01" size="md" showWordmark={false} />
        <span className="badge badge-blue">SURVIVAL PROTOCOL // LIVE 3D</span>
        <h2>Ready for Launch</h2>
        <p className="arena-overlay-desc">
          Incoming hostile ships carry word signatures. Type accurately to lock targets, discharge
          twin plasma lasers, and defend your shields across escalating waves.
        </p>

        <div className="arena-key-grid">
          <div className="arena-key-item">
            <kbd>A–Z</kbd>
            <span>Lock &amp; Fire</span>
          </div>
          <div className="arena-key-item">
            <kbd>Tab</kbd>
            <span>Switch Target</span>
          </div>
          <div className="arena-key-item">
            <kbd>Backspace</kbd>
            <span>Clear Lock</span>
          </div>
          <div className="arena-key-item">
            <kbd>Esc</kbd>
            <span>Pause Menu</span>
          </div>
        </div>

        <div className="arena-option-row">
          <button
            type="button"
            className={`arena-chip-toggle ${playIntro ? 'active' : ''}`}
            onClick={onToggleIntro}
          >
            <Rocket size={13} />
            <span>Mission Intro: {playIntro ? 'ON' : 'OFF'}</span>
          </button>
          <button
            type="button"
            className={`arena-chip-toggle ${quality === 'high' ? 'active' : ''}`}
            onClick={onToggleQuality}
          >
            <Sparkles size={13} />
            <span>Graphics: {quality === 'high' ? 'FX+' : 'ECO'}</span>
          </button>
        </div>

        {fullscreenError && (
          <p className="arena-inline-error" role="alert">
            {fullscreenError}
          </p>
        )}

        <div className="arena-overlay-actions">
          <Button size="lg" leftIcon={<Rocket size={18} />} onClick={onStart}>
            LAUNCH SURVIVAL
          </Button>
        </div>

        <p className="arena-desktop-note">
          Best experienced on a desktop browser with a physical keyboard.
        </p>
      </div>
    </div>
  );
}

interface IntroOverlayProps {
  onSkip: () => void;
}

export function IntroOverlay({ onSkip }: IntroOverlayProps) {
  return (
    <div className="arena-intro-overlay" aria-live="polite">
      <div className="arena-intro-letterbox top" aria-hidden="true" />
      <div className="arena-intro-content">
        <span className="arena-intro-eyebrow mono">SECTOR 01 // INTERCEPTOR DEPLOYED</span>
        <h2 className="arena-intro-title">SURVIVAL PROTOCOL</h2>
        <p className="arena-intro-sub">
          Hostile armada inbound. Lock signals and hold the orbital corridor.
        </p>
      </div>
      <button type="button" className="arena-intro-skip" onClick={onSkip}>
        <SkipForward size={15} />
        <span>Skip Intro (Space)</span>
      </button>
      <div className="arena-intro-letterbox bottom" aria-hidden="true" />
    </div>
  );
}

interface PauseOverlayProps {
  hud: SurvivalHudSnapshot;
  showSettings: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  quality: GraphicsQuality;
  playIntro: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  fullscreenError: string | null;
  settingsSyncError?: string | null;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleQuality: () => void;
  onToggleIntro: () => void;
  onToggleFullscreen: () => void;
  onExitToDashboard: () => void;
}

export function PauseOverlay({
  hud,
  showSettings,
  soundEnabled,
  musicEnabled,
  quality,
  playIntro,
  isFullscreen,
  fullscreenSupported,
  fullscreenError,
  settingsSyncError,
  onResume,
  onRestart,
  onOpenSettings,
  onCloseSettings,
  onToggleSound,
  onToggleMusic,
  onToggleQuality,
  onToggleIntro,
  onToggleFullscreen,
  onExitToDashboard,
}: PauseOverlayProps) {
  if (showSettings) {
    return (
      <div className="arena-overlay arena-overlay-enter" role="dialog" aria-modal="true" aria-label="Game Settings">
        <div className="arena-overlay-card glass-card arena-card-enter arena-pause-card">
          <span className="icon-tile">
            <Settings size={21} />
          </span>
          <span className="badge badge-blue">IN-GAME SETTINGS</span>
          <h2>Flight Systems</h2>

          <div className="arena-settings-list">
            <div className="arena-setting-row">
              <div className="arena-setting-meta">
                {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
                <div>
                  <strong>Sound Effects</strong>
                  <span>Laser fire, explosions &amp; shield cues</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                aria-label="Toggle sound effects"
                className={`switch-btn ${soundEnabled ? 'on' : ''}`}
                onClick={onToggleSound}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="arena-setting-row">
              <div className="arena-setting-meta">
                <Music size={17} />
                <div>
                  <strong>Background Music</strong>
                  <span>Subtle ambient synth soundtrack</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={musicEnabled}
                aria-label="Toggle background music"
                className={`switch-btn ${musicEnabled ? 'on' : ''}`}
                onClick={onToggleMusic}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="arena-setting-row">
              <div className="arena-setting-meta">
                <Sparkles size={17} />
                <div>
                  <strong>Graphics Quality</strong>
                  <span>FX+ full nebula &amp; asteroids · ECO laptop boost</span>
                </div>
              </div>
              <button
                type="button"
                className={`arena-chip-toggle ${quality === 'high' ? 'active' : ''}`}
                onClick={onToggleQuality}
              >
                <span>{quality === 'high' ? 'FX+' : 'ECO'}</span>
              </button>
            </div>

            <div className="arena-setting-row">
              <div className="arena-setting-meta">
                <Music2 size={17} />
                <div>
                  <strong>Mission Intro</strong>
                  <span>Play cinematic reveal on launch</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={playIntro}
                aria-label="Toggle mission intro"
                className={`switch-btn ${playIntro ? 'on' : ''}`}
                onClick={onToggleIntro}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            {fullscreenSupported && (
              <div className="arena-setting-row">
                <div className="arena-setting-meta">
                  {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                  <div>
                    <strong>Display Mode</strong>
                    <span>{isFullscreen ? 'Fullscreen active' : 'Windowed viewport'}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className={`arena-chip-toggle ${isFullscreen ? 'active' : ''}`}
                  onClick={onToggleFullscreen}
                >
                  <span>{isFullscreen ? 'Exit' : 'Enter'}</span>
                </button>
              </div>
            )}
          </div>

          {fullscreenError && (
            <p className="arena-inline-error" role="alert">
              {fullscreenError}
            </p>
          )}
          {settingsSyncError && (
            <p className="arena-inline-error" role="alert">
              {settingsSyncError}
            </p>
          )}

          <div className="arena-menu-stack">
            <Button size="lg" fullWidth leftIcon={<ArrowLeft size={17} />} onClick={onCloseSettings}>
              Back to Pause Menu
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="arena-overlay arena-overlay-enter" role="dialog" aria-modal="true" aria-label="Pause Menu">
      <div className="arena-overlay-card glass-card arena-card-enter arena-pause-card">
        <span className="icon-tile">
          <Pause size={22} />
        </span>
        <span className="badge badge-purple">PAUSED</span>
        <h2>Sortie Paused</h2>

        <div className="arena-pause-stats mono">
          <span>WAVE <strong>{hud.wave}</strong></span>
          <span>SCORE <strong>{hud.score.toLocaleString()}</strong></span>
          <span>WPM <strong>{hud.wpm}</strong></span>
          <span>HITS <strong>{hud.enemiesDestroyed}</strong></span>
        </div>

        <div className="arena-menu-stack">
          <Button size="lg" fullWidth leftIcon={<Play size={18} />} onClick={onResume}>
            RESUME
          </Button>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            leftIcon={<RotateCcw size={17} />}
            onClick={onRestart}
          >
            RESTART MISSION
          </Button>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            leftIcon={<Settings size={17} />}
            onClick={onOpenSettings}
          >
            SETTINGS
          </Button>
          <Button
            variant="danger"
            size="lg"
            fullWidth
            leftIcon={<LogOut size={17} />}
            onClick={onExitToDashboard}
          >
            EXIT TO DASHBOARD
          </Button>
        </div>
      </div>
    </div>
  );
}

interface GameOverOverlayProps {
  hud: SurvivalHudSnapshot;
  personalBest: PersonalBestRecord | null;
  isNewBestScore: boolean;
  isNewBestWpm: boolean;
  sessionBadges: SessionBadge[];
  saveStatus: SaveStatus;
  saveError: string | null;
  rewards: SessionSubmissionResult | null;
  onRetrySave: () => void;
  onRestart: () => void;
  onExitToDashboard: () => void;
}

export function GameOverOverlay({
  hud,
  personalBest,
  isNewBestScore,
  isNewBestWpm,
  sessionBadges,
  saveStatus,
  saveError,
  rewards,
  onRetrySave,
  onRestart,
  onExitToDashboard,
}: GameOverOverlayProps) {
  return (
    <div className="arena-overlay arena-overlay-enter" role="dialog" aria-modal="true" aria-label="Game Over">
      <div className="arena-overlay-card glass-card arena-card-enter arena-gameover-card">
        <span
          className="icon-tile"
          style={{
            background: 'rgba(244, 63, 94, 0.14)',
            borderColor: 'rgba(244, 63, 94, 0.4)',
            color: '#FDA4AF',
          }}
        >
          <ShieldAlert size={24} />
        </span>
        <span className="badge badge-purple">WAVE {hud.wave} REACHED</span>
        <h2>Shields Breached</h2>

        <div className="arena-results-grid">
          <div className="arena-result-box">
            <span>Final Score</span>
            <strong>{hud.score.toLocaleString()}</strong>
            {isNewBestScore && <em className="arena-pb-tag">NEW BEST</em>}
          </div>
          <div className="arena-result-box">
            <span>Velocity</span>
            <strong style={{ color: 'var(--accent-blue)' }}>{hud.wpm} WPM</strong>
            {isNewBestWpm && <em className="arena-pb-tag">NEW BEST</em>}
          </div>
          <div className="arena-result-box">
            <span>Accuracy</span>
            <strong>{hud.accuracy.toFixed(1)}%</strong>
          </div>
          <div className="arena-result-box">
            <span>Destroyed</span>
            <strong>{hud.enemiesDestroyed}</strong>
          </div>
          <div className="arena-result-box">
            <span>Max Combo</span>
            <strong style={{ color: '#C4B5FD' }}>{hud.maxCombo}</strong>
          </div>
          <div className="arena-result-box">
            <span>Duration</span>
            <strong>{formatDuration(hud.elapsedSeconds)}</strong>
          </div>
        </div>

        {personalBest && (
          <div className="arena-pb-bar mono">
            <Trophy size={13} />
            <span>PB Score: <strong>{personalBest.bestScore.toLocaleString()}</strong></span>
            <span>PB WPM: <strong>{personalBest.bestWpm}</strong></span>
            <span>Best Wave: <strong>{personalBest.bestWave}</strong></span>
          </div>
        )}

        {sessionBadges.length > 0 && (
          <div className="arena-badges-row" aria-label="Session achievements earned">
            {sessionBadges.map((badge) => (
              <span key={badge.id} className="arena-earned-badge" title={badge.detail}>
                <Award size={12} />
                {badge.label}
              </span>
            ))}
          </div>
        )}

        {/* Server-Verified Progression Rewards */}
        {rewards && !rewards.duplicate && (
          <div className="arena-rewards-card" aria-label="Verified XP and progression rewards">
            <div className="arena-rewards-head">
              <span className="arena-xp-pill mono">
                <Sparkles size={13} />
                +{rewards.xp_earned.toLocaleString()} XP
              </span>
              {rewards.leveled_up ? (
                <span className="badge badge-success">
                  LEVEL UP · {rewards.previous_level} → {rewards.new_level}
                </span>
              ) : (
                <span className="badge badge-blue">LEVEL {rewards.new_level}</span>
              )}
            </div>
            <div className="arena-rewards-meta mono">
              <span>Match: +{rewards.match_xp} XP</span>
              {rewards.achievement_xp > 0 && (
                <span>Achievements: +{rewards.achievement_xp} XP</span>
              )}
              <span>Total: {rewards.total_xp.toLocaleString()} XP</span>
            </div>
            {rewards.newly_unlocked_achievements.length > 0 && (
              <div className="arena-badges-row" aria-label="Newly unlocked achievements">
                {rewards.newly_unlocked_achievements.map((ach) => (
                  <span
                    key={ach.id}
                    className="arena-earned-badge arena-ach-unlocked"
                    title={ach.description}
                  >
                    <Trophy size={12} />
                    {ach.name} (+{ach.xp_reward} XP)
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Honest Supabase Persistence Status */}
        <div className="arena-save-status">
          {saveStatus === 'saving' && (
            <span className="mono" style={{ color: 'var(--accent-blue)' }}>
              Validating match &amp; syncing rewards…
            </span>
          )}
          {saveStatus === 'saved' && (
            <span style={{ color: '#86EFAC', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={15} />
              Match verified &amp; saved to your profile &amp; leaderboard.
            </span>
          )}
          {saveStatus === 'error' && (
            <div style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <span style={{ color: '#FDA4AF', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <TriangleAlert size={15} />
                Could not save match: {saveError}
              </span>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<RotateCcw size={14} />}
                onClick={onRetrySave}
              >
                Retry Save
              </Button>
            </div>
          )}
          {saveStatus === 'skipped' && (
            <span style={{ color: 'var(--text-subtle)' }}>
              Sign in with Supabase configured to save match history.
            </span>
          )}
        </div>

        <div className="arena-overlay-actions">
          <Button size="lg" leftIcon={<RotateCcw size={18} />} onClick={onRestart}>
            PLAY AGAIN
          </Button>
          <Button
            variant="secondary"
            size="lg"
            leftIcon={<LogOut size={17} />}
            onClick={onExitToDashboard}
          >
            EXIT TO DASHBOARD
          </Button>
        </div>
      </div>
    </div>
  );
}
