import type { EnginePhase, TelemetrySnapshot } from './types';
import type { EnemyTier } from './wordBank';
import { BOSS_NAMES, pickWord } from './wordBank';
import { spaceAudio } from './audio';

export interface EnemyEntity {
  id: string;
  word: string;
  matchedLength: number;
  tier: EnemyTier;
  name?: string;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  z: number;
  speed: number;
  baseX: number;
  baseY: number;
  swayPhase: number;
  swayAmp: number;
  hitFlash: number; // 0..1
  damage: number;
  isLocked: boolean;
}

export interface DyingShipFX {
  id: string;
  tier: EnemyTier;
  x: number;
  y: number;
  z: number;
  age: number;
  duration: number;
  spinX: number;
  spinZ: number;
}

export interface RadarBlip {
  id: string;
  /** Normalized -1..1 horizontal position */
  nx: number;
  /** Normalized 0 (far) .. 1 (near player) */
  nz: number;
  tier: EnemyTier;
  isLocked: boolean;
}

export interface ActiveBossHud {
  name: string;
  hp: number;
  maxHp: number;
  word: string;
  matched: string;
  isLocked: boolean;
  /** 0..1 total remaining armor including current word progress */
  healthRatio: number;
}

export interface EnemyLabelHud {
  id: string;
  word: string;
  matched: string;
  tier: EnemyTier;
  isLocked: boolean;
}

export interface LaserBolt {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  progress: number; // 0..1
  color: string;
  heavy: boolean;
}

export interface ExplosionFX {
  id: string;
  x: number;
  y: number;
  z: number;
  age: number;
  duration: number;
  color: string;
  scale: number;
}

export interface BannerToast {
  text: string;
  sub?: string;
  tone: 'cyan' | 'purple' | 'gold' | 'danger';
  timer: number;
}

export interface MissionObjective {
  id: string;
  label: string;
  done: boolean;
  progressText: string;
}

export interface SurvivalHudSnapshot extends TelemetrySnapshot {
  wave: number;
  waveTitle: string;
  waveCompletedLabel: string | null;
  combo: number;
  maxCombo: number;
  cleanWords: number;
  cleanWordsStreak: number;
  bossesDefeated: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  activeTargetWord: string | null;
  activeTargetMatched: string;
  activeTargetTier: EnemyTier | null;
  enemiesOnScreen: number;
  hitPulse: number;
  errorFlash: number;
  damageFlash: number;
  killFlash: number;
  waveBannerTimer: number;
  bossWarningTimer: number;
  bossVictoryTimer: number;
  milestoneBanner: BannerToast | null;
  killBanner: BannerToast | null;
  objectives: MissionObjective[];
  activeBoss: ActiveBossHud | null;
  enemyLabels: EnemyLabelHud[];
  radarBlips: RadarBlip[];
  lastKeyError: string | null;
}

const WAVE_TITLES = [
  'VANGUARD PATROL',
  'INTERCEPTOR SWARM',
  'DREADNOUGHT SIEGE',
  'CRUISER PHALANX',
  'HYPERDRIVE GAUNTLET',
  'CRIMSON ARMADA',
  'VOID FRONTIER',
  'ECLIPSE PROTOCOL',
] as const;

const COMBO_MILESTONES = new Set([5, 15, 30, 50, 75, 100]);

export const PLAYER_Z = 7.2;
const COLLISION_Z = 4.6;
const SPAWN_Z_MIN = -54;
const SPAWN_Z_MAX = -62;

const LANE_X = [-9.5, -5.8, -2.6, 0, 2.6, 5.8, 9.5];
const LANE_Y = [0.6, 1.8, 3.0, 4.1];

export class SurvivalSimulation {
  // Mutable high-frequency state read directly by Three.js useFrame
  public enemies: EnemyEntity[] = [];
  public dyingShips: DyingShipFX[] = [];
  public lasers: LaserBolt[] = [];
  public explosions: ExplosionFX[] = [];
  public playerTargetX = 0;
  public playerCurrentX = 0;
  public cameraShake = 0;
  public shipRecoil = 0;

