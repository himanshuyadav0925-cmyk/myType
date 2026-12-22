export type GameModeId = 'survival' | 'campaign' | 'time_attack' | 'boss_battle';

export type PreferredTheme = 'nebula_dark' | 'cyan_pulse' | 'void_minimal';

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  xp: number;
  level: number;
  created_at: string;
  updated_at: string;
}

export interface GameSession {
  id: string;
  user_id: string;
  game_mode: GameModeId;
  wpm: number;
  accuracy: number;
  score: number;
  enemies_destroyed: number;
  duration_seconds: number;
  bosses_defeated?: number;
  client_submission_id?: string | null;
  created_at: string;
}

export interface SessionSubmissionResult {
  session_id: string;
  duplicate: boolean;
  xp_earned: number;
  match_xp: number;
  achievement_xp: number;
  total_xp: number;
  previous_level: number;
  new_level: number;
  leveled_up: boolean;
  newly_unlocked_achievements: Achievement[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  achievement?: Achievement;
}

export interface UserSettings {
  id: string;
  user_id: string;
  sound_enabled: boolean;
  music_enabled: boolean;
  preferred_theme: PreferredTheme;
  updated_at: string;
}

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  level: number;
  best_wpm: number;
  avg_accuracy: number;
  total_score: number;
  total_enemies_destroyed: number;
  games_played: number;
}
