import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DaySummary } from '@/domain';
import {
  addDays,
  daysInMonth,
  dayOfWeek,
  formatMonth,
  startOfMonth,
} from '@/domain';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const STATUS_CLASS = {
  perfect: 'bg-ember text-[oklch(0.15_0.02_45)] font-semibold',
  partial: 'bg-ember/25 text-fg',
  missed: 'bg-rose/15 text-rose',
  shielded: 'bg-sky/15 text-sky ring-1 ring-sky/50 ring-inset',
  none: 'text-subtle',
} as const;

export function MonthCalendar({
  days,
  today,
  weekStartsOn = 1,
  onSelect,
  selected,
}: {
  days: ReadonlyMap<string, DaySummary>;
  today: string;
  weekStartsOn?: 0 | 1;
  onSelect: (date: string) => void;
  selected?: string;
}) {
  const [month, setMonth] = useState(startOfMonth(today));
  const cells = useMemo(() => {
    const n = daysInMonth(month);
    const first = month;
    const offset = (dayOfWeek(first) - weekStartsOn + 7) % 7;
    const out: Array<string | null> = Array.from(
      { length: offset },
      () => null,
    );
    for (let i = 0; i < n; i++) out.push(addDays(first, i));
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [month, weekStartsOn]);

  const names =
    weekStartsOn === 1
      ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const canForward = month < startOfMonth(today);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{formatMonth(month)}</h3>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Previous month"
            onClick={() => setMonth(addDays(month, -1).slice(0, 7) + '-01')}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next month"
            disabled={!canForward}
            onClick={() => setMonth(addDays(month, daysInMonth(month)))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div
        className="text-2xs text-subtle grid grid-cols-7 gap-1 text-center"
        aria-hidden
      >
        {names.map((n, i) => (
          <span key={i}>{n}</span>
        ))}
      </div>
      <div
        className="mt-1 grid grid-cols-7 gap-1"
        role="grid"
        aria-label={formatMonth(month)}
      >
        {cells.map((date, i) =>
          date ? (
            <button
              key={date}
              type="button"
              role="gridcell"
              disabled={date > today}
              aria-pressed={selected === date}
              onClick={() => onSelect(date)}
              className={cn(
                'tnum flex aspect-square items-center justify-center rounded-md text-xs transition-transform hover:scale-105 disabled:opacity-30',
                STATUS_CLASS[days.get(date)?.status ?? 'none'],
                date === today && 'outline-fg/50 outline outline-1',
                selected === date && 'ring-fg/80 ring-2',
              )}
            >
              {Number(date.slice(8))}
            </button>
          ) : (
            <span key={`pad-${i}`} />
          ),
        )}
      </div>
    </div>
  );
}
