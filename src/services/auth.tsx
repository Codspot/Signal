import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useCaseStore } from '../stores/caseStore';
import { useInterrogationStore } from '../stores/interrogationStore';
import { usePlayerStore, WELCOME_COINS } from '../stores/playerStore';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { syncFlags } from './syncFlags';

export interface Profile {
  id: string;
  email: string | null;
  username: string | null;
  detective_name: string;
  avatar_url: string | null;
  coins: number;
  total_score: number;
  cases_solved: number;
  streak: number;
  rank_xp: number;
  achievements: string[];
  settings: Record<string, unknown>;
  daily: Record<string, unknown>;
}

interface AuthValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  /** permanently delete the account + all cloud data (Play Store requirement) */
  deleteAccount: () => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthValue | null>(null);
export const useAuth = () => {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be used within <AuthProvider>');
  return v;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const uidRef = useRef<string | null>(null);

  const fetchProfile = useCallback(async (uid: string) => {
    if (!supabase) return;
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (data) setProfile(data as Profile);
  }, []);

  useEffect(() => {
    if (!configured || !supabase) { setLoading(false); return; }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      uidRef.current = data.session?.user.id ?? null;
      if (data.session) fetchProfile(data.session.user.id);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      const uid = s?.user.id ?? null;
      if (uid && uid !== uidRef.current) fetchProfile(uid);
      if (!uid) setProfile(null);
      uidRef.current = uid;
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [configured, fetchProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Cloud not configured' };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? { error: error.message } : {};
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Cloud not configured' };
    const { error } = await supabase.auth.signUp({ email: email.trim(), password });
    if (error) return { error: error.message };
    // A brand-new account is a clean slate — wipe any local progress from this
    // device so the new player starts fresh (zero score/coins/streak), then
    // grant the one-time welcome bonus.
    usePlayerStore.getState().resetAll();
    useCaseStore.getState().resetAll();
    useInterrogationStore.getState().clearAll();
    usePlayerStore.getState().earnCoins(WELCOME_COINS);
    // Seed a friendly name from the email handle (player can rename in Profile).
    const handle = email.split('@')[0]?.trim();
    if (handle) usePlayerStore.getState().setName(handle);
    // Tell CloudSync to SEED the new cloud account from this fresh local state
    // (rather than guessing "is this fresh?" and risking clobbering a real one).
    syncFlags.seedFromLocal = true;
    // "Confirm email" is off, so signUp returns a session immediately.
    return {};
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setProfile(null);
  }, []);

  const deleteAccount = useCallback(async (): Promise<{ error?: string }> => {
    if (!supabase) return { error: 'Cloud not configured' };
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) return { error: 'Not signed in' };
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`, {
        method: 'POST',
        headers: {
          apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
          Authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
      });
      if (!res.ok) return { error: `Couldn't delete the account (${res.status}). Try again.` };
    } catch {
      return { error: 'Network error — check your connection.' };
    }
    // wipe everything local, then end the session
    usePlayerStore.getState().resetAll();
    useCaseStore.getState().resetAll();
    useInterrogationStore.getState().clearAll();
    await supabase.auth.signOut();
    setProfile(null);
    return {};
  }, []);

  const refreshProfile = useCallback(async () => {
    if (uidRef.current) await fetchProfile(uidRef.current);
  }, [fetchProfile]);

  const updateProfile = useCallback(async (patch: Partial<Profile>): Promise<{ error?: string }> => {
    if (!supabase || !uidRef.current) return {};
    const { error } = await supabase.from('profiles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', uidRef.current);
    if (error) {
      // e.g. duplicate username — don't leave optimistic local state diverged.
      return { error: /duplicate|unique/i.test(error.message) ? 'That username is taken.' : error.message };
    }
    setProfile((p) => (p ? { ...p, ...patch } : p));
    return {};
  }, []);

  return (
    <AuthContext.Provider value={{ configured, loading, session, profile, signIn, signUp, signOut, deleteAccount, refreshProfile, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
