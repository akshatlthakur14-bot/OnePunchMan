import type {
  BossResult,
  Category,
  DateKey,
  ForgeNotification,
  Goal,
  Habit,
  HabitCompletion,
  LevelUp,
  Quest,
  Settings,
  ShieldState,
  UnlockedAchievement,
  User,
  WeeklyReview,
  XPTransaction,
} from '@/domain';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SHIELDS,
  DEFAULT_XP_TABLE,
} from '@/domain';

export const SCHEMA_VERSION = 1;

/** The persisted slice of the store. Everything else is derived. */
export interface ForgeData {
  schemaVersion: number;
  user: User | null;
  settings: Settings;
  categories: Category[];
  habits: Habit[];
  completions: HabitCompletion[];
  xpLog: XPTransaction[];
  goals: Goal[];
  quests: Quest[];
  achievements: UnlockedAchievement[];
  bossResults: BossResult[];
  shields: ShieldState;
  levelHistory: LevelUp[];
  notifications: ForgeNotification[];
  reviews: WeeklyReview[];
  dismissedInsights: string[];
  lastReconciledDate: DateKey | null;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  reducedMotion: 'system',
  weekStartsOn: 1,
  notificationsEnabled: false,
  soundEnabled: false,
  autoShield: true,
  xpTable: { ...DEFAULT_XP_TABLE },
};

export function initialData(): ForgeData {
  return {
    schemaVersion: SCHEMA_VERSION,
    user: null,
    settings: { ...DEFAULT_SETTINGS, xpTable: { ...DEFAULT_XP_TABLE } },
    categories: [...DEFAULT_CATEGORIES],
    habits: [],
    completions: [],
    xpLog: [],
    goals: [],
    quests: [],
    achievements: [],
    bossResults: [],
    shields: { ...DEFAULT_SHIELDS, used: [] },
    levelHistory: [],
    notifications: [],
    reviews: [],
    dismissedInsights: [],
    lastReconciledDate: null,
  };
}

/** Forward-compatible migration hook. */
export function migrate(persisted: unknown, version: number): ForgeData {
  const base = initialData();
  if (!persisted || typeof persisted !== 'object') return base;
  const data = { ...base, ...(persisted as Partial<ForgeData>) };
  // v0 → v1: nothing yet. Future migrations go here, keyed on `version`.
  void version;
  data.schemaVersion = SCHEMA_VERSION;
  data.settings = {
    ...DEFAULT_SETTINGS,
    ...data.settings,
    xpTable: { ...DEFAULT_XP_TABLE, ...(data.settings?.xpTable ?? {}) },
  };
  data.shields = {
    ...DEFAULT_SHIELDS,
    ...data.shields,
    used: data.shields?.used ?? [],
  };
  return data;
}
