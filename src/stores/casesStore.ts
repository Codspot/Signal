import { create } from 'zustand';
import type { DetectiveCase } from '../data/caseSchema';
import { BUNDLED_CASES, setCases } from '../data/cases';
import { fetchPublishedCases } from '../services/cases';

export interface CasesState {
  cases: DetectiveCase[];
  source: 'bundled' | 'backend';
  loading: boolean;
  /** true once a backend load has been attempted (so we can distinguish
   *  "still loading" from "loaded, offline, showing saved cases") */
  attempted: boolean;
  loadFromBackend: () => Promise<void>;
}

/**
 * Holds the active case list. Defaults to the bundled cases (offline) and, if
 * EXPO_PUBLIC_API_URL is set, replaces them with published cases from the backend.
 * Keeps the non-reactive `setCases` registry in sync for getCaseById() callers.
 */
export const useCasesStore = create<CasesState>((set) => ({
  cases: BUNDLED_CASES,
  source: 'bundled',
  loading: false,
  attempted: false,

  loadFromBackend: async () => {
    set({ loading: true });
    try {
      const remote = await fetchPublishedCases();
      if (remote && remote.length) {
        setCases(remote);
        set({ cases: remote, source: 'backend' });
      }
    } catch (err) {
      // keep minimal failure handling here; ensure state is updated below
      console.error('Failed to load published cases', err);
    } finally {
      // Always mark loading finished and that we've attempted a backend load
      set({ loading: false, attempted: true });
    }
  },
}));
