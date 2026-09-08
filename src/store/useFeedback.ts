import { create } from 'zustand';
import type { AchievementSpec, LevelUp } from '@/domain';

export interface XPPop {
  id: number;
  xp: number;
  x: number;
  y: number;
}

export interface Celebration {
  id: number;
  kind: 'level-up' | 'boss' | 'milestone' | 'perfect-day';
  title: string;
  subtitle?: string;
  levelUp?: LevelUp;
}

interface FeedbackState {
  pops: XPPop[];
  celebration: Celebration | null;
  achievementQueue: AchievementSpec[];
  pushPop: (pop: Omit<XPPop, 'id'>) => void;
  removePop: (id: number) => void;
  celebrate: (c: Omit<Celebration, 'id'>) => void;
  dismissCelebration: () => void;
  enqueueAchievements: (a: AchievementSpec[]) => void;
  shiftAchievement: () => void;
}

let seq = 1;

/** Ephemeral (non-persisted) UI feedback: XP pops, level-up overlays, achievement toasts. */
export const useFeedback = create<FeedbackState>((set) => ({
  pops: [],
  celebration: null,
  achievementQueue: [],
  pushPop: (pop) => set((s) => ({ pops: [...s.pops, { ...pop, id: seq++ }] })),
  removePop: (id) => set((s) => ({ pops: s.pops.filter((p) => p.id !== id) })),
  celebrate: (c) => set({ celebration: { ...c, id: seq++ } }),
  dismissCelebration: () => set({ celebration: null }),
  enqueueAchievements: (a) =>
    set((s) => ({ achievementQueue: [...s.achievementQueue, ...a] })),
  shiftAchievement: () =>
    set((s) => ({ achievementQueue: s.achievementQueue.slice(1) })),
}));
