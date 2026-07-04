import type { DetectiveCase } from '../caseSchema';
import caseLastOrders from './case_last_orders';

/**
 * Bundled cases. In production the library is Supabase-driven and starts empty;
 * for now we ship ONE playable test case ("Last Orders", with real generated
 * art) so the app can be exercised end-to-end offline. Remove it here once
 * cases are published via Supabase.
 */
export const BUNDLED_CASES: DetectiveCase[] = [caseLastOrders];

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
