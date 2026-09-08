import { Link } from 'react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Swords } from 'lucide-react';
import { useBoss } from '@/store/selectors';
import { useForgeStore } from '@/store/useForgeStore';
import { Icon } from '@/components/icon';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { accentStyle } from '@/lib/accent';
import { categoryById, bossRewardXP } from '@/domain';
import { cn, formatNumber } from '@/lib/utils';

export function BossCard({ detailed, className }: { detailed?: boolean; className?: string }) {
  const boss = useBoss();
  const categories = useForgeStore((s) => s.categories);
  const reduce = useReducedMotion();
  const weakness = categoryById(categories, boss.boss.weakness);
  const hpLeft = boss.remaining;

  const inner = (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl bg-bg-elevated p-5 hairline',
        boss.defeated && 'ring-1 ring-mint/40',
        className,
      )}
      style={accentStyle(boss.boss.accent)}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(closest-side, color-mix(in oklab, var(--accent) 50%, transparent), transparent)' }}
      />
      <div className="relative flex items-start gap-4">
        <motion.div
          className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-(--accent)/15 text-(--accent) [&_svg]:size-7"
          animate={reduce || boss.defeated ? undefined : { y: [0, -3, 0] }}
          transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
        >
          <Icon name={boss.boss.glyph} />
        </motion.div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="eyebrow">Weekly boss</div>
            {boss.defeated ? (
              <Badge variant="success">Defeated</Badge>
            ) : (
              <Badge variant="outline">
                {boss.daysLeft === 0 ? 'Last day' : `${boss.daysLeft + 1} days left`}
              </Badge>
            )}
          </div>
          <h3 className="mt-0.5 truncate text-lg font-semibold tracking-tight">{boss.boss.name}</h3>
          <p className="text-xs text-subtle">{boss.boss.title}</p>
        </div>
        <div className="text-right">
          <div className="text-xl font-semibold tnum">{formatNumber(hpLeft)}</div>
          <div className="eyebrow">HP left</div>
        </div>
      </div>

      <div className="relative mt-4">
        <div className="mb-1.5 flex justify-between text-2xs text-subtle tnum">
          <span>
            {formatNumber(boss.damage)} / {formatNumber(boss.hp)} damage
          </span>
          <span>{Math.round(boss.progress * 100)}%</span>
        </div>
        <Progress value={boss.progress} size="lg" glow={!boss.defeated} color={boss.defeated ? 'var(--mint)' : undefined} label="Boss damage" />
      </div>

      {detailed ? (
        <div className="relative mt-4 flex flex-col gap-3 text-sm">
          <p className="text-muted">{boss.boss.description}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-subtle">Weakness</span>
            <Badge variant="accent">
              <Icon name={weakness.icon} />
              {weakness.name} · 2× damage
            </Badge>
            <span className="text-subtle">Reward</span>
            <Badge variant="gold">+{bossRewardXP(boss.hp)} XP</Badge>
          </div>
        </div>
      ) : (
        <p className="relative mt-3 flex items-center gap-1.5 text-xs text-subtle">
          <Swords className="size-3.5" />
          Every completed habit deals damage. {weakness.name} habits deal double.
        </p>
      )}
    </div>
  );

  if (detailed) return inner;
  return (
    <Link to="/quests" className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ember" aria-label="Open boss battle">
      {inner}
    </Link>
  );
}
