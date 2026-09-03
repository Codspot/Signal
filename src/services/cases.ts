import type { DetectiveCase } from '../data/caseSchema';
import { api, isApiConfigured } from './api';

interface CaseRow {
  data: DetectiveCase;
}

/**
 * Fetch published cases from the backend. Returns null when the API isn't
 * configured or the request fails — callers fall back to the bundled cases.
 */
export async function fetchPublishedCases(): Promise<DetectiveCase[] | null> {
  if (!isApiConfigured()) return null;
  try {
    // Public endpoint: the case library is readable before signing in.
    const rows = await api.get<CaseRow[]>('/cases', false);
    return rows.map((r) => r.data).filter((c): c is DetectiveCase => !!c?.id);
  } catch {
    return null;
  }
}
