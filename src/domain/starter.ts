import type {
  Ambition,
  CategoryId,
  Difficulty,
  Frequency,
  Habit,
  HabitType,
  TimeOfDay,
} from './types';
import { DEFAULT_CATEGORIES, defaultAttributeFor } from './categories';

export interface StarterHabit {
  key: string;
  name: string;
  icon: string;
  categoryId: CategoryId;
  difficulty: Difficulty;
  type: HabitType;
  target?: number;
  unit?: string;
  timeTarget?: string;
  timeOfDay: TimeOfDay;
  frequency: Frequency;
  description?: string;
}

const H = (
  key: string,
  name: string,
  icon: string,
  categoryId: CategoryId,
  difficulty: Difficulty,
  type: HabitType,
  timeOfDay: TimeOfDay,
  extra: Partial<StarterHabit> = {},
): StarterHabit => ({
  key,
  name,
  icon,
  categoryId,
  difficulty,
  type,
  timeOfDay,
  frequency: { kind: 'daily' },
  ...extra,
});

export const STARTER_LIBRARY: Record<string, StarterHabit[]> = {
  fitness: [
    H(
      'workout',
      'Workout',
      'Dumbbell',
      'fitness',
      'hard',
      'duration',
      'morning',
      {
        target: 45,
        unit: 'min',
        frequency: { kind: 'perWeek', times: 4 },
        description: 'Strength or conditioning session.',
      },
    ),
    H(
      'run',
      'Run 5 km',
      'Footprints',
      'fitness',
      'hard',
      'quantity',
      'morning',
      {
        target: 5,
        unit: 'km',
        frequency: { kind: 'perWeek', times: 3 },
      },
    ),
    H(
      'walk',
      '10,000 steps',
      'Footprints',
      'fitness',
      'medium',
      'quantity',
      'anytime',
      {
        target: 10000,
        unit: 'steps',
      },
    ),
    H(
      'stretch',
      'Stretch',
      'StretchHorizontal',
      'fitness',
      'easy',
      'duration',
      'evening',
      {
        target: 10,
        unit: 'min',
      },
    ),
  ],
  mind: [
    H(
      'meditate',
      'Meditate',
      'Brain',
      'mind',
      'medium',
      'duration',
      'morning',
      {
        target: 10,
        unit: 'min',
      },
    ),
    H('journal', 'Journal', 'PenLine', 'mind', 'easy', 'binary', 'evening'),
    H(
      'gratitude',
      'Three gratitudes',
      'Heart',
      'mind',
      'easy',
      'binary',
      'evening',
    ),
  ],
  learning: [
    H('read', 'Read', 'BookOpen', 'learning', 'medium', 'duration', 'evening', {
      target: 30,
      unit: 'min',
    }),
    H(
      'study',
      'Study session',
      'GraduationCap',
      'learning',
      'hard',
      'duration',
      'afternoon',
      {
        target: 60,
        unit: 'min',
        frequency: { kind: 'weekdays' },
      },
    ),
    H(
      'language',
      'Language practice',
      'Languages',
      'learning',
      'easy',
      'duration',
      'anytime',
      {
        target: 15,
        unit: 'min',
      },
    ),
  ],
  career: [
    H(
      'deep-work',
      'Deep work block',
      'Crosshair',
      'career',
      'hard',
      'duration',
      'morning',
      {
        target: 90,
        unit: 'min',
        frequency: { kind: 'weekdays' },
      },
    ),
    H(
      'plan-day',
      'Plan tomorrow',
      'ListChecks',
      'career',
      'easy',
      'binary',
      'evening',
      {
        frequency: { kind: 'weekdays' },
      },
    ),
    H(
      'network',
      'Reach out to one person',
      'MessageSquare',
      'career',
      'medium',
      'binary',
      'anytime',
      {
        frequency: { kind: 'perWeek', times: 2 },
      },
    ),
  ],
  focus: [
    H(
      'no-phone-morning',
      'No phone first hour',
      'SmartphoneNfc',
      'focus',
      'medium',
      'binary',
      'morning',
    ),
    H(
      'pomodoros',
      '4 focus blocks',
      'Timer',
      'focus',
      'hard',
      'quantity',
      'afternoon',
      {
        target: 4,
        unit: 'blocks',
        frequency: { kind: 'weekdays' },
      },
    ),
    H(
      'inbox-zero',
      'Inbox zero',
      'Inbox',
      'focus',
      'easy',
      'binary',
      'evening',
      {
        frequency: { kind: 'weekdays' },
      },
    ),
  ],
  finance: [
    H(
      'track-spending',
      'Log spending',
      'Receipt',
      'finance',
      'easy',
      'binary',
      'evening',
    ),
    H(
      'no-spend',
      'No-spend day',
      'PiggyBank',
      'finance',
      'medium',
      'binary',
      'anytime',
      {
        frequency: { kind: 'perWeek', times: 3 },
      },
    ),
    H(
      'review-budget',
      'Review budget',
      'Wallet',
      'finance',
      'medium',
      'binary',
      'anytime',
      {
        frequency: { kind: 'days', days: [0] },
      },
    ),
  ],
  relationships: [
    H(
      'call-someone',
      'Call someone you love',
      'Phone',
      'relationships',
      'easy',
      'binary',
      'evening',
      {
        frequency: { kind: 'perWeek', times: 3 },
      },
    ),
    H(
      'screen-free-dinner',
      'Screen-free dinner',
      'Utensils',
      'relationships',
      'medium',
      'binary',
      'evening',
    ),
    H(
      'date',
      'Quality time',
      'Users',
      'relationships',
      'medium',
      'duration',
      'evening',
      {
        target: 60,
        unit: 'min',
        frequency: { kind: 'perWeek', times: 2 },
      },
    ),
  ],
  recovery: [
    H(
      'sleep',
      'Sleep before 11 PM',
      'Moon',
      'recovery',
      'medium',
      'time',
      'evening',
      {
        timeTarget: '23:00',
      },
    ),
    H(
      'hydrate',
      'Drink 2 L water',
      'Droplets',
      'health',
      'easy',
      'quantity',
      'anytime',
      {
        target: 2,
        unit: 'L',
      },
    ),
    H(
      'no-caffeine-late',
      'No caffeine after 2 PM',
      'Coffee',
      'recovery',
      'easy',
      'binary',
      'afternoon',
    ),
    H(
      'sunlight',
      'Morning sunlight',
      'Sun',
      'recovery',
      'easy',
      'duration',
      'morning',
      {
        target: 10,
        unit: 'min',
      },
    ),
  ],
};

