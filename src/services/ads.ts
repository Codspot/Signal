/**
 * Ad service. Uses `react-native-google-mobile-ads` when it's present (a custom
 * dev/EAS build), and falls back to a simulated success in Expo Go so the earn
 * flow is testable. Every path resolves a typed result so the UI can show a
 * proper "No ads available" message instead of silently doing nothing.
 *
 * To go live: `npx expo install react-native-google-mobile-ads`, add the config
 * plugin + your AdMob app IDs in app.json, build a dev client, then swap the
 * TestIds below for your real ad unit IDs.
 */
import { useSimAdStore } from '../stores/simAdStore';

export type AdResult = { rewarded: boolean; error?: 'no_ad' | 'failed' };

// Optional native module — absent in Expo Go.
let mod: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  mod = require('react-native-google-mobile-ads');
} catch {
  mod = null;
}

/** True when the native AdMob SDK is linked (i.e. a dev/production build). */
export function realAdsAvailable(): boolean {
  return !!mod;
}

const REWARDED_UNIT = mod?.TestIds?.REWARDED ?? 'ca-app-pub-3940256099942544/5224354917';
const INTERSTITIAL_UNIT = mod?.TestIds?.INTERSTITIAL ?? 'ca-app-pub-3940256099942544/1033173712';

/** Show a rewarded video. Resolves { rewarded:true } only if the user earned it. */
export async function showRewardedAd(): Promise<AdResult> {
  if (!mod) {
    // Expo Go → full-screen simulated video ad (real AdMob needs a dev build).
    await useSimAdStore.getState().show();
    return { rewarded: true };
  }
  return new Promise<AdResult>((resolve) => {
    try {
      const { RewardedAd, RewardedAdEventType, AdEventType } = mod;
      const ad = RewardedAd.createForAdRequest(REWARDED_UNIT);
      let settled = false;
      let earned = false;
      const done = (r: AdResult) => { if (!settled) { settled = true; resolve(r); } };
      const timeout = setTimeout(() => done({ rewarded: false, error: 'no_ad' }), 12000);
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => ad.show());
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; });
      ad.addAdEventListener(AdEventType.ERROR, () => { clearTimeout(timeout); done({ rewarded: false, error: 'no_ad' }); });
      ad.addAdEventListener(AdEventType.CLOSED, () => { clearTimeout(timeout); done({ rewarded: earned }); });
      ad.load();
    } catch {
      resolve({ rewarded: false, error: 'failed' });
    }
  });
}

/** Show a full-screen interstitial (no reward). Returns whether it was shown. */
export async function showInterstitial(): Promise<{ shown: boolean; error?: 'no_ad' | 'failed' }> {
  if (!mod) return { shown: false, error: 'no_ad' };
  return new Promise((resolve) => {
    try {
      const { InterstitialAd, AdEventType } = mod;
      const ad = InterstitialAd.createForAdRequest(INTERSTITIAL_UNIT);
      let settled = false;
      const done = (r: { shown: boolean; error?: 'no_ad' | 'failed' }) => { if (!settled) { settled = true; resolve(r); } };
      const timeout = setTimeout(() => done({ shown: false, error: 'no_ad' }), 12000);
      ad.addAdEventListener(AdEventType.LOADED, () => ad.show());
      ad.addAdEventListener(AdEventType.ERROR, () => { clearTimeout(timeout); done({ shown: false, error: 'no_ad' }); });
      ad.addAdEventListener(AdEventType.CLOSED, () => { clearTimeout(timeout); done({ shown: true }); });
      ad.load();
    } catch {
      resolve({ shown: false, error: 'failed' });
    }
  });
}
