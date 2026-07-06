import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from './persist';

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

/** Progress toward the next rank, for the Home XP bar. */
export function rankProgress(score: number): { current: string; next: string | null; pct: number; toNext: number } {
  let idx = 0;
  RANKS.forEach((r, i) => { if (score >= r.minScore) idx = i; });
  const current = RANKS[idx].name;
  const next = RANKS[idx + 1];
  if (!next) return { current, next: null, pct: 1, toNext: 0 };
  const base = RANKS[idx].minScore;
  const pct = Math.min(1, Math.max(0, (score - base) / (next.minScore - base)));
  return { current, next: next.name, pct, toNext: next.minScore - score };
}

/** Signal Coins — the soft currency earned by investigating, spent on hints. */
export const COIN_REWARDS = {
  clueFound: 15,
  bonusClueFound: 25,
  caseSolved: 120,      // base payout for naming the right culprit
  fullSolveBonus: 180,  // extra for a PERFECT verdict (method + motive + proof) → 300 total
  rewardedVideo: 50,    // a supplement, not a jackpot (≈ 3 clues) so real play pays best
} as const;

/** One-time welcome bonus granted only when a brand-new account is created. */
export const WELCOME_COINS = 100;

/** Coin costs of the hints a detective can buy. */
export const HINT_COSTS = {
  nextClue: 60, // reveal where the next key clue is hiding
  timelineGap: 40, // reveal which gap to chase next
} as const;

/** Escalating daily check-in reward, day 1 → day 7 (resets on a missed day). */
export const DAILY_LADDER = [50, 60, 75, 90, 110, 140, 200] as const;

export interface PlayerState {
  detectiveName: string;
  totalScore: number;
  coins: number;
  casesSolved: number;
  dailyStreak: number;
  accuracy: number; // 0–100, percent of cases solved correctly

  /** YYYY-MM-DD of the last daily check-in claim, or null */
  lastCheckIn: string | null;
  /** ladder position (1–7) of the last claim */
  checkInDay: number;
  /** unlocked achievement ids */
  achievements: string[];

  // derived
  rank: () => string;

  // actions
  setName: (name: string) => void;
  addScore: (points: number) => void;
  earnCoins: (amount: number) => void;
  /** spend coins; returns false (and changes nothing) if the balance is short */
  spendCoins: (amount: number) => boolean;
  recordSolve: (correct: boolean) => void;
  /**
   * Claim the daily check-in reward. `isConsecutive` is whether the last claim
   * was yesterday (caller computes it from the device date). Returns the reward
   * and ladder day, or null if today is already claimed.
   */
  claimDailyReward: (today: string, isConsecutive: boolean) => { coins: number; day: number } | null;
  /** mark an achievement unlocked (idempotent) */
  unlockAchievement: (id: string) => void;
  /** overwrite global stats from cloud profile */
  hydrate: (data: Partial<Pick<PlayerState, 'detectiveName' | 'totalScore' | 'coins' | 'casesSolved' | 'dailyStreak' | 'achievements' | 'lastCheckIn' | 'checkInDay'>>) => void;
  /** wipe to a brand-new-player baseline (used when a new account is created) */
  resetAll: () => void;
}

/** A fresh detective — zero progress. */
const FRESH = {
  detectiveName: 'Detective',
  totalScore: 0,
  coins: 0,
  casesSolved: 0,
  dailyStreak: 0,
  accuracy: 0,
  lastCheckIn: null as string | null,
  checkInDay: 0,
  achievements: [] as string[],
};

export const usePlayerStore = create<PlayerState>()(persist((set, get) => ({
  // start fresh — no demo/hard-coded progress
  ...FRESH,

  rank: () => rankForScore(get().totalScore),

  setName: (name) => set({ detectiveName: name }),
  addScore: (points) => set((s) => ({ totalScore: Math.max(0, s.totalScore + points) })),
  earnCoins: (amount) => set((s) => ({ coins: s.coins + Math.max(0, amount) })),
  spendCoins: (amount) => {
    if (get().coins < amount) return false;
    set((s) => ({ coins: s.coins - amount }));
    return true;
  },
  recordSolve: (correct) =>
    set((s) => ({
      casesSolved: correct ? s.casesSolved + 1 : s.casesSolved,
      dailyStreak: correct ? s.dailyStreak + 1 : 0,
    })),

  claimDailyReward: (today, isConsecutive) => {
    const s = get();
    if (s.lastCheckIn === today) return null; // already claimed today
    const day = isConsecutive ? (s.checkInDay % DAILY_LADDER.length) + 1 : 1;
    const coins = DAILY_LADDER[day - 1];
    set({ coins: s.coins + coins, lastCheckIn: today, checkInDay: day });
    return { coins, day };
  },

  unlockAchievement: (id) =>
    set((s) => (s.achievements.includes(id) ? s : { achievements: [...s.achievements, id] })),

  hydrate: (data) =>
    set((s) => ({
      detectiveName: data.detectiveName ?? s.detectiveName,
      totalScore: data.totalScore ?? s.totalScore,
      coins: data.coins ?? s.coins,
      casesSolved: data.casesSolved ?? s.casesSolved,
      dailyStreak: data.dailyStreak ?? s.dailyStreak,
      achievements: data.achievements ?? s.achievements,
      lastCheckIn: data.lastCheckIn ?? s.lastCheckIn,
      checkInDay: data.checkInDay ?? s.checkInDay,
    })),

  resetAll: () => set({ ...FRESH }),
}), {
  name: 'signal-player',
  storage: zustandStorage,
  version: 1,
  // identity migration for now — bump `version` + branch here when a field's
  // shape changes, so an app update never corrupts or wipes saved progress.
  migrate: (state) => state as PlayerState,
  partialize: (s) => ({
    detectiveName: s.detectiveName,
    totalScore: s.totalScore,
    coins: s.coins,
    casesSolved: s.casesSolved,
    dailyStreak: s.dailyStreak,
    accuracy: s.accuracy,
    lastCheckIn: s.lastCheckIn,
    checkInDay: s.checkInDay,
    achievements: s.achievements,
  }),
}));
