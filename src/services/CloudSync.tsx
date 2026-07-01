import { useEffect, useRef } from 'react';
import { useCaseStore, type CaseProgress, type DeviceKey } from '../stores/caseStore';
import { useEvidenceStore } from '../stores/evidenceStore';
import { usePlayerStore } from '../stores/playerStore';
import { useAuth } from './auth';
import { supabase } from './supabaseClient';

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

  // ── 1. initial sync when the profile arrives ──────────────────────────────
  useEffect(() => {
    if (!supabase || !uid || !profile || didInitial.current) return;
    didInitial.current = true;

    const p = usePlayerStore.getState();
    const fresh = profile.total_score === 0 && profile.cases_solved === 0 && profile.coins === 0 && !profile.detective_name?.replace('DETECTIVE', '').trim();

    if (fresh) {
      // brand-new cloud account → seed it from whatever is on this device
      void pushProfile(uid);
    } else {
      // cloud wins
      usePlayerStore.getState().hydrate({
        detectiveName: profile.detective_name || p.detectiveName,
        totalScore: profile.total_score,
        coins: profile.coins,
        casesSolved: profile.cases_solved,
        dailyStreak: profile.streak,
        achievements: profile.achievements ?? [],
        lastCheckIn: (profile.daily as any)?.lastCheckIn ?? null,
        checkInDay: (profile.daily as any)?.checkInDay ?? 0,
      });
    }

    // pull all case progress rows → hydrate progress + unlock maps
    void hydrateProgressRows(uid);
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
