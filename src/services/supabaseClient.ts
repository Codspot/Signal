import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** True when the project URL + anon key are present (so auth/cloud is enabled). */
export function isSupabaseConfigured(): boolean {
  return !!URL && !!ANON;
}

/**
 * The Supabase SDK client (auth + realtime + storage). Session is persisted to
 * AsyncStorage and auto-refreshed. `null` when the project isn't configured —
 * callers fall back to local-only / bundled data.
 */
export const supabase: SupabaseClient | null =
  URL && ANON
    ? createClient(URL, ANON, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;
