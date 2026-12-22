-- =============================================================================
-- myType P0 — Server-Side Progression, Atomic Session Submission & Security
-- =============================================================================
-- Adds:
--   1. Non-breaking columns on public.game_sessions (bosses_defeated,
--      client_submission_id for mandatory idempotency) and NOT VALID sanity
--      check constraints that preserve any legacy rows.
--   2. BEFORE INSERT OR UPDATE trigger blocking direct client modification of
--      public.profiles.xp and public.profiles.level while allowing privileged
--      SECURITY DEFINER RPC / service_role / SQL Editor maintenance updates.
--   3. Removes direct client INSERT policy on public.game_sessions so all new
--      submissions must pass through public.submit_game_session(...).
--   4. Atomic SECURITY DEFINER RPC (with empty search_path and fully qualified
--      references) that requires a valid non-nil client_submission_id,
--      validates bounds, prevents duplicate/concurrent reward processing,
--      calculates XP & level server-side, and unlocks qualifying achievements.
--
-- IMPORTANT SECURITY / ANTI-CHEAT LIMITATION:
--   This migration is NOT complete anti-cheat protection. Because myType
--   currently runs its combat simulation in the browser, telemetry values
--   (score, WPM, accuracy, duration, enemies destroyed, bosses defeated) are
--   still client-reported. Bounds checks, advisory locks, and idempotency keys
--   block direct XP/level tampering, impossible values, race conditions, and
--   duplicate replay submissions — they CANNOT stop an authenticated attacker
--   from repeatedly submitting fabricated *plausible* sessions (e.g. valid WPM
--   and kill counts over a fabricated duration). Stronger anti-cheat requires
--   a future server-issued match nonce (start_game_session), minimum wall-clock
--   elapsed verification, rate limiting, and/or keystroke-stream validation.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Non-breaking schema additions on public.game_sessions
-- -----------------------------------------------------------------------------
alter table public.game_sessions
  add column if not exists bosses_defeated integer not null default 0;

alter table public.game_sessions
  add column if not exists client_submission_id uuid;

create unique index if not exists idx_game_sessions_client_submission_id
  on public.game_sessions(client_submission_id)
  where client_submission_id is not null;

-- Add sane upper-bound constraints (NOT VALID preserves legacy rows untouched
-- while enforcing bounds on every new row).
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'chk_game_sessions_wpm_max'
      and conrelid = 'public.game_sessions'::regclass
  ) then
    alter table public.game_sessions
      add constraint chk_game_sessions_wpm_max
      check (wpm >= 0 and wpm <= 260) not valid;
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'chk_game_sessions_duration_max'
      and conrelid = 'public.game_sessions'::regclass
  ) then
    alter table public.game_sessions
      add constraint chk_game_sessions_duration_max
      check (duration_seconds > 0 and duration_seconds <= 14400) not valid;
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'chk_game_sessions_score_max'
      and conrelid = 'public.game_sessions'::regclass
  ) then
    alter table public.game_sessions
      add constraint chk_game_sessions_score_max
      check (score >= 0 and score <= 5000000) not valid;
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'chk_game_sessions_enemies_max'
      and conrelid = 'public.game_sessions'::regclass
  ) then
    alter table public.game_sessions
      add constraint chk_game_sessions_enemies_max
      check (enemies_destroyed >= 0 and enemies_destroyed <= 5000) not valid;
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conname = 'chk_game_sessions_bosses_range'
      and conrelid = 'public.game_sessions'::regclass
  ) then
    alter table public.game_sessions
      add constraint chk_game_sessions_bosses_range
      check (bosses_defeated >= 0 and bosses_defeated <= 100) not valid;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 2. Block direct client modification of profiles.xp and profiles.level
--    When invoked by an authenticated/anon PostgREST request, current_user is
--    'authenticated' / 'anon', so any attempt to change xp/level raises.
--    When invoked by public.submit_game_session(...) (SECURITY DEFINER owned
--    by migration owner postgres/supabase_admin), current_user is the owner,
--    so the update is permitted atomically.
-- -----------------------------------------------------------------------------
create or replace function public.protect_profile_progression()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_is_privileged boolean := (
    current_user in ('postgres', 'supabase_admin')
    or coalesce(auth.role(), '') = 'service_role'
  );
