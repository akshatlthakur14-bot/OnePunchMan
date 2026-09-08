/**
 * FORGE domain model.
 *
 * Everything here is plain, serialisable data. The domain engines in this
 * folder are pure functions over these types so they can be unit-tested and,
 * later, executed on a server for validation.
 *
 * Dates are stored as ISO `DateKey` strings (YYYY-MM-DD, local time) for
 * calendar semantics and as ISO timestamps for exact moments.
 */

/** Local calendar day, e.g. "2026-09-08". */
export type DateKey = string;
/** ISO 8601 timestamp. */
export type ISOTimestamp = string;
/** ISO week key, e.g. "2026-W37" (weeks start on Monday). */
export type WeekKey = string;
/** Month key, e.g. "2026-09". */
export type MonthKey = string;

export type Id = string;

// ───────────────────────────────────────────────────────────────── categories

export type CategoryId =
  | 'fitness'
  | 'health'
  | 'learning'
  | 'career'
  | 'focus'
  | 'finance'
  | 'relationships'
  | 'mind'
  | 'recovery'
  | 'personal'
  | (string & {});

export interface Category {
  id: CategoryId;
  name: string;
  /** Tailwind-independent accent token, see design tokens. */
  accent: Accent;
  icon: string;
  custom?: boolean;
}

export type Accent =
  | 'ember'
  | 'gold'
  | 'sky'
  | 'violet'
  | 'mint'
  | 'rose'
  | 'slate'
  | 'lime';

// ───────────────────────────────────────────────────────────────── attributes

export type AttributeId =
  | 'fitness'
  | 'focus'
  | 'discipline'
  | 'learning'
  | 'consistency'
  | 'recovery';

export interface AttributeSnapshot {
  id: AttributeId;
  score: number; // 0..100
  /** Change versus the previous 30-day window. */
  trend: number;
  /** Habits contributing, sorted by contribution. */
  contributors: Array<{ habitId: Id; xp: number }>;
}

// ───────────────────────────────────────────────────────────────── habits

export type Difficulty = 'easy' | 'medium' | 'hard' | 'epic';

export type HabitType = 'binary' | 'quantity' | 'duration' | 'time';

export type Frequency =
  | { kind: 'daily' }
  | { kind: 'weekdays' }
  | { kind: 'weekends' }
  /** 0 = Sunday … 6 = Saturday */
  | { kind: 'days'; days: number[] }
  | { kind: 'perWeek'; times: number };

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export interface Habit {
  id: Id;
  name: string;
  description?: string;
  icon: string;
  categoryId: CategoryId;
  accent: Accent;
  difficulty: Difficulty;
  /** Overrides the default XP for the difficulty when set. */
  xpOverride?: number;
  type: HabitType;
  frequency: Frequency;
  /** Numeric target for quantity/duration habits (duration in minutes). */
  target?: number;
  unit?: string;
  /** "HH:MM" local; for `time` habits it is the deadline (e.g. sleep by 23:00). */
  timeTarget?: string;
  timeOfDay: TimeOfDay;
  reminder?: string; // "HH:MM"
  startDate: DateKey;
  endDate?: DateKey;
  goalId?: Id;
  attribute: AttributeId;
  notes?: string;
  archived: boolean;
  createdAt: ISOTimestamp;
  updatedAt: ISOTimestamp;
  order: number;
}

export interface HabitCompletion {
  id: Id;
  habitId: Id;
  date: DateKey;
  completedAt: ISOTimestamp;
  /** Logged value for quantity/duration habits. */
  value?: number;
  xp: number;
  note?: string;
}

// ───────────────────────────────────────────────────────────────── goals

export interface Goal {
  id: Id;
  title: string;
  description?: string;
  icon: string;
  attribute: AttributeId;
  habitIds: Id[];
  /** Optional total sessions to complete; otherwise progress = consistency. */
  targetSessions?: number;
  startDate: DateKey;
  targetDate?: DateKey;
  completedAt?: ISOTimestamp;
  createdAt: ISOTimestamp;
}

// ───────────────────────────────────────────────────────────────── xp / levels

export type XPSource =
  | 'habit'
  | 'quest'
  | 'boss'
  | 'achievement'
  | 'milestone'
  | 'adjustment';

export interface XPTransaction {
  id: Id;
  amount: number;
  source: XPSource;
  refId?: Id;
  date: DateKey;
  at: ISOTimestamp;
  label: string;
}

export type Rank =
  | 'ROOKIE'
  | 'DISCIPLINED'
  | 'WARRIOR'
  | 'ELITE'
  | 'MASTER'
  | 'LEGEND';

export interface LevelUp {
  level: number;
  rank: Rank;
  at: ISOTimestamp;
}

export interface LevelState {
  level: number;
  rank: Rank;
  totalXP: number;
  xpIntoLevel: number;
  xpForLevel: number;
  progress: number; // 0..1
  title: string;
}

// ───────────────────────────────────────────────────────────────── streaks

export interface StreakState {
  current: number;
  longest: number;
  /** Consecutive weeks with at least one perfect day. */
  weekly: number;
  perfectDays: number;
  /** Whether today is already counted in `current`. */
  todayCounted: boolean;
  /** True if a completion today is required to keep the streak alive. */
  atRisk: boolean;
  lastActiveDate?: DateKey;
}

export interface ShieldUse {
  date: DateKey;
  usedAt: ISOTimestamp;
}

