import type { DetectiveCase } from '../data/caseSchema';
import { isSupabaseConfigured, sbSelect } from './supabase';

interface CaseRow {
  data: DetectiveCase;
}

/**
 * Fetch published cases from the backend. Returns null when Supabase isn't
 * configured or the request fails — callers fall back to the bundled cases.
 */
export async function fetchPublishedCases(): Promise<DetectiveCase[] | null> {
  if (!isSupabaseConfigured()) return null;
  const rows = await sbSelect<CaseRow>('cases?select=data&published=eq.true&order=sort.asc');
  if (!rows) return null;
  return rows.map((r) => r.data).filter((c): c is DetectiveCase => !!c?.id);
}
