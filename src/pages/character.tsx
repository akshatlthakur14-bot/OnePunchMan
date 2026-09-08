import { useMemo, useState } from 'react';
import { Plus, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { AttributeId, Goal } from '@/domain';
import {
  ATTRIBUTES,
  RANKS,
  expectedSessions,
  formatDate,
  nextRank,
  xpToReachLevel,
  todayKey,
} from '@/domain';
import { useForgeStore, type GoalInput } from '@/store/useForgeStore';
import {
  useActiveHabits,
  useActivityIndex,
  useAttributes,
  useLevel,
  useWeekStartsOn,
} from '@/store/selectors';
import { useToday } from '@/hooks/useToday';
import { PageHeader } from '@/components/page-header';
import { Card, SectionHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Ring } from '@/components/ui/ring';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/icon';
import { HABIT_ICON_CHOICES } from '@/components/icons';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { accentStyle } from '@/lib/accent';
import { cn, formatNumber, signed } from '@/lib/utils';

function AttributeCard({
  id,
  score,
  trend,
  contributors,
}: ReturnType<typeof useAttributes>[number]) {
  const meta = ATTRIBUTES.find((a) => a.id === id)!;
  const habits = useForgeStore((s) => s.habits);
  const top = contributors
    .slice(0, 3)
    .map((c) => habits.find((h) => h.id === c.habitId))
    .filter(Boolean);
  return (
    <Card className="p-4" style={accentStyle(meta.accent)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-2xs font-bold tracking-[0.14em] text-(--accent) uppercase">
            {meta.name}
          </div>
          <div
            className="tnum mt-0.5 text-3xl font-semibold"
            data-testid={`attr-${id}`}
          >
            {score}
          </div>
        </div>
        <span
          className={cn(
            'text-2xs tnum rounded-full px-2 py-0.5 font-semibold',
            trend > 0
              ? 'bg-mint/15 text-mint'
              : trend < 0
                ? 'bg-rose/15 text-rose'
                : 'bg-surface-3 text-subtle',
          )}
        >
          {trend === 0 ? '±0' : signed(trend)} this month
        </span>
      </div>
      <Progress
        value={score / 100}
        className="mt-3"
        label={`${meta.name} ${score}`}
      />
      <p className="text-2xs text-subtle mt-2">{meta.description}</p>
      {top.length > 0 ? (
        <ul
          className="mt-2 flex flex-wrap gap-1.5"
          aria-label={`Habits contributing to ${meta.name}`}
        >
          {top.map((h) => (
            <li
              key={h!.id}
              className="bg-surface-2 text-2xs text-muted flex items-center gap-1 rounded-full px-2 py-0.5"
            >
              <Icon name={h!.icon} className="size-3" />
              {h!.name}
            </li>
          ))}
        </ul>
      ) : id === 'consistency' ? (
        <p className="text-2xs text-faint mt-2">
          Driven by your overall completion rate across every habit.
        </p>
      ) : (
        <p className="text-2xs text-faint mt-2">
          No habits feed this attribute yet.
        </p>
      )}
    </Card>
  );
}

function goalProgress(goal: Goal, sessions: number, expected: number): number {
  if (goal.targetSessions) return Math.min(1, sessions / goal.targetSessions);
  return expected === 0 ? 0 : Math.min(1, sessions / expected);
}

function GoalEditor({
  open,
  onOpenChange,
  goal,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  goal?: Goal;
}) {
  const habits = useActiveHabits();
  const addGoal = useForgeStore((s) => s.addGoal);
  const updateGoal = useForgeStore((s) => s.updateGoal);
  const updateHabit = useForgeStore((s) => s.updateHabit);
  const [title, setTitle] = useState(goal?.title ?? '');
  const [icon, setIcon] = useState(goal?.icon ?? 'Target');
  const [attribute, setAttribute] = useState<AttributeId>(
    goal?.attribute ?? 'discipline',
  );
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? '');
  const [targetSessions, setTargetSessions] = useState(
    goal?.targetSessions ? String(goal.targetSessions) : '',
  );
  const [habitIds, setHabitIds] = useState<string[]>(goal?.habitIds ?? []);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!title.trim()) {
      setError('Give your goal a name.');
      return;
    }
    const input: GoalInput = {
      title: title.trim(),
      icon,
      attribute,
      habitIds,
      targetDate: targetDate || undefined,
      targetSessions: targetSessions
        ? Math.max(1, Number(targetSessions))
        : undefined,
      startDate: goal?.startDate ?? todayKey(),
    };
    let id = goal?.id;
    if (goal) updateGoal(goal.id, input);
    else id = addGoal(input).id;
    for (const h of habits) {
      const linked = habitIds.includes(h.id);
      if (linked && h.goalId !== id) updateHabit(h.id, { goalId: id });
      else if (!linked && h.goalId === id)
        updateHabit(h.id, { goalId: undefined });
    }
    toast.success(goal ? 'Goal updated' : 'Goal set');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{goal ? 'Edit goal' : 'New goal'}</DialogTitle>
          <DialogDescription>
            Goals give habits a direction. Link the habits that move it forward.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4 pb-4">
          <div className="flex gap-3">
            <span className="bg-ember/15 text-ember flex size-12 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5">
              <Icon name={icon} />
            </span>
            <Input
              autoFocus
              aria-label="Goal title"
              placeholder="e.g. Run a half marathon"
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              data-testid="goal-title"
            />
          </div>
          <div
            className="bg-surface hairline flex max-h-20 flex-wrap gap-1 overflow-y-auto rounded-md p-1.5"
            role="radiogroup"
            aria-label="Icon"
          >
            {HABIT_ICON_CHOICES.slice(0, 32).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={icon === n}
                aria-label={n}
                onClick={() => setIcon(n)}
                className={cn(
                  'flex size-8 items-center justify-center rounded-sm [&_svg]:size-4',
                  icon === n
                    ? 'bg-ember/20 text-ember'
                    : 'text-subtle hover:bg-surface-2',
                )}
              >
                <Icon name={n} />
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Attribute" htmlFor="goal-attr">
              <Select
                id="goal-attr"
                value={attribute}
                onChange={(e) => setAttribute(e.target.value as AttributeId)}
              >
                {ATTRIBUTES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Target date" htmlFor="goal-date">
              <Input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </Field>
            <Field
              label="Sessions"
              htmlFor="goal-sessions"
              hint="Optional total"
            >
              <Input
                id="goal-sessions"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="e.g. 60"
                value={targetSessions}
                onChange={(e) => setTargetSessions(e.target.value)}
              />
            </Field>
          </div>
          <div>
            <div className="text-muted mb-1.5 text-xs font-medium">
              Linked habits
            </div>
            {habits.length === 0 ? (
              <p className="text-subtle text-xs">
                Create habits first, then link them here.
              </p>
            ) : (
              <ul
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Linked habits"
              >
                {habits.map((h) => {
                  const on = habitIds.includes(h.id);
                  return (
                    <li key={h.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setHabitIds((ids) =>
                            on ? ids.filter((x) => x !== h.id) : [...ids, h.id],
                          )
                        }
                        style={accentStyle(h.accent)}
                        className={cn(
                          'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                          on
                            ? 'text-fg border-(--accent)/50 bg-(--accent)/15'
                            : 'border-border-strong text-muted hover:bg-surface-2',
                        )}
                      >
                        <Icon name={h.icon} className="size-3.5" />
                        {h.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {error ? (
            <p
              role="alert"
              className="bg-rose/10 text-rose rounded-md px-3 py-2 text-sm"
            >
              {error}
            </p>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} data-testid="goal-save">
            {goal ? 'Save' : 'Set goal'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function CharacterPage() {
  const level = useLevel();
  const attributes = useAttributes();
  const goals = useForgeStore((s) => s.goals);
  const deleteGoal = useForgeStore((s) => s.deleteGoal);
  const levelHistory = useForgeStore((s) => s.levelHistory);
  const habits = useForgeStore((s) => s.habits);
  const completions = useForgeStore((s) => s.completions);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const [goalEditor, setGoalEditor] = useState<{ open: boolean; goal?: Goal }>({
    open: false,
  });
  const next = nextRank(level.level);

  const goalStats = useMemo(
    () =>
      goals.map((g) => {
        const linked = habits.filter((h) => g.habitIds.includes(h.id));
        const ids = new Set(linked.map((h) => h.id));
        const sessions = completions.filter(
          (c) => ids.has(c.habitId) && c.date >= g.startDate,
        ).length;
        const expected = linked.reduce(
          (s, h) => s + expectedSessions(h, g.startDate, today, wk),
          0,
        );
        return {
          goal: g,
          linked,
          sessions,
          expected,
          progress: goalProgress(g, sessions, expected),
        };
      }),
    [goals, habits, completions, today, wk],
  );
  void index;

  const overall = Math.round(
    attributes.reduce((s, a) => s + a.score, 0) / attributes.length,
  );
  const recentLevels = [...levelHistory].reverse().slice(0, 6);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Your character"
        title="Who you are becoming"
        description="Attributes reflect the last 30 days. They rise with what you do, not what you did once."
      />

      <section className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <Card className="flex items-center gap-5 p-5">
          <Ring
            value={level.progress}
            size={112}
            stroke={9}
            label="Level progress"
          >
            <div className="text-center">
              <div className="eyebrow">Level</div>
              <div className="tnum text-3xl font-semibold">{level.level}</div>
            </div>
          </Ring>
          <div>
            <div className="text-lg font-semibold tracking-tight">
              {level.rank}
            </div>
            <div className="text-muted text-sm">{level.title}</div>
            <div className="text-subtle tnum mt-2 text-xs">
              {formatNumber(level.totalXP)} XP total ·{' '}
              {formatNumber(level.xpForLevel - level.xpIntoLevel)} to next
            </div>
            {next ? (
              <div className="text-subtle tnum mt-1 text-xs">
                {next.rank} at level {next.level} (
                {formatNumber(xpToReachLevel(next.level) - level.totalXP)} XP
                away)
              </div>
            ) : null}
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="eyebrow">Rank ladder</div>
            <div className="text-subtle text-xs">
              Overall{' '}
              <span className="text-fg tnum font-semibold">{overall}</span>
            </div>
          </div>
          <ol className="mt-3 flex flex-wrap gap-2">
            {RANKS.map((r) => {
              const reached = level.level >= r.minLevel;
              const current = level.rank === r.rank;
              return (
                <li
                  key={r.rank}
                  className={cn(
                    'text-2xs rounded-full px-3 py-1 font-bold tracking-[0.12em]',
                    current
                      ? 'bg-ember text-[oklch(0.15_0.02_45)]'
                      : reached
                        ? 'bg-ember/15 text-ember'
                        : 'bg-surface-2 text-subtle',
                  )}
                >
                  {r.rank}{' '}
                  <span className="tnum font-medium opacity-70">
                    L{r.minLevel}
                  </span>
                </li>
              );
            })}
          </ol>
          {recentLevels.length > 0 ? (
            <div className="mt-4">
              <div className="eyebrow mb-1.5">Recent level-ups</div>
              <ul className="text-muted tnum flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {recentLevels.map((l) => (
                  <li key={`${l.level}-${l.at}`}>
                    <span className="text-fg font-semibold">L{l.level}</span> ·{' '}
                    {formatDate(l.at.slice(0, 10))}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </section>

      <section aria-labelledby="attributes-title">
        <SectionHeader
          title={<span id="attributes-title">Attributes</span>}
          eyebrow="Last 30 days"
        />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {attributes.map((a) => (
            <li key={a.id}>
              <AttributeCard {...a} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="goals-title">
        <SectionHeader
          title={<span id="goals-title">Goals</span>}
          eyebrow={`${goals.length} active`}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setGoalEditor({ open: true })}
              data-testid="new-goal"
            >
              <Plus />
              New goal
            </Button>
          }
        />
        {goals.length === 0 ? (
          <EmptyState
            compact
            icon={<Target />}
            title="No goals yet"
            description="A goal is a destination. Link habits to it and watch progress compound."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setGoalEditor({ open: true })}
              >
                <Plus /> Set a goal
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {goalStats.map(({ goal, linked, sessions, progress }) => {
              const attr = ATTRIBUTES.find((a) => a.id === goal.attribute)!;
              return (
                <li key={goal.id}>
                  <Card className="p-4" style={accentStyle(attr.accent)}>
                    <div className="flex items-start gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-(--accent)/15 text-(--accent) [&_svg]:size-5">
                        <Icon name={goal.icon} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          className="block truncate text-left text-base font-semibold hover:underline"
                          onClick={() => setGoalEditor({ open: true, goal })}
                        >
                          {goal.title}
                        </button>
                        <div className="text-2xs text-subtle">
                          {attr.name}
                          {goal.targetDate
                            ? ` · by ${formatDate(goal.targetDate, { month: 'short', day: 'numeric', year: 'numeric' })}`
                            : ''}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className="tnum text-xl font-semibold"
                          data-testid="goal-progress"
                        >
                          {Math.round(progress * 100)}%
                        </div>
                      </div>
                    </div>
                    <Progress
                      value={progress}
                      className="mt-3"
                      label={`${goal.title} progress`}
                    />
                    <div className="text-2xs text-subtle tnum mt-2 flex items-center justify-between">
                      <span>
                        {sessions} session{sessions === 1 ? '' : 's'}
                        {goal.targetSessions
                          ? ` of ${goal.targetSessions}`
                          : ' since start'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteGoal(goal.id);
                          toast('Goal removed');
                        }}
                        className="text-subtle hover:text-rose flex items-center gap-1"
                        aria-label={`Delete goal ${goal.title}`}
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                    {linked.length > 0 ? (
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {linked.map((h) => (
                          <li
                            key={h.id}
                            className="bg-surface-2 text-2xs text-muted flex items-center gap-1 rounded-full px-2 py-0.5"
                          >
                            <Icon name={h.icon} className="size-3" />
                            {h.name}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-2xs text-faint mt-2">
                        No habits linked yet.
                      </p>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {goalEditor.open ? (
        <GoalEditor
          key={goalEditor.goal?.id ?? 'new'}
          open={goalEditor.open}
          goal={goalEditor.goal}
          onOpenChange={(v) => setGoalEditor((g) => ({ ...g, open: v }))}
        />
      ) : null}
    </div>
  );
}
