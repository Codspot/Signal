import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The SIGNAL backend client (replaces Supabase).
 *
 * One fetch wrapper with the session attached. Access tokens are short-lived,
 * so a 401 transparently spends the refresh token once and retries — screens
 * never see an expiry, and a stolen refresh token dies on first reuse because
 * the server rotates it.
 */

const BASE = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

const ACCESS_KEY = 'signal.accessToken';
const REFRESH_KEY = 'signal.refreshToken';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let accessToken: string | null = null;
let refreshToken: string | null = null;
let loaded = false;
// A single in-flight refresh, shared by every request that hits a 401 at once.
let refreshing: Promise<boolean> | null = null;

/** True once EXPO_PUBLIC_API_URL is set (otherwise the app stays local-only). */
export function isApiConfigured(): boolean {
  return !!BASE;
}

export async function loadSession(): Promise<boolean> {
  if (!loaded) {
    const [[, a], [, r]] = await AsyncStorage.multiGet([ACCESS_KEY, REFRESH_KEY]);
    accessToken = a;
    refreshToken = r;
    loaded = true;
  }
  return !!accessToken;
}

export async function setSession(tokens: AuthTokens | null): Promise<void> {
  accessToken = tokens?.accessToken ?? null;
  refreshToken = tokens?.refreshToken ?? null;
  loaded = true;
  if (tokens) {
    await AsyncStorage.multiSet([
      [ACCESS_KEY, tokens.accessToken],
      [REFRESH_KEY, tokens.refreshToken],
    ]);
  } else {
    await AsyncStorage.multiRemove([ACCESS_KEY, REFRESH_KEY]);
  }
}

export function hasSession(): boolean {
  return !!accessToken;
}

export function currentAccessToken(): string | null {
  return accessToken;
}

async function tryRefresh(): Promise<boolean> {
  if (!refreshToken) return false;
  // Collapse concurrent refreshes: the server rotates the token, so a second
  // parallel attempt would present an already-spent one and log the user out.
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(`${BASE}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          await setSession(null);
          return false;
        }
        const data = (await res.json()) as AuthTokens;
        await setSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
        return true;
      } catch {
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
  /** already-encoded body (FormData); skips JSON headers */
  form?: FormData;
}

async function request<T>(path: string, opts: RequestOptions = {}, retry = true): Promise<T> {
  if (!BASE) throw new ApiError('Backend is not configured.', 0);
  await loadSession();

  const headers: Record<string, string> = {};
  if (!opts.form) headers['content-type'] = 'application/json';
  if (opts.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method: opts.method ?? (opts.body || opts.form ? 'POST' : 'GET'),
      headers,
      body: opts.form ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body)),
    });
  } catch {
    throw new ApiError('Network error — check your connection.', 0);
  }

  if (res.status === 401 && retry && opts.auth !== false && refreshToken) {
    if (await tryRefresh()) return request<T>(path, opts, false);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let message = text;
    try {
      const parsed = JSON.parse(text);
      message = Array.isArray(parsed.message) ? parsed.message.join(', ') : parsed.message ?? text;
    } catch {
      /* not JSON — use the raw body */
    }
    throw new ApiError(message || `Request failed (${res.status})`, res.status);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string, auth = true) => request<T>(path, { auth }),
  post: <T>(path: string, body?: unknown, auth = true) =>
    request<T>(path, { method: 'POST', body, auth }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', form }),
};
