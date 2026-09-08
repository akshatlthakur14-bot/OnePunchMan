import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarDays,
  Flame,
  Gem,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  bestAndWeakest,
  categoryPerformance,
  categoryById,
  completionTrend,
  formatMinutes,
  habitPerformance,
  historyStats,
  lastNDays,
  projectAll,
  summarizeDay,
  weeklySeries,
  type DaySummary,
} from '@/domain';
import { useForgeStore } from '@/store/useForgeStore';
import {
  useActiveHabits,
  useActivityIndex,
  useStreak,
  useWeekStartsOn,
} from '@/store/selectors';
import { useToday } from '@/hooks/useToday';
import { PageHeader } from '@/components/page-header';
import { Card, SectionHeader } from '@/components/ui/card';
import { Stat } from '@/components/ui/stat';
import { EmptyState } from '@/components/ui/empty-state';
import { Progress } from '@/components/ui/progress';
import { Icon } from '@/components/icon';
import { Heatmap } from '@/components/charts/heatmap';
import { MonthCalendar } from '@/components/charts/month-calendar';
import { DayDetail } from '@/components/charts/day-detail';
import {
  AXIS_STYLE,
  ChartTooltip,
  GRID_STROKE,
} from '@/components/charts/chart-tooltip';
import { MomentumCard } from '@/components/widgets/momentum-card';
import { accentStyle } from '@/lib/accent';
import { cn, formatNumber } from '@/lib/utils';
import { Segmented } from '@/components/ui/input';

type Range = 30 | 90;

