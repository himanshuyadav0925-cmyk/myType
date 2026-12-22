import type { GameModeInfo, DailyMission } from '@/types';

export const BRAND = {
  name: 'myType',
  tagline: 'TYPE FAST. AIM SMART. CONQUER SPACE.',
  headline: 'YOUR KEYBOARD. YOUR WEAPON.',
  subheadline: 'Enter the galaxy. Master your speed. Destroy your limits.',
} as const;

export const GAME_MODES: GameModeInfo[] = [
  {
    id: 'survival',
    title: 'Survival Mode',
    tagline: 'Endure endless enemy waves',
    description:
      'Waves accelerate with every sector cleared. Maintain accuracy to preserve ship shields and push deeper into hostile space.',
    difficulty: 'Adaptive',
    accent: 'blue',
    durationLabel: 'Endless',
    features: ['Scaling enemy speed', 'Shield recharge combos', 'Global survival rank'],
  },
  {
    id: 'campaign',
    title: 'Campaign Mode',
    tagline: 'Conquer curated star sectors',
    description:
      'Progress through handcrafted orbital missions introducing new enemy formations, multi-word interceptors, and tactical modifiers.',
    difficulty: 'Progressive',
    accent: 'purple',
    durationLabel: 'Story Sectors',
    features: ['Sector progression map', 'Narrative mission briefings', 'Milestone XP bonuses'],
  },
  {
    id: 'time_attack',
    title: 'Time Attack',
    tagline: 'Peak velocity under pressure',
    description:
      'Race the countdown clock in a high-density asteroid corridor. Every clean burst extends your multiplier and boosts your WPM score.',
    difficulty: 'High Intensity',
    accent: 'blue',
    durationLabel: '60s / 120s',
    features: ['Burst multiplier chain', 'Instant sector rematch', 'WPM leaderboard focus'],
  },
  {
    id: 'boss_battle',
    title: 'Boss Battles',
    tagline: 'Dismantle dreadnought cores',
    description:
      'Face colossal command vessels guarded by rapid-fire word shields. Precision chains expose the core for devastating laser salvos.',
    difficulty: 'Extreme',
    accent: 'purple',
    durationLabel: 'Phase Encounter',
    features: ['Multi-phase dreadnoughts', 'Critical accuracy strikes', 'Rare badge unlocks'],
  },
];

export const DAILY_MISSION_BLUEPRINTS: DailyMission[] = [
  {
    id: 'mission-speed-run',
    title: 'Velocity Calibration',
    description: 'Reach 60+ WPM in any combat sortie.',
    progress: 0,
    target: 1,
    xpReward: 150,
    status: 'upcoming',
  },
  {
    id: 'mission-precision',
    title: 'Zero-Waste Volley',
    description: 'Complete a sortie with 96% or higher keystroke accuracy.',
    progress: 0,
    target: 1,
    xpReward: 200,
    status: 'upcoming',
  },
  {
    id: 'mission-interceptors',
    title: 'Sector Sweep',
    description: 'Destroy 40 hostile ships across Survival or Time Attack.',
    progress: 0,
    target: 40,
    xpReward: 250,
    status: 'upcoming',
  },
];

/**
 * Sample benchmark figures displayed ONLY in the landing page preview
 * with an explicit "Preview Telemetry" disclaimer.
 */
export const LANDING_PREVIEW_METRICS = [
  { label: 'Peak Velocity', value: '124 WPM', detail: 'Target ace benchmark' },
  { label: 'Laser Accuracy', value: '98.4%', detail: 'Precision lock rating' },
  { label: 'Hostiles Cleared', value: '1,480', detail: 'Sample squadron run' },
  { label: 'Combo Streak', value: '42x', detail: 'Consecutive clean hits' },
] as const;

export const GAME_MODE_LABELS: Record<string, string> = {
  survival: 'Survival',
  campaign: 'Campaign',
  time_attack: 'Time Attack',
  boss_battle: 'Boss Battle',
};
