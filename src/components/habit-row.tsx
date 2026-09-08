import { useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Flame, Timer } from 'lucide-react';
import { Link } from 'react-router';
import type { Habit } from '@/domain';
import { DIFFICULTY_LABEL, formatMinutes } from '@/domain';
import { Icon } from '@/components/icon';
import { accentStyle } from '@/lib/accent';
import { cn } from '@/lib/utils';
import { useForgeStore } from '@/store/useForgeStore';
import { categoryById } from '@/domain';

export interface HabitRowProps {
  habit: Habit;
  completed: boolean;
  xp: number;
  streak?: number;
  value?: number;
  onToggle: (origin: { x: number; y: number }) => void;
  onOpen?: () => void;
  showFocus?: boolean;
  compact?: boolean;
}

function targetLabel(habit: Habit): string | null {
  if (habit.type === 'duration' && habit.target)
    return formatMinutes(habit.target);
  if (habit.type === 'quantity' && habit.target)
    return `${habit.target} ${habit.unit ?? ''}`.trim();
  if (habit.type === 'time' && habit.timeTarget)
    return `by ${habit.timeTarget}`;
  return null;
}

export function HabitRow({
  habit,
  completed,
  xp,
  streak = 0,
  onToggle,
  onOpen,
  showFocus,
  compact,
}: HabitRowProps) {
  const reduce = useReducedMotion();
  const btnRef = useRef<HTMLButtonElement>(null);
  const categories = useForgeStore((s) => s.categories);
  const category = categoryById(categories, habit.categoryId);
  const target = targetLabel(habit);
  const canFocus =
    showFocus &&
    !completed &&
    (habit.type === 'duration' || habit.type === 'quantity');

  const handleToggle = () => {
    const rect = btnRef.current?.getBoundingClientRect();
    onToggle(
      rect ? { x: rect.left + rect.width / 2, y: rect.top } : { x: 0, y: 0 },
    );
  };

  return (
    <motion.div
      layout={!reduce}
      style={accentStyle(habit.accent)}
      className={cn(
        'group card-surface relative flex items-center gap-3 rounded-lg pr-3 transition-colors',
        compact ? 'py-2.5 pl-3' : 'py-3 pl-3.5',
        completed && 'bg-surface/60',
      )}
      data-testid="habit-row"
      data-habit-name={habit.name}
      data-completed={completed ? 'true' : 'false'}
    >
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-pressed={completed}
        aria-label={completed ? `Undo ${habit.name}` : `Complete ${habit.name}`}
        className={cn(
          'focus-visible:ring-ember/70 focus-visible:ring-offset-bg relative flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
          completed
            ? 'border-transparent bg-(--accent) text-[oklch(0.15_0.02_45)] shadow-[0_0_20px_-4px_var(--accent)]'
            : 'border-border-strong bg-transparent text-transparent hover:border-(--accent) hover:bg-(--accent)/10',
        )}
      >
        <AnimatePresence initial={false}>
          {completed ? (
            <motion.span
              key="check"
              initial={reduce ? false : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reduce ? undefined : { scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              className="flex"
            >
              <Check className="size-5" strokeWidth={3} />
            </motion.span>
          ) : (
            <motion.span
              key="icon"
              className="flex text-(--accent) opacity-80"
              initial={false}
              animate={{ opacity: 0.8 }}
            >
              <Icon name={habit.icon} className="size-[18px]" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <button
        type="button"
        onClick={onOpen}
        className="min-w-0 flex-1 text-left outline-none focus-visible:underline"
        aria-label={`Open ${habit.name}`}
      >
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'truncate text-sm font-semibold transition-colors',
              completed && 'text-muted line-through decoration-(--accent)/60',
            )}
          >
            {habit.name}
          </span>
          {streak >= 2 ? (
            <span className="text-2xs text-ember tnum inline-flex items-center gap-0.5 font-semibold">
              <Flame className="size-3" />
              {streak}
            </span>
          ) : null}
        </div>
        <div className="text-2xs text-subtle mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-(--accent)/90">{category.name}</span>
          <span aria-hidden>·</span>
          <span>{DIFFICULTY_LABEL[habit.difficulty]}</span>
          {target ? (
            <>
              <span aria-hidden>·</span>
              <span>{target}</span>
            </>
          ) : null}
        </div>
      </button>

      {canFocus ? (
        <Link
          to={`/focus/${habit.id}`}
          className="text-subtle hover:bg-surface-2 hover:text-fg hidden size-8 items-center justify-center rounded-full transition-colors group-hover:flex focus-visible:flex"
          aria-label={`Start focus mode for ${habit.name}`}
        >
          <Timer className="size-4" />
        </Link>
      ) : null}

      <span
        className={cn(
          'text-2xs tnum shrink-0 rounded-full px-2 py-0.5 font-bold',
          completed
            ? 'bg-(--accent)/15 text-(--accent)'
            : 'bg-surface-3 text-muted',
        )}
      >
        +{xp} XP
      </span>
    </motion.div>
  );
}
