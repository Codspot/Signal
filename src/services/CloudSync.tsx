import { useEffect, useRef } from 'react';
import { useCaseStore, type CaseProgress, type DeviceKey } from '../stores/caseStore';
import { useEvidenceStore } from '../stores/evidenceStore';
import { usePlayerStore } from '../stores/playerStore';
import { useAuth, type Profile } from './auth';
import { supabase } from './supabaseClient';
import { syncFlags } from './syncFlags';

/** Fetch the profile row, retrying briefly for the sign-up insert-trigger race. */
async function fetchProfile(uid: string): Promise<Profile | null> {
  if (!supabase) return null;
  for (let i = 0; i < 3; i++) {
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (data) return data as Profile;
    await new Promise((r) => setTimeout(r, 400));
  }
  return null;
}

/**
 * The bridge between local Zustand stores and Supabase. Renders nothing.
 * - On login: seeds the cloud from local on a brand-new account, otherwise
 *   hydrates local stores from the cloud (cloud is source of truth).
 * - Pushes global stats (profiles) and per-case progress (case_progress) on
 *   change, debounced. Restores a case's board + unlocks when it becomes active.
 */
export function CloudSync() {
  const { session, profile } = useAuth();
  const uid = session?.user.id ?? null;

  const didInitial = useRef(false);
  const profileTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // reset the one-shot guard whenever the account changes (login/logout/switch)
  useEffect(() => { didInitial.current = false; }, [uid]);

  // ── 1. initial sync — runs once per account, gated on the SESSION (not the
  //       profile, which can arrive late due to the insert trigger race) ──────
  useEffect(() => {
    if (!supabase || !uid || didInitial.current) return;
    let cancelled = false;
    (async () => {
      if (syncFlags.seedFromLocal) {
        // brand-new account (just signed up) → push this device's fresh state up.
        syncFlags.seedFromLocal = false;
        await pushProfile(uid);
        const prog = useCaseStore.getState().progress;
        for (const caseId of Object.keys(prog)) await pushProgress(uid, caseId);
      } else {
        // returning account → CLOUD WINS. Fetch (with retry for the trigger race)
        // and hydrate local from it.
        const prof = profile ?? (await fetchProfile(uid));
        if (prof && !cancelled) {
          usePlayerStore.getState().hydrate({
            detectiveName: prof.detective_name || usePlayerStore.getState().detectiveName,
            totalScore: prof.total_score,
            coins: prof.coins,
            casesSolved: prof.cases_solved,
            dailyStreak: prof.streak,
            achievements: prof.achievements ?? [],
            lastCheckIn: (prof.daily as any)?.lastCheckIn ?? null,
            checkInDay: (prof.daily as any)?.checkInDay ?? 0,
          });
        }
        await hydrateProgressRows(uid);
      }
      // Only open the push subscriptions AFTER hydration completes, so an in-flight
      // pull can't be clobbered by a debounced push of stale local state.
      if (!cancelled) didInitial.current = true;
    })();
    return () => { cancelled = true; };
  }, [uid, profile]);

  // ── 2. push global stats on change (debounced) ────────────────────────────
  useEffect(() => {
    if (!supabase || !uid) return;
    const unsub = usePlayerStore.subscribe(() => {
      if (!didInitial.current) return;
      if (profileTimer.current) clearTimeout(profileTimer.current);
      profileTimer.current = setTimeout(() => void pushProfile(uid), 900);
    });
    return () => { unsub(); if (profileTimer.current) clearTimeout(profileTimer.current); };
  }, [uid]);

  // ── 3. restore a case when it becomes active ──────────────────────────────
  useEffect(() => {
    if (!supabase || !uid) return;
    let prev = useCaseStore.getState().activeCaseId;
    const unsub = useCaseStore.subscribe((s) => {
      if (s.activeCaseId && s.activeCaseId !== prev) {
        prev = s.activeCaseId;
        void hydrateOneCase(uid, s.activeCaseId);
      } else {
        prev = s.activeCaseId;
      }
    });
    return () => unsub();
  }, [uid]);

  // ── 4. push active-case progress on change (debounced) ────────────────────
  useEffect(() => {
    if (!supabase || !uid) return;
    const schedule = () => {
      if (!didInitial.current) return;
      const caseId = useCaseStore.getState().activeCaseId;
      if (!caseId) return;
      if (progressTimer.current) clearTimeout(progressTimer.current);
      progressTimer.current = setTimeout(() => void pushProgress(uid, caseId), 900);
    };
    const u1 = useEvidenceStore.subscribe(schedule);
    const u2 = useCaseStore.subscribe(schedule);
    return () => { u1(); u2(); if (progressTimer.current) clearTimeout(progressTimer.current); };
  }, [uid]);

  return null;
}

async function pushProfile(uid: string) {
  if (!supabase) return;
  const p = usePlayerStore.getState();
  await supabase.from('profiles').update({
    detective_name: p.detectiveName,
    coins: p.coins,
    total_score: p.totalScore,
    cases_solved: p.casesSolved,
    streak: p.dailyStreak,
    achievements: p.achievements,
    daily: { lastCheckIn: p.lastCheckIn, checkInDay: p.checkInDay },
    updated_at: new Date().toISOString(),
  }).eq('id', uid);
}

async function pushProgress(uid: string, caseId: string) {
  if (!supabase) return;
  const ev = useEvidenceStore.getState();
  const cs = useCaseStore.getState();
  const prog = cs.progress[caseId];
  await supabase.from('case_progress').upsert({
    user_id: uid,
    case_id: caseId,
    status: prog?.status === 'solved' ? 'solved' : 'in_progress',
    collected_clue_ids: ev.collectedClueIds,
    connections: ev.connections,
    lies_caught: ev.liesCaught,
    unlocked_devices: cs.unlocked[caseId] ?? {},
    score: prog?.score ?? null,
    completed_at: prog?.completedAt ? new Date(prog.completedAt).toISOString() : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,case_id' });
}

async function hydrateProgressRows(uid: string) {
  if (!supabase) return;
  const { data } = await supabase.from('case_progress').select('*').eq('user_id', uid);
  if (!data) return;
  const progress: Record<string, CaseProgress> = {};
  const unlocked: Record<string, Partial<Record<DeviceKey, boolean>>> = {};
  for (const row of data as any[]) {
    progress[row.case_id] = {
      status: row.status === 'solved' ? 'solved' : 'in_progress',
      score: row.score ?? undefined,
      completedAt: row.completed_at ? new Date(row.completed_at).getTime() : undefined,
    };
    unlocked[row.case_id] = row.unlocked_devices ?? {};
  }
  useCaseStore.getState().hydrateProgress(progress, unlocked);
}

async function hydrateOneCase(uid: string, caseId: string) {
  if (!supabase) return;
  const { data } = await supabase.from('case_progress').select('*').eq('user_id', uid).eq('case_id', caseId).maybeSingle();
  if (!data) return;
  useEvidenceStore.getState().hydrate({
    collectedClueIds: (data as any).collected_clue_ids ?? [],
    connections: (data as any).connections ?? [],
    liesCaught: (data as any).lies_caught ?? [],
  });
  useCaseStore.getState().setUnlockedFor(caseId, (data as any).unlocked_devices ?? {});
}
