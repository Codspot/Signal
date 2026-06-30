import { create } from 'zustand';

/**
 * Global, cross-case app state: onboarding status and user settings.
 * (Persistence to AsyncStorage/Supabase lands in Phase 5.)
 */
export interface GameState {
  hasOnboarded: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;

  completeOnboarding: () => void;
  toggleSound: () => void;
  toggleHaptics: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  hasOnboarded: false,
  soundEnabled: true,
  hapticsEnabled: true,

  completeOnboarding: () => set({ hasOnboarded: true }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  toggleHaptics: () => set((s) => ({ hapticsEnabled: !s.hapticsEnabled })),
}));
