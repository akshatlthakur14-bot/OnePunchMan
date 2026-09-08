import { useCallback } from 'react';
import { toast } from 'sonner';
import { useForgeStore, type CompletionResult } from '@/store/useForgeStore';
import { useFeedback } from '@/store/useFeedback';
import { nextRank } from '@/domain';

/**
 * Completes a habit and orchestrates the reward loop:
 * CHECK → XP POP → (LEVEL UP / MILESTONE / BOSS) → ACHIEVEMENTS → QUESTS.
 */
export function useCompleteHabit() {
  const completeHabit = useForgeStore((s) => s.completeHabit);
  const uncompleteHabit = useForgeStore((s) => s.uncompleteHabit);
  const { pushPop, celebrate, enqueueAchievements } = useFeedback();

  const complete = useCallback(
    (
      habitId: string,
      opts: {
        date?: string;
        value?: number;
        origin?: { x: number; y: number };
      } = {},
    ): CompletionResult | null => {
      let result: CompletionResult | null = null;
      try {
        result = completeHabit(habitId, opts.date, opts.value);
      } catch {
        toast.error(
          'Something went wrong saving your habit. Your progress is still safe locally.',
        );
        return null;
      }
      if (!result) return null;

      if (opts.origin) pushPop({ xp: result.xp, ...opts.origin });

      if (result.levelUp) {
        const next = nextRank(result.levelUp.level);
        celebrate({
          kind: 'level-up',
          title: `Level ${result.levelUp.level}`,
          subtitle: next
            ? `${result.levelUp.rank} · ${next.level - result.levelUp.level} levels to ${next.rank}`
            : result.levelUp.rank,
          levelUp: result.levelUp,
        });
      } else if (result.bossDefeatedNow) {
        celebrate({
          kind: 'boss',
          title: 'Boss defeated',
          subtitle: 'The week is yours.',
        });
      } else if (result.streakMilestone) {
        celebrate({
          kind: 'milestone',
          title: `${result.streakMilestone}-day streak`,
          subtitle: `+${result.streakMilestone * 5} XP milestone bonus`,
        });
      } else if (result.perfectDay) {
        celebrate({
          kind: 'perfect-day',
          title: 'Perfect day',
          subtitle: 'Every habit, done.',
        });
      }

      if (result.achievements.length) enqueueAchievements(result.achievements);

      for (const q of result.questsCompleted) {
        toast.success(`Quest complete: ${q.title}`, {
          description: `+${q.reward.xp} XP`,
        });
      }
      return result;
    },
    [completeHabit, pushPop, celebrate, enqueueAchievements],
  );

  const uncomplete = useCallback(
    (habitId: string, date?: string) => {
      try {
        uncompleteHabit(habitId, date);
      } catch {
        toast.error(
          'Could not undo that. Your progress is still safe locally.',
        );
      }
    },
    [uncompleteHabit],
  );

  return { complete, uncomplete };
}
