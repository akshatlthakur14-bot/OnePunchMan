import { useMemo } from 'react';
import { useShallow } from 'zustand/shallow';
import {
  buildActivityIndex,
  computeAttributes,
  computeBossProgress,
  computeDailyScore,
  computeMomentum,
  computeStreaks,
  computeSynergies,
  dueHabitsOn,
  generateInsights,
  levelState,
  questProgress,
  totalXP,
  xpTableFromSettings,
  completionKey,
  habitStreak,
  type ActivityIndex,
  type AIInsight,
  type Habit,
  type HabitCompletion,
  type QuestProgress,
} from '@/domain';
import { useForgeStore } from './useForgeStore';
import { useToday } from '@/hooks/useToday';

/** Stable, memoised activity index — the input to every derived computation. */
export function useActivityIndex(): ActivityIndex {
  const completions = useForgeStore((s) => s.completions);
  const shields = useForgeStore((s) => s.shields.used);
  return useMemo(
    () => buildActivityIndex(completions, shields),
    [completions, shields],
  );
}

export function useWeekStartsOn() {
  return useForgeStore((s) => s.settings.weekStartsOn);
}

export function useActiveHabits(): Habit[] {
  const habits = useForgeStore((s) => s.habits);
  return useMemo(
    () => habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [habits],
  );
}

export function useLevel() {
  const xpLog = useForgeStore((s) => s.xpLog);
  return useMemo(() => levelState(totalXP(xpLog)), [xpLog]);
}

export function useStreak() {
  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  return useMemo(
    () => computeStreaks(habits, index, today, wk),
    [habits, index, today, wk],
  );
}

export interface TodayHabit {
  habit: Habit;
  completion: HabitCompletion | undefined;
  xp: number;
  streak: number;
}

export function useTodayHabits(date?: string): TodayHabit[] {
  const habits = useActiveHabits();
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const day = date ?? today;
  const settings = useForgeStore((s) => s.settings);
  return useMemo(() => {
    const table = xpTableFromSettings(settings);
    return dueHabitsOn(habits, day, index, wk).map((habit) => ({
      habit,
      completion: index.completionsByKey.get(completionKey(habit.id, day)),
      xp: habit.xpOverride ?? table[habit.difficulty],
      streak: habitStreak(habit, index, today, wk).current,
    }));
  }, [habits, day, index, wk, settings, today]);
}

export function useDailyScore(date?: string) {
  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const { current: currentStreak } = useStreak();
  const settings = useForgeStore((s) => s.settings);
  const day = date ?? today;
  return useMemo(
    () =>
      computeDailyScore(
        habits,
        day,
        index,
        currentStreak,
        wk,
        xpTableFromSettings(settings),
      ),
    [habits, day, index, currentStreak, wk, settings],
  );
}

export function useMomentum() {
  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  return useMemo(
    () => computeMomentum(habits, index, today, wk),
    [habits, index, today, wk],
  );
}

export function useBoss() {
  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const settings = useForgeStore((s) => s.settings);
  return useMemo(
    () =>
      computeBossProgress(
        habits,
        today,
        index,
        wk,
        xpTableFromSettings(settings),
      ),
    [habits, index, today, wk, settings],
  );
}

export function useQuests(): QuestProgress[] {
  const quests = useForgeStore((s) => s.quests);
  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  return useMemo(
    () =>
      quests
        .filter(
          (q) => !q.claimedAt || q.periodKey === today || q.period !== 'daily',
        )
        .map((q) => questProgress(q, habits, index, today, wk)),
    [quests, habits, index, today, wk],
  );
}

export function useAttributes() {
  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const { current: currentStreak } = useStreak();
  return useMemo(
    () => computeAttributes(habits, index, today, currentStreak, wk),
    [habits, index, today, currentStreak, wk],
  );
}

export function useSynergies() {
  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  return useMemo(
    () => computeSynergies(habits, index, today, 60, wk),
    [habits, index, today, wk],
  );
}

export function useInsights(): AIInsight[] {
  const habits = useForgeStore((s) => s.habits);
  const completions = useForgeStore((s) => s.completions);
  const dismissed = useForgeStore((s) => s.dismissedInsights);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const streak = useStreak();
  const momentum = useMomentum();
  const synergies = useSynergies();
  return useMemo(() => {
    const hour = new Date().getHours();
    return generateInsights({
      habits,
      completions,
      index,
      streak,
      momentum,
      synergies,
      today,
      hour,
      weekStartsOn: wk,
    }).filter((i) => !dismissed.includes(i.id));
  }, [
    habits,
    completions,
    index,
    streak,
    momentum,
    synergies,
    today,
    wk,
    dismissed,
  ]);
}

export function useUnreadNotificationCount() {
  return useForgeStore(
    useShallow((s) => s.notifications.filter((n) => !n.readAt).length),
  );
}

export function useHabitById(id: string | undefined) {
  return useForgeStore((s) =>
    id ? s.habits.find((h) => h.id === id) : undefined,
  );
}
