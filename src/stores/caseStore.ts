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
export interface CaseState {
  activeCaseId: string | null;
  progress: Record<string, CaseProgress>;

  getStatus: (caseId: string) => CaseStatus;
  beginInvestigation: (caseId: string) => void;
  completeCase: (caseId: string, solved: boolean, score: number) => void;
}

export const useCaseStore = create<CaseState>()(persist((set, get) => ({
  activeCaseId: null,
  progress: {},

  getStatus: (caseId) => get().progress[caseId]?.status ?? 'not_started',

  beginInvestigation: (caseId) => {
    // A new investigation starts with a clean evidence board.
    useEvidenceStore.getState().resetForCase();
    set((s) => ({
      activeCaseId: caseId,
      progress: {
        ...s.progress,
        [caseId]: { status: 'in_progress', startedAt: Date.now() },
      },
    }));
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
  // Only persist per-case progress; the active case is session state.
  partialize: (s) => ({ progress: s.progress }),
}));
