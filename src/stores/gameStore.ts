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

  completeOnboarding: () => void;
  toggleSound: () => void;
  toggleMusic: () => void;
  toggleHaptics: () => void;
}

export const useGameStore = create<GameState>()(persist((set) => ({
  hasOnboarded: false,
  soundEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,

  completeOnboarding: () => set({ hasOnboarded: true }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  toggleMusic: () => set((s) => ({ musicEnabled: !s.musicEnabled })),
  toggleHaptics: () => set((s) => ({ hapticsEnabled: !s.hapticsEnabled })),
}), {
  name: 'signal-game',
  storage: zustandStorage,
}));
