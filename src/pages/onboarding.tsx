import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { Ambition, CategoryId } from '@/domain';
import {
  DEFAULT_CATEGORIES,
  suggestStarterHabits,
  DIFFICULTY_LABEL,
  describeFrequency,
} from '@/domain';
import { useForgeStore } from '@/store/useForgeStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/icon';
import { LogoMark, Wordmark } from '@/components/logo';
import { accentStyle } from '@/lib/accent';
import { cn } from '@/lib/utils';

const AREAS: CategoryId[] = [
  'fitness',
  'mind',
  'learning',
  'career',
  'focus',
  'finance',
  'relationships',
  'recovery',
];

const AMBITIONS: Array<{
  value: Ambition;
  title: string;
  body: string;
  count: string;
}> = [
  {
    value: 'casual',
    title: 'Casual',
    body: 'A few keystone habits. Low pressure, high consistency.',
    count: '3 habits',
  },
  {
    value: 'balanced',
    title: 'Balanced',
    body: 'A steady daily practice across your focus areas.',
    count: '5 habits',
  },
  {
    value: 'relentless',
    title: 'Relentless',
    body: 'A demanding routine for people who want to be pushed.',
    count: '8 habits',
  },
];

const AVATARS = ['⚒️', '🔥', '🛡️', '⚡', '🗡️', '🏔️', '🌊', '🌱'];

type Step = 0 | 1 | 2 | 3;

