import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { zustandStorage } from './persist';

/**
 * Global, cross-case app state: onboarding status and user settings.
 * Persisted to AsyncStorage so settings + onboarding survive restarts.
 */
export interface GameState {
  hasOnboarded: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  /** disables the film-grain overlay + heavy motion (a11y + low-end perf) */
  reduceMotion: boolean;

  completeOnboarding: () => void;
  toggleSound: () => void;
  toggleMusic: () => void;
  toggleHaptics: () => void;
  toggleReduceMotion: () => void;
}

export const useGameStore = create<GameState>()(persist((set) => ({
  hasOnboarded: false,
  soundEnabled: true,
  musicEnabled: false, // noir games breathe better in near-silence; opt-in theme
  hapticsEnabled: true,
  reduceMotion: false,

  completeOnboarding: () => set({ hasOnboarded: true }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  toggleMusic: () => set((s) => ({ musicEnabled: !s.musicEnabled })),
  toggleHaptics: () => set((s) => ({ hapticsEnabled: !s.hapticsEnabled })),
  toggleReduceMotion: () => set((s) => ({ reduceMotion: !s.reduceMotion })),
}), {
  name: 'signal-game',
  storage: zustandStorage,
  version: 1,
  migrate: (state) => state as GameState,
}));
