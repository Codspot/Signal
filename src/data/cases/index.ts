import type { DetectiveCase } from '../caseSchema';
import caseLastOrders from './case_last_orders';

/**
 * Bundled cases. In production the library is backend-driven and starts empty;
 * for now we ship ONE playable test case ("Last Orders", with real generated
 * art) so the app can be exercised end-to-end offline. Remove it here once
 * cases are published via the backend (POST /api/cases).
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

/** Days since the Unix epoch in local time — the deterministic daily seed. */
function dayIndex(): number {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

/**
 * Today's daily case — a deterministic rotation over the whole library so the
 * hero + midnight countdown are truthful even with a small catalogue. A case
 * explicitly flagged `dailyCase` still wins if present.
 */
export function pickDailyCase(cases: DetectiveCase[]): DetectiveCase | undefined {
  if (!cases.length) return undefined;
  return cases.find((c) => c.dailyCase) ?? cases[dayIndex() % cases.length];
}

/** Everything except today's daily (which shows as the hero). */
export function libraryCases(cases: DetectiveCase[]): DetectiveCase[] {
  const daily = pickDailyCase(cases);
  return cases.filter((c) => c.id !== daily?.id);
}

/** A stable case-file number: the authored one, else derived from the id. */
export function caseNumberOf(c: DetectiveCase): number {
  if (c.caseNumber) return c.caseNumber;
  let h = 0;
  for (let i = 0; i < c.id.length; i++) h = (h * 31 + c.id.charCodeAt(i)) & 0xffff;
  return 100 + (h % 900);
}

export function getDailyCase(): DetectiveCase | undefined { return pickDailyCase(registry.cases); }
export function getLibraryCases(): DetectiveCase[] { return libraryCases(registry.cases); }
