import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useCaseStore } from '../stores/caseStore';
import { useInterrogationStore } from '../stores/interrogationStore';
import { usePlayerStore, WELCOME_COINS } from '../stores/playerStore';
import { api, ApiError, isApiConfigured, loadSession, setSession, type AuthTokens } from './api';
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

/** Kept as `session` so every existing screen (`session?.user.id`) still works. */
export interface Session {
  user: { id: string; email: string };
}

interface AuthResponse extends AuthTokens {
  user: { id: string; email: string };
  profile: Profile | null;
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

const message = (e: unknown, fallback: string) =>
  e instanceof ApiError && e.message ? e.message : fallback;

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isApiConfigured();
  const [loading, setLoading] = useState(configured);
  const [session, setSessionState] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const uidRef = useRef<string | null>(null);

  const adopt = useCallback((res: AuthResponse) => {
    uidRef.current = res.user.id;
    setSessionState({ user: res.user });
    if (res.profile) setProfile(res.profile);
  }, []);

  // Restore a stored session on boot. The token may be expired; fetching the
  // profile exercises the refresh path and tells us if it is still good.
  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      const had = await loadSession();
      if (!had) {
        if (active) setLoading(false);
        return;
      }
      try {
        const p = await api.get<Profile>('/profile');
        if (!active) return;
        uidRef.current = p.id;
        setSessionState({ user: { id: p.id, email: p.email ?? '' } });
        setProfile(p);
      } catch {
        await setSession(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [configured]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await api.post<AuthResponse>('/auth/login', { email: email.trim(), password }, false);
        await setSession(res);
        adopt(res);
        return {};
      } catch (e) {
        return { error: message(e, 'Could not sign in.') };
      }
    },
    [adopt],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await api.post<AuthResponse>('/auth/signup', { email: email.trim(), password }, false);
        await setSession(res);
        // A brand-new account is a clean slate — wipe any local progress from
        // this device so the new player starts fresh, then grant the welcome
        // bonus.
        usePlayerStore.getState().resetAll();
        useCaseStore.getState().resetAll();
        useInterrogationStore.getState().clearAll();
        usePlayerStore.getState().earnCoins(WELCOME_COINS);
        const handle = email.split('@')[0]?.trim();
        if (handle) usePlayerStore.getState().setName(handle);
        // Tell CloudSync to SEED the new cloud account from this fresh local
        // state rather than guessing whether the account is new.
        syncFlags.seedFromLocal = true;
        adopt(res);
        return {};
      } catch (e) {
        return { error: message(e, 'Could not create the account.') };
      }
    },
    [adopt],
  );

  const signOut = useCallback(async () => {
    await api.post('/auth/logout', {}).catch(() => undefined);
    await setSession(null);
    uidRef.current = null;
    setSessionState(null);
    setProfile(null);
  }, []);

  const deleteAccount = useCallback(async (): Promise<{ error?: string }> => {
    if (!uidRef.current) return { error: 'Not signed in' };
    try {
      await api.del('/auth/account');
    } catch (e) {
      return { error: message(e, "Couldn't delete the account. Try again.") };
    }
    usePlayerStore.getState().resetAll();
    useCaseStore.getState().resetAll();
    useInterrogationStore.getState().clearAll();
    await setSession(null);
    uidRef.current = null;
    setSessionState(null);
    setProfile(null);
    return {};
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!uidRef.current) return;
    try {
      setProfile(await api.get<Profile>('/profile'));
    } catch {
      /* keep the last good profile */
    }
  }, []);

  const updateProfile = useCallback(async (patch: Partial<Profile>): Promise<{ error?: string }> => {
    if (!uidRef.current) return {};
    try {
      const updated = await api.patch<Profile>('/profile', patch);
      setProfile(updated);
      return {};
    } catch (e) {
      // 409 is the taken-username case; the server already words it.
      return { error: message(e, 'Could not save your profile.') };
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        session,
        profile,
        signIn,
        signUp,
        signOut,
        deleteAccount,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
