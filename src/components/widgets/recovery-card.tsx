import { useMemo } from 'react';
import { toast } from 'sonner';
import { Shield, LifeBuoy } from 'lucide-react';
import { useForgeStore } from '@/store/useForgeStore';
import {
  useActivityIndex,
  useActiveHabits,
  useMomentum,
  useWeekStartsOn,
} from '@/store/selectors';
import { useToday } from '@/hooks/useToday';
import {
  findRecoverableDay,
  formatDate,
  habitPerformance,
  lastNDays,
  recoveryPlan,
  computeStreaks,
} from '@/domain';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icon';
import { accentStyle } from '@/lib/accent';

/**
 * Shows either a "use a shield" prompt for a freshly broken streak, or
 * Recovery Mode (a realistic comeback plan) when the week is going badly.
 */
export function RecoveryCard() {
  const habits = useActiveHabits();
  const allHabits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const wk = useWeekStartsOn();
  const today = useToday();
  const shields = useForgeStore((s) => s.shields);
  const spendShield = useForgeStore((s) => s.useShield);
  const momentum = useMomentum();

  const broken = useMemo(
    () => findRecoverableDay(allHabits, index, today, wk),
    [allHabits, index, today, wk],
  );
  const lostStreak = useMemo(() => {
    if (!broken) return 0;
    return computeStreaks(allHabits, index, broken, wk).current;
  }, [broken, allHabits, index, wk]);

  const perf = useMemo(
    () => habitPerformance(habits, index, lastNDays(today, 7), wk),
    [habits, index, today, wk],
  );
  const plan = useMemo(() => recoveryPlan(habits, perf), [habits, perf]);
  const weekRate = momentum.thisWeekRate;

  if (broken && lostStreak >= 2 && shields.available > 0) {
    return (
      <section
        className="bg-sky/10 ring-sky/30 relative overflow-hidden rounded-xl p-5 ring-1"
        aria-live="polite"
      >
        <div className="flex items-start gap-4">
          <span className="bg-sky/20 text-sky flex size-11 shrink-0 items-center justify-center rounded-full">
            <Shield className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold">
              Protect your {lostStreak}-day streak
            </h3>
            <p className="text-muted mt-1 text-sm">
              You missed {formatDate(broken, { weekday: 'long' })}. Use a Forge
              Shield to keep the streak alive. Don't restart. Recover.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <Button
                size="sm"
                onClick={() => {
                  if (spendShield(broken))
                    toast.success('Streak protected', {
                      description: `${shields.available - 1} shield${shields.available - 1 === 1 ? '' : 's'} remaining.`,
                    });
                }}
                data-testid="use-shield"
              >
                <Shield />
                Use shield ({shields.available})
              </Button>
              <span className="text-2xs text-subtle">
                Earn one every 7 streak days.
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (
    habits.length >= 2 &&
    perf.length > 0 &&
    weekRate < 0.4 &&
    plan.length > 0
  ) {
    return (
      <section className="bg-gold/10 ring-gold/25 rounded-xl p-5 ring-1">
        <div className="flex items-start gap-4">
          <span className="bg-gold/20 text-gold flex size-11 shrink-0 items-center justify-center rounded-full">
            <LifeBuoy className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="eyebrow text-gold">Recovery mode</div>
            <h3 className="mt-0.5 text-base font-semibold">
              A realistic comeback plan
            </h3>
            <p className="text-muted mt-1 text-sm">
              You've completed {Math.round(weekRate * 100)}% this week. For the
              next three days, focus only on these:
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {plan.map((h) => (
                <li
                  key={h.id}
                  style={accentStyle(h.accent)}
                  className="flex items-center gap-1.5 rounded-full bg-(--accent)/15 px-3 py-1 text-xs font-medium text-(--accent)"
                >
                  <Icon name={h.icon} className="size-3.5" />
                  {h.name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    );
  }

  return null;
}
