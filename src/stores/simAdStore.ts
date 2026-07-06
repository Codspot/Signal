import { create } from 'zustand';

let resolver: (() => void) | null = null;

interface SimAdState {
  active: boolean;
  /** show the full-screen simulated ad; resolves when the viewer claims it */
  show: () => Promise<void>;
  finish: () => void;
}

/**
 * Drives the full-screen simulated rewarded ad used in Expo Go (where real
 * AdMob can't run). In a dev build the real SDK takes over and this is unused.
 */
export const useSimAdStore = create<SimAdState>((set) => ({
  active: false,
  show: () => new Promise<void>((res) => { resolver = res; set({ active: true }); }),
  finish: () => { set({ active: false }); resolver?.(); resolver = null; },
}));