  // Core game stats
  public phase: EnginePhase = 'idle';
  public wave = 1;
  public score = 0;
  public enemiesDestroyed = 0;
  public combo = 0;
  public maxCombo = 0;
  public cleanWords = 0;
  public cleanWordsStreak = 0;
  public bossesDefeated = 0;
  public shieldIntegrity = 100;
  public elapsedSeconds = 0;
  public correctKeystrokes = 0;
  public incorrectKeystrokes = 0;
  public lockedEnemyId: string | null = null;

  // Visual timers & banners
  public hitPulse = 0;
  public errorFlash = 0;
  public damageFlash = 0;
  public killFlash = 0;
  public waveBannerTimer = 0;
  public waveCompletedLabel: string | null = null;
  public bossWarningTimer = 0;
  public bossVictoryTimer = 0;
  public milestoneBanner: BannerToast | null = null;
  public killBanner: BannerToast | null = null;
  public lastKeyError: string | null = null;

  private currentTargetHadMistake = false;
  private waveTransitionTimer = 0;
  private lastBossWaveSpawned = 0;
  private spawnCooldown = 0.6;
  private cannonSide = 1;
  private idCounter = 0;
  private listeners = new Set<(snap: SurvivalHudSnapshot) => void>();
  private lastHudPush = 0;
  private hudEmitIntervalMs = 70;
  /** Incremented whenever React-visible 3D scene structure/state changes (spawn, kill, lock, hit flash, match). */
  public sceneVersion = 0;

  public setHudEmitInterval(ms: number): void {
    this.hudEmitIntervalMs = Math.max(40, ms);
  }

  public hasActiveFX(): boolean {
    return this.lasers.length > 0 || this.explosions.length > 0 || this.dyingShips.length > 0;
  }

  private nextId(prefix: string): string {
    this.idCounter += 1;
    return `${prefix}-${this.idCounter}`;
  }

