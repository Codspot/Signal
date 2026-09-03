import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useEvidenceStore } from './evidenceStore';
import { zustandStorage } from './persist';

export type CaseStatus = 'not_started' | 'in_progress' | 'solved' | 'failed';

export interface CaseProgress {
  status: CaseStatus;
  startedAt?: number;
  completedAt?: number;
  score?: number;
}

/**
 * Tracks which case is active and per-case progress. Resets the evidence
 * board whenever a fresh investigation begins.
 */
// 'vault' is a phone app, not a Devices entry, but it unlocks and persists the
// same way — the player should never have to re-crack a door they already opened.
export type DeviceKey = 'phone' | 'bank' | 'locker' | 'vault';

export interface CaseState {
  activeCaseId: string | null;
  progress: Record<string, CaseProgress>;
  /** which locked devices the player has already opened, per case (so we never
   *  re-ask the passcode/PIN once cracked) */
  unlocked: Record<string, Partial<Record<DeviceKey, boolean>>>;

  getStatus: (caseId: string) => CaseStatus;
  beginInvestigation: (caseId: string) => void;
  completeCase: (caseId: string, solved: boolean, score: number) => void;
  isUnlocked: (caseId: string, device: DeviceKey) => boolean;
  unlockDevice: (caseId: string, device: DeviceKey) => void;
  /** cloud hydration */
  setUnlockedFor: (caseId: string, devices: Partial<Record<DeviceKey, boolean>>) => void;
  hydrateProgress: (progress: Record<string, CaseProgress>, unlocked: Record<string, Partial<Record<DeviceKey, boolean>>>) => void;
  /** wipe all case progress + unlocks + the board (used on new account) */
  resetAll: () => void;
}

export const useCaseStore = create<CaseState>()(persist((set, get) => ({
  activeCaseId: null,
  progress: {},
  unlocked: {},

  getStatus: (caseId) => get().progress[caseId]?.status ?? 'not_started',

  isUnlocked: (caseId, device) => !!get().unlocked[caseId]?.[device],

  unlockDevice: (caseId, device) =>
    set((s) =>
      s.unlocked[caseId]?.[device]
        ? s
        : { unlocked: { ...s.unlocked, [caseId]: { ...s.unlocked[caseId], [device]: true } } },
    ),

  setUnlockedFor: (caseId, devices) =>
    set((s) => ({ unlocked: { ...s.unlocked, [caseId]: { ...s.unlocked[caseId], ...devices } } })),

  hydrateProgress: (progress, unlocked) => set({ progress, unlocked }),

  resetAll: () => {
    useEvidenceStore.getState().resetForCase();
    set({ activeCaseId: null, progress: {}, unlocked: {} });
  },

  beginInvestigation: (caseId) => {
    // Clear the board for the incoming case (CloudSync re-hydrates a resumed
    // case's clues right after). NEVER downgrade an already-solved case back to
    // in_progress — that would wipe its score and get pushed to the cloud.
    useEvidenceStore.getState().resetForCase();
    set((s) => {
      const existing = s.progress[caseId];
      let next;
      if (existing?.status === 'solved') {
        next = existing;
      } else {
        // When restarting an investigation, preserve startedAt and other
        // relevant fields but explicitly clear completion-only fields
        // (completedAt, score) so stale values from a previous attempt
        // aren't carried into the new in-progress state.
        next = {
          ...existing,
          status: 'in_progress' as CaseStatus,
          startedAt: existing?.startedAt ?? Date.now(),
          completedAt: undefined,
          score: undefined,
        };
      }
      return { activeCaseId: caseId, progress: { ...s.progress, [caseId]: next } };
    });
  },

  completeCase: (caseId, solved, score) =>
    set((s) => ({
      progress: {
        ...s.progress,
        [caseId]: {
          ...s.progress[caseId],
          status: solved ? 'solved' : 'failed',
          completedAt: Date.now(),
          score,
        },
      },
    })),
}), {
  name: 'signal-cases',
  storage: zustandStorage,
  version: 1,
  migrate: (state) => state as CaseState,
  // Only persist per-case progress + unlocks; the active case is session state.
  partialize: (s) => ({ progress: s.progress, unlocked: s.unlocked }),
}));
