import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  AchievementSpec,
  Ambition,
  CategoryId,
  DateKey,
  Goal,
  Habit,
  HabitCompletion,
  LevelUp,
  Quest,
  Settings,
  User,
  XPSource,
  XPTransaction,
} from '@/domain';
import {
  bossForWeek,
  completionKey,
  dueHabitsOn,
  bossHP,
  bossDamageInWeek,
  bossRewardXP,
  buildActivityIndex,
  computeStreaks,
  generateQuests,
  generateWeeklyReview,
  isQuestExpired,
  levelFromXP,
  levelState,
  newId,
  newlyUnlocked,
  nowISO,
  periodKeyFor,
  questProgress,
  rankForLevel,
  SHIELD_EARN_EVERY,
  SHIELD_MAX,
  startOfWeek,
  starterToHabit,
  todayKey,
  totalXP,
  weekKeyOf,
  xpForHabit,
  xpTableFromSettings,
  addDays,
  endOfWeek,
  findRecoverableDay,
  type StarterHabit,
  isMilestone,
} from '@/domain';
import { createStorage, STORAGE_KEY } from './storage';
import { initialData, migrate, SCHEMA_VERSION, type ForgeData } from './state';

/** Everything the UI needs to celebrate a completion. */
export interface CompletionResult {
  completion: HabitCompletion;
  xp: number;
  levelUp?: LevelUp;
  achievements: AchievementSpec[];
  questsCompleted: Quest[];
  bossDefeatedNow: boolean;
  streak: number;
  streakMilestone: number | null;
  perfectDay: boolean;
}

export type HabitInput = Omit<
  Habit,
  'id' | 'createdAt' | 'updatedAt' | 'order' | 'archived'
> &
  Partial<Pick<Habit, 'archived' | 'order'>>;

export type GoalInput = Omit<Goal, 'id' | 'createdAt'>;

export interface ForgeActions {
  completeOnboarding: (
    input: {
      name: string;
      avatar: string;
      focusAreas: CategoryId[];
      ambition: Ambition;
    },
    starters: StarterHabit[],
    now?: Date,
  ) => void;
  addHabit: (input: HabitInput, now?: Date) => Habit;
  updateHabit: (id: string, patch: Partial<HabitInput>, now?: Date) => void;
  archiveHabit: (id: string, archived?: boolean, now?: Date) => void;
  deleteHabit: (id: string) => void;
  reorderHabits: (ids: string[]) => void;
  completeHabit: (
    habitId: string,
    date?: DateKey,
    value?: number,
    now?: Date,
  ) => CompletionResult | null;
  uncompleteHabit: (habitId: string, date?: DateKey) => void;
  addGoal: (input: GoalInput, now?: Date) => Goal;
  updateGoal: (id: string, patch: Partial<GoalInput>) => void;
  deleteGoal: (id: string) => void;
  useShield: (date: DateKey, now?: Date) => boolean;
  markNotificationsRead: (now?: Date) => void;
  pushNotifications: (items: ForgeData['notifications']) => void;
  dismissInsight: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateProfile: (
    patch: Partial<Pick<User, 'name' | 'avatar' | 'ambition' | 'focusAreas'>>,
  ) => void;
  /** Runs period rollovers (quests, boss, reviews, shields). Idempotent. */
  reconcile: (now?: Date) => void;
  importData: (data: unknown) => boolean;
  exportData: () => string;
  resetAll: () => void;
}

export type ForgeStore = ForgeData & ForgeActions;

// ───────────────────────────────────────────────────────────────── helpers

function xpTx(
  amount: number,
  source: XPSource,
  label: string,
  date: DateKey,
  at: string,
  refId?: string,
): XPTransaction {
  return { id: newId('xp'), amount, source, label, date, at, refId };
}

function levelUpsBetween(before: number, after: number, at: string): LevelUp[] {
  const from = levelFromXP(before);
  const to = levelFromXP(after);
  const ups: LevelUp[] = [];
  for (let l = from + 1; l <= to; l++) {
    ups.push({ level: l, rank: rankForLevel(l), at });
  }
  return ups;
}

