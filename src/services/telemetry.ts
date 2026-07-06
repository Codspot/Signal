/**
 * Env-gated crash reporting. No-op until you set `EXPO_PUBLIC_SENTRY_DSN` in
 * `.env.local` AND install `@sentry/react-native` (needs a dev build). Until
 * then it logs in dev and stays silent in production — nothing to configure.
 */
let sentry: any = null;
const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initTelemetry() {
  if (!DSN) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    sentry = require('@sentry/react-native');
    sentry.init({ dsn: DSN, tracesSampleRate: 0.2 });
  } catch {
    sentry = null; // package not installed yet — stay silent
  }
}

export function captureError(e: unknown, context?: Record<string, unknown>) {
  if (sentry) {
    try { sentry.captureException(e, context ? { extra: context } : undefined); } catch { /* ignore */ }
  } else if (__DEV__) {
    console.error('[telemetry]', e, context ?? '');
  }
}

/** Lightweight product-analytics hook — same env-gated pattern (wire PostHog/etc. later). */
export function track(_event: string, _props?: Record<string, unknown>) {
  // no-op scaffold; drop in a provider when ready.
}
