/**
 * Deterministic seed data for E2E tests and screenshots.
 * Writes directly in the zustand-persist envelope FORGE reads from localStorage.
 */
import type { Page } from '@playwright/test';

const STORAGE_KEY = 'forge:v1';

function pad(n: number) {
  return String(n).padStart(2, '0');
}
function key(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function addDays(k: string, n: number) {
  const [y, m, d] = k.split('-').map(Number) as [number, number, number];
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return key(dt);
}

/** Mulberry32 — deterministic PRNG. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SeedOptions {
  /** Days of history to generate (default 45). */
  days?: number;
  /** Whether today's habits are already completed (default: partially). */
  todayCompleted?: 'none' | 'partial' | 'all';
  /** Base completion probability. */
  rate?: number;
  /** Total XP floor (adds an adjustment transaction). */
  minXP?: number;
  /** Leave a gap yesterday so the shield prompt shows. */
  missYesterday?: boolean;
}

const HABITS = [
  {
    id: 'h_workout',
    name: 'Workout',
    icon: 'Dumbbell',
    categoryId: 'fitness',
    accent: 'ember',
    difficulty: 'hard',
    type: 'duration',
    target: 45,
    unit: 'min',
    timeOfDay: 'morning',
    attribute: 'fitness',
    frequency: { kind: 'perWeek', times: 5 },
    rate: 0.85,
  },
  {
    id: 'h_read',
    name: 'Read',
    icon: 'BookOpen',
    categoryId: 'learning',
    accent: 'sky',
    difficulty: 'medium',
    type: 'duration',
    target: 30,
    unit: 'min',
    timeOfDay: 'evening',
    attribute: 'learning',
    frequency: { kind: 'daily' },
    rate: 0.6,
  },
  {
    id: 'h_meditate',
    name: 'Meditate',
    icon: 'Brain',
    categoryId: 'mind',
    accent: 'violet',
    difficulty: 'easy',
    type: 'duration',
    target: 10,
    unit: 'min',
    timeOfDay: 'morning',
    attribute: 'focus',
    frequency: { kind: 'daily' },
    rate: 0.9,
  },
  {
    id: 'h_run',
    name: 'Run 5 km',
    icon: 'Footprints',
    categoryId: 'fitness',
    accent: 'ember',
    difficulty: 'hard',
    type: 'quantity',
    target: 5,
    unit: 'km',
    timeOfDay: 'morning',
    attribute: 'fitness',
    frequency: { kind: 'perWeek', times: 3 },
    rate: 0.7,
  },
  {
    id: 'h_sleep',
    name: 'Sleep before 11 PM',
    icon: 'Moon',
    categoryId: 'recovery',
    accent: 'slate',
    difficulty: 'medium',
    type: 'time',
    timeTarget: '23:00',
    timeOfDay: 'evening',
    attribute: 'recovery',
    frequency: { kind: 'daily' },
    rate: 0.75,
  },
  {
    id: 'h_deepwork',
    name: 'Deep work block',
    icon: 'Crosshair',
    categoryId: 'career',
    accent: 'gold',
    difficulty: 'epic',
    type: 'duration',
    target: 90,
    unit: 'min',
    timeOfDay: 'afternoon',
    attribute: 'discipline',
    frequency: { kind: 'weekdays' },
    rate: 0.65,
  },
] as const;

const XP = { easy: 10, medium: 20, hard: 40, epic: 75 } as const;