begin
  if not v_is_privileged then
    if tg_op = 'INSERT' then
      if coalesce(new.xp, 0) <> 0 or coalesce(new.level, 1) <> 1 then
        raise exception 'Direct initialization of xp or level is not permitted.'
          using errcode = '42501';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.xp is distinct from old.xp or new.level is distinct from old.level then
        raise exception 'Direct modification of xp or level is not permitted.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_progression on public.profiles;
create trigger trg_protect_profile_progression
  before insert or update on public.profiles
  for each row execute function public.protect_profile_progression();

-- -----------------------------------------------------------------------------
-- 3. Force all new game sessions through the validated RPC (keep SELECT intact)
-- -----------------------------------------------------------------------------
drop policy if exists "Users can insert their own game sessions" on public.game_sessions;

-- -----------------------------------------------------------------------------
-- 4. Pure helper: calculate level from cumulative XP
--    Matches frontend formula in src/utils/stats.ts:
--    Level L -> L+1 requires L * 500 XP
--    (L1: 0..499, L2: 500..1499, L3: 1500..2999, L4: 3000..4999, ...)
-- -----------------------------------------------------------------------------
create or replace function public.calculate_level_from_xp(p_total_xp integer)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_level integer := 1;
  v_remaining integer := greatest(0, coalesce(p_total_xp, 0));
begin
  while v_remaining >= (v_level * 500) loop
    v_remaining := v_remaining - (v_level * 500);
    v_level := v_level + 1;
  end loop;
  return v_level;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Atomic Server-Side Game Session Submission & Reward RPC