/** Awards XP for any complete-but-unclaimed quests. Returns the claimed quests. */
function settleQuests(
  data: ForgeData,
  today: DateKey,
  at: string,
): { quests: Quest[]; xpLog: XPTransaction[]; claimed: Quest[] } {
  const index = buildActivityIndex(data.completions, data.shields.used);
  const claimed: Quest[] = [];
  const xpLog = [...data.xpLog];
  const quests = data.quests.map((q) => {
    if (q.claimedAt) return q;
    const p = questProgress(
      q,
      data.habits,
      index,
      today,
      data.settings.weekStartsOn,
    );
    if (!p.complete) return q;
    claimed.push(q);
    xpLog.push(
      xpTx(q.reward.xp, 'quest', `Quest: ${q.title}`, today, at, q.id),
    );
    return { ...q, claimedAt: at };
  });
  return { quests, xpLog, claimed };
}

function checkAchievements(
  data: ForgeData,
  today: DateKey,
  at: string,
): {
  unlocked: AchievementSpec[];
  xpLog: XPTransaction[];
  achievements: ForgeData['achievements'];
} {
  const index = buildActivityIndex(data.completions, data.shields.used);
  const streak = computeStreaks(
    data.habits,
    index,
    today,
    data.settings.weekStartsOn,
  );
  const level = levelState(totalXP(data.xpLog));
  const unlockedIds = new Set(data.achievements.map((a) => a.id));
  const unlocked = newlyUnlocked(
    {
      habits: data.habits,
      completions: data.completions,
      index,
      streak,
      level,
      today,
      bossesDefeated: data.bossResults.filter((b) => b.defeated).length,
      questsCompleted: data.quests.filter((q) => q.claimedAt).length,
      weekStartsOn: data.settings.weekStartsOn,
    },
    unlockedIds,
  );
  const xpLog = [...data.xpLog];
  for (const a of unlocked) {
    xpLog.push(
      xpTx(a.xp, 'achievement', `Achievement: ${a.name}`, today, at, a.id),
    );
  }
  return {
    unlocked,
    xpLog,
    achievements: [
      ...data.achievements,
      ...unlocked.map((a) => ({ id: a.id, unlockedAt: at })),
    ],
  };
}

// ───────────────────────────────────────────────────────────────── store

