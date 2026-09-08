import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import { LevelHero } from '@/components/widgets/level-hero';
import { ScoreCard } from '@/components/widgets/score-card';
import { MomentumCard } from '@/components/widgets/momentum-card';
import { BossCard } from '@/components/widgets/boss-card';
import { RecoveryCard } from '@/components/widgets/recovery-card';
import { HabitRow } from '@/components/habit-row';
import { HabitEditor } from '@/components/habit-editor';
import { SegmentedProgress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionHeader } from '@/components/ui/card';
import {
  useActiveHabits,
  useInsights,
  useQuests,
  useTodayHabits,
} from '@/store/selectors';
import { useCompleteHabit } from '@/hooks/useCompleteHabit';
import { QuestCard } from '@/components/widgets/quest-card';
import { Icon } from '@/components/icon';

export default function HomePage() {
  const today = useTodayHabits();
  const habits = useActiveHabits();
  const quests = useQuests();
  const insights = useInsights();
  const { complete, uncomplete } = useCompleteHabit();
  const [editorOpen, setEditorOpen] = useState(false);

  const done = today.filter((t) => t.completion).length;
  const remaining = today.filter((t) => !t.completion);
  const daily = quests.find((q) => q.quest.period === 'daily');
  const topInsight = insights[0];

  return (
    <div className="flex flex-col gap-6">
      <LevelHero />

      <RecoveryCard />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="today-title" className="flex flex-col gap-3">
          <SectionHeader
            eyebrow="Today"
            title={
              <span id="today-title" className="tnum">
                {done} / {today.length} complete
              </span>
            }
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/today">
                  All habits
                  <ArrowRight />
                </Link>
              </Button>
            }
          />
          {today.length > 0 ? (
            <SegmentedProgress
              total={today.length}
              filled={done}
              className="mb-1"
            />
          ) : null}

          {habits.length === 0 ? (
            <EmptyState
              icon={<Icon name="Hammer" />}
              title="Your Forge is waiting"
              description="Add your first habit. Small, specific, daily. That's how everything starts."
              action={
                <Button
                  onClick={() => setEditorOpen(true)}
                  data-testid="home-create-habit"
                >
                  <Plus />
                  Create a habit
                </Button>
              }
            />
          ) : today.length === 0 ? (
            <EmptyState
              compact
              icon={<Icon name="Moon" />}
              title="Rest day"
              description="Nothing is scheduled today. Your streak is safe."
            />
          ) : (
            <ul className="flex flex-col gap-2" aria-label="Today's habits">
              {[...remaining, ...today.filter((t) => t.completion)]
                .slice(0, 6)
                .map((t) => (
                  <li key={t.habit.id}>
                    <HabitRow
                      habit={t.habit}
                      completed={!!t.completion}
                      xp={t.xp}
                      streak={t.streak}
                      compact
                      showFocus
                      onToggle={(origin) =>
                        t.completion
                          ? uncomplete(t.habit.id)
                          : complete(t.habit.id, { origin })
                      }
                    />
                  </li>
                ))}
              {today.length > 6 ? (
                <li className="pt-1 text-center">
                  <Button asChild variant="link" size="sm">
                    <Link to="/today">See {today.length - 6} more</Link>
                  </Button>
                </li>
              ) : null}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-4">
          <ScoreCard />
          <MomentumCard />
        </div>
      </div>

      {habits.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <BossCard />
          <div className="flex flex-col gap-3">
            {daily ? <QuestCard progress={daily} /> : null}
            {topInsight ? (
              <Link
                to="/coach"
                className="card-surface group hover:bg-surface-2 flex items-start gap-3 rounded-lg p-4 transition-colors"
              >
                <span className="bg-violet/15 text-violet flex size-9 shrink-0 items-center justify-center rounded-full">
                  <Sparkles className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="eyebrow block">Forge AI</span>
                  <span className="block truncate text-sm font-semibold">
                    {topInsight.title}
                  </span>
                  <span className="text-muted line-clamp-2 text-xs">
                    {topInsight.body}
                  </span>
                </span>
                <ArrowRight className="text-subtle mt-1 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <HabitEditor open={editorOpen} onOpenChange={setEditorOpen} />
    </div>
  );
}
