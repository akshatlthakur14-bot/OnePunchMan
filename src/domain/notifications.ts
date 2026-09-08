import type {
  BossProgress,
  DateKey,
  ForgeNotification,
  Habit,
  QuestProgress,
  StreakState,
} from './types';
import { nowISO } from './dates';
import type { ActivityIndex } from './streaks';
import { isPerfectDayDue } from './quests';

export interface NotificationContext {
  habits: readonly Habit[];
  index: ActivityIndex;
  streak: StreakState;
  boss: BossProgress;
  quests: readonly QuestProgress[];
  today: DateKey;
  hour: number;
  weekStartsOn: 0 | 1;
}

/**
 * Smart notification rules. Each rule produces at most one notification per
 * day (`id` embeds the date), so re-running it is idempotent and never spams.
 */
export function generateNotifications(
  ctx: NotificationContext,
): ForgeNotification[] {
  const out: ForgeNotification[] = [];
  const at = nowISO();
  const d = ctx.today;

  if (ctx.streak.atRisk && ctx.streak.current >= 3 && ctx.hour >= 18) {
    out.push({
      id: `streak-risk:${d}`,
      kind: 'streak-risk',
      title: `Your ${ctx.streak.current}-day streak is at risk`,
      body: 'Complete one habit before midnight to keep it alive.',
      createdAt: at,
      to: '/today',
    });
  }

  const perfect = isPerfectDayDue(ctx.habits, d, ctx.index, ctx.weekStartsOn);
  if (perfect.due >= 2 && perfect.remaining === 1) {
    out.push({
      id: `perfect-day:${d}`,
      kind: 'perfect-day',
      title: 'One habit away from a Perfect Day',
      body: 'Finish strong.',
      createdAt: at,
      to: '/today',
    });
  }

  const weekly = ctx.quests.find((q) => q.quest.period === 'weekly');
  if (weekly && !weekly.complete && weekly.progress >= 0.8) {
    out.push({
      id: `weekly-80:${weekly.quest.periodKey}`,
      kind: 'quest',
      title: `You have completed ${Math.round(weekly.progress * 100)}% of your weekly quest`,
      body: `${weekly.target - weekly.current} more sessions for +${weekly.quest.reward.xp} XP.`,
      createdAt: at,
      to: '/quests',
    });
  }

  if (
    !ctx.boss.defeated &&
    ctx.boss.progress >= 0.75 &&
    ctx.boss.daysLeft <= 2
  ) {
    out.push({
      id: `boss-close:${ctx.boss.weekKey}`,
      kind: 'boss',
      title: `${ctx.boss.boss.name} is almost down`,
      body: `${ctx.boss.remaining} HP left with ${ctx.boss.daysLeft + 1} day${ctx.boss.daysLeft === 0 ? '' : 's'} to go.`,
      createdAt: at,
      to: '/quests',
    });
  }

  return out;
}
