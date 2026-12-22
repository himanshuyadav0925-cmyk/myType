-- =============================================================================
-- myType Phase 1 — Initial PostgreSQL Schema & Row Level Security
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid() if not already enabled
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Helper trigger to keep updated_at current
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Profiles table (private fields owned by user; public view exposes subset)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 24 and username ~ '^[a-zA-Z0-9_]+$'),
  display_name text,
  avatar_url text,
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- -----------------------------------------------------------------------------
-- 3. Game Sessions table
-- -----------------------------------------------------------------------------
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_mode text not null check (game_mode in ('survival', 'campaign', 'time_attack', 'boss_battle')),
  wpm numeric(6,2) not null check (wpm >= 0),
  accuracy numeric(5,2) not null check (accuracy >= 0 and accuracy <= 100),
  score integer not null default 0 check (score >= 0),
  enemies_destroyed integer not null default 0 check (enemies_destroyed >= 0),
  duration_seconds integer not null check (duration_seconds > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_game_sessions_user_id on public.game_sessions(user_id);
create index if not exists idx_game_sessions_created_at on public.game_sessions(created_at desc);
create index if not exists idx_game_sessions_wpm on public.game_sessions(wpm desc);

alter table public.game_sessions enable row level security;

create policy "Users can read their own game sessions"
  on public.game_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own game sessions"
  on public.game_sessions for insert
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. Achievements catalog & User Achievements
-- -----------------------------------------------------------------------------
create table if not exists public.achievements (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null default 'award',
  xp_reward integer not null default 100 check (xp_reward >= 0)
);

alter table public.achievements enable row level security;

create policy "Authenticated users can view achievements catalog"
  on public.achievements for select
  to authenticated, anon
  using (true);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default timezone('utc', now()),
  unique (user_id, achievement_id)
);

create index if not exists idx_user_achievements_user_id on public.user_achievements(user_id);

alter table public.user_achievements enable row level security;

create policy "Users can view their own unlocked achievements"
  on public.user_achievements for select
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. User Settings table
-- -----------------------------------------------------------------------------
create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  sound_enabled boolean not null default true,
  music_enabled boolean not null default true,
  preferred_theme text not null default 'nebula_dark'
    check (preferred_theme in ('nebula_dark', 'cyan_pulse', 'void_minimal')),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_settings_updated_at on public.user_settings;
create trigger trg_user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

create policy "Users can read their own settings"
  on public.user_settings for select
  using (auth.uid() = user_id);

create policy "Users can insert their own settings"
  on public.user_settings for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own settings"
  on public.user_settings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 6. Public Leaderboard View (exposes only intended public statistics)
-- -----------------------------------------------------------------------------
create or replace view public.public_leaderboard
with (security_invoker = false) as
select
  p.id as user_id,
  p.username,
  p.display_name,
  p.avatar_url,
  p.level,
  coalesce(max(gs.wpm), 0) as best_wpm,
  coalesce(round(avg(gs.accuracy), 2), 0) as avg_accuracy,
  coalesce(sum(gs.score), 0)::bigint as total_score,
  coalesce(sum(gs.enemies_destroyed), 0)::bigint as total_enemies_destroyed,
  count(gs.id)::bigint as games_played
from public.profiles p
join public.game_sessions gs on gs.user_id = p.id
group by p.id, p.username, p.display_name, p.avatar_url, p.level;

grant select on public.public_leaderboard to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 7. Auto-provision profile + default settings on new Auth user signup
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  safe_username text;
begin
  raw_username := coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(new.email, '@', 1),
    'pilot'
  );

  -- Sanitize to allowed characters and ensure minimum length
  safe_username := regexp_replace(raw_username, '[^a-zA-Z0-9_]', '_', 'g');
  safe_username := left(safe_username, 19);
  if char_length(safe_username) < 3 then
    safe_username := 'pilot_' || left(replace(new.id::text, '-', ''), 6);
  end if;

  -- Append short suffix if username already exists
  if exists (select 1 from public.profiles where username = safe_username) then
    safe_username := left(safe_username, 17) || '_' || left(replace(new.id::text, '-', ''), 6);
  end if;

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    safe_username,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', safe_username),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