  public subscribe(listener: (snap: SurvivalHudSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getComboMultiplier(): number {
    if (this.combo >= 30) return 4;
    if (this.combo >= 15) return 3;
    if (this.combo >= 5) return 2;
    return 1;
  }

  public getWpm(): number {
    // Require at least 3s and 1 word (5 chars) and floor denominator at 5s to avoid early spikes
    if (this.elapsedSeconds < 3 || this.correctKeystrokes < 5) return 0;
    const minutes = Math.max(this.elapsedSeconds, 5) / 60;
    return Math.min(260, Math.round(this.correctKeystrokes / 5 / minutes));
  }

  public getAccuracy(): number {
    const total = this.correctKeystrokes + this.incorrectKeystrokes;
    if (total === 0) return 100;
    return Number(((this.correctKeystrokes / total) * 100).toFixed(1));
  }

  public getSnapshot(): SurvivalHudSnapshot {
    const locked = this.lockedEnemyId
      ? this.enemies.find((e) => e.id === this.lockedEnemyId) ?? null
      : null;

    const boss = this.enemies.find((e) => e.tier === 'boss') ?? null;
    const activeBoss: ActiveBossHud | null = boss
      ? {
          name: boss.name ?? 'DREADNOUGHT',
          hp: boss.hp,
          maxHp: boss.maxHp,
          word: boss.word,
          matched: boss.word.slice(0, boss.matchedLength),
          isLocked: boss.isLocked,
          healthRatio: Math.max(
            0,
            Math.min(
              1,
              (boss.hp - 1 + (1 - boss.matchedLength / Math.max(1, boss.word.length))) / boss.maxHp
            )
          ),
        }
      : null;

    const enemyLabels: EnemyLabelHud[] = this.enemies
      .filter((e) => e.tier !== 'boss')
      .map((e) => ({
        id: e.id,
        word: e.word,
        matched: e.word.slice(0, e.matchedLength),
        tier: e.tier,
        isLocked: e.isLocked,
      }));

    const radarBlips: RadarBlip[] = this.enemies.map((e) => ({
      id: e.id,
      nx: Math.max(-1, Math.min(1, e.x / 12)),
      nz: Math.max(0, Math.min(1, (e.z - SPAWN_Z_MAX) / (COLLISION_Z - SPAWN_Z_MAX))),
      tier: e.tier,
      isLocked: e.isLocked,
    }));

    const objectives: MissionObjective[] = [
      {
        id: 'obj-wave',
        label: this.bossesDefeated > 0 ? 'Hold Past Wave 6' : 'Defeat Dreadnought',
        done: this.bossesDefeated > 0 ? this.wave >= 6 : this.bossesDefeated >= 1,
        progressText: this.bossesDefeated > 0 ? `W${this.wave}/6` : `W${Math.min(this.wave, 3)}/3`,
      },
      {
        id: 'obj-combo',
        label: '15-Hit Combo',
        done: this.maxCombo >= 15,
        progressText: `${Math.min(15, this.maxCombo)}/15`,
      },
      {
        id: 'obj-acc',
        label: '95%+ Accuracy',
        done: this.correctKeystrokes >= 10 && this.getAccuracy() >= 95,
        progressText: `${this.getAccuracy().toFixed(0)}%`,
      },
    ];

    return {
      mode: 'survival',
      phase: this.phase,
      wave: this.wave,
      waveTitle: WAVE_TITLES[(this.wave - 1) % WAVE_TITLES.length],
      waveCompletedLabel: this.waveCompletedLabel,
      score: this.score,
      wpm: this.getWpm(),
      accuracy: this.getAccuracy(),
      enemiesDestroyed: this.enemiesDestroyed,
      combo: this.combo,
      maxCombo: this.maxCombo,
      cleanWords: this.cleanWords,
      cleanWordsStreak: this.cleanWordsStreak,
      bossesDefeated: this.bossesDefeated,
      comboMultiplier: this.getComboMultiplier(),
      shieldIntegrity: Math.max(0, Math.round(this.shieldIntegrity)),
      elapsedSeconds: this.elapsedSeconds,
      correctKeystrokes: this.correctKeystrokes,
      incorrectKeystrokes: this.incorrectKeystrokes,
      activeTargetWord: locked ? locked.word : null,
      activeTargetMatched: locked ? locked.word.slice(0, locked.matchedLength) : '',
      activeTargetTier: locked ? locked.tier : null,
      enemiesOnScreen: this.enemies.length,
      hitPulse: this.hitPulse,
      errorFlash: this.errorFlash,
      damageFlash: this.damageFlash,
      killFlash: this.killFlash,
      waveBannerTimer: this.waveBannerTimer,
      bossWarningTimer: this.bossWarningTimer,
      bossVictoryTimer: this.bossVictoryTimer,
      milestoneBanner: this.milestoneBanner,
      killBanner: this.killBanner,
      objectives,
      activeBoss,
      enemyLabels,
      radarBlips,
      lastKeyError: this.lastKeyError,
    };
  }

  private emit(force = false): void {
    if (force) {
      this.sceneVersion += 1;
    }
    const now = performance.now();
    if (!force && now - this.lastHudPush < this.hudEmitIntervalMs) return;
    this.lastHudPush = now;
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public start(): void {
    this.enemies = [];
    this.dyingShips = [];
    this.lasers = [];
    this.explosions = [];
    this.playerTargetX = 0;
    this.playerCurrentX = 0;
    this.cameraShake = 0;
    this.shipRecoil = 0;

    this.phase = 'active';
    this.wave = 1;
    this.score = 0;
    this.enemiesDestroyed = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.cleanWords = 0;
    this.cleanWordsStreak = 0;
    this.bossesDefeated = 0;
    this.shieldIntegrity = 100;
    this.elapsedSeconds = 0;
    this.correctKeystrokes = 0;
    this.incorrectKeystrokes = 0;
    this.lockedEnemyId = null;

    this.hitPulse = 0;
    this.errorFlash = 0;
    this.damageFlash = 0;
    this.killFlash = 0;
    this.waveBannerTimer = 2.1;
    this.waveCompletedLabel = null;
    this.waveTransitionTimer = 0;
    this.bossWarningTimer = 0;
    this.bossVictoryTimer = 0;
    this.milestoneBanner = null;
    this.killBanner = null;
    this.currentTargetHadMistake = false;
    this.lastBossWaveSpawned = 0;
    this.lastKeyError = null;
    this.spawnCooldown = 1.6;

    // Immediate exciting opening formation (2 scouts at staggered depths)
    this.spawnEnemy('scout', -36);
    this.spawnEnemy('scout', -48);
    this.emit(true);
  }

  public pause(): void {
    if (this.phase !== 'active') return;
    this.phase = 'paused';
    this.emit(true);
  }

  public resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'active';
    this.emit(true);
  }

  public resetToIdle(): void {
    this.enemies = [];
    this.dyingShips = [];
    this.lasers = [];
    this.explosions = [];
    this.lockedEnemyId = null;
    this.bossWarningTimer = 0;
    this.lastBossWaveSpawned = 0;
    this.playerTargetX = 0;
    this.playerCurrentX = 0;
    this.phase = 'idle';
    this.emit(true);
  }

  private pickTierForWave(): EnemyTier {
    const roll = Math.random();
    if (this.wave >= 4 && roll > 0.72) return 'cruiser';
    if (this.wave >= 2 && roll > 0.42) return 'interceptor';
    return 'scout';
  }

  private spawnBoss(): void {
    const activeWords = new Set(this.enemies.map((e) => e.word));
    const activeFirstLetters = new Set(this.enemies.map((e) => e.word[0].toLowerCase()));
    const word = pickWord('boss', activeWords, activeFirstLetters);
    const bossIndex = Math.max(0, Math.floor(this.wave / 3) - 1);
    const bossName = BOSS_NAMES[bossIndex % BOSS_NAMES.length];
    const maxHp = Math.min(5, 3 + Math.floor(this.wave / 6));

    this.enemies.push({
      id: this.nextId('boss'),
      word,
      matchedLength: 0,
      tier: 'boss',
      name: bossName,
      hp: maxHp,
      maxHp,
      x: 0,
      y: 2.8,
      z: -74,
      baseX: 0,
      baseY: 2.8,
      speed: 0.72 + Math.min(0.45, this.wave * 0.04),
      swayPhase: 0,
      swayAmp: 3.2,
      hitFlash: 0,
      damage: 45,
      isLocked: false,
    });

    this.bossWarningTimer = 3.4;
    this.cameraShake = 0.34;
    spaceAudio.playBossWarning();
  }

  private spawnEnemy(forcedTier?: EnemyTier, forcedZ?: number): void {
    const activeWords = new Set(this.enemies.map((e) => e.word));
    const activeFirstLetters = new Set(this.enemies.map((e) => e.word[0].toLowerCase()));
    const tier = forcedTier ?? this.pickTierForWave();
    const word = pickWord(tier, activeWords, activeFirstLetters);

    // Choose a horizontal lane with comfortable spacing from nearby enemies
    const laneCandidates = [...LANE_X].sort(() => Math.random() - 0.5);
    let chosenX = laneCandidates[0];
    for (const candidate of laneCandidates) {
      const crowded = this.enemies.some((e) => e.z < -26 && Math.abs(e.baseX - candidate) < 3.4);
      if (!crowded) {
        chosenX = candidate;
        break;
      }
    }

    const chosenY = LANE_Y[Math.floor(Math.random() * LANE_Y.length)];
    const z = forcedZ ?? SPAWN_Z_MIN + Math.random() * (SPAWN_Z_MAX - SPAWN_Z_MIN);

    const waveBoost = (this.wave - 1) * 0.42;
    const speedByTier: Record<EnemyTier, number> = {
      scout: 3.15 + waveBoost * 0.9,
      interceptor: 2.55 + waveBoost * 0.85,
      cruiser: 1.9 + waveBoost * 0.65,
      boss: 0.8,
    };
    const damageByTier: Record<EnemyTier, number> = {
      scout: 18,
      interceptor: 24,
      cruiser: 34,
      boss: 45,
    };

    this.enemies.push({
      id: this.nextId('enemy'),
      word,
      matchedLength: 0,
      tier,
      hp: 1,
      maxHp: 1,
      x: chosenX,
      y: chosenY,
      z,
      baseX: chosenX,
      baseY: chosenY,
      speed: speedByTier[tier] + Math.random() * 0.35,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: tier === 'scout' ? 0.55 : tier === 'interceptor' ? 0.35 : 0.16,
      hitFlash: 0,
      damage: damageByTier[tier],
      isLocked: false,
    });
    this.sceneVersion += 1;
  }

  public releaseLock(): void {
    if (!this.lockedEnemyId) return;
    const prev = this.enemies.find((e) => e.id === this.lockedEnemyId);
    if (prev) {
      prev.isLocked = false;
      prev.matchedLength = 0;
    }
    this.lockedEnemyId = null;
    this.currentTargetHadMistake = false;
    this.emit(true);
  }

  public cycleTarget(): void {
    if (this.phase !== 'active' || this.enemies.length <= 1) return;
    const sorted = [...this.enemies].sort((a, b) => b.z - a.z);
    const currentIdx = sorted.findIndex((e) => e.id === this.lockedEnemyId);
    const next = sorted[(currentIdx + 1) % sorted.length];
    this.releaseLock();
    next.isLocked = true;
    this.lockedEnemyId = next.id;
    this.playerTargetX = Math.max(-5.5, Math.min(5.5, next.x * 0.48));
    this.emit(true);
  }

  public handleKey(key: string): void {
    if (this.phase !== 'active') return;

    if (key === 'Backspace') {
      this.releaseLock();
      return;
    }

    if (key === 'Tab') {
      this.cycleTarget();
      return;
    }

    if (key.length !== 1 || !/[a-zA-Z]/.test(key)) return;
    const char = key.toLowerCase();

    let target = this.lockedEnemyId
      ? this.enemies.find((e) => e.id === this.lockedEnemyId) ?? null
      : null;

    // Acquire closest matching enemy when unlocked
    if (!target) {
      const candidates = this.enemies
        .filter((e) => e.word[0].toLowerCase() === char)
        .sort((a, b) => b.z - a.z);

      if (candidates.length === 0) {
        this.registerMiss(char);
        return;
      }

      target = candidates[0];
      target.isLocked = true;
      this.lockedEnemyId = target.id;
      this.currentTargetHadMistake = false;
    }

    const expectedChar = target.word[target.matchedLength]?.toLowerCase();
    if (char !== expectedChar) {
      this.currentTargetHadMistake = true;
      this.registerMiss(char);
      return;
    }

    // Correct hit! Instant tactile feedback
    target.matchedLength += 1;
    target.hitFlash = 1;
    this.hitPulse = 1;
    this.correctKeystrokes += 1;
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.errorFlash = 0;
    this.lastKeyError = null;

    // Combo Milestone Celebrations (5 / 15 / 30 / 50 / 75 / 100)
    if (COMBO_MILESTONES.has(this.combo)) {
      const mult = this.getComboMultiplier();
      this.milestoneBanner = {
        text: `${this.combo} HIT STREAK`,
        sub: mult > 1 ? `${mult}x SCORE MULTIPLIER ACTIVE` : 'PRECISION LOCK',
        tone: mult >= 3 ? 'gold' : mult >= 2 ? 'cyan' : 'purple',
        timer: 1.75,
      };
      spaceAudio.playComboMilestone();
    }

    // Track ship horizontally toward target
    this.playerTargetX = Math.max(-5.5, Math.min(5.5, target.x * 0.5));
    this.shipRecoil = 1;
    this.cannonSide *= -1;

    const isKill = target.matchedLength >= target.word.length;
    // Anchor laser bolt to the ship's live interpolated visual X so rapid target switches stay aligned
    const startX = this.playerCurrentX + this.cannonSide * 0.9;
    this.lasers.push({
      id: this.nextId('laser'),
      start: [startX, 0.25, PLAYER_Z - 1.2],
      end: [target.x, target.y, target.z],
      progress: 0,
      color: isKill ? '#7357FF' : '#00D9FF',
      heavy: isKill,
    });

    if (isKill) {
      const mult = this.getComboMultiplier();
      const isPerfectWord = !this.currentTargetHadMistake;
      this.currentTargetHadMistake = false;

      if (isPerfectWord) {
        this.cleanWords += 1;
        this.cleanWordsStreak += 1;
      } else {
        this.cleanWordsStreak = 0;
      }

      // Multi-phase Dreadnought boss: each completed word breaks 1 armor layer!
      if (target.tier === 'boss' && target.hp > 1) {
        target.hp -= 1;
        target.matchedLength = 0;
        // Distinct armor-phase stagger reaction (always knocks boss back safely)!
        target.z = Math.max(-72, target.z - 4.2);
        target.hitFlash = 1;
        const activeWords = new Set(this.enemies.map((e) => e.word));
        const activeFirstLetters = new Set(
          this.enemies.filter((e) => e.id !== target!.id).map((e) => e.word[0].toLowerCase())
        );
        target.word = pickWord('boss', activeWords, activeFirstLetters);
        const phasePts = (220 + (isPerfectWord ? 80 : 0)) * mult;
        this.score += phasePts;
        this.killFlash = 0.85;
        this.killBanner = {
          text: isPerfectWord ? 'ARMOR BREACH · PERFECT' : 'ARMOR BREACH',
          sub: `+${phasePts.toLocaleString()}`,
          tone: 'danger',
          timer: 1.5,
        };
        this.explosions.push({
          id: this.nextId('exp'),
          x: target.x + (Math.random() - 0.5) * 2.2,
          y: target.y + (Math.random() - 0.5) * 0.9,
          z: target.z + 1.8,
          age: 0,
          duration: 0.85,
          color: '#FF2D55',
          scale: 2.15,
        });
        this.cameraShake = Math.min(0.62, this.cameraShake + 0.4);
        spaceAudio.playExplosion(true);
        this.emit(true);
        return;
      }

      const isBossKill = target.tier === 'boss';
      const perfectBonus = isPerfectWord ? 45 : 0;
      const basePoints =
        target.word.length * 15 +
        perfectBonus +
        (isBossKill ? 800 : target.tier === 'cruiser' ? 120 : target.tier === 'interceptor' ? 50 : 20);
      const earned = basePoints * mult;
      this.score += earned;
      this.enemiesDestroyed += 1;
      this.killFlash = isBossKill ? 1 : target.tier === 'cruiser' ? 0.65 : 0.35;

      if (isBossKill) {
        this.bossesDefeated += 1;
        this.bossVictoryTimer = 3.2;
        this.waveTransitionTimer = 2.6;
        spaceAudio.playBossVictory();
      } else {
        this.killBanner = {
          text: isPerfectWord
            ? target.tier === 'cruiser'
              ? 'CRUISER · PERFECT'
              : 'PERFECT KILL'
            : target.tier === 'cruiser'
            ? 'CRUISER DESTROYED'
            : 'TARGET ELIMINATED',
          sub: `+${earned.toLocaleString()}`,
          tone: isPerfectWord ? 'gold' : target.tier === 'cruiser' ? 'purple' : 'cyan',
          timer: 1.05,
        };
      }

      this.dyingShips.push({
        id: this.nextId('dying'),
        tier: target.tier,
        x: target.x,
        y: target.y,
        z: target.z,
        age: 0,
        duration: isBossKill ? 0.95 : 0.42,
        spinX: (Math.random() - 0.5) * 3.8,
        spinZ: (Math.random() > 0.5 ? 1 : -1) * (isBossKill ? 1.8 : 4.2),
      });

      this.explosions.push({
        id: this.nextId('exp'),
        x: target.x,
        y: target.y,
        z: target.z,
        age: 0,
        duration: isBossKill ? 1.25 : target.tier === 'cruiser' ? 0.78 : 0.55,
        color: isBossKill ? '#FF2D55' : target.tier === 'cruiser' ? '#7357FF' : '#00D9FF',
        scale: isBossKill ? 3.2 : target.tier === 'cruiser' ? 1.75 : target.tier === 'interceptor' ? 1.25 : 0.98,
      });

      // Secondary chain bursts for cruisers & dreadnought bosses
      if (isBossKill || target.tier === 'cruiser') {
        const bursts = isBossKill ? 4 : 1;
        for (let b = 0; b < bursts; b += 1) {
          this.explosions.push({
            id: this.nextId('exp'),
            x: target.x + (Math.random() - 0.5) * (isBossKill ? 5.2 : 2.2),
            y: target.y + (Math.random() - 0.5) * 1.5,
            z: target.z + (Math.random() - 0.5) * 2.2,
            age: -0.09 * (b + 1),
            duration: isBossKill ? 0.95 : 0.58,
            color: b % 2 === 0 ? '#7357FF' : '#00D9FF',
            scale: isBossKill ? 2.2 : 1.15,
          });
        }
      }

      this.cameraShake = Math.min(
        0.65,
        this.cameraShake + (isBossKill ? 0.58 : target.tier === 'cruiser' ? 0.28 : 0.14)
      );
      spaceAudio.playExplosion(isBossKill || target.tier === 'cruiser');

      // Remove destroyed enemy
      this.enemies = this.enemies.filter((e) => e.id !== target!.id);
      this.lockedEnemyId = null;

      // Shield recharge reward on boss defeat or clean streak consistency
      if (isBossKill) {
        this.shieldIntegrity = Math.min(100, this.shieldIntegrity + 15);
      } else if (this.cleanWordsStreak > 0 && this.cleanWordsStreak % 5 === 0 && this.shieldIntegrity < 100) {
        this.shieldIntegrity = Math.min(100, this.shieldIntegrity + 8);
      } else if (this.combo > 0 && this.combo % 12 === 0 && this.shieldIntegrity < 100) {
        this.shieldIntegrity = Math.min(100, this.shieldIntegrity + 6);
      }

      // Advance wave every 7 destroyed ships with clear transition & identity
      const nextWave = Math.floor(this.enemiesDestroyed / 7) + 1;
      if (nextWave > this.wave) {
        this.waveCompletedLabel = `WAVE ${this.wave} CLEARED`;
        this.wave = nextWave;
        this.waveBannerTimer = 2.6;
        this.waveTransitionTimer = Math.max(this.waveTransitionTimer, 1.5);
        spaceAudio.playWaveUp();

        // Trigger a real Dreadnought boss encounter every 3rd wave (Wave 3, 6, 9…)
        if (
          this.wave % 3 === 0 &&
          this.lastBossWaveSpawned !== this.wave &&
          !this.enemies.some((e) => e.tier === 'boss')
        ) {
          this.lastBossWaveSpawned = this.wave;
          this.spawnBoss();
        }
      }
    } else {
      spaceAudio.playLaser(this.combo);
    }

    this.emit(true);
  }

  private registerMiss(char: string): void {
    this.incorrectKeystrokes += 1;
    this.combo = 0;
    this.cleanWordsStreak = 0;
    this.errorFlash = 1;
    this.lastKeyError = char.toUpperCase();
    spaceAudio.playError();
    this.emit(true);
  }

  public step(rawDelta: number): void {
    const dt = Math.min(rawDelta, 0.05);

    // Visual effects decay smoothly even during Game Over
    this.hitPulse = Math.max(0, this.hitPulse - dt * 5.2);
    this.errorFlash = Math.max(0, this.errorFlash - dt * 3.6);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    this.killFlash = Math.max(0, this.killFlash - dt * 3.4);
    this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    if (this.waveBannerTimer <= 0) this.waveCompletedLabel = null;
    this.bossWarningTimer = Math.max(0, this.bossWarningTimer - dt);
    this.bossVictoryTimer = Math.max(0, this.bossVictoryTimer - dt);
    this.waveTransitionTimer = Math.max(0, this.waveTransitionTimer - dt);
    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.6);
    this.shipRecoil = Math.max(0, this.shipRecoil - dt * 6.5);

    if (this.milestoneBanner) {
      this.milestoneBanner = { ...this.milestoneBanner, timer: this.milestoneBanner.timer - dt };
      if (this.milestoneBanner.timer <= 0) this.milestoneBanner = null;
    }
    if (this.killBanner) {
      this.killBanner = { ...this.killBanner, timer: this.killBanner.timer - dt };
      if (this.killBanner.timer <= 0) this.killBanner = null;
    }

    if (this.phase !== 'paused') {
      // Advance lasers
      for (const laser of this.lasers) {
        laser.progress += dt * (laser.heavy ? 4.8 : 6.4);
      }
      this.lasers = this.lasers.filter((l) => l.progress < 1);

      // Advance explosions (supports delayed chain bursts via negative age)
      for (const exp of this.explosions) {
        exp.age += dt;
      }
      this.explosions = this.explosions.filter((e) => e.age < e.duration);

      // Advance dying ship destruction animations
      for (const dying of this.dyingShips) {
        dying.age += dt;
        dying.y -= dt * (dying.tier === 'boss' ? 1.1 : 2.1);
        dying.z += dt * 1.6;
      }
      this.dyingShips = this.dyingShips.filter((d) => d.age < d.duration);
    }

    if (this.phase !== 'active') return;

    this.elapsedSeconds += dt;

    // Adaptive skill pacing factor (0.88x for warming up, up to 1.18x for high-accuracy aces)
    const acc = this.getAccuracy();
    const wpm = this.getWpm();
    const perfFactor =
      this.correctKeystrokes < 15
        ? 0.94
        : Math.max(0.86, Math.min(1.18, 0.9 + (wpm - 35) * 0.003 + (acc - 88) * 0.006));

    // Spawn director pauses briefly during wave-clear breathing windows
    const maxConcurrent = Math.min(9, 3 + Math.floor(this.wave * 0.85));
    const baseInterval = Math.max(1.0, (2.85 - (this.wave - 1) * 0.24) / perfFactor);
    if (this.waveTransitionTimer <= 0) {
      this.spawnCooldown -= dt;
      if (this.spawnCooldown <= 0 && this.enemies.length < maxConcurrent) {
        this.spawnEnemy();
        this.spawnCooldown = baseInterval * (0.85 + Math.random() * 0.3);
      }
    }

    // Distinct enemy movement patterns per spacecraft class
    const survivors: EnemyEntity[] = [];
    let sceneChanged = false;
    let gameOverTriggered = false;
    for (let i = 0; i < this.enemies.length; i += 1) {
      const enemy = this.enemies[i];
      const wasHitWhite = enemy.hitFlash > 0.22;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 5.0);
      if (wasHitWhite !== (enemy.hitFlash > 0.22)) {
        sceneChanged = true;
      }

      if (enemy.tier === 'boss') {
        // Dramatic arrival dive from -74 to -24, then ominous patrolling figure-eight!
        if (enemy.z < -24) {
          enemy.z = Math.min(-24, enemy.z + 11.5 * dt);
        } else {
          enemy.z += enemy.speed * 0.42 * dt;
        }
        enemy.swayPhase += dt * 0.85;
        enemy.x = Math.sin(enemy.swayPhase) * enemy.swayAmp;
        enemy.y = enemy.baseY + Math.sin(enemy.swayPhase * 2) * 0.42;
      } else if (enemy.tier === 'scout') {
        // Agile zigzag weave + subtle vertical bob
        enemy.z += enemy.speed * perfFactor * dt;
        enemy.swayPhase += dt * 2.4;
        enemy.x = enemy.baseX + Math.sin(enemy.swayPhase) * (enemy.swayAmp * 1.45);
        enemy.y = enemy.baseY + Math.cos(enemy.swayPhase * 1.3) * 0.28;
      } else if (enemy.tier === 'interceptor') {
        // Sweeping flanking arc curving smoothly toward the central corridor
        enemy.z += enemy.speed * perfFactor * dt;
        enemy.swayPhase += dt * 1.3;
        const depthRatio = Math.max(0, Math.min(1, (enemy.z + 56) / 60));
        enemy.x = enemy.baseX * (1 - depthRatio * 0.42) + Math.sin(enemy.swayPhase) * 0.45;
      } else {
        // Heavy cruiser: steady armored glide with minimal sway
        enemy.z += enemy.speed * perfFactor * dt;
        enemy.swayPhase += dt * 0.8;
        enemy.x = enemy.baseX + Math.sin(enemy.swayPhase) * 0.14;
      }

      if (enemy.z >= COLLISION_Z) {
        sceneChanged = true;
        this.shieldIntegrity = Math.max(0, this.shieldIntegrity - enemy.damage);
        this.combo = 0;
        this.damageFlash = 1;
        this.cameraShake = 0.55;
        spaceAudio.playShieldHit();

        this.explosions.push({
          id: this.nextId('impact'),
          x: enemy.x,
          y: enemy.y,
          z: enemy.z,
          age: 0,
          duration: 0.55,
          color: '#F43F5E',
          scale: 1.4,
        });

        if (this.lockedEnemyId === enemy.id) {
          this.lockedEnemyId = null;
        }

        if (this.shieldIntegrity <= 0) {
          // Stop collision processing immediately once shields hit 0
          this.phase = 'completed';
          gameOverTriggered = true;
          for (let j = i + 1; j < this.enemies.length; j += 1) {
            survivors.push(this.enemies[j]);
          }
          break;
        }
      } else {
        survivors.push(enemy);
      }
    }
    this.enemies = survivors;
    if (sceneChanged) {
      this.sceneVersion += 1;
    }

    if (gameOverTriggered) {
      this.emit(true);
      return;
    }

    this.emit(false);
  }
}
