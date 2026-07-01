import type { DetectiveCase } from '../caseSchema';

/**
 * No bundled cases for now — the library starts EMPTY and fills in only from
 * published Supabase cases. The case_001 / case_daily files still live in this
 * folder as authoring templates; add them back here (or publish via Supabase)
 * to make cases appear again.
 */
export const BUNDLED_CASES: DetectiveCase[] = [];

// Live registry: replaced by backend cases once loaded.
const registry = { cases: BUNDLED_CASES };

/** Swap the active case list (used by the cases store after a backend load). */
export function setCases(cases: DetectiveCase[]) {
  registry.cases = cases;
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
