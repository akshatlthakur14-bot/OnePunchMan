import { Link } from 'react-router';
import { Flame, Shield } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { nextRank } from '@/domain';
import { useLevel, useStreak } from '@/store/selectors';
import { useForgeStore } from '@/store/useForgeStore';
import { Progress } from '@/components/ui/progress';
import { formatNumber } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function LevelHero({ compact }: { compact?: boolean }) {
  const level = useLevel();
  const streak = useStreak();
  const shields = useForgeStore((s) => s.shields.available);
  const user = useForgeStore((s) => s.user);
  const next = nextRank(level.level);
  const reduce = useReducedMotion();

  return (
    <section
      className="bg-bg-elevated hairline relative overflow-hidden rounded-xl p-5 sm:p-7"
      aria-labelledby="hero-title"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, oklch(0.74 0.19 45 / 40%), transparent)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-16 size-64 rounded-full opacity-40 blur-3xl"
        style={{
          background:
            'radial-gradient(closest-side, oklch(0.72 0.17 295 / 35%), transparent)',
        }}
      />

      <div className="relative flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <div className="eyebrow mb-2">
            {user ? `${user.name}'s forge` : 'Your forge'}
          </div>
          <h1 id="hero-title" className="display text-5xl sm:text-6xl">
            <span className="text-muted">LEVEL</span>{' '}
            <motion.span
              key={level.level}
              initial={reduce ? false : { scale: 1.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="tnum inline-block"
              data-testid="level-number"
            >
              {level.level}
            </motion.span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="bg-ember/15 text-ember rounded-full px-2.5 py-1 text-xs font-bold tracking-[0.14em]">
              {level.rank}
            </span>
            <span className="text-muted text-sm">{level.title}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={cn(
              'hairline flex flex-col items-center rounded-lg px-4 py-3',
              streak.atRisk ? 'bg-gold/10' : 'bg-surface/70',
            )}
            aria-label={`${streak.current} day streak${streak.atRisk ? ', at risk' : ''}`}
            data-testid="hero-streak"
          >
            <div
              className={cn(
                'tnum flex items-center gap-1.5 text-2xl font-semibold',
                streak.atRisk ? 'text-gold' : 'text-ember',
              )}
            >
              <Flame className="size-5" />
              {streak.current}
            </div>
            <div className="eyebrow mt-0.5">
              {streak.atRisk ? 'at risk' : 'day streak'}
            </div>
          </div>
          <Link
            to="/profile#shields"
            className="bg-surface/70 hairline hover:bg-surface-2 flex flex-col items-center rounded-lg px-4 py-3 transition-colors"
            aria-label={`${shields} forge shields`}
          >
            <div className="text-sky tnum flex items-center gap-1.5 text-2xl font-semibold">
              <Shield className="size-5" />
              {shields}
            </div>
            <div className="eyebrow mt-0.5">shields</div>
          </Link>
        </div>
      </div>

      <div className={cn('relative', compact ? 'mt-5' : 'mt-7')}>
        <div className="mb-2 flex items-baseline justify-between text-xs">
          <span className="text-muted tnum">
            <span className="text-fg font-semibold">
              {formatNumber(level.xpIntoLevel)}
            </span>{' '}
            / {formatNumber(level.xpForLevel)} XP
          </span>
          <span className="text-subtle tnum">
            {Math.round(level.progress * 100)}% ·{' '}
            {formatNumber(level.xpForLevel - level.xpIntoLevel)} XP to level{' '}
            {level.level + 1}
          </span>
        </div>
        <Progress
          value={level.progress}
          size="lg"
          glow
          label="Level progress"
        />
        {next ? (
          <p className="text-2xs text-subtle mt-2">
            Reach level {next.level} to become{' '}
            <span className="text-muted font-semibold">{next.rank}</span>.
          </p>
        ) : null}
      </div>
    </section>
  );
}
