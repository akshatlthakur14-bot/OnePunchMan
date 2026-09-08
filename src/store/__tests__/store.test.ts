import { beforeEach, describe, expect, it } from 'vitest';
import { useForgeStore } from '../useForgeStore';
import { xpToReachLevel } from '@/domain';

const NOW = new Date(2026, 8, 8, 9, 0, 0); // 2026-09-08 09:00 local

function fresh() {
  useForgeStore.getState().resetAll();
  useForgeStore.getState().completeOnboarding(
    {
      name: 'Test',
      avatar: '⚒️',
      focusAreas: ['fitness'],
      ambition: 'casual',
    },
    [],
    NOW,
  );
}

describe('store: habits and completion', () => {
  beforeEach(fresh);

  it('creates a user and generates no quests without habits', () => {
    const s = useForgeStore.getState();
    expect(s.user?.name).toBe('Test');
    expect(s.quests).toEqual([]);
  });

  it('awards XP, unlocks First Flame and creates quests', () => {
    const s = useForgeStore.getState();
    const h = s.addHabit(
      {
        name: 'Workout',
        icon: 'Dumbbell',
        categoryId: 'fitness',
        accent: 'ember',
        difficulty: 'hard',
        type: 'binary',
        frequency: { kind: 'daily' },
        timeOfDay: 'morning',
        startDate: '2026-09-08',
        attribute: 'fitness',
      },
      NOW,
    );
    expect(useForgeStore.getState().quests.length).toBe(3);
    const result = s.completeHabit(h.id, undefined, undefined, NOW)!;
    expect(result.xp).toBe(40);
    expect(result.streak).toBe(1);
    expect(result.perfectDay).toBe(true);
    expect(result.achievements.map((a) => a.id)).toContain('first-flame');
    // Daily quest: 1 habit due → complete 1 → claimed immediately.
    expect(result.questsCompleted.map((q) => q.period)).toContain('daily');
    const after = useForgeStore.getState();
    const total = after.xpLog.reduce((a, t) => a + t.amount, 0);
    // habit 40 + First Flame 25 + daily quest 100. Monthly consistency must NOT claim on day 1.
    expect(total).toBe(40 + 25 + 100);
    expect(
      after.quests.find((q) => q.period === 'monthly')?.claimedAt,
    ).toBeUndefined();
    expect(after.levelHistory.length).toBeGreaterThan(0);
  });

  it('is idempotent per habit per day and supports undo', () => {
    const s = useForgeStore.getState();
    const h = s.addHabit(
      {
        name: 'Read',
        icon: 'BookOpen',
        categoryId: 'learning',
        accent: 'sky',
        difficulty: 'easy',
        type: 'duration',
        target: 30,
        frequency: { kind: 'daily' },
        timeOfDay: 'evening',
        startDate: '2026-09-08',
        attribute: 'learning',
      },
      NOW,
    );
    expect(s.completeHabit(h.id, undefined, 25, NOW)).not.toBeNull();
    expect(s.completeHabit(h.id, undefined, 25, NOW)).toBeNull();
    expect(useForgeStore.getState().completions).toHaveLength(1);
    expect(useForgeStore.getState().completions[0]!.value).toBe(25);
    s.uncompleteHabit(h.id, '2026-09-08');
    const st = useForgeStore.getState();
    expect(st.completions).toHaveLength(0);
    expect(st.xpLog.some((t) => t.source === 'habit')).toBe(false);
  });

  it('levels up when crossing the threshold', () => {
    const s = useForgeStore.getState();
    const h = s.addHabit(
      {
        name: 'Epic',
        icon: 'Zap',
        categoryId: 'focus',
        accent: 'violet',
        difficulty: 'epic',
        type: 'binary',
        frequency: { kind: 'daily' },
        timeOfDay: 'anytime',
        startDate: '2026-09-01',
        attribute: 'focus',
      },
      NOW,
    );
    // Seed XP just below level 2 (100).
    useForgeStore.setState({
      xpLog: [
        {
          id: 'seed',
          amount: xpToReachLevel(2) - 10,
          source: 'adjustment',
          label: 'seed',
          date: '2026-09-07',
          at: NOW.toISOString(),
        },
      ],
    });
    const r = s.completeHabit(h.id, undefined, undefined, NOW)!;
    expect(r.levelUp?.level).toBeGreaterThanOrEqual(2);
  });
});

describe('store: shields, reconcile, import/export', () => {
  beforeEach(fresh);

  it('uses and limits shields', () => {
    const s = useForgeStore.getState();
    expect(s.shields.available).toBe(1);
    expect(s.useShield('2026-09-07', NOW)).toBe(true);
    expect(useForgeStore.getState().useShield('2026-09-06', NOW)).toBe(false);
    expect(useForgeStore.getState().shields.used.map((u) => u.date)).toEqual([
      '2026-09-07',
    ]);
  });

  it('round-trips data through export/import', () => {
    const s = useForgeStore.getState();
    s.addHabit(
      {
        name: 'A',
        icon: 'Flame',
        categoryId: 'mind',
        accent: 'violet',
        difficulty: 'medium',
        type: 'binary',
        frequency: { kind: 'weekdays' },
        timeOfDay: 'morning',
        startDate: '2026-09-08',
        attribute: 'focus',
      },
      NOW,
    );
    const json = useForgeStore.getState().exportData();
    useForgeStore.getState().resetAll();
    expect(useForgeStore.getState().habits).toHaveLength(0);
    expect(useForgeStore.getState().importData(json)).toBe(true);
    expect(useForgeStore.getState().habits).toHaveLength(1);
    expect(useForgeStore.getState().importData('{"nope":1}')).toBe(false);
    expect(useForgeStore.getState().importData('not json')).toBe(false);
  });

  it('resolves a past boss week and generates a weekly review on reconcile', () => {
    const s = useForgeStore.getState();
    const h = s.addHabit(
      {
        name: 'Epic daily',
        icon: 'Zap',
        categoryId: 'fitness',
        accent: 'ember',
        difficulty: 'epic',
        type: 'binary',
        frequency: { kind: 'daily' },
        timeOfDay: 'anytime',
        startDate: '2026-08-31',
        attribute: 'fitness',
      },
      NOW,
    );
    // Complete every day of last week (Mon 08-31 → Sun 09-06).
    for (let d = 31; d <= 31; d++)
      s.completeHabit(h.id, `2026-08-${d}`, undefined, NOW);
    for (let d = 1; d <= 6; d++)
      s.completeHabit(h.id, `2026-09-0${d}`, undefined, NOW);
    useForgeStore.getState().reconcile(NOW);
    const st = useForgeStore.getState();
    const lastWeek = st.bossResults.find((b) => b.weekKey === '2026-W36');
    expect(lastWeek).toBeDefined();
    expect(lastWeek!.defeated).toBe(true);
    expect(st.xpLog.some((t) => t.source === 'boss')).toBe(true);
    expect(st.reviews.some((r) => r.weekKey === '2026-W36')).toBe(true);
    // Reconcile is idempotent.
    useForgeStore.getState().reconcile(NOW);
    expect(
      useForgeStore
        .getState()
        .bossResults.filter((b) => b.weekKey === '2026-W36'),
    ).toHaveLength(1);
    expect(
      useForgeStore.getState().xpLog.filter((t) => t.source === 'boss'),
    ).toHaveLength(1);
  });
});
