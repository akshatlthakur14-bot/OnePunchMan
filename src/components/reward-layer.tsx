import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';
import { useFeedback } from '@/store/useFeedback';
import { Icon } from '@/components/icon';
import { RARITY_LABEL } from '@/domain';
import { Badge, RARITY_VARIANT } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

/** Floating "+XP" pops anchored to the completed habit. */
function XPPops() {
  const pops = useFeedback((s) => s.pops);
  const removePop = useFeedback((s) => s.removePop);
  const reduce = useReducedMotion();
  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden>
      <AnimatePresence>
        {pops.map((p) => (
          <motion.div
            key={p.id}
            className="text-ember tnum absolute text-base font-bold drop-shadow-[0_2px_8px_oklch(0.74_0.19_45/60%)]"
            style={{ left: p.x, top: p.y }}
            initial={{ opacity: 0, y: 0, scale: 0.7, x: '-50%' }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: reduce ? 0 : -56,
              scale: [0.7, 1.15, 1, 1],
            }}
            transition={{
              duration: reduce ? 0.3 : 0.9,
              ease: 'easeOut',
              times: [0, 0.15, 0.7, 1],
            }}
            onAnimationComplete={() => removePop(p.id)}
          >
            +{p.xp} XP
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

const CELEBRATION_ICON = {
  'level-up': 'Zap',
  boss: 'Swords',
  milestone: 'Flame',
  'perfect-day': 'Gem',
} as const;

/** Full-screen, short-lived celebration for level-ups, bosses and milestones. */
function CelebrationOverlay() {
  const celebration = useFeedback((s) => s.celebration);
  const dismiss = useFeedback((s) => s.dismissCelebration);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!celebration) return;
    const t = setTimeout(
      dismiss,
      celebration.kind === 'perfect-day' ? 2200 : 3200,
    );
    return () => clearTimeout(t);
  }, [celebration, dismiss]);

  return (
    <AnimatePresence>
      {celebration ? (
        <motion.div
          key={celebration.id}
          role="status"
          aria-live="polite"
          className="bg-bg/70 fixed inset-0 z-[70] flex items-center justify-center backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={dismiss}
        >
          <motion.div
            className="relative flex flex-col items-center px-8 text-center"
            initial={
              reduce ? { opacity: 0 } : { scale: 0.8, opacity: 0, y: 16 }
            }
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          >
            <div
              className="absolute -inset-16 -z-10 rounded-full opacity-60 blur-3xl"
              style={{
                background:
                  'radial-gradient(closest-side, oklch(0.74 0.19 45 / 55%), transparent)',
              }}
            />
            <div className="bg-ember shadow-glow mb-5 flex size-20 items-center justify-center rounded-full text-[oklch(0.15_0.02_45)] [&_svg]:size-9">
              <Icon name={CELEBRATION_ICON[celebration.kind]} />
            </div>
            <div className="eyebrow text-ember mb-2">
              {celebration.kind === 'level-up'
                ? 'Level up'
                : celebration.kind === 'boss'
                  ? 'Victory'
                  : celebration.kind === 'milestone'
                    ? 'Milestone'
                    : 'Perfect'}
            </div>
            <h2 className="display text-5xl sm:text-6xl">
              {celebration.title}
            </h2>
            {celebration.subtitle ? (
              <p className="text-muted mt-3 text-sm">{celebration.subtitle}</p>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              className="mt-6"
              onClick={dismiss}
            >
              Continue
            </Button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Drains the achievement queue into rich toasts, one at a time. */
function AchievementToasts() {
  const queue = useFeedback((s) => s.achievementQueue);
  const shift = useFeedback((s) => s.shiftAchievement);
  const celebration = useFeedback((s) => s.celebration);
  useEffect(() => {
    const next = queue[0];
    if (!next || celebration) return;
    const t = setTimeout(() => {
      toast.custom(
        () => (
          <div className="pop-in bg-bg-elevated hairline flex w-[356px] items-center gap-3 rounded-lg p-3 shadow-lg">
            <div className="bg-gold/15 text-gold flex size-11 shrink-0 items-center justify-center rounded-md [&_svg]:size-5">
              <Icon name={next.icon} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="eyebrow">Achievement</span>
                <Badge variant={RARITY_VARIANT[next.rarity]}>
                  {RARITY_LABEL[next.rarity]}
                </Badge>
              </div>
              <div className="truncate text-sm font-semibold">{next.name}</div>
              <div className="text-muted truncate text-xs">
                {next.description} · +{next.xp} XP
              </div>
            </div>
          </div>
        ),
        { duration: 4200 },
      );
      shift();
    }, 350);
    return () => clearTimeout(t);
  }, [queue, shift, celebration]);
  return null;
}

export function RewardLayer() {
  return (
    <>
      <XPPops />
      <CelebrationOverlay />
      <AchievementToasts />
    </>
  );
}
