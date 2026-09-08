import { useMemo } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Lightbulb,
  PartyPopper,
  Sparkles,
  X,
} from 'lucide-react';
import type { AIInsight } from '@/domain';
import { formatDate, startOfWeek, addDays, ATTRIBUTES, BOSSES } from '@/domain';
import { useForgeStore } from '@/store/useForgeStore';
import {
  useInsights,
  useSynergies,
  useActiveHabits,
  useWeekStartsOn,
} from '@/store/selectors';
import { PageHeader } from '@/components/page-header';
import { Card, SectionHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/icon';
import { cn, signed } from '@/lib/utils';

const KIND = {
  insight: {
    label: 'Your insight',
    icon: Lightbulb,
    tone: 'text-sky',
    bg: 'bg-sky/15',
  },
  recommendation: {
    label: 'Recommendation',
    icon: Sparkles,
    tone: 'text-violet',
    bg: 'bg-violet/15',
  },
  warning: {
    label: 'Risk',
    icon: AlertTriangle,
    tone: 'text-gold',
    bg: 'bg-gold/15',
  },
  celebration: {
    label: 'Momentum',
    icon: PartyPopper,
    tone: 'text-mint',
    bg: 'bg-mint/15',
  },
} as const;

function InsightCard({
  insight,
  onDismiss,
}: {
  insight: AIInsight;
  onDismiss: () => void;
}) {
  const meta = KIND[insight.kind];
  const KIcon = meta.icon;
  return (
    <Card className="relative p-5" data-testid="insight-card">
      <button
        type="button"
        onClick={onDismiss}
        className="text-subtle hover:bg-surface-2 hover:text-fg absolute top-3 right-3 rounded-full p-1.5 transition-colors"
        aria-label={`Dismiss: ${insight.title}`}
      >
        <X className="size-4" />
      </button>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            meta.bg,
            meta.tone,
          )}
        >
          <KIcon className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1 pr-6">
          <div className={cn('eyebrow', meta.tone)}>{meta.label}</div>
          <h3 className="mt-0.5 text-base font-semibold tracking-tight">
            {insight.title}
          </h3>
          <p className="text-muted mt-1 text-sm">{insight.body}</p>
          {insight.action ? (
            <Button
              asChild
              variant="link"
              size="sm"
              className="mt-2 h-auto px-0"
            >
              <Link to={insight.action.to}>
                {insight.action.label}
                <ArrowRight />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export default function CoachPage() {
  const insights = useInsights();
  const dismiss = useForgeStore((s) => s.dismissInsight);
  const reviews = useForgeStore((s) => s.reviews);
  const habits = useForgeStore((s) => s.habits);
  const active = useActiveHabits();
  const synergies = useSynergies();
  const wk = useWeekStartsOn();
  const reduce = useReducedMotion();
  const latest = useMemo(
    () => [...reviews].sort((a, b) => (a.weekKey < b.weekKey ? 1 : -1))[0],
    [reviews],
  );
  const habitName = (id?: string) => habits.find((h) => h.id === id)?.name;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Forge AI"
        title="Coach"
        description="Structured insights from your own behaviour. No chat, no noise: patterns, risks and one recommendation at a time."
      />

      <section aria-labelledby="insights-title" className="flex flex-col gap-3">
        <SectionHeader
          title={<span id="insights-title">Today's insights</span>}
          eyebrow={`${insights.length} active`}
        />
        {insights.length === 0 ? (
          <EmptyState
            compact
            icon={<Sparkles />}
            title="Nothing to flag"
            description={
              active.length === 0
                ? 'Create a habit and complete it a few times. Insights appear as patterns emerge.'
                : "You're on track. Insights appear when a pattern is worth your attention."
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {insights.map((i) => (
                <motion.li
                  key={i.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                >
                  <InsightCard insight={i} onDismiss={() => dismiss(i.id)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {synergies.length > 0 ? (
        <section aria-labelledby="synergy-title">
          <SectionHeader
            title={<span id="synergy-title">Habit synergy</span>}
            eyebrow="Last 60 days"
          />
          <ul className="grid gap-2 sm:grid-cols-2">
            {synergies.slice(0, 4).map((s) => (
              <li
                key={`${s.fromHabitId}-${s.toHabitId}`}
                className="card-surface flex items-center gap-3 rounded-lg p-4"
              >
                <div className="min-w-0 flex-1 text-sm">
                  <span className="font-semibold">
                    {habitName(s.fromHabitId)}
                  </span>
                  <span className="text-subtle"> → </span>
                  <span className="font-semibold">
                    {habitName(s.toHabitId)}
                  </span>
                  <p className="text-muted mt-0.5 text-xs">
                    On days you do the first, you're more likely to do the
                    second.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-mint tnum text-xl font-semibold">
                    +{s.lift}%
                  </div>
                  <div className="text-2xs text-subtle tnum">
                    {s.samples} days
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="review-title">
        <SectionHeader
          title={<span id="review-title">Weekly review</span>}
          eyebrow={
            latest
              ? `Week of ${formatDate(addDays(startOfWeek(latestAnchor(latest.weekKey), wk), 0))}`
              : 'Generated every Monday'
          }
        />
        {!latest ? (
          <EmptyState
            compact
            icon={<Icon name="ScrollText" />}
            title="Your first review arrives next week"
            description="FORGE writes a review of every completed week: score, best habit, boss result, attribute growth and one recommendation."
          />
        ) : (
          <Card className="p-5">
            <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
              <div className="bg-surface-2 flex flex-col items-center justify-center rounded-lg px-6 py-4">
                <div className="eyebrow">Score</div>
                <div className="tnum text-4xl font-semibold">
                  {latest.score}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                <div>
                  <dt className="eyebrow">XP earned</dt>
                  <dd className="tnum font-semibold">{latest.xpEarned}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Completed</dt>
                  <dd className="tnum font-semibold">
                    {latest.habitsCompleted} ·{' '}
                    {Math.round(latest.completionRate * 100)}%
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow">Longest streak</dt>
                  <dd className="tnum font-semibold">
                    {latest.longestStreak} days
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow">Best habit</dt>
                  <dd className="truncate font-semibold">
                    {habitName(latest.bestHabitId) ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow">Weakest habit</dt>
                  <dd className="truncate font-semibold">
                    {habitName(latest.weakestHabitId) ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow">Boss</dt>
                  <dd
                    className={cn(
                      'font-semibold',
                      latest.boss?.defeated
                        ? 'text-mint'
                        : latest.boss
                          ? 'text-rose'
                          : '',
                    )}
                  >
                    {latest.boss
                      ? `${BOSSES.find((b) => b.id === latest.boss!.bossId)?.name ?? 'Boss'} ${latest.boss.defeated ? 'defeated' : 'survived'}`
                      : '—'}
                  </dd>
                </div>
              </dl>
            </div>
            {latest.attributeGrowth.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {latest.attributeGrowth.slice(0, 4).map((g) => {
                  const a = ATTRIBUTES.find((x) => x.id === g.id)!;
                  return (
                    <span
                      key={g.id}
                      className={cn(
                        'text-2xs tnum rounded-full px-2 py-0.5 font-semibold',
                        g.delta > 0
                          ? 'bg-mint/15 text-mint'
                          : 'bg-rose/15 text-rose',
                      )}
                    >
                      {a.name} {signed(g.delta)} XP
                    </span>
                  );
                })}
              </div>
            ) : null}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="bg-surface-2 rounded-md p-3">
                <div className="eyebrow text-sky mb-1">Insight</div>
                <p className="text-sm">{latest.insight}</p>
              </div>
              <div className="bg-surface-2 rounded-md p-3">
                <div className="eyebrow text-violet mb-1">Next week</div>
                <p className="text-sm">{latest.recommendation}</p>
              </div>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}

/** Reconstructs a date inside an ISO-ish week key (YYYY-Www). */
function latestAnchor(weekKey: string): string {
  const [y, w] = weekKey.split('-W').map(Number) as [number, number];
  const jan4 = new Date(y, 0, 4);
  const day = (jan4.getDay() + 6) % 7;
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - day + (w - 1) * 7);
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}
