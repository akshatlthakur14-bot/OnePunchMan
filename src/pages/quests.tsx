import { useMemo } from 'react';
import { Lock } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { SectionHeader } from '@/components/ui/card';
import { QuestCard } from '@/components/widgets/quest-card';
import { BossCard } from '@/components/widgets/boss-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Badge, RARITY_VARIANT } from '@/components/ui/badge';
import { Icon } from '@/components/icon';
import { useActiveHabits, useQuests } from '@/store/selectors';
import { useForgeStore } from '@/store/useForgeStore';
import {
  ACHIEVEMENTS,
  BOSSES,
  RARITY_LABEL,
  RARITY_ORDER,
  formatDate,
} from '@/domain';
import { cn, formatNumber } from '@/lib/utils';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

export default function QuestsPage() {
  const quests = useQuests();
  const habits = useActiveHabits();
  const unlocked = useForgeStore((s) => s.achievements);
  const bossResults = useForgeStore((s) => s.bossResults);
  const unlockedMap = useMemo(
    () => new Map(unlocked.map((a) => [a.id, a])),
    [unlocked],
  );
  const sortedAchievements = useMemo(
    () =>
      [...ACHIEVEMENTS].sort((a, b) => {
        const ua = unlockedMap.has(a.id) ? 0 : 1;
        const ub = unlockedMap.has(b.id) ? 0 : 1;
        if (ua !== ub) return ua - ub;
        return RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity);
      }),
    [unlockedMap],
  );
  const history = useMemo(
    () =>
      [...bossResults]
        .sort((a, b) => (a.weekKey < b.weekKey ? 1 : -1))
        .slice(0, 8),
    [bossResults],
  );
  const defeated = bossResults.filter((b) => b.defeated).length;

  const open = quests.filter((q) => !q.quest.claimedAt);
  const claimed = quests.filter((q) => q.quest.claimedAt);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Quests & battles"
        title="Quests"
        description="Rewards for showing up. New quests are generated from your habits every day, week and month."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="quests-title">
          <SectionHeader
            title={<span id="quests-title">Active quests</span>}
            eyebrow={`${open.length} open`}
          />
          {habits.length === 0 ? (
            <EmptyState
              compact
              icon={<Icon name="ScrollText" />}
              title="No quests yet"
              description="Complete a few habits to unlock your first quest."
              action={
                <Button asChild variant="secondary" size="sm">
                  <Link to="/today?new=1">Create a habit</Link>
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {open.map((q) => (
                <li key={q.quest.id}>
                  <QuestCard progress={q} />
                </li>
              ))}
              {claimed.map((q) => (
                <li key={q.quest.id}>
                  <QuestCard progress={q} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="boss-title" className="flex flex-col gap-3">
          <SectionHeader
            title={<span id="boss-title">Weekly boss</span>}
            eyebrow={`${defeated} defeated`}
          />
          {habits.length === 0 ? (
            <EmptyState
              compact
              icon={<Icon name="Swords" />}
              title="The boss waits"
              description="Add habits to start dealing damage."
            />
          ) : (
            <BossCard detailed />
          )}
          {history.length > 0 ? (
            <ul className="flex flex-col gap-1.5" aria-label="Boss history">
              {history.map((r) => {
                const boss = BOSSES.find((b) => b.id === r.bossId);
                return (
                  <li
                    key={r.weekKey}
                    className="bg-surface hairline flex items-center gap-3 rounded-md px-3 py-2 text-sm"
                  >
                    <span
                      className={cn(
                        'size-2 rounded-full',
                        r.defeated ? 'bg-mint' : 'bg-rose',
                      )}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {boss?.name ?? r.bossId}
                    </span>
                    <span className="text-2xs text-subtle tnum">
                      {r.weekKey}
                    </span>
                    <span
                      className={cn(
                        'text-2xs font-bold tracking-wider uppercase',
                        r.defeated ? 'text-mint' : 'text-rose',
                      )}
                    >
                      {r.defeated ? 'Defeated' : 'Survived'}
                    </span>
                    <span className="text-2xs text-muted tnum w-16 text-right">
                      {formatNumber(r.damage)}/{formatNumber(r.hp)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      </div>

      <section aria-labelledby="achievements-title">
        <SectionHeader
          title={<span id="achievements-title">Achievements</span>}
          eyebrow={`${unlocked.length} / ${ACHIEVEMENTS.length} unlocked`}
        />
        {unlocked.length === 0 ? (
          <EmptyState
            compact
            icon={<Icon name="Trophy" />}
            title="Your legend starts here"
            description="Complete your first habit to earn First Flame."
          />
        ) : null}
        <ul
          className={cn(
            'grid gap-2 sm:grid-cols-2 lg:grid-cols-3',
            unlocked.length === 0 && 'mt-4',
          )}
        >
          {sortedAchievements.map((a) => {
            const u = unlockedMap.get(a.id);
            return (
              <li
                key={a.id}
                className={cn(
                  'card-surface flex items-center gap-3 rounded-lg p-3',
                  !u && 'opacity-55',
                )}
              >
                <span
                  className={cn(
                    'flex size-11 shrink-0 items-center justify-center rounded-md [&_svg]:size-5',
                    u ? 'bg-gold/15 text-gold' : 'bg-surface-3 text-subtle',
                  )}
                  aria-hidden
                >
                  {u ? <Icon name={a.icon} /> : <Lock />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold">
                      {a.name}
                    </span>
                    <Badge variant={RARITY_VARIANT[a.rarity]}>
                      {RARITY_LABEL[a.rarity]}
                    </Badge>
                  </span>
                  <span className="text-muted block truncate text-xs">
                    {a.description}
                  </span>
                  <span className="text-2xs text-subtle tnum block">
                    {u
                      ? `Unlocked ${formatDate(u.unlockedAt.slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' })}`
                      : `+${a.xp} XP`}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
