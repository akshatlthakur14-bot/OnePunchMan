import type { Accent, AttributeId, Category, CategoryId } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'fitness', name: 'Fitness', accent: 'ember', icon: 'Dumbbell' },
  { id: 'health', name: 'Health', accent: 'mint', icon: 'HeartPulse' },
  { id: 'learning', name: 'Learning', accent: 'sky', icon: 'BookOpen' },
  { id: 'career', name: 'Career', accent: 'gold', icon: 'Briefcase' },
  { id: 'focus', name: 'Focus', accent: 'violet', icon: 'Crosshair' },
  { id: 'finance', name: 'Finance', accent: 'lime', icon: 'Wallet' },
  { id: 'relationships', name: 'Relationships', accent: 'rose', icon: 'Users' },
  { id: 'mind', name: 'Mind', accent: 'violet', icon: 'Brain' },
  { id: 'recovery', name: 'Recovery', accent: 'slate', icon: 'Moon' },
  { id: 'personal', name: 'Personal', accent: 'gold', icon: 'Sparkles' },
];

export const CATEGORY_ATTRIBUTE: Record<string, AttributeId> = {
  fitness: 'fitness',
  health: 'recovery',
  learning: 'learning',
  career: 'discipline',
  focus: 'focus',
  finance: 'discipline',
  relationships: 'consistency',
  mind: 'focus',
  recovery: 'recovery',
  personal: 'consistency',
};

export function defaultAttributeFor(categoryId: CategoryId): AttributeId {
  return CATEGORY_ATTRIBUTE[categoryId] ?? 'consistency';
}

export function categoryById(
  categories: readonly Category[],
  id: CategoryId,
): Category {
  return (
    categories.find((c) => c.id === id) ??
    DEFAULT_CATEGORIES.find((c) => c.id === id) ?? {
      id,
      name: String(id),
      accent: 'slate' as Accent,
      icon: 'Circle',
    }
  );
}

export const ATTRIBUTES: Array<{
  id: AttributeId;
  name: string;
  accent: Accent;
  description: string;
}> = [
  {
    id: 'fitness',
    name: 'Fitness',
    accent: 'ember',
    description: 'Physical strength and endurance.',
  },
  {
    id: 'focus',
    name: 'Focus',
    accent: 'violet',
    description: 'Deep work and attention.',
  },
  {
    id: 'discipline',
    name: 'Discipline',
    accent: 'gold',
    description: 'Doing hard things on schedule.',
  },
  {
    id: 'learning',
    name: 'Learning',
    accent: 'sky',
    description: 'Knowledge and skill acquisition.',
  },
  {
    id: 'consistency',
    name: 'Consistency',
    accent: 'mint',
    description: 'Showing up, day after day.',
  },
  {
    id: 'recovery',
    name: 'Recovery',
    accent: 'slate',
    description: 'Sleep, rest and restoration.',
  },
];
