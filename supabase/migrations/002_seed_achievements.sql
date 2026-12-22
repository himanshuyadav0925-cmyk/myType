-- =============================================================================
-- myType Phase 1 — Starter Achievements Catalog
-- =============================================================================

insert into public.achievements (id, name, description, icon, xp_reward)
values
  ('first_sortie', 'First Launch', 'Complete your very first combat sortie in any mode.', 'rocket', 100),
  ('speed_60', 'Mach Keystrokes', 'Reach 60 WPM in a verified game session.', 'zap', 150),
  ('speed_90', 'Hyperdrive Typist', 'Reach 90 WPM in a verified game session.',
   'gauge', 250),
  ('accuracy_98', 'Laser Precision', 'Finish a match with 98% or higher typing accuracy.', 'target', 200),
  ('hunter_100', 'Interceptor Ace', 'Destroy 100 total enemy ships across your career.', 'crosshair', 300),
  ('boss_slayer', 'Dreadnought Breaker', 'Defeat your first Boss Battle command vessel.', 'trophy', 500)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  xp_reward = excluded.xp_reward;
