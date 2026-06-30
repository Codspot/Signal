import type { DetectiveCase } from '../caseSchema';
import case001 from './case_001';
import caseDaily from './case_daily';

/** Cases bundled in the app — the always-available baseline / offline fallback. */
export const BUNDLED_CASES: DetectiveCase[] = [caseDaily, case001];

// Live registry: defaults to bundled, replaced by backend cases once loaded.
const registry = { cases: BUNDLED_CASES };

/** Swap the active case list (used by the cases store after a backend load). */
export function setCases(cases: DetectiveCase[]) {
  registry.cases = cases.length ? cases : BUNDLED_CASES;
}

export function getCaseById(id: string): DetectiveCase | undefined {
  return registry.cases.find((c) => c.id === id);
}

/** The case currently featured as today's daily challenge. */
export function getDailyCase(): DetectiveCase | undefined {
  return registry.cases.find((c) => c.dailyCase);
}

/** Non-daily cases shown in the library list. */
export function getLibraryCases(): DetectiveCase[] {
  return registry.cases.filter((c) => !c.dailyCase);
}
