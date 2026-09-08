import { useEffect } from 'react';
import { useForgeStore } from '@/store/useForgeStore';
import { useToday } from './useToday';
import {
  useActivityIndex,
  useBoss,
  useQuests,
  useStreak,
} from '@/store/selectors';
import { generateNotifications } from '@/domain';

/**
 * Runs period rollovers whenever the app opens or the day changes, and
 * refreshes rule-based notifications (idempotent by id).
 */
export function useReconcile() {
  const today = useToday();
  const user = useForgeStore((s) => s.user);
  const reconcile = useForgeStore((s) => s.reconcile);
  const lastReconciledDate = useForgeStore((s) => s.lastReconciledDate);

  useEffect(() => {
    if (user && lastReconciledDate !== today) reconcile();
  }, [user, today, lastReconciledDate, reconcile]);

  const habits = useForgeStore((s) => s.habits);
  const index = useActivityIndex();
  const streak = useStreak();
  const boss = useBoss();
  const quests = useQuests();
  const weekStartsOn = useForgeStore((s) => s.settings.weekStartsOn);
  const pushNotifications = useForgeStore((s) => s.pushNotifications);

  useEffect(() => {
    if (!user) return;
    const items = generateNotifications({
      habits,
      index,
      streak,
      boss,
      quests,
      today,
      hour: new Date().getHours(),
      weekStartsOn,
    });
    if (items.length) pushNotifications(items);
  }, [
    user,
    habits,
    index,
    streak,
    boss,
    quests,
    today,
    weekStartsOn,
    pushNotifications,
  ]);
}
