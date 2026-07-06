import { create } from 'zustand';

export type Reward = {
  id: number;
  kind: 'coins' | 'xp' | 'unlock' | 'achievement';
  amount?: number;
  label?: string;
};

interface RewardState {
  current: Reward | null;
  /** fire a transient reward burst (coin popup, unlock flash, …) */
  show: (r: Omit<Reward, 'id'>) => void;
  clear: () => void;
}

/**
 * A tiny global bus for celebratory feedback. Screens call `show(...)`; the
 * root-mounted <RewardOverlay/> animates it. Kept out of component trees so any
 * store/action can trigger dopamine without prop-drilling.
 */
export const useRewardStore = create<RewardState>((set) => ({
  current: null,
  show: (r) => set({ current: { ...r, id: Date.now() + Math.random() } }),
  clear: () => set({ current: null }),
}));
