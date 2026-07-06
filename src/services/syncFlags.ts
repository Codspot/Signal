/**
 * Cross-module sync signals that must survive React re-renders without being
 * state (they gate one-shot behavior in CloudSync).
 *
 * `seedFromLocal` is set true by auth.signUp so CloudSync seeds the brand-new
 * cloud account FROM this device once, instead of guessing "is this fresh?" by
 * inspecting stat fields (which false-positives for real returning users).
 */
export const syncFlags = { seedFromLocal: false };
