import type { GameSession, PlayerStatsSummary } from '@/types';

const XP_PER_LEVEL_BASE = 500;

export function getXpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, level);
  return safeLevel * XP_PER_LEVEL_BASE;
}

/** Cumulative XP required to reach the start of `level` (matches SQL calculate_level_from_xp). */
export function getCumulativeXpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return ((safeLevel - 1) * safeLevel * XP_PER_LEVEL_BASE) / 2;
}

/** Derives player level directly from cumulative XP (matches SQL calculate_level_from_xp). */
export function getLevelFromXp(totalXp: number): number {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= level * XP_PER_LEVEL_BASE) {
    remaining -= level * XP_PER_LEVEL_BASE;
    level += 1;
  }
  return level;
}

export function getLevelProgress(xp: number, level?: number): {
  currentLevelXp: number;
  requiredXp: number;
  percent: number;
  level: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const computedLevel = level && level >= 1 ? Math.floor(level) : getLevelFromXp(safeXp);
  const levelStartXp = getCumulativeXpForLevel(computedLevel);
  const requiredXp = getXpForNextLevel(computedLevel);
  const currentLevelXp = Math.max(0, Math.min(requiredXp, safeXp - levelStartXp));
  const percent =
    currentLevelXp >= requiredXp
      ? 100
      : Math.min(99, Math.round((currentLevelXp / requiredXp) * 100));
  return { currentLevelXp, requiredXp, percent, level: computedLevel };
}

export function computeStatsSummary(sessions: GameSession[]): PlayerStatsSummary {
  if (!sessions.length) {
    return {
      bestWpm: 0,
      averageWpm: 0,
      averageAccuracy: 0,
      totalGamesPlayed: 0,
      totalEnemiesDestroyed: 0,
      totalScore: 0,
      totalTimeSeconds: 0,
    };
  }

  let bestWpm = 0;
  let wpmSum = 0;
  let accuracySum = 0;
  let totalEnemiesDestroyed = 0;
  let totalScore = 0;
  let totalTimeSeconds = 0;

  for (const s of sessions) {
    if (s.wpm > bestWpm) bestWpm = s.wpm;
    wpmSum += s.wpm;
    accuracySum += Number(s.accuracy);
    totalEnemiesDestroyed += s.enemies_destroyed;
    totalScore += s.score;
    totalTimeSeconds += s.duration_seconds;
  }

  return {
    bestWpm: Math.round(bestWpm),
    averageWpm: Math.round(wpmSum / sessions.length),
    averageAccuracy: Number((accuracySum / sessions.length).toFixed(1)),
    totalGamesPlayed: sessions.length,
    totalEnemiesDestroyed,
    totalScore,
    totalTimeSeconds,
  };
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  }
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
