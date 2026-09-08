# FORGE — Architecture

FORGE is a local-first React application with a pure, testable domain core.
Everything the user sees is _derived_ from a small set of persisted facts
(habits, completions, XP transactions, a few resolved records). That keeps the
data model small, makes every number explainable, and lets the same engines run
on a server later for validation.

```
┌──────────────────────────── UI (React 19) ────────────────────────────┐
│ pages/            Home · Today · Quests · Analytics · Character        │
│                   Coach · Profile · Onboarding · Focus                 │
│ components/       widgets, charts, habit editor, reward layer, ui/*    │
│ hooks/            useToday · useCompleteHabit · useReconcile · motion  │
└──────────────┬────────────────────────────────────────────────────────┘
               │ selectors (memoised derived state)
┌──────────────▼──────────────── store (Zustand) ───────────────────────┐
│ useForgeStore   persisted facts + actions (complete, reconcile, …)     │
│ useFeedback     ephemeral UI events (XP pops, celebrations, toasts)    │
│ storage.ts      StateStorage adapter: localStorage today, IDB/API next │
└──────────────┬────────────────────────────────────────────────────────┘
               │ pure functions, no React, no IO
┌──────────────▼──────────────── domain/ ───────────────────────────────┐
│ dates · schedule · xp · streaks · score · momentum · quests · boss     │
│ achievements · attributes · synergy · projection · analytics          │
│ insights (Forge AI rules) · review · shields · starter · notifications │
└───────────────────────────────────────────────────────────────────────┘
```

## Layers

### `src/domain` — the engines

Plain TypeScript. No React, no browser APIs, no side effects. Every function
takes data in and returns data out, which is why the whole layer is unit
tested (`src/domain/__tests__`).

Key ideas:

- **`ActivityIndex`** (`streaks.ts`) is built once from completions and shield
  uses and passed into every calculation. It gives O(1) lookups by
  `habitId:date` and by date.
- **Dates are local-calendar strings** (`YYYY-MM-DD`). All streak, quest and
  boss maths are calendar-based; exact timestamps are kept on completions for
  time-of-day analysis.
- **"Due" is computed, not stored.** `schedule.ts` decides whether a habit is
  due on a day from its frequency, start/end dates and (for "N× per week")
  how many times it has already been done that week.
- **Scores are derived.** Level = f(total XP). Streaks, daily score, momentum,
  attributes, quests, boss damage and achievements are all recomputed from
  the activity index. Only _resolutions_ are stored (a claimed quest, a
  resolved boss week, an unlocked achievement) so rewards are never paid twice.

### `src/store` — state and persistence

- `useForgeStore` holds the persisted `ForgeData` shape and the actions that
  mutate it. Actions are the _only_ place XP is awarded.
- `completeHabit` is the reward pipeline: it records the completion, awards XP,
  checks streak milestones and shield earning, settles quests, detects a boss
  kill, unlocks achievements, and records level-ups — then returns a
  `CompletionResult` the UI uses to animate.
- `reconcile()` runs on app open and at midnight rollover. It is idempotent:
  generates current-period quests, settles or expires old ones, resolves past
  boss weeks (re-checking survived weeks so back-filled days can still win),
  writes the weekly review, and auto-uses a shield if enabled.
- `storage.ts` is the persistence boundary. It implements Zustand's
  `StateStorage`, so swapping localStorage for IndexedDB or a synced API is a
  one-file change. Writes that fail (quota, private mode) raise a
  `forge:storage-error` event which the app turns into a friendly toast.
- `state.ts` owns the schema version and `migrate()`.

### `src/store/selectors.ts` — derived state hooks

Each hook memoises one engine call on exactly the store slices it depends on
(`useStreak`, `useDailyScore`, `useBoss`, `useQuests`, `useAttributes`,
`useInsights`, …). Pages compose hooks; they never compute.

### `src/components` and `src/pages` — UI

- `ui/` is the design-system layer: small, styled primitives built on Radix
  (dialog, switch, tooltip) and Tailwind v4 tokens declared in `index.css`.
- `widgets/` are product components (level hero, boss card, quest card,
  score, momentum, recovery).
- `charts/` wraps Recharts for the two line/bar charts and implements the
  heatmap and month calendar as accessible DOM grids.
- `reward-layer.tsx` renders XP pops, celebration overlays and achievement
  toasts from the ephemeral `useFeedback` store.

## Data flow for one completion

```
tap ─▶ useCompleteHabit ─▶ store.completeHabit
                             ├ completion + XP transaction
                             ├ streak milestone bonus / shield earned
                             ├ settle quests (award XP)
                             ├ boss defeated now?
                             ├ achievements unlocked (award XP)
                             └ level-ups recorded
       ◀─ CompletionResult ──┘
       ├ XP pop at the tapped button
       ├ celebration overlay (level-up > boss > milestone > perfect day)
       ├ achievement toasts (queued after the overlay)
       └ quest toasts
persist ─▶ localStorage (debounced by Zustand)
selectors recompute ─▶ header streak, score ring, boss bar, attributes…
```

## Performance notes

- Derived calculations walk at most `days × habits`; with years of history
  this stays in the low milliseconds. The activity index is rebuilt only when
  completions or shields change.
- Routes are lazy-loaded; Recharts and Framer Motion are split into their own
  chunks so the first paint only needs the core bundle.
- Animations respect `prefers-reduced-motion` and the in-app motion setting
  (`html[data-motion="off"]`).

## Security and privacy posture (Phase 1)

- No network calls. No analytics. No secrets. Data lives in the browser.
- Export/import is plain JSON; import is validated and migrated before use.
- The API layer (Phase 5) is designed to receive _facts_ (habits, completions)
  and re-run the same domain engines server-side, so rewards can be verified
  and never trusted from the client.

## Roadmap to a backend

See `docs/roadmap.md`. The short version: keep `ForgeData` as the sync unit,
add a `remoteId`/`updatedAt` per record, replace `storage.ts` with an
IndexedDB-backed adapter plus an outbox, and let the API replay the outbox
through the same domain code.
