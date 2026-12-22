import type { RefObject } from 'react';
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Music,
  Music2,
  Pause,
  Play,
  Repeat2,
  Sparkles,
  TriangleAlert,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { SurvivalHudSnapshot } from '../survivalStore';
import type { GraphicsQuality } from './SpaceEnvironment';

interface GameHUDProps {
  hud: SurvivalHudSnapshot;
  soundEnabled: boolean;
  musicEnabled: boolean;
  quality: GraphicsQuality;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  bossLabelRef?: RefObject<HTMLDivElement | null>;
  enemyLabelRefs?: RefObject<Map<string, HTMLDivElement>>;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleQuality: () => void;
  onToggleFullscreen: () => void;
  onPauseToggle: () => void;
  onFocusInput: () => void;
  onClearLock: () => void;
  onSwitchTarget: () => void;
}

export function GameHUD({
  hud,
  soundEnabled,
  musicEnabled,
  quality,
  isFullscreen,
  fullscreenSupported,
  bossLabelRef,
  enemyLabelRefs,
  onToggleSound,
  onToggleMusic,
  onToggleQuality,
  onToggleFullscreen,
  onPauseToggle,
  onFocusInput,
  onClearLock,
  onSwitchTarget,
}: GameHUDProps) {
  const shieldClass =
    hud.shieldIntegrity <= 30
      ? 'critical'
      : hud.shieldIntegrity <= 60
      ? 'warning'
      : 'nominal';

  const targetRemaining = hud.activeTargetWord
    ? hud.activeTargetWord.slice(hud.activeTargetMatched.length)
    : '';

  const missionStatus = hud.activeBoss
    ? { label: 'BOSS DETECTED', tone: 'danger' }
    : hud.shieldIntegrity <= 30
    ? { label: 'SHIELDS CRITICAL', tone: 'danger' }
    : hud.activeTargetWord
    ? { label: 'TARGET LOCKED', tone: 'cyan' }
    : { label: 'HOLDING LINE', tone: 'purple' };

  return (
    <div className="arena-hud" aria-live="polite">
      {/* Subtle atmospheric tactical corners */}
      <div className="arena-hud-corner tl" aria-hidden="true" />
      <div className="arena-hud-corner tr" aria-hidden="true" />
      <div className="arena-hud-corner bl" aria-hidden="true" />
      <div className="arena-hud-corner br" aria-hidden="true" />

      {/* Damage & Kill edge flashes */}
      {hud.damageFlash > 0.04 && (
        <div
          className="arena-damage-flash"
          style={{ opacity: hud.damageFlash * 0.72 }}
          aria-hidden="true"
        />
      )}
      {hud.killFlash > 0.06 && (
        <div
          className="arena-kill-flash"
          style={{ opacity: hud.killFlash * 0.42 }}
          aria-hidden="true"
        />
      )}

      {/* Boss Warning Red Vignette */}
      {hud.bossWarningTimer > 0 && hud.phase === 'active' && (
        <div className="arena-boss-vignette" aria-hidden="true" />
      )}

      {/* Projected 2D Enemy Floating Word Tags (zero Drei <Html> roots anywhere in scene) */}
      {(hud.phase === 'active' || hud.phase === 'paused') &&
        hud.enemyLabels.map((lbl) => (
          <div
            key={lbl.id}
            ref={(el) => {
              const map = enemyLabelRefs?.current;
              if (!map) return;
              if (el) map.set(lbl.id, el);
              else map.delete(lbl.id);
            }}
            className="hud-boss-float-label hud-enemy-float-label"
            aria-hidden="true"
          >
            <div className={`enemy-word-tag ${lbl.isLocked ? 'locked' : ''} tier-${lbl.tier}`}>
              <span className="enemy-boss-row">
                {lbl.matched && <span className="enemy-word-matched">{lbl.matched}</span>}
                <span className="enemy-word-remaining">
                  {lbl.word.slice(lbl.matched.length)}
                </span>
              </span>
            </div>
          </div>
        ))}

      {/* Projected 2D Boss Floating Word Tag */}
      {hud.activeBoss && (hud.phase === 'active' || hud.phase === 'paused') && (
        <div
          ref={bossLabelRef}
          className="hud-boss-float-label"
          aria-hidden="true"
        >
          <div className={`enemy-word-tag tier-boss ${hud.activeBoss.isLocked ? 'locked' : ''}`}>
            <span className="enemy-boss-row">
              {hud.activeBoss.matched && (
                <span className="enemy-word-matched">{hud.activeBoss.matched}</span>
              )}
              <span className="enemy-word-remaining">
                {hud.activeBoss.word.slice(hud.activeBoss.matched.length)}
              </span>
            </span>
            <span
              className="enemy-boss-pips"
              aria-label={`Boss armor ${hud.activeBoss.hp} of ${hud.activeBoss.maxHp}`}
            >
              {Array.from({ length: hud.activeBoss.maxHp }, (_, i) => (
                <i key={i} className={i < hud.activeBoss!.hp ? 'on' : ''} />
              ))}
            </span>
          </div>
        </div>
      )}

      {/* TOP CENTER: Wave + Boss Warning + Boss Health Bar */}
      <div className="hud-top-center">
        <div className="hud-wave-pill">
          <img src="/branding/mytype-monogram.svg" alt="" width={18} height={18} />
          <span className="mono">WAVE <strong>{hud.wave}</strong></span>
          <span className="hud-wave-sep" aria-hidden="true" />
          <span className="mono hud-wave-sub">{hud.waveTitle}</span>
        </div>

        <div className="hud-boss-slot">
          {hud.bossWarningTimer > 0 &&
          hud.phase === 'active' &&
          (!hud.activeBoss || hud.activeBoss.healthRatio >= 0.999) ? (
            <div className="hud-boss-warning" role="alert">
              <TriangleAlert size={15} />
              <span>WARNING // DREADNOUGHT INBOUND</span>
            </div>
          ) : (
            hud.activeBoss && (
              <div className="hud-boss-bar-wrap" aria-label={`Boss ${hud.activeBoss.name}`}>
                <div className="hud-boss-bar-head">
                  <span className="hud-boss-name">{hud.activeBoss.name}</span>
                  <span className="mono hud-boss-hp-text">
                    ARMOR {hud.activeBoss.hp} / {hud.activeBoss.maxHp}
                  </span>
                </div>
                <div className="hud-boss-bar-track">
                  <div
                    className="hud-boss-bar-fill"
                    style={{ width: `${Math.max(4, hud.activeBoss.healthRatio * 100)}%` }}
                  />
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* LEFT COLUMN: Score, WPM, Accuracy, Combo */}
      <aside className="hud-left-rail" aria-label="Combat telemetry">
        <div className="hud-stat-tile accent-purple">
          <span className="hud-label">Score</span>
          <span className="hud-value">{hud.score.toLocaleString()}</span>
        </div>
        <div className="hud-stat-tile accent-blue">
          <span className="hud-label">WPM</span>
          <span className="hud-value hud-cyan">{hud.wpm}</span>
        </div>
        <div className="hud-stat-tile accent-blue">
          <span className="hud-label">Accuracy</span>
          <span className="hud-value">{hud.accuracy.toFixed(1)}%</span>
        </div>
        <div className={`hud-stat-tile accent-combo ${hud.combo >= 2 ? 'lit' : ''}`}>
          <span className="hud-label">Combo</span>
          <div className="hud-combo-inline">
            <span className="hud-value hud-purple">{hud.combo}</span>
            <span className="hud-mult-tag mono">{hud.comboMultiplier}x</span>
          </div>
        </div>

        {/* Live Mission Objectives */}
        <div className="hud-objectives-box" aria-label="Session objectives">
          <span className="hud-label">Objectives</span>
          {hud.objectives.map((obj) => (
            <div key={obj.id} className={`hud-obj-row ${obj.done ? 'done' : ''}`}>
              <CheckCircle2 size={12} />
              <span>{obj.label}</span>
              <strong className="mono">{obj.progressText}</strong>
            </div>
          ))}
        </div>
      </aside>

      {/* RIGHT COLUMN: Controls + Shield + Mission Status */}
      <aside className="hud-right-rail" aria-label="Ship systems">
        <div className="arena-hud-actions">
          <button
            type="button"
            className="hud-icon-btn hud-fx-btn hud-mobile-secondary"
            onClick={onToggleQuality}
            aria-label={`Switch graphics quality (currently ${quality})`}
            title={`Graphics: ${quality.toUpperCase()}`}
          >
            <Sparkles size={14} />
            <span>{quality === 'high' ? 'FX+' : 'ECO'}</span>
          </button>
          <button
            type="button"
            className={`hud-icon-btn hud-mobile-secondary ${musicEnabled ? 'hud-btn-lit' : ''}`}
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Mute background music' : 'Enable background music'}
            title={musicEnabled ? 'Mute Music' : 'Enable Music'}
          >
            {musicEnabled ? <Music size={15} /> : <Music2 size={15} style={{ opacity: 0.48 }} />}
          </button>
          <button
            type="button"
            className="hud-icon-btn"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Mute SFX' : 'Enable SFX'}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          {fullscreenSupported && (
            <button
              type="button"
              className="hud-icon-btn hud-mobile-secondary"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          )}
          <button
            type="button"
            className="hud-icon-btn"
            onClick={onPauseToggle}
            aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
            title="Pause / Resume (Esc)"
          >
            {hud.phase === 'paused' ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>

        <div className={`hud-shield-box ${shieldClass}`}>
          <div className="hud-shield-head">
            <span>SHIELD INTEGRITY</span>
            <span className="mono">{hud.shieldIntegrity}%</span>
          </div>
          <div className="hud-shield-track">
            <div
              className={`hud-shield-fill ${shieldClass}`}
              style={{ width: `${hud.shieldIntegrity}%` }}
            />
          </div>
        </div>

        <div className={`hud-status-box tone-${missionStatus.tone}`}>
          <span className="hud-label">Mission Status</span>
          <div className="hud-status-row">
            <span className="hud-status-dot" aria-hidden="true" />
            <strong className="mono">{missionStatus.label}</strong>
          </div>
          <div className="hud-status-sub mono">
            {hud.enemiesDestroyed} DESTROYED
          </div>
        </div>
      </aside>

      {/* Boss Victory Celebration Banner */}
      {hud.bossVictoryTimer > 0 && hud.phase === 'active' && (
        <div className="arena-victory-banner" role="status">
          <Trophy size={22} />
          <span>DREADNOUGHT DESTROYED</span>
          <small className="mono">+15% SHIELD RECHARGE</small>
        </div>
      )}

      {/* Combo Milestone Banner */}
      {hud.milestoneBanner && hud.bossVictoryTimer <= 0 && hud.phase === 'active' && (
        <div className={`arena-milestone-banner tone-${hud.milestoneBanner.tone}`} role="status">
          <strong>{hud.milestoneBanner.text}</strong>
          {hud.milestoneBanner.sub && <span className="mono">{hud.milestoneBanner.sub}</span>}
        </div>
      )}

      {/* Wave Completion & Next Sector Identity */}
      {hud.waveBannerTimer > 0 && hud.phase === 'active' && !hud.activeBoss && hud.bossVictoryTimer <= 0 && (
        <div
          className="arena-wave-banner"
          style={{ opacity: Math.min(1, hud.waveBannerTimer) }}
        >
          {hud.waveCompletedLabel && (
            <small className="hud-wave-cleared mono">{hud.waveCompletedLabel}</small>
          )}
          <span>SECTOR {hud.wave}</span>
          <strong>{hud.waveTitle}</strong>
        </div>
      )}

      {/* Crisp Kill Callout */}
      {hud.killBanner && hud.phase === 'active' && (
        <div className={`hud-kill-toast tone-${hud.killBanner.tone}`}>
          <span>{hud.killBanner.text}</span>
          {hud.killBanner.sub && <strong className="mono">{hud.killBanner.sub}</strong>}
        </div>
      )}

      {/* BOTTOM CENTER: Large Glowing Typing Target Console */}
      <div className="hud-bottom-center">
        {/* Touch-only target-lock controls (hidden on desktop fine-pointer devices) */}
        <div className="hud-touch-actions" aria-label="Touch target controls">
          <button
            type="button"
            className="hud-touch-btn"
            disabled={!hud.activeTargetWord}
            onPointerDown={(e) => e.preventDefault()}
            onClick={onClearLock}
            aria-label="Clear target lock"
          >
            <X size={15} />
            <span>Clear Lock</span>
          </button>
          <button
            type="button"
            className="hud-touch-btn hud-touch-btn-cyan"
            disabled={hud.enemiesOnScreen <= 1}
            onPointerDown={(e) => e.preventDefault()}
            onClick={onSwitchTarget}
            aria-label="Switch target"
          >
            <Repeat2 size={15} />
            <span>Switch Target</span>
          </button>
        </div>

        <button
          type="button"
          className={`hud-lock-box hud-target-console hud-target-tap ${
            hud.errorFlash > 0.1
              ? 'error'
              : hud.activeTargetTier === 'boss'
              ? 'boss'
              : hud.activeTargetWord
              ? 'active'
              : ''
          }`}
          style={{
            transform: hud.hitPulse > 0.05 ? `scale(${1 + hud.hitPulse * 0.045})` : undefined,
          }}
          onClick={onFocusInput}
          aria-label="Tap to open keyboard and type enemy word"
        >
          {hud.activeTargetWord ? (
            <>
              <span className="hud-lock-label">
                {hud.activeTargetTier === 'boss' ? 'DREADNOUGHT LOCK' : 'LOCKED TARGET'}
              </span>
              <div className="hud-lock-word mono">
                <span className="matched">{hud.activeTargetMatched}</span>
                <span>{targetRemaining}</span>
              </div>
            </>
          ) : (
            <>
              <span className="hud-lock-label">WEAPONS READY</span>
              <div className="hud-lock-hint">
                <span className="hud-hint-desktop">Type the first letter of any incoming enemy</span>
                <span className="hud-hint-touch">Tap here to open keyboard &amp; fire</span>
              </div>
            </>
          )}
        </button>

        <div className="hud-controls-hint mono">
          <span><kbd>ESC</kbd> Pause</span>
          <span><kbd>BKSP</kbd> Unlock</span>
          <span><kbd>TAB</kbd> Switch</span>
        </div>
      </div>

      {/* BOTTOM RIGHT: Live Tactical Radar */}
      <div className="hud-radar-wrap" aria-label="Tactical radar showing enemy positions">
        <svg viewBox="0 0 120 120" className="hud-radar-svg">
          <defs>
            <radialGradient id="radarBg" cx="50%" cy="85%" r="85%">
              <stop offset="0%" stopColor="rgba(0, 217, 255, 0.16)" />
              <stop offset="65%" stopColor="rgba(13, 20, 36, 0.88)" />
              <stop offset="100%" stopColor="rgba(8, 11, 22, 0.96)" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="56" fill="url(#radarBg)" stroke="rgba(0, 217, 255, 0.36)" strokeWidth="1.5" />
          <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(115, 87, 255, 0.24)" strokeWidth="1" />
          <circle cx="60" cy="60" r="20" fill="none" stroke="rgba(148, 163, 184, 0.16)" strokeWidth="1" />
          <line x1="60" y1="6" x2="60" y2="114" stroke="rgba(148, 163, 184, 0.14)" strokeWidth="1" />
          <line x1="6" y1="60" x2="114" y2="60" stroke="rgba(148, 163, 184, 0.14)" strokeWidth="1" />

          {/* Live Radar Blips */}
          {hud.radarBlips.map((blip) => {
            const cx = 60 + blip.nx * 44;
            const cy = 18 + blip.nz * 82;
            const fill = blip.tier === 'boss' ? '#FF2D55' : blip.tier === 'cruiser' ? '#7357FF' : '#FF476F';
            const r = blip.tier === 'boss' ? 5.2 : blip.tier === 'cruiser' ? 3.8 : 2.8;
            return (
              <g key={blip.id}>
                {blip.isLocked && (
                  <circle cx={cx} cy={cy} r={r + 3.5} fill="none" stroke="#00D9FF" strokeWidth="1.4" />
                )}
                <circle cx={cx} cy={cy} r={r} fill={fill} />
              </g>
            );
          })}

          {/* Player Ship Chevron */}
          <polygon points="60,100 54,110 60,107 66,110" fill="#00D9FF" />
        </svg>
        <div className="hud-radar-sweep" aria-hidden="true" />
        <span className="hud-radar-label mono">RADAR</span>
      </div>
    </div>
  );
}
