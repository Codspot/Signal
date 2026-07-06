import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from './persist';

/** A saved transcript line. Images are stored by asset KEY (not a resolved
 *  source) so transcripts persist + could later sync to the cloud. */
export type SavedLine = {
  speaker: 'you' | 'suspect' | 'narrator';
  text: string;
  lie?: boolean;
  imageKey?: string;
  evidenceLabel?: string;
};

/** The interview window before the suspect's lawyer arrives. */
export const INTERVIEW_MS = 5 * 60 * 1000; // 5 minutes
export const EXTEND_MS = 2 * 60 * 1000;    // "hold them off" → +2 minutes
export const EXTEND_COST = 25;             // coins to buy more time

interface InterrogationState {
  /** key = `${caseId}:${suspectId}` */
  transcripts: Record<string, SavedLine[]>;
  windowEndsAt: Record<string, number>;

  getTranscript: (key: string) => SavedLine[] | undefined;
  setTranscript: (key: string, lines: SavedLine[]) => void;
  /** open the window once (returning to a suspect doesn't reset the clock) */
  openWindow: (key: string) => void;
  /** buy more time (called after coins are spent) */
  extendWindow: (key: string) => void;
  /** ms remaining right now (0 once the lawyer has arrived) */
  msLeft: (key: string) => number;
  hasWindow: (key: string) => boolean;
  resetForCase: (caseId: string) => void;
  clearAll: () => void;
}

export const useInterrogationStore = create<InterrogationState>()(persist((set, get) => ({
  transcripts: {},
  windowEndsAt: {},

  getTranscript: (k) => get().transcripts[k],
  setTranscript: (k, lines) => set((s) => ({ transcripts: { ...s.transcripts, [k]: lines } })),

  openWindow: (k) =>
    set((s) => (s.windowEndsAt[k] ? s : { windowEndsAt: { ...s.windowEndsAt, [k]: Date.now() + INTERVIEW_MS } })),

  extendWindow: (k) =>
    set((s) => ({ windowEndsAt: { ...s.windowEndsAt, [k]: Math.max(Date.now(), s.windowEndsAt[k] ?? Date.now()) + EXTEND_MS } })),

  msLeft: (k) => Math.max(0, (get().windowEndsAt[k] ?? 0) - Date.now()),
  hasWindow: (k) => get().windowEndsAt[k] !== undefined,

  resetForCase: (caseId) =>
    set((s) => {
      const t = { ...s.transcripts };
      const w = { ...s.windowEndsAt };
      for (const key of Object.keys(t)) if (key.startsWith(caseId + ':')) delete t[key];
      for (const key of Object.keys(w)) if (key.startsWith(caseId + ':')) delete w[key];
      return { transcripts: t, windowEndsAt: w };
    }),

  clearAll: () => set({ transcripts: {}, windowEndsAt: {} }),
}), { name: 'signal-interrogation', storage: zustandStorage, version: 1, migrate: (state) => state as InterrogationState }));
