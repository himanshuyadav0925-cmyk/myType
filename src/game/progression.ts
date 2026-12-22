import type { SurvivalHudSnapshot } from './survivalStore';

export interface PersonalBestRecord {
  bestScore: number;
  bestWpm: number;
  bestWave: number;
  bestCombo: number;
  bestAccuracy: number;
  bossesDefeated: number;
}

export interface SessionBadge {
  id: string;
  label: string;
  detail: string;
}

const STORAGE_KEY = 'mytype_survival_pb_v1';

const EMPTY_PB: PersonalBestRecord = {
  bestScore: 0,
  bestWpm: 0,
  bestWave: 0,
  bestCombo: 0,
  bestAccuracy: 0,
  bossesDefeated: 0,
};

export function loadPersonalBest(): PersonalBestRecord {
  if (typeof window === 'undefined') return EMPTY_PB;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PB;
    const parsed = JSON.parse(raw) as Partial<PersonalBestRecord>;
    return {
      bestScore: Number(parsed.bestScore) || 0,
      bestWpm: Number(parsed.bestWpm) || 0,
      bestWave: Number(parsed.bestWave) || 0,
      bestCombo: Number(parsed.bestCombo) || 0,
      bestAccuracy: Number(parsed.bestAccuracy) || 0,
      bossesDefeated: Number(parsed.bossesDefeated) || 0,
    };
  } catch {
    return EMPTY_PB;
  }
}

export function updatePersonalBest(hud: SurvivalHudSnapshot): {
  record: PersonalBestRecord;
  isNewScore: boolean;
  isNewWpm: boolean;
  isNewWave: boolean;
} {
  const prev = loadPersonalBest();
  const isNewScore = hud.score > prev.bestScore;
  const isNewWpm = hud.wpm > prev.bestWpm && hud.correctKeystrokes >= 10;
  const isNewWave = hud.wave > prev.bestWave;

  const next: PersonalBestRecord = {
    bestScore: Math.max(prev.bestScore, hud.score),
    bestWpm: hud.correctKeystrokes >= 10 ? Math.max(prev.bestWpm, hud.wpm) : prev.bestWpm,
    bestWave: Math.max(prev.bestWave, hud.wave),
    bestCombo: Math.max(prev.bestCombo, hud.maxCombo),
    bestAccuracy:
      hud.correctKeystrokes >= 10 ? Math.max(prev.bestAccuracy, hud.accuracy) : prev.bestAccuracy,
    bossesDefeated: prev.bossesDefeated + hud.bossesDefeated,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  return { record: next, isNewScore, isNewWpm, isNewWave };
}

/** Real session achievements earned solely from actual gameplay metrics. */
export function evaluateSessionBadges(hud: SurvivalHudSnapshot): SessionBadge[] {
  const badges: SessionBadge[] = [];

  if (hud.enemiesDestroyed >= 1) {
    badges.push({ id: 'first_launch', label: 'First Launch', detail: 'Destroyed hostile craft' });
  }
  if (hud.wpm >= 60 && hud.correctKeystrokes >= 15) {
    badges.push({ id: 'mach_keys', label: 'Mach Keystrokes', detail: '60+ WPM achieved' });
  }
  if (hud.wpm >= 90 && hud.correctKeystrokes >= 25) {
    badges.push({ id: 'hyperdrive', label: 'Hyperdrive Typist', detail: '90+ WPM achieved' });
  }
  if (hud.accuracy >= 98 && hud.correctKeystrokes >= 20) {
    badges.push({ id: 'laser_precision', label: 'Laser Precision', detail: '98%+ accuracy' });
  }
  if (hud.maxCombo >= 25) {
    badges.push({ id: 'combo_ace', label: 'Unbroken Volley', detail: '25+ combo streak' });
  }
  if (hud.bossesDefeated >= 1) {
    badges.push({ id: 'boss_breaker', label: 'Dreadnought Breaker', detail: 'Boss vessel defeated' });
  }
  if (hud.cleanWords >= 10) {
    badges.push({ id: 'flawless_pilot', label: 'Zero-Error Flow', detail: '10+ perfect words' });
  }

  return badges;
}