export default function AnalyticsPage() {
  const habits = useActiveHabits();
  const allHabits = useForgeStore((s) => s.habits);
  const categories = useForgeStore((s) => s.categories);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const streak = useStreak();
  const [range, setRange] = useState<Range>(30);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const days = useMemo(() => lastNDays(today, range), [today, range]);
  const stats = useMemo(
    () => historyStats(allHabits, index, days, wk),
    [allHabits, index, days, wk],
  );
  const trend = useMemo(
    () => completionTrend(allHabits, index, today, range, wk),
    [allHabits, index, today, range, wk],
  );
  const weekly = useMemo(
    () => weeklySeries(allHabits, index, today, 12, wk),
    [allHabits, index, today, wk],
  );
  const perf = useMemo(
    () =>
      habitPerformance(habits, index, days, wk).sort((a, b) => b.rate - a.rate),
    [habits, index, days, wk],
  );
  const { best, weakest } = useMemo(() => bestAndWeakest(perf), [perf]);
  const cats = useMemo(() => categoryPerformance(habits, perf), [habits, perf]);
  const p30 = useMemo(
    () => projectAll(habits, index, today, 30, wk),
    [habits, index, today, wk],
  );
  const p365 = useMemo(
    () => projectAll(habits, index, today, 365, wk),
    [habits, index, today, wk],
  );

  const daySummaries = useMemo(() => {
    const map = new Map<string, DaySummary>();
    for (const d of lastNDays(today, 26 * 7 + 7))
      map.set(d, summarizeDay(allHabits, d, index, wk));
    return map;
  }, [allHabits, index, today, wk]);

  const hasData = index.completionsByDate.size > 0;
  const habitName = (id?: string) =>
    habits.find((h) => h.id === id)?.name ?? '—';

  if (!hasData) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Analytics" title="Analytics" />
        <EmptyState
          icon={<TrendingUp />}
          title="No data yet"
          description="Complete a few habits and your trends, heatmap and projections will appear here."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Analytics"
        title="How you're forging"
        description="Trends, consistency and where the work is landing."
        action={
          <Segmented<'30' | '90'>
            ariaLabel="Range"
            value={String(range) as '30' | '90'}
            onChange={(v) => setRange(Number(v) as Range)}
            options={[
              { value: '30', label: '30 days' },
              { value: '90', label: '90 days' },
            ]}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat
          label="Completion"
          value={`${Math.round(stats.completionRate * 100)}%`}
          icon={<Target />}
        />
        <Stat
          label="Current streak"
          value={streak.current}
          hint={`longest ${streak.longest}`}
          icon={<Flame />}
        />
        <Stat label="Perfect days" value={stats.perfectDays} icon={<Gem />} />
        <Stat
          label="Missed days"
          value={stats.missedDays}
          icon={<XCircle />}
          tone={stats.missedDays > 0 ? 'down' : 'neutral'}
        />
        <Stat
          label="Sessions"
          value={stats.totalSessions}
          icon={<CalendarDays />}
        />
        <Stat
          label="XP earned"
          value={formatNumber(stats.totalXP)}
          icon={<TrendingUp />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="eyebrow">Completion trend</div>
              <div className="text-muted text-sm">
                Daily completion rate, last {range} days
              </div>
            </div>
          </div>
          <div
            className="h-52"
            role="img"
            aria-label="Completion trend line chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trend}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="ember-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--ember)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--ember)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="label"
                  {...AXIS_STYLE}
                  interval={range === 30 ? 6 : 14}
                />
                <YAxis
                  {...AXIS_STYLE}
                  domain={[0, 100]}
                  ticks={[0, 50, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  cursor={{
                    stroke: 'var(--fg-subtle)',
                    strokeDasharray: '3 3',
                  }}
                  content={({ active, payload, label }) => (
                    <ChartTooltip
                      active={active}
                      label={label}
                      rows={[
                        {
                          name: 'Completion',
                          value:
                            payload?.[0]?.value == null
                              ? '—'
                              : `${payload[0].value}%`,
                          color: 'var(--ember)',
                        },
                        { name: 'XP', value: payload?.[0]?.payload?.xp ?? 0 },
                      ]}
                    />
                  )}
                />
                <Area
                  type="monotone"
                  dataKey="completion"
                  stroke="var(--ember)"
                  strokeWidth={2}
                  fill="url(#ember-fill)"
                  connectNulls
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: 'var(--ember)',
                    stroke: 'var(--surface)',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <MomentumCard />
      </div>

      <Card className="p-5">
        <div className="mb-3">
          <div className="eyebrow">Weekly XP</div>
          <div className="text-muted text-sm">Last 12 weeks</div>
        </div>
        <div className="h-44" role="img" aria-label="Weekly XP bar chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weekly}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              barCategoryGap="30%"
            >
              <CartesianGrid stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="label" {...AXIS_STYLE} interval={1} />
              <YAxis {...AXIS_STYLE} />
              <Tooltip
                cursor={{ fill: 'oklch(1 0 0 / 4%)' }}
                content={({ active, payload, label }) => (
                  <ChartTooltip
                    active={active}
                    label={`Week of ${label}`}
                    rows={[
                      {
                        name: 'XP',
                        value: payload?.[0]?.value ?? 0,
                        color: 'var(--gold)',
                      },
                      {
                        name: 'Completion',
                        value: `${payload?.[0]?.payload?.completion ?? 0}%`,
                      },
                      {
                        name: 'Sessions',
                        value: payload?.[0]?.payload?.sessions ?? 0,
                      },
                    ]}
                  />
                )}
              />
              <Bar
                dataKey="xp"
                fill="var(--gold)"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="eyebrow">Habit performance</div>
            <div className="text-2xs text-subtle">
              Best <span className="text-mint">{habitName(best?.habitId)}</span>{' '}
              · Weakest{' '}
              <span className="text-rose">{habitName(weakest?.habitId)}</span>
            </div>
          </div>
          <ul className="flex flex-col gap-2.5">
            {perf.map((p) => {
              const h = habits.find((x) => x.id === p.habitId)!;
              return (
                <li key={p.habitId} style={accentStyle(h.accent)}>
                  <div className="mb-1 flex items-center gap-2 text-sm">
                    <Icon name={h.icon} className="size-3.5 text-(--accent)" />
                    <span className="min-w-0 flex-1 truncate">{h.name}</span>
                    <span className="text-2xs text-subtle tnum">
                      {p.done}/{p.due}
                    </span>
                    <span className="tnum w-10 text-right text-xs font-semibold">
                      {Math.round(p.rate * 100)}%
                    </span>
                  </div>
                  <Progress
                    value={p.rate}
                    size="sm"
                    label={`${h.name} ${Math.round(p.rate * 100)}%`}
                  />
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="p-5">
          <div className="eyebrow mb-3">Category performance</div>
          {cats.length === 0 ? (
            <p className="text-muted text-sm">No sessions in this range.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {cats.map((c) => {
                const cat = categoryById(categories, c.categoryId);
                return (
                  <li key={c.categoryId} style={accentStyle(cat.accent)}>
                    <div className="mb-1 flex items-center gap-2 text-sm">
                      <Icon
                        name={cat.icon}
                        className="size-3.5 text-(--accent)"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {cat.name}
                      </span>
                      <span className="text-2xs text-subtle tnum">
                        {c.sessions} sessions · {c.xp} XP
                      </span>
                      <span className="tnum w-10 text-right text-xs font-semibold">
                        {Math.round(c.rate * 100)}%
                      </span>
                    </div>
                    <Progress
                      value={c.rate}
                      size="sm"
                      label={`${cat.name} ${Math.round(c.rate * 100)}%`}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <SectionHeader
          title="Activity"
          eyebrow="Last 26 weeks"
          className="mb-4"
        />
        <Heatmap
          days={daySummaries}
          today={today}
          weekStartsOn={wk}
          onSelect={setSelectedDay}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Card className="p-5">
          <MonthCalendar
            days={daySummaries}
            today={today}
            weekStartsOn={wk}
            onSelect={setSelectedDay}
            selected={selectedDay ?? undefined}
          />
          <div className="text-2xs text-subtle mt-3 flex flex-wrap gap-3">
            <span className="flex items-center gap-1">
              <span className="bg-ember size-2.5 rounded-sm" /> Perfect
            </span>
            <span className="flex items-center gap-1">
              <span className="bg-ember/25 size-2.5 rounded-sm" /> Partial
            </span>
            <span className="flex items-center gap-1">
              <span className="bg-rose/25 size-2.5 rounded-sm" /> Missed
            </span>
            <span className="flex items-center gap-1">
              <span className="ring-sky size-2.5 rounded-sm ring-1 ring-inset" />{' '}
              Shielded
            </span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="eyebrow">Future self</div>
          <h3 className="mt-0.5 text-lg font-semibold tracking-tight">
            If you keep this pace…
          </h3>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {(
              [
                ['Next 30 days', p30],
                ['Next 365 days', p365],
              ] as const
            ).map(([label, list]) => (
              <div key={label}>
                <div className="text-muted mb-2 text-xs font-semibold">
                  {label}
                </div>
                {list.length === 0 ? (
                  <p className="text-subtle text-xs">Nothing scheduled.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {list.slice(0, 6).map((p) => {
                      const h = habits.find((x) => x.id === p.habitId)!;
                      const primary =
                        p.amount != null
                          ? `${formatNumber(p.amount)} ${p.unit ?? ''}`.trim()
                          : `${p.sessions} sessions`;
                      const secondary =
                        p.amount != null
                          ? h.type === 'duration'
                            ? formatMinutes(p.amount)
                            : `${p.sessions} sessions`
                          : null;
                      return (
                        <li
                          key={p.habitId}
                          className={cn('flex items-center gap-2 text-sm')}
                          style={accentStyle(h.accent)}
                        >
                          <Icon
                            name={h.icon}
                            className="size-3.5 text-(--accent)"
                          />
                          <span className="text-muted min-w-0 flex-1 truncate">
                            {h.name}
                          </span>
                          <span className="tnum font-semibold">{primary}</span>
                          {secondary && secondary !== primary ? (
                            <span className="text-2xs text-subtle tnum">
                              ({secondary})
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
          <p className="text-2xs text-subtle mt-4">
            Based on your completion rate over the last 30 days. Realistic, not
            aspirational.
          </p>
        </Card>
      </div>

      <DayDetail date={selectedDay} onClose={() => setSelectedDay(null)} />
    </div>
  );
}
