import { create } from 'zustand';
import type { DetectiveCase } from '../data/caseSchema';
import { BUNDLED_CASES, setCases } from '../data/cases';
import { fetchPublishedCases } from '../services/cases';

export interface CasesState {
  cases: DetectiveCase[];
  source: 'bundled' | 'backend';
  loading: boolean;
  loadFromBackend: () => Promise<void>;
}

/**
 * Holds the active case list. Defaults to the bundled cases (offline) and, if
 * Supabase is configured, replaces them with published cases from the backend.
 * Keeps the non-reactive `setCases` registry in sync for getCaseById() callers.
 */
export const useCasesStore = create<CasesState>((set) => ({
  cases: BUNDLED_CASES,
  source: 'bundled',
  loading: false,

  loadFromBackend: async () => {
    set({ loading: true });
    const remote = await fetchPublishedCases();
    if (remote && remote.length) {
      setCases(remote);
      set({ cases: remote, source: 'backend', loading: false });
    } else {
      set({ loading: false });
    }
  },
}));
