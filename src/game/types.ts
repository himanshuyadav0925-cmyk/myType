import type { GameModeId } from '@/types';

/**
 * Modular contract for the Three.js / React Three Fiber
 * typing shooter engine. Keeping these interfaces isolated ensures UI
 * routes stay decoupled from WebGL rendering state.
 */
export type EnginePhase = 'idle' | 'loading' | 'active' | 'paused' | 'completed';

export interface ActiveEnemyTarget {
  id: string;
  word: string;
  matchedPrefix: string;
  distance: number;
  laneIndex: number;
  isBoss: boolean;
}

export interface TelemetrySnapshot {
  mode: GameModeId;
  phase: EnginePhase;
  wpm: number;
  accuracy: number;
  score: number;
  enemiesDestroyed: number;
  comboMultiplier: number;
  shieldIntegrity: number;
  elapsedSeconds: number;
}

export interface GameEngineAdapter {
  mount: (container: HTMLElement, mode: GameModeId) => Promise<void>;
  start: () => void;
  pause: () => void;
  resume: () => void;
  destroy: () => void;
  subscribe: (listener: (snapshot: TelemetrySnapshot) => void) => () => void;
}
