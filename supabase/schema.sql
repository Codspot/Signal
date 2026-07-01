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

-- ════════════════════════════════════════════════════════════════════════════
-- ACCOUNTS + PER-USER CLOUD STATE  (run this whole block in the SQL editor)
-- ════════════════════════════════════════════════════════════════════════════

-- ── Profiles ────────────────────────────────────────────────────────────────
-- One row per auth user. Holds identity + all global player state.
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  username      text unique,
  detective_name text not null default 'DETECTIVE',
  avatar_url    text,
  coins         int  not null default 0,
  total_score   int  not null default 0,
  cases_solved  int  not null default 0,
  streak        int  not null default 0,
  rank_xp       int  not null default 0,
  achievements  jsonb not null default '[]'::jsonb,   -- unlocked achievement ids
  settings      jsonb not null default '{}'::jsonb,   -- sound/haptics etc
  daily         jsonb not null default '{}'::jsonb,   -- last check-in ladder state
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "own profile read"   on public.profiles;
drop policy if exists "own profile write"  on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile read"   on public.profiles for select using (auth.uid() = id);
create policy "own profile write"  on public.profiles for update using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);

-- Auto-create a profile row when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ── Per-case progress ───────────────────────────────────────────────────────
-- One row per (user, case). Restores EXACTLY where the player left off — incl.
-- which devices are already unlocked (so we never re-ask the passcode).
create table if not exists public.case_progress (
  user_id           uuid not null references auth.users(id) on delete cascade,
  case_id           text not null,
  status            text not null default 'in_progress',  -- in_progress | solved
  collected_clue_ids jsonb not null default '[]'::jsonb,
  connections       jsonb not null default '[]'::jsonb,
  lies_caught       jsonb not null default '[]'::jsonb,
  unlocked_devices  jsonb not null default '{}'::jsonb,    -- { "phone": true, "bank": true }
  score             int,
  completed_at      timestamptz,
  updated_at        timestamptz not null default now(),
  primary key (user_id, case_id)
);
alter table public.case_progress enable row level security;
drop policy if exists "own progress all" on public.case_progress;
create policy "own progress all" on public.case_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── player_stats RLS (now that auth exists) ─────────────────────────────────
drop policy if exists "own stats read"  on public.player_stats;
drop policy if exists "own stats write" on public.player_stats;
drop policy if exists "own stats upsert" on public.player_stats;
create policy "own stats read"  on public.player_stats for select using (auth.uid() = user_id);
create policy "own stats write" on public.player_stats for update using (auth.uid() = user_id);
create policy "own stats upsert" on public.player_stats for insert with check (auth.uid() = user_id);

-- ── Avatars storage bucket (public read, owner-write) ───────────────────────
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;
drop policy if exists "avatar public read"  on storage.objects;
drop policy if exists "avatar owner write"  on storage.objects;
drop policy if exists "avatar owner update" on storage.objects;
create policy "avatar public read"  on storage.objects for select using (bucket_id = 'avatars');
create policy "avatar owner write"  on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar owner update" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ── Realtime: stream profile + progress changes to the device ───────────────
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.case_progress;
