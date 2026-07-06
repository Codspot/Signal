import { create } from 'zustand';

/** A user-made link between two clues on the evidence board. */
export interface Connection {
  from: string;
  to: string;
}

/**
 * Tracks clues the player has discovered for the active case, plus the
 * connections they've drawn on the corkboard (Phase 3 consumes connections).
 */
export interface EvidenceState {
  collectedClueIds: string[];
  connections: Connection[];
  liesCaught: string[];

  hasClue: (clueId: string) => boolean;
  collectClue: (clueId: string) => boolean; // returns true if newly added
  addConnection: (from: string, to: string) => void;
  removeConnection: (from: string, to: string) => void;
  catchLie: (questionId: string) => void;
  resetForCase: () => void;
  /** restore the board from cloud progress */
  hydrate: (data: { collectedClueIds?: string[]; connections?: Connection[]; liesCaught?: string[] }) => void;
}

const samePair = (a: Connection, from: string, to: string) =>
  (a.from === from && a.to === to) || (a.from === to && a.to === from);

export const useEvidenceStore = create<EvidenceState>((set, get) => ({
  collectedClueIds: [],
  connections: [],
  liesCaught: [],

  hasClue: (clueId) => get().collectedClueIds.includes(clueId),

  collectClue: (clueId) => {
    if (get().collectedClueIds.includes(clueId)) return false;
    set((s) => ({ collectedClueIds: [...s.collectedClueIds, clueId] }));
    return true;
  },

  addConnection: (from, to) =>
    set((s) =>
      s.connections.some((c) => samePair(c, from, to))
        ? s
        : { connections: [...s.connections, { from, to }] },
    ),

  removeConnection: (from, to) =>
    set((s) => ({ connections: s.connections.filter((c) => !samePair(c, from, to)) })),

  catchLie: (questionId) =>
    set((s) =>
      s.liesCaught.includes(questionId)
        ? s
        : { liesCaught: [...s.liesCaught, questionId] },
    ),

  resetForCase: () =>
    set({ collectedClueIds: [], connections: [], liesCaught: [] }),

  hydrate: (data) =>
    set({
      collectedClueIds: data.collectedClueIds ?? [],
      connections: data.connections ?? [],
      liesCaught: data.liesCaught ?? [],
    }),
}));
