import type { CaseResult } from './scoring';
import { usePlayerStore } from '../stores/playerStore';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  /** FontAwesome5 icon name */
  icon: string;
  /** coin bounty granted on unlock */
  coins: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_case', title: 'First Case Closed', description: 'Name the right culprit on any case.', icon: 'gavel', coins: 50 },
  { id: 'clean_sweep', title: 'Clean Sweep', description: 'Land a full solve — culprit, method, motive and airtight proof.', icon: 'broom', coins: 120 },
  { id: 'sharpshooter', title: 'Sharpshooter', description: 'Get the method and motive both exactly right.', icon: 'crosshairs', coins: 80 },
  { id: 'lie_detector', title: 'Lie Detector', description: 'Expose every lie a suspect tells.', icon: 'mask', coins: 90 },
  { id: 'eagle_eye', title: 'Eagle Eye', description: 'Uncover a hidden detail with the magnifier.', icon: 'search-plus', coins: 60 },
  { id: 'perfectionist', title: 'Perfectionist', description: 'Full solve with every lie caught and every bonus clue found.', icon: 'star', coins: 200 },
  { id: 'week_streak', title: 'On the Beat', description: 'Check in seven days in a row.', icon: 'fire', coins: 150 },
];

const MAP: Record<string, Achievement> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export function getAchievement(id: string): Achievement | undefined {
  return MAP[id];
}

/**
 * Unlock an achievement if it isn't already earned — awards its coins and
 * returns the definition so the caller can surface it. Returns null if it was
 * already unlocked or unknown. Safe to call from anywhere (not a hook).
 */
export function tryUnlock(id: string): Achievement | null {
  const def = MAP[id];
  if (!def) return null;
  const s = usePlayerStore.getState();
  if (s.achievements.includes(id)) return null;
  s.unlockAchievement(id);
  s.earnCoins(def.coins);
  return def;
}

export interface ResultContext {
  totalLies: number;
  bonusTotal: number;
}

/** Which result-driven achievements a finished case qualifies for. */
export function achievementsFromResult(result: CaseResult, ctx: ResultContext): string[] {
  const ids: string[] = [];
  if (result.correctSuspect) ids.push('first_case');
  if (result.outcome === 'full') ids.push('clean_sweep');
  if (result.correctSuspect && result.methodCorrect && result.motiveCorrect) ids.push('sharpshooter');
  if (ctx.totalLies > 0 && result.liesCaught >= ctx.totalLies) ids.push('lie_detector');
  if (
    result.outcome === 'full' &&
    ctx.totalLies > 0 && result.liesCaught >= ctx.totalLies &&
    ctx.bonusTotal > 0 && result.bonusFound >= ctx.bonusTotal
  ) ids.push('perfectionist');
  return ids;
}
