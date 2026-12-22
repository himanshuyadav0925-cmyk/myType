import type {
  Achievement,
  GameModeId,
  GameSession,
  LeaderboardEntry,
  PreferredTheme,
  Profile,
  SessionSubmissionResult,
  UserAchievement,
  UserSettings,
} from '@/types';
import { supabase, SUPABASE_NOT_CONFIGURED_MESSAGE } from './client';

export interface ServiceResponse<T> {
  data: T | null;
  error: string | null;
}

export async function fetchProfile(userId: string): Promise<ServiceResponse<Profile>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  return { data: data as Profile | null, error: null };
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<Profile, 'username' | 'display_name' | 'avatar_url'>>
): Promise<ServiceResponse<Profile>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) return { data: null, error: error.message };
  return { data: data as Profile, error: null };
}

export async function fetchGameSessions(
  userId: string,
  limit = 20
): Promise<ServiceResponse<GameSession[]>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return { data: null, error: error.message };
  return { data: (data ?? []) as GameSession[], error: null };
}

/**
 * Fetches paginated minimal telemetry across all user sessions (no migration needed)
 * so Dashboard & Statistics KPIs reflect accurate lifetime totals rather than the latest 10/50 rows.
 */
export async function fetchAllGameSessionsForStats(
  userId: string
): Promise<ServiceResponse<GameSession[]>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const pageSize = 500;
  const maxRows = 10000;
  const allRows: GameSession[] = [];

  for (let offset = 0; offset < maxRows; offset += pageSize) {
    const { data, error } = await supabase
      .from('game_sessions')
      .select('id, user_id, game_mode, wpm, accuracy, score, enemies_destroyed, duration_seconds, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) return { data: null, error: error.message };
    const batch = (data ?? []) as GameSession[];
    allRows.push(...batch);
    if (batch.length < pageSize) break;
  }

  return { data: allRows, error: null };
}

export interface NewGameSessionInput {
  user_id: string;
  game_mode: GameSession['game_mode'];
  wpm: number;
  accuracy: number;
  score: number;
  enemies_destroyed: number;
  duration_seconds: number;
}

export interface SubmitGameSessionInput {
  game_mode: GameModeId;
  wpm: number;
  accuracy: number;
  score: number;
  enemies_destroyed: number;
  duration_seconds: number;
  bosses_defeated: number;
  client_submission_id: string;
}

/**
 * Submits match telemetry to the atomic server-side `submit_game_session` RPC.
 * The server derives user identity from `auth.uid()`, validates all metrics,
 * prevents duplicate reward processing, updates XP/level, and unlocks achievements.
 */
export async function submitGameSession(
  input: SubmitGameSessionInput
): Promise<ServiceResponse<SessionSubmissionResult>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase.rpc('submit_game_session', {
    p_game_mode: input.game_mode,
    p_wpm: input.wpm,
    p_accuracy: input.accuracy,
    p_score: Math.round(input.score),
    p_enemies_destroyed: Math.round(input.enemies_destroyed),
    p_duration_seconds: Math.max(1, Math.round(input.duration_seconds)),
    p_bosses_defeated: Math.max(0, Math.round(input.bosses_defeated)),
    p_client_submission_id: input.client_submission_id,
  });

  if (error) {
    if (error.code === 'PGRST202' || error.message.includes('submit_game_session')) {
      return {
        data: null,
        error:
          'Server progression RPC not deployed yet. Execute supabase/migrations/003_progression_and_security.sql in your Supabase SQL Editor.',
      };
    }
    return { data: null, error: error.message };
  }

  return { data: data as SessionSubmissionResult, error: null };
}

/** @deprecated Use `submitGameSession` RPC (direct client INSERT is blocked by migration 003). */
export async function recordGameSession(
  input: NewGameSessionInput
): Promise<ServiceResponse<GameSession>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('game_sessions')
    .insert({
      user_id: input.user_id,
      game_mode: input.game_mode,
      wpm: input.wpm,
      accuracy: input.accuracy,
      score: input.score,
      enemies_destroyed: input.enemies_destroyed,
      duration_seconds: Math.max(1, Math.round(input.duration_seconds)),
    })
    .select('*')
    .single();

  if (error) return { data: null, error: error.message };
  return { data: data as GameSession, error: null };
}

export async function fetchUserSettings(userId: string): Promise<ServiceResponse<UserSettings>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  return { data: data as UserSettings | null, error: null };
}

export async function upsertUserSettings(
  userId: string,
  updates: {
    sound_enabled: boolean;
    music_enabled: boolean;
    preferred_theme: PreferredTheme;
  }
): Promise<ServiceResponse<UserSettings>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('user_settings')
    .upsert(
      {
        user_id: userId,
        ...updates,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error) return { data: null, error: error.message };
  return { data: data as UserSettings, error: null };
}

export async function fetchAchievementsCatalog(): Promise<ServiceResponse<Achievement[]>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .order('xp_reward', { ascending: true });

  if (error) return { data: null, error: error.message };
  return { data: (data ?? []) as Achievement[], error: null };
}

export async function fetchUserAchievements(
  userId: string
): Promise<ServiceResponse<UserAchievement[]>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('user_achievements')
    .select('id, user_id, achievement_id, unlocked_at, achievement:achievements(*)')
    .eq('user_id', userId)
    .order('unlocked_at', { ascending: false });

  if (error) return { data: null, error: error.message };
  return { data: (data ?? []) as unknown as UserAchievement[], error: null };
}

export async function fetchPublicLeaderboard(
  limit = 25
): Promise<ServiceResponse<LeaderboardEntry[]>> {
  if (!supabase) return { data: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { data, error } = await supabase
    .from('public_leaderboard')
    .select('*')
    .order('best_wpm', { ascending: false })
    .limit(limit);

  if (error) return { data: null, error: error.message };
  return { data: (data ?? []) as LeaderboardEntry[], error: null };
}
