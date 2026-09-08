import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Archive, Trash2 } from 'lucide-react';
import type {
  Accent,
  AttributeId,
  Difficulty,
  Frequency,
  Habit,
  HabitType,
  TimeOfDay,
} from '@/domain';
import {
  ATTRIBUTES,
  DIFFICULTY_LABEL,
  DIFFICULTY_ORDER,
  categoryById,
  defaultAttributeFor,
  todayKey,
  xpTableFromSettings,
} from '@/domain';
import { useForgeStore, type HabitInput } from '@/store/useForgeStore';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Field,
  Input,
  Segmented,
  Select,
  Textarea,
} from '@/components/ui/input';
import { Icon } from '@/components/icon';
import { HABIT_ICON_CHOICES } from '@/components/icons';
import { ACCENTS, ACCENT_LABEL, accentStyle } from '@/lib/accent';
import { cn } from '@/lib/utils';

export interface HabitEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit an existing habit; omit to create. */
  habit?: Habit;
  /** Pre-fill when creating. */
  defaults?: Partial<HabitInput>;
}

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

type FreqKind = Frequency['kind'];

interface FormState {
  name: string;
  description: string;
  icon: string;
  categoryId: string;
  accent: Accent;
  difficulty: Difficulty;
  xpOverride: string;
  type: HabitType;
  freqKind: FreqKind;
  days: number[];
  timesPerWeek: number;
  target: string;
  unit: string;
  timeTarget: string;
  timeOfDay: TimeOfDay;
  reminder: string;
  goalId: string;
  attribute: AttributeId;
  notes: string;
}

function toForm(habit?: Habit, defaults?: Partial<HabitInput>): FormState {
  const src = habit ?? defaults;
  const freq = src?.frequency ?? { kind: 'daily' as const };
  return {
    name: src?.name ?? '',
    description: src?.description ?? '',
    icon: src?.icon ?? 'Flame',
    categoryId: src?.categoryId ?? 'fitness',
    accent: src?.accent ?? 'ember',
    difficulty: src?.difficulty ?? 'medium',
    xpOverride: src?.xpOverride ? String(src.xpOverride) : '',
    type: src?.type ?? 'binary',
    freqKind: freq.kind,
    days: freq.kind === 'days' ? freq.days : [1, 2, 3, 4, 5],
    timesPerWeek: freq.kind === 'perWeek' ? freq.times : 3,
    target: src?.target ? String(src.target) : '',
    unit: src?.unit ?? '',
    timeTarget: src?.timeTarget ?? '',
    timeOfDay: src?.timeOfDay ?? 'anytime',
    reminder: src?.reminder ?? '',
    goalId: src?.goalId ?? '',
    attribute:
      src?.attribute ?? defaultAttributeFor(src?.categoryId ?? 'fitness'),
    notes: src?.notes ?? '',
  };
}

export function HabitEditor({
  open,
  onOpenChange,
  habit,
  defaults,
}: HabitEditorProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <HabitEditorForm
          key={habit?.id ?? 'new'}
          onOpenChange={onOpenChange}
          habit={habit}
          defaults={defaults}
        />
      ) : null}
    </Dialog>
  );
}

