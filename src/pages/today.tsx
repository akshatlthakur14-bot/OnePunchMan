import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, Plus, Archive } from 'lucide-react';
import type { Habit, TimeOfDay } from '@/domain';
import { addDays, describeFrequency, relativeDay } from '@/domain';
import { useForgeStore } from '@/store/useForgeStore';
import { useActiveHabits, useTodayHabits } from '@/store/selectors';
import { useToday } from '@/hooks/useToday';
import { useCompleteHabit } from '@/hooks/useCompleteHabit';
import { HabitRow } from '@/components/habit-row';
import { HabitEditor } from '@/components/habit-editor';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedProgress } from '@/components/ui/progress';
import { Icon } from '@/components/icon';
import { accentStyle } from '@/lib/accent';
import { cn } from '@/lib/utils';

const GROUPS: Array<{ key: TimeOfDay; label: string }> = [
  { key: 'morning', label: 'Morning' },
  { key: 'afternoon', label: 'Afternoon' },
  { key: 'evening', label: 'Evening' },
  { key: 'anytime', label: 'Anytime' },
];

export default function TodayPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(today);
  const [editing, setEditing] = useState<Habit | undefined>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [view, setView] = useState<'today' | 'all'>('today');

  const items = useTodayHabits(date);
  const habits = useActiveHabits();
  const allHabits = useForgeStore((s) => s.habits);
  const archived = useMemo(
    () => allHabits.filter((h) => h.archived),
    [allHabits],
  );
  const { complete, uncomplete } = useCompleteHabit();

  // Deep links: /today?new=1 or /today?edit=<id> — derived, not synced into state.
  const urlNew = params.get('new') === '1';
  const urlEditId = params.get('edit');
  const urlEditing = useMemo(
    () => (urlEditId ? allHabits.find((h) => h.id === urlEditId) : undefined),
    [urlEditId, allHabits],
  );
  const open = editorOpen || urlNew || !!urlEditing;
  const editingHabit = editorOpen ? editing : urlEditing;
  const onEditorOpenChange = (v: boolean) => {
    setEditorOpen(v);
    if (!v && (urlNew || urlEditId)) setParams({}, { replace: true });
  };

  const done = items.filter((t) => t.completion).length;
  const isToday = date === today;
  const canGoForward = date < today;

  const openEditor = (habit?: Habit) => {
    setEditing(habit);
    setEditorOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={relativeDay(date, today)}
        title={
          view === 'today' ? (
            items.length ? (
              <span className="tnum">
                {done} / {items.length} complete
              </span>
            ) : (
              'Today'
            )
          ) : (
            'All habits'
          )
        }
        description={
          view === 'today'
            ? isToday
              ? 'Tap the circle to complete. Tap the name to edit.'
              : 'Logging a past day keeps your history honest.'
            : `${habits.length} active · ${archived.length} archived`
        }
        action={
          <>
            <div
              className="bg-surface hairline flex rounded-full p-0.5"
              role="tablist"
              aria-label="View"
            >
              {(['today', 'all'] as const).map((v) => (
                <button
                  key={v}
                  role="tab"
                  type="button"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    view === v
                      ? 'bg-surface-3 text-fg'
                      : 'text-subtle hover:text-fg',
                  )}
                >
                  {v === 'today' ? 'Day' : 'All'}
                </button>
              ))}
            </div>
            <Button onClick={() => openEditor()} data-testid="new-habit">
              <Plus />
              <span className="hidden sm:inline">New habit</span>
            </Button>
          </>
        }
      />

      {view === 'today' ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Previous day"
                onClick={() => setDate(addDays(date, -1))}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Next day"
                disabled={!canGoForward}
                onClick={() => setDate(addDays(date, 1))}
              >
                <ChevronRight />
              </Button>
              {!isToday ? (
                <Button variant="link" size="sm" onClick={() => setDate(today)}>
                  Back to today
                </Button>
              ) : null}
            </div>
            {items.length > 0 ? (
              <SegmentedProgress
                total={items.length}
                filled={done}
                className="w-40 max-w-[40%]"
              />
            ) : null}
          </div>

          {habits.length === 0 ? (
            <EmptyState
              icon={<Icon name="Hammer" />}
              title="Your Forge is waiting"
              description="Create your first habit and light the fire."
              action={
                <Button onClick={() => openEditor()}>
                  <Plus />
                  Create a habit
                </Button>
              }
            />
          ) : items.length === 0 ? (
            <EmptyState
              compact
              icon={<Icon name="Moon" />}
              title="Nothing scheduled"
              description="No habits are due on this day. Rest days don't break your streak."
            />
          ) : (
            <div className="flex flex-col gap-6">
              {GROUPS.map((g) => {
                const group = items.filter((t) => t.habit.timeOfDay === g.key);
                if (group.length === 0) return null;
                return (
                  <section key={g.key} aria-labelledby={`group-${g.key}`}>
                    <h2 id={`group-${g.key}`} className="eyebrow mb-2">
                      {g.label} · {group.filter((t) => t.completion).length}/
                      {group.length}
                    </h2>
                    <ul className="flex flex-col gap-2">
                      {group.map((t) => (
                        <li key={t.habit.id}>
                          <HabitRow
                            habit={t.habit}
                            completed={!!t.completion}
                            xp={t.xp}
                            streak={t.streak}
                            showFocus={isToday}
                            onToggle={(origin) =>
                              t.completion
                                ? uncomplete(t.habit.id, date)
                                : complete(t.habit.id, { date, origin })
                            }
                            onOpen={() => openEditor(t.habit)}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-6">
          {habits.length === 0 ? (
            <EmptyState
              icon={<Icon name="Hammer" />}
              title="No habits yet"
              description="Create one to get started."
              action={
                <Button onClick={() => openEditor()}>
                  <Plus />
                  Create a habit
                </Button>
              }
            />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {habits.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => openEditor(h)}
                    style={accentStyle(h.accent)}
                    className="card-surface hover:bg-surface-2 flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--accent)/15 text-(--accent) [&_svg]:size-[18px]">
                      <Icon name={h.icon} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {h.name}
                      </span>
                      <span className="text-2xs text-subtle block truncate">
                        {describeFrequency(h.frequency)} · {h.timeOfDay}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {archived.length > 0 ? (
            <section>
              <h2 className="eyebrow mb-2 flex items-center gap-1.5">
                <Archive className="size-3" /> Archived
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {archived.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => openEditor(h)}
                      className="card-surface flex w-full items-center gap-3 rounded-lg p-3 text-left opacity-60 transition-opacity hover:opacity-100"
                    >
                      <span className="bg-surface-3 text-subtle flex size-10 shrink-0 items-center justify-center rounded-full [&_svg]:size-[18px]">
                        <Icon name={h.icon} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {h.name}
                        </span>
                        <span className="text-2xs text-subtle block">
                          Tap to restore
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <HabitEditor
        open={open}
        onOpenChange={onEditorOpenChange}
        habit={editingHabit}
      />
    </div>
  );
}
