import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import type { Habit } from '@/domain';
import { formatMinutes } from '@/domain';
import { useForgeStore } from '@/store/useForgeStore';
import { useCompleteHabit } from '@/hooks/useCompleteHabit';
import { useToday } from '@/hooks/useToday';
import { Ring } from '@/components/ui/ring';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icon';
import { accentStyle } from '@/lib/accent';
import { cn } from '@/lib/utils';

function fmt(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * FORGE MODE — a distraction-free execution screen.
 * Duration habits get a countdown; quantity habits get a counter; everything
 * else gets a single, large complete button.
 */
export default function FocusPage() {
  const { habitId } = useParams();
  const navigate = useNavigate();
  const habit = useForgeStore((s) => s.habits.find((h) => h.id === habitId));

  if (!habit) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-muted">That habit no longer exists.</p>
        <Button variant="secondary" onClick={() => navigate('/today')}>
          Back to Today
        </Button>
      </div>
    );
  }
  return <FocusSession key={habit.id} habit={habit} />;
}

function FocusSession({ habit }: { habit: Habit }) {
  const navigate = useNavigate();
  const today = useToday();
  const completions = useForgeStore((s) => s.completions);
  const { complete } = useCompleteHabit();
  const reduce = useReducedMotion();

  const alreadyDone = useMemo(
    () => completions.some((c) => c.habitId === habit.id && c.date === today),
    [habit.id, completions, today],
  );

  const totalSeconds =
    habit.type === 'duration' ? (habit.target ?? 10) * 60 : 0;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const endRef = useRef<number | null>(null);

  const toggle = useCallback(() => {
    setRunning((r) => {
      if (r) {
        endRef.current = null;
        return false;
      }
      return true;
    });
  }, []);

  const reset = () => {
    setRunning(false);
    endRef.current = null;
    setRemaining(totalSeconds);
  };

  // Tick using wall-clock so backgrounded tabs stay accurate.
  useEffect(() => {
    if (!running) return;
    if (endRef.current === null) endRef.current = Date.now() + remaining * 1000;
    const id = setInterval(() => {
      const left = Math.max(
        0,
        Math.round((endRef.current! - Date.now()) / 1000),
      );
      setRemaining(left);
      if (left === 0) {
        setRunning(false);
        endRef.current = null;
      }
    }, 250);
    return () => clearInterval(id);
    // `remaining` is intentionally read once when the timer starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') navigate(-1);
      if (e.key === ' ' && habit.type === 'duration') {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [habit.type, navigate, toggle]);

  const finish = () => {
    let value: number | undefined;
    if (habit.type === 'duration') {
      const elapsed = Math.round((totalSeconds - remaining) / 60);
      value = remaining === 0 ? habit.target : Math.max(1, elapsed);
    } else if (habit.type === 'quantity') {
      value = count > 0 ? count : habit.target;
    }
    const result = complete(habit.id, {
      value,
      origin: { x: window.innerWidth / 2, y: window.innerHeight / 2 - 40 },
    });
    setDone(true);
    const celebrated =
      result?.levelUp || result?.streakMilestone || result?.bossDefeatedNow;
    setTimeout(() => navigate('/today'), celebrated ? 2600 : 900);
  };

  const timerProgress = totalSeconds === 0 ? 0 : 1 - remaining / totalSeconds;
  const target = habit.target ?? 1;
  const countProgress = Math.min(1, count / target);

  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-between px-6 py-6"
      style={{
        ...accentStyle(habit.accent),
        paddingTop: 'calc(var(--safe-top) + 1.5rem)',
        paddingBottom: 'calc(var(--safe-bottom) + 1.5rem)',
      }}
    >
      <header className="flex w-full max-w-md items-center justify-between">
        <div className="eyebrow">Forge mode</div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Exit focus mode"
          onClick={() => navigate(-1)}
        >
          <X />
        </Button>
      </header>

      <main className="flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 text-center">
        <div className="flex flex-col items-center gap-2">
          <span className="flex size-12 items-center justify-center rounded-full bg-(--accent)/15 text-(--accent) [&_svg]:size-5">
            <Icon name={habit.icon} />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            {habit.name}
          </h1>
          {habit.description ? (
            <p className="text-muted max-w-xs text-sm">{habit.description}</p>
          ) : null}
        </div>

        {alreadyDone && !done ? (
          <p className="bg-mint/15 text-mint rounded-full px-3 py-1 text-xs font-semibold">
            Already completed today
          </p>
        ) : null}

        {habit.type === 'duration' ? (
          <div className="flex flex-col items-center gap-6">
            <Ring
              value={timerProgress}
              size={240}
              stroke={10}
              label="Timer progress"
            >
              <div>
                <div className="display tnum text-6xl" aria-live="polite">
                  {fmt(remaining)}
                </div>
                <div className="text-subtle mt-1 text-xs">
                  of {formatMinutes(habit.target ?? 0)}
                </div>
              </div>
            </Ring>
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Reset timer"
                onClick={reset}
              >
                <RotateCcw />
              </Button>
              <Button
                size="lg"
                className="w-40"
                onClick={toggle}
                disabled={remaining === 0}
                aria-label={running ? 'Pause' : 'Start'}
              >
                {running ? <Pause /> : <Play />}
                {running
                  ? 'Pause'
                  : remaining === totalSeconds
                    ? 'Start'
                    : 'Resume'}
              </Button>
            </div>
          </div>
        ) : habit.type === 'quantity' ? (
          <div className="flex flex-col items-center gap-6">
            <Ring value={countProgress} size={240} stroke={10} label="Progress">
              <div>
                <div className="display tnum text-6xl" aria-live="polite">
                  {count}
                </div>
                <div className="text-subtle mt-1 text-xs">
                  of {target} {habit.unit}
                </div>
              </div>
            </Ring>
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Decrease"
                onClick={() => setCount((c) => Math.max(0, c - 1))}
              >
                <Minus />
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="w-28"
                onClick={() => setCount((c) => c + 1)}
                aria-label="Increase"
              >
                <Plus /> Log 1
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Set to target"
                onClick={() => setCount(target)}
              >
                <Check />
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-muted text-sm">One tap when it's done.</div>
        )}
      </main>

      <footer className="w-full max-w-md">
        <motion.div
          initial={false}
          animate={done ? { scale: reduce ? 1 : 1.02 } : { scale: 1 }}
        >
          <Button
            size="lg"
            className={cn(
              'h-14 w-full text-base',
              done && 'bg-mint text-[oklch(0.15_0.02_165)]',
            )}
            onClick={finish}
            disabled={done || alreadyDone}
            data-testid="focus-complete"
          >
            <Check strokeWidth={3} />
            {done ? 'Forged' : 'Complete'}
          </Button>
        </motion.div>
        <p className="text-2xs text-faint mt-3 text-center">
          Esc to exit
          {habit.type === 'duration' ? ' · Space to start/pause' : ''}
        </p>
      </footer>
    </div>
  );
}
