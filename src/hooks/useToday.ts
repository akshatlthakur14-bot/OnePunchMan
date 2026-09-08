import { useEffect, useState } from 'react';
import { todayKey } from '@/domain';

/**
 * Returns today's date key and re-renders when the calendar day changes
 * (midnight rollover, or the tab regaining focus on a new day).
 */
export function useToday(): string {
  const [today, setToday] = useState(() => todayKey());
  useEffect(() => {
    const check = () => {
      const now = todayKey();
      setToday((prev) => (prev === now ? prev : now));
    };
    const interval = setInterval(check, 60_000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}
