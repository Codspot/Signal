-- SIGNAL — Supabase schema
-- Run this in your Supabase project's SQL editor (Dashboard → SQL → New query).

-- ── Cases ───────────────────────────────────────────────────────────────────
-- Each row stores one full DetectiveCase JSON in `data` (matches src/data/caseSchema.ts).
create table if not exists public.cases (
  id            text primary key,            -- e.g. 'case_001'
  slug          text,
  data          jsonb not null,              -- the full DetectiveCase object
  is_daily      boolean not null default false,
  published     boolean not null default false,
  release_date  date,
  sort          int not null default 0,      -- display order in the library
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.cases enable row level security;

-- Anyone (anon key) can read PUBLISHED cases only.
drop policy if exists "public read published cases" on public.cases;
create policy "public read published cases"
  on public.cases for select
  using (published = true);

-- ── Player stats / progress (used in later phases) ──────────────────────────
create table if not exists public.player_stats (
  user_id     uuid primary key,
  detective   text,
  total_score int not null default 0,
  cases_solved int not null default 0,
  streak      int not null default 0,
  updated_at  timestamptz not null default now()
);
alter table public.player_stats enable row level security;
-- (policies added when auth lands)

-- ── Daily leaderboard (used in later phases) ────────────────────────────────
create table if not exists public.daily_leaderboard (
  id          bigint generated always as identity primary key,
  case_id     text not null references public.cases(id),
  detective   text not null,
  score       int not null,
  solve_ms    int,
  created_at  timestamptz not null default now()
);
alter table public.daily_leaderboard enable row level security;
drop policy if exists "public read leaderboard" on public.daily_leaderboard;
create policy "public read leaderboard" on public.daily_leaderboard for select using (true);
