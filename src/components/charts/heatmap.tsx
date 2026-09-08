import { useMemo } from 'react';
import type { DaySummary } from '@/domain';
import { addDays, dayOfWeek, formatDate, startOfWeek } from '@/domain';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

/**
 * GitHub-style activity heatmap. Sequential single-hue (ember) scale by
 * completion ratio; shielded days are outlined, empty days are recessive.
 */
export function Heatmap({
  days,
  weeks = 26,
  today,
  weekStartsOn = 1,
  onSelect,
}: {
  days: ReadonlyMap<string, DaySummary>;
  weeks?: number;
  today: string;
  weekStartsOn?: 0 | 1;
  onSelect?: (date: string) => void;
}) {
  const columns = useMemo(() => {
    const end = startOfWeek(today, weekStartsOn);
    const cols: string[][] = [];
    for (let w = weeks - 1; w >= 0; w--) {
      const start = addDays(end, -7 * w);
      cols.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
    }
    return cols;
  }, [today, weeks, weekStartsOn]);

  const monthLabels = useMemo(() => {
    const labels: Array<{ col: number; label: string }> = [];
    let last = '';
    columns.forEach((col, i) => {
      const m = col[0]!.slice(0, 7);
      if (m !== last) {
        labels.push({ col: i, label: formatDate(col[0]!, { month: 'short' }) });
        last = m;
      }
    });
    return labels;
  }, [columns]);

  const dayNames =
    weekStartsOn === 1
      ? ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']
      : ['Sun', '', 'Tue', '', 'Thu', '', 'Sat'];

  return (
    <div className="scrollbar-none overflow-x-auto">
      <div className="inline-flex min-w-full flex-col gap-1">
        <div className="text-2xs text-subtle relative ml-8 h-4">
          {monthLabels.map((m) => (
            <span
              key={m.col}
              className="absolute"
              style={{ left: `calc(${m.col} * 14px)` }}
            >
              {m.label}
            </span>
          ))}
        </div>
        <div className="flex gap-1">
          <div className="text-2xs text-subtle flex w-7 flex-col gap-[3px]">
            {dayNames.map((d, i) => (
              <span key={i} className="h-[11px] leading-[11px]">
                {d}
              </span>
            ))}
          </div>
          <div
            className="flex gap-[3px]"
            role="grid"
            aria-label="Activity heatmap"
          >
            {columns.map((col, ci) => (
              <div key={ci} className="flex flex-col gap-[3px]" role="row">
                {col.map((date) => {
                  const s = days.get(date);
                  const future = date > today;
                  const ratio =
                    s && s.due > 0
                      ? s.completed / s.due
                      : s && s.completed > 0
                        ? 1
                        : 0;
                  const level = future
                    ? -1
                    : !s || (s.due === 0 && s.completed === 0)
                      ? 0
                      : ratio >= 1
                        ? 4
                        : ratio >= 0.66
                          ? 3
                          : ratio >= 0.33
                            ? 2
                            : ratio > 0
                              ? 1
                              : s.status === 'shielded'
                                ? 0
                                : 0;
                  const isMissed = s?.status === 'missed';
                  const cell = (
                    <button
                      type="button"
                      role="gridcell"
                      disabled={future}
                      onClick={() => onSelect?.(date)}
                      aria-label={`${formatDate(date, { weekday: 'short', month: 'short', day: 'numeric' })}: ${s ? `${s.completed} of ${s.due} habits` : 'no activity'}`}
                      className={cn(
                        'size-[11px] rounded-[2px] transition-transform hover:scale-125 focus-visible:scale-125',
                        future && 'invisible',
                        level === 0 && !isMissed && 'bg-surface-3/70',
                        isMissed && 'bg-rose/25',
                        level === 1 && 'bg-ember/30',
                        level === 2 && 'bg-ember/55',
                        level === 3 && 'bg-ember/80',
                        level === 4 && 'bg-ember',
                        s?.status === 'shielded' &&
                          'ring-sky ring-1 ring-inset',
                        date === today && 'outline-fg/60 outline outline-1',
                      )}
                      data-dow={dayOfWeek(date)}
                    />
                  );
                  return future ? (
                    <span key={date}>{cell}</span>
                  ) : (
                    <SimpleTooltip
                      key={date}
                      content={`${formatDate(date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${s ? `${s.completed}/${s.due} · ${s.xp} XP` : 'No activity'}`}
                    >
                      {cell}
                    </SimpleTooltip>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="text-2xs text-subtle mt-1 ml-8 flex items-center gap-1.5">
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span
              key={l}
              className={cn(
                'size-[11px] rounded-[2px]',
                l === 0 && 'bg-surface-3/70',
                l === 1 && 'bg-ember/30',
                l === 2 && 'bg-ember/55',
                l === 3 && 'bg-ember/80',
                l === 4 && 'bg-ember',
              )}
            />
          ))}
          More
          <span className="bg-rose/25 ml-3 size-[11px] rounded-[2px]" /> Missed
          <span className="ring-sky ml-2 size-[11px] rounded-[2px] ring-1 ring-inset" />{' '}
          Shielded
        </div>
      </div>
    </div>
  );
}
