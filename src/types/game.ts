import type { GameModeId } from './database';

export interface GameModeInfo {
  id: GameModeId;
  title: string;
  tagline: string;
  description: string;
  difficulty: 'Adaptive' | 'Progressive' | 'High Intensity' | 'Extreme';
  accent: 'purple' | 'blue';
  durationLabel: string;
  features: string[];
}

export interface PlayerStatsSummary {
  bestWpm: number;
  averageWpm: number;
  averageAccuracy: number;
  totalGamesPlayed: number;
  totalEnemiesDestroyed: number;
  totalScore: number;
  totalTimeSeconds: number;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  xpReward: number;
  status: 'upcoming' | 'ready';
}