function HabitEditorForm({
  onOpenChange,
  habit,
  defaults,
}: Omit<HabitEditorProps, 'open'>) {
  const categories = useForgeStore((s) => s.categories);
  const goals = useForgeStore((s) => s.goals);
  const settings = useForgeStore((s) => s.settings);
  const addHabit = useForgeStore((s) => s.addHabit);
  const updateHabit = useForgeStore((s) => s.updateHabit);
  const archiveHabit = useForgeStore((s) => s.archiveHabit);
  const deleteHabit = useForgeStore((s) => s.deleteHabit);

  const [form, setForm] = useState<FormState>(() => toForm(habit, defaults));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const xpTable = useMemo(() => xpTableFromSettings(settings), [settings]);
  const previewXP = form.xpOverride
    ? Number(form.xpOverride) || 0
    : xpTable[form.difficulty];

  const onCategoryChange = (id: string) => {
    const cat = categoryById(categories, id);
    setForm((f) => ({
      ...f,
      categoryId: id,
      accent: cat.accent,
      attribute: defaultAttributeFor(id),
    }));
  };

  const buildInput = (): HabitInput | null => {
    const name = form.name.trim();
    if (!name) {
      setError('Give your habit a name.');
      return null;
    }
    let frequency: Frequency;
    switch (form.freqKind) {
      case 'days':
        if (form.days.length === 0) {
          setError('Pick at least one day.');
          return null;
        }
        frequency = { kind: 'days', days: [...form.days].sort() };
        break;
      case 'perWeek':
        frequency = {
          kind: 'perWeek',
          times: Math.max(1, Math.min(7, form.timesPerWeek)),
        };
        break;
      default:
        frequency = { kind: form.freqKind };
    }
    const target = form.target ? Number(form.target) : undefined;
    if (
      (form.type === 'quantity' || form.type === 'duration') &&
      (!target || target <= 0)
    ) {
      setError(
        form.type === 'duration'
          ? 'Set a duration in minutes.'
          : 'Set a target amount.',
      );
      return null;
    }
    if (form.type === 'time' && !/^\d{2}:\d{2}$/.test(form.timeTarget)) {
      setError('Set the target time.');
      return null;
    }
    const xpOverride = form.xpOverride ? Number(form.xpOverride) : undefined;
    return {
      name,
      description: form.description.trim() || undefined,
      icon: form.icon,
      categoryId: form.categoryId,
      accent: form.accent,
      difficulty: form.difficulty,
      xpOverride:
        xpOverride && xpOverride > 0 ? Math.round(xpOverride) : undefined,
      type: form.type,
      frequency,
      target:
        form.type === 'binary' || form.type === 'time' ? undefined : target,
      unit:
        form.type === 'quantity'
          ? form.unit.trim() || undefined
          : form.type === 'duration'
            ? 'min'
            : undefined,
      timeTarget: form.type === 'time' ? form.timeTarget : undefined,
      timeOfDay: form.timeOfDay,
      reminder: form.reminder || undefined,
      startDate: habit?.startDate ?? todayKey(),
      endDate: habit?.endDate,
      goalId: form.goalId || undefined,
      attribute: form.attribute,
      notes: form.notes.trim() || undefined,
    };
  };

  const save = () => {
    const input = buildInput();
    if (!input) return;
    try {
      if (habit) {
        updateHabit(habit.id, input);
        toast.success('Habit updated');
      } else {
        addHabit(input);
        toast.success('Habit forged', {
          description: `${input.name} · +${previewXP} XP per completion`,
        });
      }
      onOpenChange(false);
    } catch {
      toast.error(
        'Something went wrong saving your habit. Your progress is still safe locally.',
      );
    }
  };

  return (
    <DialogContent size="lg" aria-describedby={undefined}>
      <DialogHeader>
        <DialogTitle>{habit ? 'Edit habit' : 'New habit'}</DialogTitle>
        <DialogDescription>
          {habit
            ? 'Changes apply from today onward.'
            : 'Small, specific and scheduled beats big and vague.'}
        </DialogDescription>
      </DialogHeader>

      <DialogBody className="flex flex-col gap-5 pb-4">
        {/* Identity */}
        <div className="flex gap-3">
          <div
            className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-(--accent)/15 text-(--accent) [&_svg]:size-6"
            style={accentStyle(form.accent)}
            aria-hidden
          >
            <Icon name={form.icon} />
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <Input
              aria-label="Habit name"
              placeholder="e.g. Run 5 km"
              value={form.name}
              maxLength={60}
              autoFocus
              onChange={(e) => set('name', e.target.value)}
              data-testid="habit-name"
            />
            <Input
              aria-label="Description"
              placeholder="Why this matters (optional)"
              value={form.description}
              maxLength={140}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>
        </div>

        {/* Icon + accent */}
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <div className="text-muted mb-1.5 text-xs font-medium">Icon</div>
            <div
              className="bg-surface hairline flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-md p-1.5"
              role="radiogroup"
              aria-label="Icon"
            >
              {HABIT_ICON_CHOICES.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={form.icon === name}
                  aria-label={name}
                  onClick={() => set('icon', name)}
                  className={cn(
                    'flex size-8 items-center justify-center rounded-sm transition-colors [&_svg]:size-4',
                    form.icon === name
                      ? 'bg-(--accent)/20 text-(--accent)'
                      : 'text-subtle hover:bg-surface-2 hover:text-fg',
                  )}
                  style={accentStyle(form.accent)}
                >
                  <Icon name={name} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-muted mb-1.5 text-xs font-medium">Accent</div>
            <div
              className="flex flex-wrap gap-1.5"
              role="radiogroup"
              aria-label="Accent colour"
            >
              {ACCENTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  role="radio"
                  aria-checked={form.accent === a}
                  aria-label={ACCENT_LABEL[a]}
                  onClick={() => set('accent', a)}
                  className={cn(
                    'size-7 rounded-full transition-transform',
                    form.accent === a
                      ? 'ring-fg/70 ring-offset-bg-elevated scale-110 ring-2 ring-offset-2'
                      : 'hover:scale-105',
                  )}
                  style={{ background: `var(--${a})` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Category + attribute + goal */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Category" htmlFor="habit-category">
            <Select
              id="habit-category"
              value={form.categoryId}
              onChange={(e) => onCategoryChange(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Attribute" htmlFor="habit-attribute">
            <Select
              id="habit-attribute"
              value={form.attribute}
              onChange={(e) => set('attribute', e.target.value as AttributeId)}
            >
              {ATTRIBUTES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Goal" htmlFor="habit-goal">
            <Select
              id="habit-goal"
              value={form.goalId}
              onChange={(e) => set('goalId', e.target.value)}
            >
              <option value="">None</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {/* Type */}
        <div>
          <div className="text-muted mb-1.5 text-xs font-medium">Type</div>
          <Segmented<HabitType>
            ariaLabel="Habit type"
            value={form.type}
            onChange={(v) => set('type', v)}
            options={[
              { value: 'binary', label: 'Done / not done' },
              { value: 'quantity', label: 'Quantity' },
              { value: 'duration', label: 'Duration' },
              { value: 'time', label: 'By a time' },
            ]}
          />
          {form.type === 'quantity' ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Target" htmlFor="habit-target">
                <Input
                  id="habit-target"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  placeholder="5"
                  value={form.target}
                  onChange={(e) => set('target', e.target.value)}
                />
              </Field>
              <Field label="Unit" htmlFor="habit-unit">
                <Input
                  id="habit-unit"
                  placeholder="km, pages, glasses…"
                  value={form.unit}
                  maxLength={16}
                  onChange={(e) => set('unit', e.target.value)}
                />
              </Field>
            </div>
          ) : null}
          {form.type === 'duration' ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Minutes" htmlFor="habit-minutes">
                <Input
                  id="habit-minutes"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="30"
                  value={form.target}
                  onChange={(e) => set('target', e.target.value)}
                />
              </Field>
            </div>
          ) : null}
          {form.type === 'time' ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field
                label="Target time"
                htmlFor="habit-time"
                hint="e.g. in bed by 23:00"
              >
                <Input
                  id="habit-time"
                  type="time"
                  value={form.timeTarget}
                  onChange={(e) => set('timeTarget', e.target.value)}
                />
              </Field>
            </div>
          ) : null}
        </div>

        {/* Difficulty */}
        <div>
          <div className="text-muted mb-1.5 flex items-center justify-between text-xs font-medium">
            <span>Difficulty</span>
            <span className="text-ember tnum">+{previewXP} XP</span>
          </div>
          <Segmented<Difficulty>
            ariaLabel="Difficulty"
            value={form.difficulty}
            onChange={(v) => set('difficulty', v)}
            options={DIFFICULTY_ORDER.map((d) => ({
              value: d,
              label: (
                <span className="flex items-center gap-1.5">
                  {DIFFICULTY_LABEL[d]}
                  <span className="text-2xs text-subtle tnum">
                    {xpTable[d]}
                  </span>
                </span>
              ),
            }))}
          />
          <details className="text-subtle mt-2 text-xs">
            <summary className="cursor-pointer select-none">Custom XP</summary>
            <Input
              aria-label="Custom XP"
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              placeholder="Leave empty to use the difficulty default"
              className="mt-2 h-9"
              value={form.xpOverride}
              onChange={(e) => set('xpOverride', e.target.value)}
            />
          </details>
        </div>

        {/* Frequency */}
        <div>
          <div className="text-muted mb-1.5 text-xs font-medium">Frequency</div>
          <Segmented<FreqKind>
            ariaLabel="Frequency"
            value={form.freqKind}
            onChange={(v) => set('freqKind', v)}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekdays', label: 'Weekdays' },
              { value: 'weekends', label: 'Weekends' },
              { value: 'days', label: 'Specific days' },
              { value: 'perWeek', label: 'Times per week' },
            ]}
          />
          {form.freqKind === 'days' ? (
            <div
              className="mt-3 flex gap-1.5"
              role="group"
              aria-label="Days of week"
            >
              {DAYS.map((d, i) => {
                const on = form.days.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    aria-label={DAY_NAMES[i]}
                    onClick={() =>
                      set(
                        'days',
                        on
                          ? form.days.filter((x) => x !== i)
                          : [...form.days, i],
                      )
                    }
                    className={cn(
                      'size-9 rounded-full text-xs font-semibold transition-colors',
                      on
                        ? 'bg-ember text-[oklch(0.15_0.02_45)]'
                        : 'bg-surface-2 text-muted hover:bg-surface-3',
                    )}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          ) : null}
          {form.freqKind === 'perWeek' ? (
            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={7}
                value={form.timesPerWeek}
                aria-label="Times per week"
                onChange={(e) => set('timesPerWeek', Number(e.target.value))}
                className="flex-1 accent-(--ember)"
              />
              <span className="tnum w-24 text-sm font-medium">
                {form.timesPerWeek}× per week
              </span>
            </div>
          ) : null}
        </div>

        {/* Time of day + reminder */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-muted mb-1.5 text-xs font-medium">
              Time of day
            </div>
            <Segmented<TimeOfDay>
              ariaLabel="Time of day"
              value={form.timeOfDay}
              onChange={(v) => set('timeOfDay', v)}
              options={[
                { value: 'morning', label: 'Morning' },
                { value: 'afternoon', label: 'Afternoon' },
                { value: 'evening', label: 'Evening' },
                { value: 'anytime', label: 'Anytime' },
              ]}
            />
          </div>
          <Field
            label="Reminder"
            htmlFor="habit-reminder"
            hint="Shown in-app; push notifications arrive in a later release."
          >
            <Input
              id="habit-reminder"
              type="time"
              value={form.reminder}
              onChange={(e) => set('reminder', e.target.value)}
            />
          </Field>
        </div>

        <Field label="Notes" htmlFor="habit-notes">
          <Textarea
            id="habit-notes"
            placeholder="Rules for yourself, minimum viable version, cues…"
            value={form.notes}
            maxLength={500}
            onChange={(e) => set('notes', e.target.value)}
          />
        </Field>

        {error ? (
          <p
            role="alert"
            className="bg-rose/10 text-rose rounded-md px-3 py-2 text-sm"
          >
            {error}
          </p>
        ) : null}
      </DialogBody>

      <DialogFooter className="sm:justify-between">
        {habit ? (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                archiveHabit(habit.id, !habit.archived);
                toast(habit.archived ? 'Habit restored' : 'Habit archived', {
                  description: habit.archived
                    ? undefined
                    : 'History is kept. Restore it any time from Profile.',
                });
                onOpenChange(false);
              }}
            >
              <Archive />
              {habit.archived ? 'Restore' : 'Archive'}
            </Button>
            {confirmDelete ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  deleteHabit(habit.id);
                  toast('Habit deleted');
                  onOpenChange(false);
                }}
              >
                Confirm delete
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 />
                Delete
              </Button>
            )}
          </div>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} data-testid="habit-save">
            {habit ? 'Save changes' : 'Forge habit'}
          </Button>
        </div>
      </DialogFooter>
    </DialogContent>
  );
}
