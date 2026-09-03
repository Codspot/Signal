import { useEffect, useRef } from 'react';
import { useCaseStore, type CaseProgress, type DeviceKey } from '../stores/caseStore';
import { useEvidenceStore } from '../stores/evidenceStore';
import { usePlayerStore } from '../stores/playerStore';
import { api, hasSession, isApiConfigured } from './api';
import { useAuth, type Profile } from './auth';
import { syncFlags } from './syncFlags';

/** Progress row as the backend serialises it (snake_case, like the old table). */
interface ProgressRow {
  case_id: string;
  status: string;
  collected_clue_ids: string[];
  connections: unknown[];
  lies_caught: unknown[];
  unlocked_devices: Record<string, boolean>;
  score: number | null;
  completed_at: string | null;
}

/** The account's profile. No insert-race here — signup creates it atomically. */
async function fetchProfile(): Promise<Profile | null> {
  try {
    return await api.get<Profile>('/profile');
  } catch {
    return null;
  }
}

const online = () => isApiConfigured() && hasSession();

/**
 * The bridge between local Zustand stores and the backend. Renders nothing.
 * - On login: seeds the cloud from local on a brand-new account, otherwise
 *   hydrates local stores from the cloud (cloud is source of truth).
 * - Pushes global stats (/profile) and per-case progress (/progress/:caseId)
 *   on change, debounced. Restores a case's board + unlocks when it becomes
 *   active.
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
    if (!online() || !uid || didInitial.current) return;
    let cancelled = false;
    (async () => {
      if (syncFlags.seedFromLocal) {
        // brand-new account (just signed up) → push this device's fresh state up.
        syncFlags.seedFromLocal = false;
        await pushProfile();
        const prog = useCaseStore.getState().progress;
        for (const caseId of Object.keys(prog)) await pushProgress(caseId);
      } else {
        // returning account → CLOUD WINS. Fetch (with retry for the trigger race)
        // and hydrate local from it.
        const prof = profile ?? (await fetchProfile());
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
        await hydrateProgressRows();
      }
      // Only open the push subscriptions AFTER hydration completes, so an in-flight
      // pull can't be clobbered by a debounced push of stale local state.
      if (!cancelled) didInitial.current = true;
    })();
    return () => { cancelled = true; };
  }, [uid, profile]);

  // ── 2. push global stats on change (debounced) ────────────────────────────
  useEffect(() => {
    if (!online() || !uid) return;
    const unsub = usePlayerStore.subscribe(() => {
      if (!didInitial.current) return;
      if (profileTimer.current) clearTimeout(profileTimer.current);
      profileTimer.current = setTimeout(() => void pushProfile(), 900);
    });
    return () => { unsub(); if (profileTimer.current) clearTimeout(profileTimer.current); };
  }, [uid]);

  // ── 3. restore a case when it becomes active ──────────────────────────────
  useEffect(() => {
    if (!online() || !uid) return;
    let prev = useCaseStore.getState().activeCaseId;
    const unsub = useCaseStore.subscribe((s) => {
      if (s.activeCaseId && s.activeCaseId !== prev) {
        prev = s.activeCaseId;
        void hydrateOneCase(s.activeCaseId);
      } else {
        prev = s.activeCaseId;
      }
    });
    return () => unsub();
  }, [uid]);

  // ── 4. push active-case progress on change (debounced) ────────────────────
  useEffect(() => {
    if (!online() || !uid) return;
    const schedule = () => {
      if (!didInitial.current) return;
      const caseId = useCaseStore.getState().activeCaseId;
      if (!caseId) return;
      if (progressTimer.current) clearTimeout(progressTimer.current);
      progressTimer.current = setTimeout(() => void pushProgress(caseId), 900);
    };
    const u1 = useEvidenceStore.subscribe(schedule);
    const u2 = useCaseStore.subscribe(schedule);
    return () => { u1(); u2(); if (progressTimer.current) clearTimeout(progressTimer.current); };
  }, [uid]);

  return null;
}

async function pushProfile() {
  const p = usePlayerStore.getState();
  await api
    .patch('/profile', {
      detective_name: p.detectiveName,
      coins: p.coins,
      total_score: p.totalScore,
      cases_solved: p.casesSolved,
      streak: p.dailyStreak,
      achievements: p.achievements,
      daily: { lastCheckIn: p.lastCheckIn, checkInDay: p.checkInDay },
    })
    // A dropped sync is not worth interrupting play — the next change retries.
    .catch(() => undefined);
}

async function pushProgress(caseId: string) {
  const ev = useEvidenceStore.getState();
  const cs = useCaseStore.getState();
  const prog = cs.progress[caseId];
  await api
    .put(`/progress/${encodeURIComponent(caseId)}`, {
      status: prog?.status === 'solved' ? 'solved' : 'in_progress',
      collected_clue_ids: ev.collectedClueIds,
      connections: ev.connections,
      lies_caught: ev.liesCaught,
      unlocked_devices: cs.unlocked[caseId] ?? {},
      score: prog?.score ?? null,
      completed_at: prog?.completedAt ? new Date(prog.completedAt).toISOString() : null,
    })
    .catch(() => undefined);
}

async function hydrateProgressRows() {
  const data = await api.get<ProgressRow[]>('/progress').catch(() => null);
  if (!data) return;
  const progress: Record<string, CaseProgress> = {};
  const unlocked: Record<string, Partial<Record<DeviceKey, boolean>>> = {};
  for (const row of data) {
    progress[row.case_id] = {
      status: row.status === 'solved' ? 'solved' : 'in_progress',
      score: row.score ?? undefined,
      completedAt: row.completed_at ? new Date(row.completed_at).getTime() : undefined,
    };
    unlocked[row.case_id] = row.unlocked_devices ?? {};
  }
  useCaseStore.getState().hydrateProgress(progress, unlocked);
}

async function hydrateOneCase(caseId: string) {
  const data = await api
    .get<ProgressRow | null>(`/progress/${encodeURIComponent(caseId)}`)
    .catch(() => null);
  if (!data) return;
  useEvidenceStore.getState().hydrate({
    collectedClueIds: data.collected_clue_ids ?? [],
    connections: data.connections as any,
    liesCaught: data.lies_caught as any,
  });
  useCaseStore.getState().setUnlockedFor(caseId, (data.unlocked_devices ?? {}) as any);
}