export const AMBITION_HABIT_COUNT: Record<Ambition, number> = {
  casual: 3,
  balanced: 5,
  relentless: 8,
};

/** Picks a balanced starter set from the chosen focus areas. */
export function suggestStarterHabits(
  focusAreas: readonly CategoryId[],
  ambition: Ambition,
): StarterHabit[] {
  const count = AMBITION_HABIT_COUNT[ambition];
  const areas =
    focusAreas.length > 0 ? focusAreas : ['fitness', 'mind', 'learning'];
  const pools = areas.map((a) => [...(STARTER_LIBRARY[a] ?? [])]);
  const picked: StarterHabit[] = [];
  const seen = new Set<string>();
  let round = 0;
  while (picked.length < count && round < 6) {
    let addedAny = false;
    for (const pool of pools) {
      const next = pool.shift();
      if (next && !seen.has(next.key)) {
        seen.add(next.key);
        picked.push(next);
        addedAny = true;
        if (picked.length >= count) break;
      }
    }
    if (!addedAny) break;
    round++;
  }
  // Casual users should not start with epic/hard habits everywhere.
  if (ambition === 'casual') {
    return picked.map((h) =>
      h.difficulty === 'hard' ? { ...h, difficulty: 'medium' } : h,
    );
  }
  return picked;
}

export function starterToHabit(
  s: StarterHabit,
  id: string,
  startDate: string,
  createdAt: string,
  order: number,
): Habit {
  const category = DEFAULT_CATEGORIES.find((c) => c.id === s.categoryId);
  return {
    id,
    name: s.name,
    description: s.description,
    icon: s.icon,
    categoryId: s.categoryId,
    accent: category?.accent ?? 'ember',
    difficulty: s.difficulty,
    type: s.type,
    frequency: s.frequency,
    target: s.target,
    unit: s.unit,
    timeTarget: s.timeTarget,
    timeOfDay: s.timeOfDay,
    startDate,
    attribute: defaultAttributeFor(s.categoryId),
    archived: false,
    createdAt,
    updatedAt: createdAt,
    order,
  };
}