export default function OnboardingPage() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const completeOnboarding = useForgeStore((s) => s.completeOnboarding);

  const [step, setStep] = useState<Step>(0);
  const [areas, setAreas] = useState<CategoryId[]>([]);
  const [ambition, setAmbition] = useState<Ambition>('balanced');
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]!);
  const [deselected, setDeselected] = useState<Set<string>>(new Set());

  const suggestions = useMemo(
    () => suggestStarterHabits(areas, ambition),
    [areas, ambition],
  );
  const chosen = suggestions.filter((s) => !deselected.has(s.key));

  const next = () => setStep((s) => Math.min(3, s + 1) as Step);
  const back = () => setStep((s) => Math.max(0, s - 1) as Step);

  const finish = () => {
    completeOnboarding({ name, avatar, focusAreas: areas, ambition }, chosen);
    navigate('/', { replace: true });
  };

  const canContinue = step === 0 ? areas.length > 0 : step === 3 ? true : true;

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ paddingTop: 'var(--safe-top)' }}
    >
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <LogoMark />
          <Wordmark className="text-sm" />
        </div>
        <ol
          className="flex items-center gap-1.5"
          aria-label={`Step ${step + 1} of 4`}
        >
          {[0, 1, 2, 3].map((i) => (
            <li
              key={i}
              className={cn(
                'h-1 rounded-full transition-all duration-300',
                i === step
                  ? 'bg-ember w-6'
                  : i < step
                    ? 'bg-ember/50 w-3'
                    : 'bg-surface-3 w-3',
              )}
            />
          ))}
        </ol>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 pb-32">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={step}
            initial={reduce ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="flex flex-1 flex-col"
          >
            {step === 0 ? (
              <>
                <div className="eyebrow mb-3">Step 1</div>
                <h1 className="display text-4xl sm:text-5xl">
                  What are you forging?
                </h1>
                <p className="text-muted mt-3">
                  Pick the areas that matter most right now. You can change this
                  later.
                </p>
                <ul
                  className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4"
                  role="group"
                  aria-label="Focus areas"
                >
                  {AREAS.map((id) => {
                    const cat = DEFAULT_CATEGORIES.find((c) => c.id === id)!;
                    const active = areas.includes(id);
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setAreas((a) =>
                              a.includes(id)
                                ? a.filter((x) => x !== id)
                                : [...a, id],
                            )
                          }
                          style={accentStyle(cat.accent)}
                          className={cn(
                            'flex w-full flex-col items-start gap-4 rounded-lg border p-4 text-left transition-all duration-150 active:scale-[0.98]',
                            active
                              ? 'border-(--accent)/60 bg-(--accent)/10 shadow-[0_0_0_1px_var(--accent)_inset]'
                              : 'border-border bg-surface hover:border-border-strong hover:bg-surface-2',
                          )}
                        >
                          <span
                            className={cn(
                              'flex size-9 items-center justify-center rounded-md transition-colors [&_svg]:size-[18px]',
                              active
                                ? 'bg-(--accent) text-[oklch(0.15_0.02_45)]'
                                : 'bg-surface-3 text-(--accent)',
                            )}
                          >
                            <Icon name={cat.icon} />
                          </span>
                          <span className="text-sm font-semibold">
                            {cat.name}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <div className="eyebrow mb-3">Step 2</div>
                <h1 className="display text-4xl sm:text-5xl">
                  How ambitious are you?
                </h1>
                <p className="text-muted mt-3">
                  This sets your starting load. Consistency beats volume, so be
                  honest.
                </p>
                <ul
                  className="mt-8 flex flex-col gap-3"
                  role="radiogroup"
                  aria-label="Ambition"
                >
                  {AMBITIONS.map((a) => {
                    const active = ambition === a.value;
                    return (
                      <li key={a.value}>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setAmbition(a.value)}
                          className={cn(
                            'flex w-full items-center gap-4 rounded-lg border p-4 text-left transition-all duration-150 active:scale-[0.99]',
                            active
                              ? 'border-ember/60 bg-ember/10'
                              : 'border-border bg-surface hover:border-border-strong hover:bg-surface-2',
                          )}
                        >
                          <span
                            className={cn(
                              'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                              active
                                ? 'border-ember bg-ember text-[oklch(0.15_0.02_45)]'
                                : 'border-border-strong',
                            )}
                          >
                            {active ? (
                              <Check className="size-3.5" strokeWidth={3} />
                            ) : null}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-base font-semibold tracking-wide uppercase">
                              {a.title}
                            </span>
                            <span className="text-muted block text-sm">
                              {a.body}
                            </span>
                          </span>
                          <span className="text-subtle tnum shrink-0 text-xs">
                            {a.count}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <div className="eyebrow mb-3">Step 3</div>
                <h1 className="display text-4xl sm:text-5xl">
                  Your starter habits
                </h1>
                <p className="text-muted mt-3">
                  A balanced set based on your focus. Deselect anything that
                  doesn't fit; you can add more later.
                </p>
                <ul
                  className="mt-8 flex flex-col gap-2"
                  role="group"
                  aria-label="Starter habits"
                >
                  {suggestions.map((s) => {
                    const cat = DEFAULT_CATEGORIES.find(
                      (c) => c.id === s.categoryId,
                    )!;
                    const active = !deselected.has(s.key);
                    return (
                      <li key={s.key}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setDeselected((d) => {
                              const n = new Set(d);
                              if (n.has(s.key)) n.delete(s.key);
                              else n.add(s.key);
                              return n;
                            })
                          }
                          style={accentStyle(cat.accent)}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left transition-all duration-150',
                            active
                              ? 'border-border bg-surface'
                              : 'bg-surface/40 border-transparent opacity-55',
                          )}
                        >
                          <span
                            className={cn(
                              'flex size-9 shrink-0 items-center justify-center rounded-full transition-colors [&_svg]:size-4',
                              active
                                ? 'bg-(--accent) text-[oklch(0.15_0.02_45)]'
                                : 'bg-surface-3 text-subtle',
                            )}
                          >
                            {active ? (
                              <Check strokeWidth={3} />
                            ) : (
                              <Icon name={s.icon} />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {s.name}
                            </span>
                            <span className="text-2xs text-subtle block">
                              {cat.name} · {DIFFICULTY_LABEL[s.difficulty]} ·{' '}
                              {describeFrequency(s.frequency)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-subtle tnum mt-4 text-xs">
                  {chosen.length} selected
                </p>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <div className="eyebrow mb-3">Step 4</div>
                <h1 className="display text-4xl sm:text-5xl">
                  Name your forger
                </h1>
                <p className="text-muted mt-3">How should FORGE address you?</p>
                <div className="mt-8 flex flex-col gap-6">
                  <Input
                    autoFocus
                    aria-label="Your name"
                    placeholder="Your name"
                    value={name}
                    maxLength={32}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') finish();
                    }}
                    className="h-14 text-lg"
                    data-testid="onboarding-name"
                  />
                  <div>
                    <div className="text-muted mb-2 text-xs font-medium">
                      Sigil
                    </div>
                    <div
                      className="flex flex-wrap gap-2"
                      role="radiogroup"
                      aria-label="Avatar"
                    >
                      {AVATARS.map((a) => (
                        <button
                          key={a}
                          type="button"
                          role="radio"
                          aria-checked={avatar === a}
                          aria-label={`Avatar ${a}`}
                          onClick={() => setAvatar(a)}
                          className={cn(
                            'flex size-12 items-center justify-center rounded-md text-xl transition-all',
                            avatar === a
                              ? 'bg-ember/15 ring-ember ring-2'
                              : 'bg-surface hover:bg-surface-2',
                          )}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </motion.section>
        </AnimatePresence>
      </main>

      <footer
        className="glass border-border fixed inset-x-0 bottom-0 border-t"
        style={{ paddingBottom: 'var(--safe-bottom)' }}
      >
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-6 py-4">
          <Button variant="ghost" onClick={back} disabled={step === 0}>
            <ArrowLeft />
            Back
          </Button>
          {step < 3 ? (
            <Button
              size="lg"
              onClick={next}
              disabled={!canContinue}
              data-testid="onboarding-next"
            >
              Continue
              <ArrowRight />
            </Button>
          ) : (
            <Button size="lg" onClick={finish} data-testid="onboarding-finish">
              Light the forge
              <ArrowRight />
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}
