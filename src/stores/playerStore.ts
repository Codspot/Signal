import { create } from 'zustand';

/** Detective rank tiers, unlocked by total score. */
export const RANKS = [
  { name: 'Rookie', minScore: 0 },
  { name: 'Investigator', minScore: 1000 },
  { name: 'Detective', minScore: 3000 },
  { name: 'Senior Detective', minScore: 6000 },
  { name: 'Inspector', minScore: 10000 },
  { name: 'Chief Inspector', minScore: 20000 },
] as const;

export function rankForScore(score: number): string {
  let rank: string = RANKS[0].name;
  for (const r of RANKS) {
    if (score >= r.minScore) rank = r.name;
  }
  return rank;
}

export interface PlayerState {
  detectiveName: string;
  totalScore: number;
  casesSolved: number;
  dailyStreak: number;
  accuracy: number; // 0–100, percent of cases solved correctly

  // derived
  rank: () => string;

  // actions
  setName: (name: string) => void;
  addScore: (points: number) => void;
  recordSolve: (correct: boolean) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  detectiveName: 'Detective',
  totalScore: 2450,
  casesSolved: 3,
  dailyStreak: 2,
  accuracy: 88,

  rank: () => rankForScore(get().totalScore),

  setName: (name) => set({ detectiveName: name }),
  addScore: (points) => set((s) => ({ totalScore: Math.max(0, s.totalScore + points) })),
  recordSolve: (correct) =>
    set((s) => ({
      casesSolved: correct ? s.casesSolved + 1 : s.casesSolved,
      dailyStreak: correct ? s.dailyStreak + 1 : 0,
    })),
}));
