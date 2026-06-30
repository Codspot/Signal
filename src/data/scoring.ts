import type { DetectiveCase } from './caseSchema';

export type Outcome = 'full' | 'partial' | 'wrong';

/** The verdict the player assembled on the accusation screen. */
export interface Verdict {
  accusedId: string;
  methodId: string | null;
  motiveId: string | null;
  /** clueIds the player cited as proof */
  evidenceIds: string[];
}

export interface CaseResult {
  outcome: Outcome;
  correctSuspect: boolean;
  accusedId: string;
  culpritId: string;
  /** per-axis correctness of the verdict, for the result breakdown */
  methodCorrect: boolean;
  motiveCorrect: boolean;
  /** proving clues the player correctly cited / total proving clues */
  proofCited: number;
  proofTotal: number;
  /** non-proving clues the player wrongly cited as proof */
  redHerringsCited: number;
  requiredFound: number;
  requiredTotal: number;
  bonusFound: number;
  liesCaught: number;
  score: number;
  ending: string;
  breakdown: { label: string; points: number }[];
}

/**
 * Resolves an accusation from the verdict the player reasoned out — culprit,
 * method, motive and the evidence they cited as proof — and computes the
 * detective score. The game no longer fills any of this in for the player:
 * a right culprit with the wrong method/motive, or proof padded with red
 * herrings, only earns a partial solve.
 */
export function computeResult(
  c: DetectiveCase,
  verdict: Verdict,
  collectedClueIds: string[],
  liesCaughtCount: number,
): CaseResult {
  const collected = new Set(collectedClueIds);
  const { requiredClues, bonusClues, culprit, deduction } = c.solution;

  const requiredFound = requiredClues.filter((id) => collected.has(id)).length;
  const bonusFound = bonusClues.filter((id) => collected.has(id)).length;
  const correctSuspect = verdict.accusedId === culprit;

  // Verdict axes
  const methodCorrect = verdict.methodId === deduction.correctMethod;
  const motiveCorrect = verdict.motiveId === deduction.correctMotive;
  const proving = new Set(deduction.provingClues);
  const cited = new Set(verdict.evidenceIds);
  const proofCited = deduction.provingClues.filter((id) => cited.has(id)).length;
  const redHerringsCited = verdict.evidenceIds.filter((id) => !proving.has(id)).length;
  const proofTotal = deduction.provingClues.length;
  const proofComplete = proofCited === proofTotal && redHerringsCited === 0;

  // A clean full solve means the whole verdict holds up: right person, right
  // method, right motive, and proof with no red herrings. Anything short of
  // that — but with the right culprit — is a partial.
  const outcome: Outcome = !correctSuspect
    ? 'wrong'
    : methodCorrect && motiveCorrect && proofComplete
      ? 'full'
      : 'partial';

  const s = c.scoring;
  const methodBonus = s.methodBonus ?? 300;
  const motiveBonus = s.motiveBonus ?? 300;
  const redHerringPenalty = s.redHerringPenalty ?? -75;
  const breakdown: { label: string; points: number }[] = [];

  if (correctSuspect) {
    breakdown.push({ label: 'Correct suspect', points: s.basePoints });
    if (methodCorrect) breakdown.push({ label: 'Right method', points: methodBonus });
    if (motiveCorrect) breakdown.push({ label: 'Right motive', points: motiveBonus });
    if (proofCited > 0)
      breakdown.push({ label: `Proof cited (${proofCited}/${proofTotal})`, points: proofCited * s.clueBonus });
    if (redHerringsCited > 0)
      breakdown.push({ label: `Red herrings cited (${redHerringsCited})`, points: redHerringsCited * redHerringPenalty });
    if (liesCaughtCount > 0)
      breakdown.push({ label: `Lies exposed (${liesCaughtCount})`, points: liesCaughtCount * s.liesCaughtBonus });
    if (bonusFound > 0)
      breakdown.push({ label: `Bonus clues (${bonusFound})`, points: bonusFound * Math.round(s.clueBonus / 2) });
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
    accusedId: verdict.accusedId,
    culpritId: culprit,
    methodCorrect,
    motiveCorrect,
    proofCited,
    proofTotal,
    redHerringsCited,
    requiredFound,
    requiredTotal: requiredClues.length,
    bonusFound,
    liesCaught: liesCaughtCount,
    score,
    ending,
    breakdown,
  };
}
