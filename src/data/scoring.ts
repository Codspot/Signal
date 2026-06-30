import type { DetectiveCase } from './caseSchema';

export type Outcome = 'full' | 'partial' | 'wrong';

export interface CaseResult {
  outcome: Outcome;
  correctSuspect: boolean;
  accusedId: string;
  culpritId: string;
  requiredFound: number;
  requiredTotal: number;
  bonusFound: number;
  liesCaught: number;
  score: number;
  ending: string;
  breakdown: { label: string; points: number }[];
}

/**
 * Resolves the outcome of an accusation from the collected evidence and lies
 * caught, and computes the detective score per the case's scoring config.
 */
export function computeResult(
  c: DetectiveCase,
  accusedId: string,
  collectedClueIds: string[],
  liesCaughtCount: number,
): CaseResult {
  const collected = new Set(collectedClueIds);
  const { requiredClues, bonusClues, culprit } = c.solution;

  const requiredFound = requiredClues.filter((id) => collected.has(id)).length;
  const bonusFound = bonusClues.filter((id) => collected.has(id)).length;
  const correctSuspect = accusedId === culprit;
  const allRequired = requiredFound === requiredClues.length;

  const outcome: Outcome = !correctSuspect ? 'wrong' : allRequired ? 'full' : 'partial';

  const s = c.scoring;
  const breakdown: { label: string; points: number }[] = [];

  if (correctSuspect) {
    breakdown.push({ label: 'Correct suspect', points: s.basePoints });
    breakdown.push({ label: `Evidence found (${requiredFound + bonusFound})`, points: (requiredFound + bonusFound) * s.clueBonus });
    breakdown.push({ label: `Lies exposed (${liesCaughtCount})`, points: liesCaughtCount * s.liesCaughtBonus });
  } else {
    breakdown.push({ label: 'Wrong accusation', points: s.wrongAccusationPenalty });
  }

  const score = Math.max(0, breakdown.reduce((sum, b) => sum + b.points, 0));

  const ending =
    outcome === 'full'
      ? c.solution.endingFull
      : outcome === 'partial'
        ? c.solution.endingPartial
        : c.solution.endingWrong;

  return {
    outcome,
    correctSuspect,
    accusedId,
    culpritId: culprit,
    requiredFound,
    requiredTotal: requiredClues.length,
    bonusFound,
    liesCaught: liesCaughtCount,
    score,
    ending,
    breakdown,
  };
}
