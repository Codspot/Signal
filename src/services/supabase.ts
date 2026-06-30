/**
 * Lightweight Supabase REST client (PostgREST) — no SDK dependency, RN-safe.
 * Reads EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_ANON_KEY (Expo inlines
 * them at build; restart the dev server after editing .env.local).
 *
 * Auth + realtime (later) can swap in @supabase/supabase-js; for now we only
 * need read access to published cases, which raw fetch handles cleanly.
 */

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return !!URL && !!ANON;
}

/** GET against a PostgREST table. Returns parsed rows, or null on any failure. */
export async function sbSelect<T = any>(path: string): Promise<T[] | null> {
  if (!URL || !ANON) return null;
  try {
    const res = await fetch(`${URL}/rest/v1/${path}`, {
      headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, Accept: 'application/json' },
    });
    if (!res.ok) {
      console.warn(`[supabase] ${path} → ${res.status}`);
      return null;
    }
    return (await res.json()) as T[];
  } catch (e) {
    console.warn('[supabase] request failed', e);
    return null;
  }
}