export interface ShieldState {
  available: number;
  max: number;
  used: ShieldUse[];
  /** Streak days accumulated towards the next shield. */
  earnedFromStreakDays: number;
}

// ───────────────────────────────────────────────────────────────── quests

export type QuestPeriod = 'daily' | 'weekly' | 'monthly';

export type QuestRule =
  | { kind: 'completeHabits'; count: number }
  | { kind: 'consistency'; percent: number }
  | { kind: 'perfectDays'; count: number }
  | { kind: 'categorySessions'; categoryId: CategoryId; count: number };

export interface QuestReward {
  xp: number;
  badgeId?: string;
}

export interface Quest {
  id: Id;
  period: QuestPeriod;
  /** DateKey, WeekKey or MonthKey depending on period. */
  periodKey: string;
  title: string;
  description: string;
  rule: QuestRule;
  reward: QuestReward;
  claimedAt?: ISOTimestamp;
}

export interface QuestProgress {
  quest: Quest;
  current: number;
  target: number;
  progress: number; // 0..1
  complete: boolean;
}

// ───────────────────────────────────────────────────────────────── boss

export interface BossDefinition {
  id: string;
  name: string;
  title: string;
  description: string;
  /** Habits in this category deal bonus damage. */
  weakness: CategoryId;
  accent: Accent;
  glyph: string;
}

export interface BossResult {
  weekKey: WeekKey;
  bossId: string;
  hp: number;
  damage: number;
  defeated: boolean;
  resolvedAt: ISOTimestamp;
  rewardXP: number;
}

export interface BossProgress {
  weekKey: WeekKey;
  boss: BossDefinition;
  hp: number;
  damage: number;
  remaining: number;
  progress: number; // 0..1
  daysLeft: number;
  defeated: boolean;
}

// ───────────────────────────────────────────────────────────────── achievements

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  icon: string;
  xp: number;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: ISOTimestamp;
}

// ───────────────────────────────────────────────────────────────── scoring

export interface DailyScore {
  date: DateKey;
  score: number | null; // null when nothing was due
  completed: number;
  due: number;
  xp: number;
  breakdown: {
    completion: number;
    consistency: number;
    difficulty: number;
    streak: number;
  };
}

export type DayStatus = 'perfect' | 'partial' | 'missed' | 'none' | 'shielded';

export interface DaySummary {
  date: DateKey;
  status: DayStatus;
  completed: number;
  due: number;
  xp: number;
}

export type MomentumLabel = 'improving' | 'stable' | 'declining';

export interface Momentum {
  delta: number; // percentage points, e.g. +18
  label: MomentumLabel;
  thisWeekRate: number;
  lastWeekRate: number;
  explanation: string;
}

export interface Synergy {
  fromHabitId: Id;
  toHabitId: Id;
  /** Percentage-point lift in completion probability. */
  lift: number;
  samples: number;
}

export interface Projection {
  habitId: Id;
  horizonDays: number;
  sessions: number;
  /** Total quantity (e.g. km, pages, minutes) when applicable. */
  amount?: number;
  unit?: string;
}

// ───────────────────────────────────────────────────────────────── AI / review

export type InsightKind =
  | 'insight'
  | 'recommendation'
  | 'warning'
  | 'celebration';

export interface AIInsight {
  id: string;
  kind: InsightKind;
  title: string;
  body: string;
  /** Optional deep link inside the app. */
  action?: { label: string; to: string };
  /** 0..1 — higher surfaces first. */
  priority: number;
  generatedAt: ISOTimestamp;
}

export interface WeeklyReview {
  weekKey: WeekKey;
  score: number;
  xpEarned: number;
  habitsCompleted: number;
  completionRate: number;
  bestHabitId?: Id;
  weakestHabitId?: Id;
  longestStreak: number;
  boss?: BossResult;
  attributeGrowth: Array<{ id: AttributeId; delta: number }>;
  momentum: Momentum;
  insight: string;
  recommendation: string;
  generatedAt: ISOTimestamp;
}

// ───────────────────────────────────────────────────────────────── notifications

export type NotificationKind =
  | 'streak-risk'
  | 'perfect-day'
  | 'quest'
  | 'boss'
  | 'level-up'
  | 'achievement'
  | 'insight'
  | 'system';

export interface ForgeNotification {
  id: Id;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: ISOTimestamp;
  readAt?: ISOTimestamp;
  to?: string;
}

// ───────────────────────────────────────────────────────────────── user / settings

export type Ambition = 'casual' | 'balanced' | 'relentless';

export interface User {
  id: Id;
  name: string;
  /** Emoji or initials avatar. */
  avatar: string;
  focusAreas: CategoryId[];
  ambition: Ambition;
  createdAt: ISOTimestamp;
  /** Reserved for Phase 5 (auth). */
  email?: string;
  remoteId?: string;
}

export interface Settings {
  theme: 'dark' | 'system';
  reducedMotion: 'system' | 'on' | 'off';
  /** 0 = Sunday, 1 = Monday. */
  weekStartsOn: 0 | 1;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  autoShield: boolean;
  xpTable: Record<Difficulty, number>;
}

// ───────────────────────────────────────────────────────────────── social (Phase 6 — reserved)

export interface Friend {
  id: Id;
  name: string;
  avatar: string;
  level: number;
}

export interface Challenge {
  id: Id;
  title: string;
  participantIds: Id[];
  startDate: DateKey;
  endDate: DateKey;
  rule: QuestRule;
}