export const useForgeStore = create<ForgeStore>()(
  persist(
    (set, get) => ({
      ...initialData(),

      completeOnboarding: (input, starters, now = new Date()) => {
        const at = nowISO(now);
        const today = todayKey(now);
        const habits = starters.map((s, i) =>
          starterToHabit(s, newId('h'), today, at, i),
        );
        set({
          user: {
            id: newId('u'),
            name: input.name.trim() || 'Forger',
            avatar: input.avatar,
            focusAreas: input.focusAreas,
            ambition: input.ambition,
            createdAt: at,
          },
          habits,
        });
        get().reconcile(now);
      },

      addHabit: (input, now = new Date()) => {
        const at = nowISO(now);
        const habit: Habit = {
          ...input,
          id: newId('h'),
          archived: input.archived ?? false,
          order: input.order ?? get().habits.length,
          createdAt: at,
          updatedAt: at,
        };
        set((s) => ({ habits: [...s.habits, habit] }));
        get().reconcile(now);
        return habit;
      },

      updateHabit: (id, patch, now = new Date()) => {
        const at = nowISO(now);
        set((s) => ({
          habits: s.habits.map((h) =>
            h.id === id ? { ...h, ...patch, updatedAt: at } : h,
          ),
        }));
      },

      archiveHabit: (id, archived = true, now = new Date()) => {
        get().updateHabit(id, { archived }, now);
      },

      deleteHabit: (id) => {
        set((s) => ({
          habits: s.habits.filter((h) => h.id !== id),
          completions: s.completions.filter((c) => c.habitId !== id),
          goals: s.goals.map((g) => ({
            ...g,
            habitIds: g.habitIds.filter((x) => x !== id),
          })),
        }));
      },

      reorderHabits: (ids) => {
        const order = new Map(ids.map((id, i) => [id, i]));
        set((s) => ({
          habits: s.habits.map((h) => ({
            ...h,
            order: order.get(h.id) ?? h.order,
          })),
        }));
      },

      completeHabit: (habitId, date, value, now = new Date()) => {
        const state = get();
        const habit = state.habits.find((h) => h.id === habitId);
        if (!habit) return null;
        const day = date ?? todayKey(now);
        const at = nowISO(now);
        if (
          state.completions.some((c) => c.habitId === habitId && c.date === day)
        ) {
          return null;
        }
        const table = xpTableFromSettings(state.settings);
        const xp = xpForHabit(habit, table);
        const completion: HabitCompletion = {
          id: newId('c'),
          habitId,
          date: day,
          completedAt: at,
          value:
            value ??
            (habit.type === 'binary' || habit.type === 'time'
              ? undefined
              : habit.target),
          xp,
        };

        const before = totalXP(state.xpLog);
        let data: ForgeData = {
          ...state,
          completions: [...state.completions, completion],
          xpLog: [
            ...state.xpLog,
            xpTx(xp, 'habit', habit.name, day, at, completion.id),
          ],
        };

        // Streak milestone bonus.
        let index = buildActivityIndex(data.completions, data.shields.used);
        const wk = data.settings.weekStartsOn;
        const streakNow = computeStreaks(data.habits, index, day, wk);
        const prevIndex = buildActivityIndex(
          state.completions,
          state.shields.used,
        );
        const streakBefore = computeStreaks(state.habits, prevIndex, day, wk);
        let streakMilestone: number | null = null;
        if (
          streakNow.current > streakBefore.current &&
          isMilestone(streakNow.current)
        ) {
          streakMilestone = streakNow.current;
          const bonus = streakNow.current * 5;
          data.xpLog = [
            ...data.xpLog,
            xpTx(
              bonus,
              'milestone',
              `${streakNow.current}-day streak`,
              day,
              at,
            ),
          ];
        }

        // Shields: +1 for every SHIELD_EARN_EVERY consecutive streak days (cap).
        if (streakNow.current > streakBefore.current) {
          const earned = data.shields.earnedFromStreakDays + 1;
          let available = data.shields.available;
          let counter = earned;
          if (counter >= SHIELD_EARN_EVERY) {
            counter = 0;
            available = Math.min(SHIELD_MAX, available + 1);
          }
          data.shields = {
            ...data.shields,
            available,
            earnedFromStreakDays: counter,
          };
        }

        // Quests.
        const settled = settleQuests(data, day, at);
        data = { ...data, quests: settled.quests, xpLog: settled.xpLog };

        // Boss defeated this very completion?
        index = buildActivityIndex(data.completions, data.shields.used);
        const weekStart = startOfWeek(day, wk);
        const boss = bossForWeek(weekKeyOf(day, wk));
        const hp = bossHP(data.habits, weekStart, index, wk, table);
        const dmgNow = bossDamageInWeek(
          data.habits,
          weekStart,
          index,
          boss,
          wk,
        );
        const dmgBefore = bossDamageInWeek(
          state.habits,
          weekStart,
          prevIndex,
          boss,
          wk,
        );
        const bossDefeatedNow = dmgBefore < hp && dmgNow >= hp;

        // Achievements.
        const ach = checkAchievements(data, day, at);
        data = { ...data, xpLog: ach.xpLog, achievements: ach.achievements };

        // Level ups.
        const after = totalXP(data.xpLog);
        const ups = levelUpsBetween(before, after, at);
        if (ups.length) data.levelHistory = [...data.levelHistory, ...ups];

        // Perfect day?
        const dueToday = dueHabitsOn(
          data.habits.filter((h) => !h.archived),
          day,
          index,
          wk,
        );
        const perfectDay =
          dueToday.length > 0 &&
          dueToday.every((h) =>
            index.completionsByKey.has(completionKey(h.id, day)),
          );

        set({
          completions: data.completions,
          xpLog: data.xpLog,
          quests: data.quests,
          achievements: data.achievements,
          levelHistory: data.levelHistory,
          shields: data.shields,
        });

        return {
          completion,
          xp,
          levelUp: ups[ups.length - 1],
          achievements: ach.unlocked,
          questsCompleted: settled.claimed,
          bossDefeatedNow,
          streak: streakNow.current,
          streakMilestone,
          perfectDay,
        };
      },

      uncompleteHabit: (habitId, date) => {
        const day = date ?? todayKey();
        set((s) => {
          const completion = s.completions.find(
            (c) => c.habitId === habitId && c.date === day,
          );
          if (!completion) return {};
          return {
            completions: s.completions.filter((c) => c.id !== completion.id),
            // Remove the XP for this completion; quest/achievement XP is kept (no clawbacks).
            xpLog: s.xpLog.filter(
              (t) => !(t.source === 'habit' && t.refId === completion.id),
            ),
          };
        });
      },

      addGoal: (input, now = new Date()) => {
        const goal: Goal = { ...input, id: newId('g'), createdAt: nowISO(now) };
        set((s) => ({ goals: [...s.goals, goal] }));
        return goal;
      },

      updateGoal: (id, patch) => {
        set((s) => ({
          goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
        }));
      },

      deleteGoal: (id) => {
        set((s) => ({
          goals: s.goals.filter((g) => g.id !== id),
          habits: s.habits.map((h) =>
            h.goalId === id ? { ...h, goalId: undefined } : h,
          ),
        }));
      },

      useShield: (date, now = new Date()) => {
        const s = get();
        if (s.shields.available <= 0) return false;
        if (s.shields.used.some((u) => u.date === date)) return false;
        set({
          shields: {
            ...s.shields,
            available: s.shields.available - 1,
            used: [...s.shields.used, { date, usedAt: nowISO(now) }],
          },
        });
        return true;
      },

      markNotificationsRead: (now = new Date()) => {
        const at = nowISO(now);
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.readAt ? n : { ...n, readAt: at },
          ),
        }));
      },

      pushNotifications: (items) => {
        set((s) => {
          const existing = new Set(s.notifications.map((n) => n.id));
          const fresh = items.filter((n) => !existing.has(n.id));
          if (fresh.length === 0) return {};
          return { notifications: [...fresh, ...s.notifications].slice(0, 50) };
        });
      },

      dismissInsight: (id) => {
        set((s) => ({
          dismissedInsights: [...new Set([...s.dismissedInsights, id])].slice(
            -100,
          ),
        }));
      },

      updateSettings: (patch) => {
        set((s) => ({ settings: { ...s.settings, ...patch } }));
      },

      updateProfile: (patch) => {
        set((s) => (s.user ? { user: { ...s.user, ...patch } } : {}));
      },

      reconcile: (now = new Date()) => {
        const s = get();
        if (!s.user) return;
        const today = todayKey(now);
        const at = nowISO(now);
        const wk = s.settings.weekStartsOn;
        const table = xpTableFromSettings(s.settings);
        let data: ForgeData = { ...s };
        let index = buildActivityIndex(data.completions, data.shields.used);

        // 1. Settle any complete-but-unclaimed quests (including expired ones).
        const settled = settleQuests(data, today, at);
        data = { ...data, quests: settled.quests, xpLog: settled.xpLog };

        // 2. Drop expired unclaimed quests, ensure current-period quests exist.
        const kept = data.quests.filter(
          (q) => q.claimedAt || !isQuestExpired(q, today, wk),
        );
        const generated = generateQuests(data.habits, today, index, wk);
        const have = new Set(kept.map((q) => q.id));
        const fresh = generated.filter((q) => !have.has(q.id));
        // Keep only the last ~40 claimed quests to bound storage.
        const claimedOld = kept.filter((q) => q.claimedAt).slice(-40);
        const open = kept.filter(
          (q) =>
            !q.claimedAt && periodKeyFor(q.period, today, wk) === q.periodKey,
        );
        data.quests = [...claimedOld, ...open, ...fresh];

        // 3. Resolve past boss weeks that haven't been resolved.
        const firstDate = data.habits.reduce<DateKey | null>(
          (m, h) => (m === null || h.startDate < m ? h.startDate : m),
          null,
        );
        if (firstDate) {
          let weekStart = startOfWeek(firstDate, wk);
          const currentWeekStart = startOfWeek(today, wk);
          const results = [...data.bossResults];
          let xpLog = data.xpLog;
          let guard = 0;
          while (weekStart < currentWeekStart && guard++ < 520) {
            const key = weekKeyOf(weekStart, wk);
            const existingIdx = results.findIndex((b) => b.weekKey === key);
            const existing =
              existingIdx >= 0 ? results[existingIdx] : undefined;
            // A defeated week is final. A survived week is re-evaluated so that
            // back-filled completions can still win it.
            if (!existing?.defeated) {
              const boss = bossForWeek(key);
              const hp =
                existing?.hp ??
                bossHP(data.habits, weekStart, index, wk, table);
              const damage = bossDamageInWeek(
                data.habits,
                weekStart,
                index,
                boss,
                wk,
              );
              const defeated = damage >= hp;
              const rewardXP = defeated ? bossRewardXP(hp) : 0;
              const result = {
                weekKey: key,
                bossId: boss.id,
                hp,
                damage,
                defeated,
                resolvedAt: at,
                rewardXP,
              };
              if (existing) results[existingIdx] = result;
              else results.push(result);
              if (defeated) {
                xpLog = [
                  ...xpLog,
                  xpTx(
                    rewardXP,
                    'boss',
                    `Defeated ${boss.name}`,
                    endOfWeek(weekStart, wk),
                    at,
                    key,
                  ),
                ];
              }
            }
            weekStart = addDays(weekStart, 7);
          }
          data = { ...data, bossResults: results, xpLog };
        }

        // 4. Weekly review for last week (once).
        {
          const lastWeekDay = addDays(startOfWeek(today, wk), -1);
          const key = weekKeyOf(lastWeekDay, wk);
          const hasHistory = data.completions.some(
            (c) => c.date <= endOfWeek(lastWeekDay, wk),
          );
          if (hasHistory && !data.reviews.some((r) => r.weekKey === key)) {
            const boss = data.bossResults.find((b) => b.weekKey === key);
            const review = generateWeeklyReview(
              data.habits,
              data.completions,
              index,
              lastWeekDay,
              boss,
              wk,
            );
            data.reviews = [...data.reviews, review].slice(-26);
          }
        }

        // 5. Auto-shield: protect a freshly broken streak if enabled.
        if (data.settings.autoShield && data.shields.available > 0) {
          const broken = findRecoverableDay(data.habits, index, today, wk, 1);
          if (broken && !data.shields.used.some((u) => u.date === broken)) {
            const streakBefore = computeStreaks(
              data.habits,
              index,
              addDays(broken, -1),
              wk,
            );
            if (streakBefore.current >= 3) {
              data.shields = {
                ...data.shields,
                available: data.shields.available - 1,
                used: [...data.shields.used, { date: broken, usedAt: at }],
              };
              index = buildActivityIndex(data.completions, data.shields.used);
              data.notifications = [
                {
                  id: `shield:${broken}`,
                  kind: 'system',
                  title: 'Forge Shield used',
                  body: `Your streak was protected on ${broken}. ${data.shields.available} shield${data.shields.available === 1 ? '' : 's'} left.`,
                  createdAt: at,
                  to: '/profile',
                },
                ...data.notifications,
              ];
            }
          }
        }

        // 6. Achievements & level-ups from any XP awarded above.
        const before = totalXP(s.xpLog);
        const ach = checkAchievements(data, today, at);
        data = { ...data, xpLog: ach.xpLog, achievements: ach.achievements };
        const after = totalXP(data.xpLog);
        const ups = levelUpsBetween(before, after, at);
        if (ups.length) data.levelHistory = [...data.levelHistory, ...ups];

        set({
          quests: data.quests,
          xpLog: data.xpLog,
          bossResults: data.bossResults,
          reviews: data.reviews,
          shields: data.shields,
          notifications: data.notifications,
          achievements: data.achievements,
          levelHistory: data.levelHistory,
          lastReconciledDate: today,
        });
      },

      importData: (raw) => {
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          const payload =
            parsed && typeof parsed === 'object' && 'state' in parsed
              ? parsed.state
              : parsed;
          if (
            !payload ||
            typeof payload !== 'object' ||
            !Array.isArray((payload as ForgeData).habits)
          ) {
            return false;
          }
          const data = migrate(
            payload,
            (payload as ForgeData).schemaVersion ?? 0,
          );
          set({ ...data });
          get().reconcile();
          return true;
        } catch {
          return false;
        }
      },

      exportData: () => {
        const s = get();
        const data: ForgeData = {
          schemaVersion: s.schemaVersion,
          user: s.user,
          settings: s.settings,
          categories: s.categories,
          habits: s.habits,
          completions: s.completions,
          xpLog: s.xpLog,
          goals: s.goals,
          quests: s.quests,
          achievements: s.achievements,
          bossResults: s.bossResults,
          shields: s.shields,
          levelHistory: s.levelHistory,
          notifications: s.notifications,
          reviews: s.reviews,
          dismissedInsights: s.dismissedInsights,
          lastReconciledDate: s.lastReconciledDate,
        };
        return JSON.stringify(data, null, 2);
      },

      resetAll: () => {
        set({ ...initialData() });
      },
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => createStorage()),
      migrate: (persisted, version) =>
        migrate(persisted, version) as unknown as ForgeStore,
      partialize: (s) => ({
        schemaVersion: s.schemaVersion,
        user: s.user,
        settings: s.settings,
        categories: s.categories,
        habits: s.habits,
        completions: s.completions,
        xpLog: s.xpLog,
        goals: s.goals,
        quests: s.quests,
        achievements: s.achievements,
        bossResults: s.bossResults,
        shields: s.shields,
        levelHistory: s.levelHistory,
        notifications: s.notifications,
        reviews: s.reviews,
        dismissedInsights: s.dismissedInsights,
        lastReconciledDate: s.lastReconciledDate,
      }),
    },
  ),
);