--    Hardened with empty search_path, mandatory non-nil client_submission_id,
--    and explicit schema qualification for all objects and functions.
-- -----------------------------------------------------------------------------
create or replace function public.submit_game_session(
  p_game_mode text,
  p_wpm numeric,
  p_accuracy numeric,
  p_score integer,
  p_enemies_destroyed integer,
  p_duration_seconds integer,
  p_bosses_defeated integer,
  p_client_submission_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing_session public.game_sessions%rowtype;
  v_profile public.profiles%rowtype;
  v_session_id uuid;
  v_wpm numeric(6,2);
  v_accuracy numeric(5,2);
  v_score integer;
  v_enemies integer;
  v_duration integer;
  v_bosses integer;
  v_max_enemies integer;
  v_max_score integer;
  v_max_bosses integer;
  v_total_career_enemies bigint;
  v_match_xp integer := 0;
  v_achievement_xp integer := 0;
  v_total_xp_earned integer := 0;
  v_new_xp integer;
  v_new_level integer;
  v_ach record;
  v_qualifies boolean;
  v_unlocked jsonb := '[]'::jsonb;
begin
  -- 1. Must be authenticated; NEVER accept user_id from client arguments
  if v_user_id is null then
    raise exception 'Authentication required to submit a game session.'
      using errcode = '42501';
  end if;

  -- 2. Mandatory non-nil idempotency submission ID (prevents bypassing duplicate protection)
  if p_client_submission_id is null
     or p_client_submission_id = '00000000-0000-0000-0000-000000000000'::uuid then
    raise exception 'A valid non-null client_submission_id UUID is required.'
      using errcode = '22023';
  end if;

  -- Serialize concurrent submissions per user so XP, level, and achievements stay atomic
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user_id::text, 0));

  -- 3. Validate required fields and numeric bounds
  if p_game_mode is null or p_game_mode not in ('survival', 'campaign', 'time_attack', 'boss_battle') then
    raise exception 'Invalid game mode.' using errcode = '22023';
  end if;

  if p_wpm is null or p_accuracy is null or p_score is null
     or p_enemies_destroyed is null or p_duration_seconds is null then
    raise exception 'Missing required match telemetry fields.' using errcode = '22023';
  end if;

  v_wpm := pg_catalog.round(p_wpm::numeric, 2);
  v_accuracy := pg_catalog.round(p_accuracy::numeric, 2);
  v_score := p_score;
  v_enemies := p_enemies_destroyed;
  v_duration := p_duration_seconds;
  v_bosses := coalesce(p_bosses_defeated, 0);

  if v_duration <= 0 or v_duration > 14400 then
    raise exception 'Duration must be between 1 and 14400 seconds.' using errcode = '22023';
  end if;

  if v_wpm < 0 or v_wpm > 260 then
    raise exception 'WPM value is outside the valid range (0-260).' using errcode = '22023';
  end if;

  if v_accuracy < 0 or v_accuracy > 100 then
    raise exception 'Accuracy must be between 0 and 100.' using errcode = '22023';
  end if;

  if v_enemies < 0 or v_enemies > 5000 then
    raise exception 'Enemies destroyed value is outside the valid range.' using errcode = '22023';
  end if;

  if v_bosses < 0 or v_bosses > 100 then
    raise exception 'Bosses defeated value is outside the valid range.' using errcode = '22023';
  end if;

  if v_score < 0 or v_score > 5000000 then
    raise exception 'Score value is outside the valid range.' using errcode = '22023';
  end if;

  -- Plausibility checks against duration and eliminations (not complete anti-cheat)
  v_max_enemies := pg_catalog.ceil(v_duration * 2.5)::integer + 2;
  if v_enemies > v_max_enemies then
    raise exception 'Elimination count exceeds plausible rate for match duration.' using errcode = '22023';
  end if;

  if p_game_mode = 'survival' then
    -- Wave 3 boss spawns at 14 kills (kill #15 is first boss); Wave 6 at 35 (kill #36), etc.
    v_max_bosses := pg_catalog.floor((v_enemies + 6)::numeric / 21)::integer;
  else
    v_max_bosses := least(20, greatest(1, pg_catalog.floor(v_duration::numeric / 10)::integer));
  end if;

  if v_bosses > v_max_bosses then
    raise exception 'Boss count exceeds plausible maximum for this match.' using errcode = '22023';
  end if;

  -- Max realistic points per elimination at 4x multiplier + buffer for partial boss armor breaches
  v_max_score := greatest(3000, v_enemies * 5500 + v_bosses * 8000 + 12000);
  if v_score > v_max_score then
    raise exception 'Score exceeds plausible maximum for eliminations achieved.' using errcode = '22023';
  end if;

  -- 4. Lock user's profile row
  select * into v_profile
  from public.profiles
  where id = v_user_id
  for update;

  if not found then
    raise exception 'Pilot profile not found.' using errcode = 'P0002';
  end if;

  -- 5. Idempotency check: return cleanly if this exact match submission was already recorded
  select * into v_existing_session
  from public.game_sessions
  where client_submission_id = p_client_submission_id;

  if found then
    if v_existing_session.user_id <> v_user_id then
      raise exception 'Submission ID conflict.' using errcode = '42501';
    end if;

    return pg_catalog.jsonb_build_object(
      'session_id', v_existing_session.id,
      'duplicate', true,
      'xp_earned', 0,
      'match_xp', 0,
      'achievement_xp', 0,
      'total_xp', v_profile.xp,
      'previous_level', v_profile.level,
      'new_level', v_profile.level,
      'leveled_up', false,
      'newly_unlocked_achievements', '[]'::jsonb
    );
  end if;

  -- 6. Insert verified game session (catch rare concurrent cross-user UUID collision)
  begin
    insert into public.game_sessions (
      user_id,
      game_mode,
      wpm,
      accuracy,
      score,
      enemies_destroyed,
      duration_seconds,
      bosses_defeated,
      client_submission_id
    )
    values (
      v_user_id,
      p_game_mode,
      v_wpm,
      v_accuracy,
      v_score,
      v_enemies,
      v_duration,
      v_bosses,
      p_client_submission_id
    )
    returning id into v_session_id;
  exception
    when unique_violation then
      raise exception 'Submission ID conflict.' using errcode = '42501';
  end;

  -- 7. Compute career eliminations (including this session)
  select coalesce(pg_catalog.sum(enemies_destroyed), 0)::bigint
  into v_total_career_enemies
  from public.game_sessions
  where user_id = v_user_id;

  -- 8. Compute server-side match XP (never trusts client XP)
  v_match_xp :=
    case when v_duration >= 5 then 20 else 0 end
    + least(2400, v_enemies * 8)
    + least(400, pg_catalog.floor(v_score::numeric / 100)::integer)
    + case when v_enemies >= 5 and v_accuracy >= 95 then 25 else 0 end
    + case when v_enemies >= 5 and v_accuracy >= 98 then 15 else 0 end
    + least(600, v_bosses * 120);

  -- 9. Automatically evaluate and unlock qualifying achievements atomically
  --    Achievement IDs match supabase/migrations/002_seed_achievements.sql verbatim:
  --      first_sortie, speed_60, speed_90, accuracy_98, hunter_100, boss_slayer
  for v_ach in
    select a.id, a.name, a.description, a.icon, a.xp_reward
    from public.achievements a
    where not exists (
      select 1
      from public.user_achievements ua
      where ua.user_id = v_user_id and ua.achievement_id = a.id
    )
    order by a.xp_reward asc, a.id asc
  loop
    v_qualifies := case v_ach.id
      when 'first_sortie' then (v_duration >= 5 or v_enemies >= 1)
      when 'speed_60' then (v_wpm >= 60 and v_duration >= 5 and v_enemies >= 1)
      when 'speed_90' then (v_wpm >= 90 and v_duration >= 5 and v_enemies >= 2)
      when 'accuracy_98' then (v_accuracy >= 98 and v_duration >= 5 and v_enemies >= 1)
      when 'hunter_100' then (v_total_career_enemies >= 100)
      when 'boss_slayer' then (v_bosses >= 1 or (p_game_mode = 'boss_battle' and v_enemies >= 1))
      else false
    end;

    if v_qualifies then
      insert into public.user_achievements (user_id, achievement_id)
      values (v_user_id, v_ach.id)
      on conflict (user_id, achievement_id) do nothing;

      if found then
        v_achievement_xp := v_achievement_xp + greatest(0, v_ach.xp_reward);
        v_unlocked := v_unlocked || pg_catalog.jsonb_build_object(
          'id', v_ach.id,
          'name', v_ach.name,
          'description', v_ach.description,
          'icon', v_ach.icon,
          'xp_reward', v_ach.xp_reward
        );
      end if;
    end if;
  end loop;

  -- 10. Update profile XP & recalculated level (permitted because current_user is RPC owner)
  v_total_xp_earned := v_match_xp + v_achievement_xp;
  v_new_xp := v_profile.xp + v_total_xp_earned;
  v_new_level := public.calculate_level_from_xp(v_new_xp);

  update public.profiles
  set xp = v_new_xp,
      level = v_new_level,
      updated_at = pg_catalog.timezone('utc', pg_catalog.now())
  where id = v_user_id;

  return pg_catalog.jsonb_build_object(
    'session_id', v_session_id,
    'duplicate', false,
    'xp_earned', v_total_xp_earned,
    'match_xp', v_match_xp,
    'achievement_xp', v_achievement_xp,
    'total_xp', v_new_xp,
    'previous_level', v_profile.level,
    'new_level', v_new_level,
    'leveled_up', (v_new_level > v_profile.level),
    'newly_unlocked_achievements', v_unlocked
  );
end;
$$;

-- Restrict RPC execution strictly to authenticated users
revoke all on function public.submit_game_session(text, numeric, numeric, integer, integer, integer, integer, uuid) from public, anon;
grant execute on function public.submit_game_session(text, numeric, numeric, integer, integer, integer, integer, uuid) to authenticated;

revoke all on function public.protect_profile_progression() from public, anon, authenticated;
grant execute on function public.calculate_level_from_xp(integer) to anon, authenticated;