export function buildSeed(opts: SeedOptions = {}) {
  const days = opts.days ?? 45;
  const todayCompleted = opts.todayCompleted ?? 'partial';
  const random = rng(42);
  const today = key(new Date());
  const start = addDays(today, -days);
  const createdAt = `${start}T08:00:00.000Z`;

  const habits = HABITS.map((h, i) => ({
    id: h.id,
    name: h.name,
    icon: h.icon,
    categoryId: h.categoryId,
    accent: h.accent,
    difficulty: h.difficulty,
    type: h.type,
    frequency: h.frequency,
    target: 'target' in h ? h.target : undefined,
    unit: 'unit' in h ? h.unit : undefined,
    timeTarget: 'timeTarget' in h ? h.timeTarget : undefined,
    timeOfDay: h.timeOfDay,
    startDate: start,
    attribute: h.attribute,
    archived: false,
    createdAt,
    updatedAt: createdAt,
    order: i,
  }));

  const completions: unknown[] = [];
  const xpLog: unknown[] = [];
  const weekQuota = new Map<string, number>();
  let c = 0;
  for (let i = days; i >= 0; i--) {
    const date = addDays(today, -i);
    const dow = new Date(date + 'T00:00:00').getDay();
    const isToday = i === 0;
    if (opts.missYesterday && i === 1) continue;
    // Momentum: recent 7 days a bit better than the week before.
    const recencyBoost = i <= 7 ? 0.1 : i <= 14 ? -0.08 : 0;
    let doneToday = 0;
    for (const h of HABITS) {
      const f = h.frequency;
      if (f.kind === 'weekdays' && (dow === 0 || dow === 6)) continue;
      if (f.kind === 'perWeek') {
        // Monday-start week key
        const monday = addDays(date, -((dow + 6) % 7));
        const k = `${h.id}:${monday}`;
        if ((weekQuota.get(k) ?? 0) >= f.times) continue;
        if (random() < 0.25) continue;
        weekQuota.set(k, (weekQuota.get(k) ?? 0) + 1);
      }
      if (isToday) {
        if (todayCompleted === 'none') continue;
        if (todayCompleted === 'partial' && doneToday >= 3) continue;
      } else {
        const p = Math.min(0.98, (opts.rate ?? h.rate) + recencyBoost);
        if (random() > p) continue;
      }
      doneToday++;
      const hour =
        h.timeOfDay === 'morning'
          ? 7 + Math.floor(random() * 3)
          : h.timeOfDay === 'evening'
            ? 19 + Math.floor(random() * 3)
            : 13 + Math.floor(random() * 3);
      const xp = XP[h.difficulty];
      const id = `c_${c++}`;
      completions.push({
        id,
        habitId: h.id,
        date,
        completedAt: `${date}T${pad(hour)}:${pad(Math.floor(random() * 60))}:00`,
        value: 'target' in h ? h.target : undefined,
        xp,
      });
      xpLog.push({
        id: `xp_${id}`,
        amount: xp,
        source: 'habit',
        label: h.name,
        date,
        at: `${date}T${pad(hour)}:05:00`,
        refId: id,
      });
    }
  }
  if (opts.minXP) {
    const total = (xpLog as Array<{ amount: number }>).reduce(
      (s, t) => s + t.amount,
      0,
    );
    if (total < opts.minXP) {
      xpLog.push({
        id: 'xp_seed',
        amount: opts.minXP - total,
        source: 'adjustment',
        label: 'Imported progress',
        date: start,
        at: createdAt,
      });
    }
  }

  const state = {
    schemaVersion: 1,
    user: {
      id: 'u_seed',
      name: 'Ava',
      avatar: '⚒️',
      focusAreas: ['fitness', 'learning', 'mind'],
      ambition: 'balanced',
      createdAt,
    },
    settings: {
      theme: 'dark',
      reducedMotion: 'system',
      weekStartsOn: 1,
      notificationsEnabled: false,
      soundEnabled: false,
      autoShield: false,
      xpTable: { ...XP },
    },
    categories: [],
    habits,
    completions,
    xpLog,
    goals: [
      {
        id: 'g_half',
        title: 'Run a half marathon',
        icon: 'Mountain',
        attribute: 'fitness',
        habitIds: ['h_run', 'h_workout', 'h_sleep'],
        targetSessions: 120,
        startDate: start,
        targetDate: addDays(today, 120),
        createdAt,
      },
    ],
    quests: [],
    achievements: [],
    bossResults: [],
    shields: { available: 2, max: 3, used: [], earnedFromStreakDays: 3 },
    levelHistory: [],
    notifications: [],
    reviews: [],
    dismissedInsights: [],
    lastReconciledDate: null,
  };
  // `categories: []` would wipe defaults — omit so migrate() fills them.
  delete (state as { categories?: unknown }).categories;
  return { state, version: 1 };
}

/**
 * Init scripts run on *every* navigation, so the seed is applied once per tab
 * (tracked in sessionStorage) and later navigations keep the app's own state.
 */
export async function seed(page: Page, opts?: SeedOptions) {
  const payload = JSON.stringify(buildSeed(opts));
  await page.addInitScript(
    ([k, v]) => {
      if (window.sessionStorage.getItem('forge:e2e-seeded')) return;
      window.sessionStorage.setItem('forge:e2e-seeded', '1');
      window.localStorage.setItem(k, v);
    },
    [STORAGE_KEY, payload] as const,
  );
}

export async function clearStorage(page: Page) {
  await page.addInitScript((k) => {
    if (window.sessionStorage.getItem('forge:e2e-seeded')) return;
    window.sessionStorage.setItem('forge:e2e-seeded', '1');
    window.localStorage.removeItem(k);
  }, STORAGE_KEY);
}
