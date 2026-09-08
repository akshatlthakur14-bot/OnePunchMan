import { useMemo } from 'react';
import { Check, X } from 'lucide-react';
import { useForgeStore } from '@/store/useForgeStore';
import {
  useActivityIndex,
  useWeekStartsOn,
  useStreak,
} from '@/store/selectors';
import {
  computeDailyScore,
  dueHabitsOn,
  formatDate,
  completionKey,
  xpTableFromSettings,
} from '@/domain';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Icon } from '@/components/icon';
import { cn } from '@/lib/utils';

export function DayDetail({
  date,
  onClose,
}: {
  date: string | null;
  onClose: () => void;
}) {
  const habits = useForgeStore((s) => s.habits);
  const settings = useForgeStore((s) => s.settings);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const { current: currentStreak } = useStreak();

  const data = useMemo(() => {
    if (!date) return null;
    const active = habits.filter(
      (h) => !h.archived || h.updatedAt.slice(0, 10) >= date,
    );
    const due = dueHabitsOn(active, date, index, wk);
    const score = computeDailyScore(
      habits,
      date,
      index,
      currentStreak,
      wk,
      xpTableFromSettings(settings),
    );
    const extra = (index.completionsByDate.get(date) ?? []).filter(
      (c) => !due.some((h) => h.id === c.habitId),
    );
    return { due, score, extra, shielded: index.shieldedDates.has(date) };
  }, [date, habits, index, wk, currentStreak, settings]);

  return (
    <Dialog open={!!date} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="sm">
        {date && data ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {formatDate(date, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </DialogTitle>
              <DialogDescription>
                {data.score.score !== null
                  ? `Score ${data.score.score} · `
                  : ''}
                {data.score.xp} XP · {data.score.completed}/{data.score.due}{' '}
                habits
                {data.shielded ? ' · shielded' : ''}
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="pb-6">
              {data.due.length === 0 && data.extra.length === 0 ? (
                <p className="text-muted text-sm">Nothing was scheduled.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {data.due.map((h) => {
                    const c = index.completionsByKey.get(
                      completionKey(h.id, date),
                    );
                    return (
                      <li
                        key={h.id}
                        className="bg-surface flex items-center gap-3 rounded-md px-3 py-2 text-sm"
                      >
                        <span
                          className={cn(
                            'flex size-6 items-center justify-center rounded-full',
                            c ? 'bg-mint/15 text-mint' : 'bg-rose/15 text-rose',
                          )}
                        >
                          {c ? (
                            <Check className="size-3.5" strokeWidth={3} />
                          ) : (
                            <X className="size-3.5" strokeWidth={3} />
                          )}
                        </span>
                        <Icon name={h.icon} className="text-subtle size-4" />
                        <span className="min-w-0 flex-1 truncate">
                          {h.name}
                        </span>
                        {c ? (
                          <span className="text-2xs text-muted tnum">
                            +{c.xp} XP
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                  {data.extra.map((c) => {
                    const h = habits.find((x) => x.id === c.habitId);
                    return (
                      <li
                        key={c.id}
                        className="bg-surface flex items-center gap-3 rounded-md px-3 py-2 text-sm"
                      >
                        <span className="bg-mint/15 text-mint flex size-6 items-center justify-center rounded-full">
                          <Check className="size-3.5" strokeWidth={3} />
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {h?.name ?? 'Habit'}
                        </span>
                        <span className="text-2xs text-muted tnum">
                          +{c.xp} XP
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </DialogBody>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
