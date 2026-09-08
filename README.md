<p align="center">
  <img src="public/icons/icon-192.png" width="72" height="72" alt="FORGE" />
</p>

<h1 align="center">FORGE</h1>

<p align="center"><strong>Forge your habits. Forge yourself.</strong></p>

<p align="center">
  A premium, gamified habit and personal-transformation platform.<br/>
  Goals → Habits → Actions → XP → Streaks → Attributes → Levels → Quests → Progress → Transformation.
</p>

<p align="center">
  <a href="#getting-started">Getting started</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="docs/roadmap.md">Roadmap</a> ·
  <a href="#testing">Testing</a>
</p>

---

FORGE is not another habit tracker. Every completed habit feeds a system that
shows you who you are becoming: XP and levels, a six-attribute character,
daily and weekly quests, a weekly boss, achievements, streak shields, momentum,
habit synergy, future-self projections and an explainable AI coach — all
computed from your own behaviour, all stored on your device.

## Screenshots

| Home — Your Forge                          | Today                                        | Analytics                                            |
| ------------------------------------------ | -------------------------------------------- | ---------------------------------------------------- |
| ![Home](docs/screenshots/home-desktop.png) | ![Today](docs/screenshots/today-desktop.png) | ![Analytics](docs/screenshots/analytics-desktop.png) |

| Quests & boss                                  | Character                                            | AI Coach                                     |
| ---------------------------------------------- | ---------------------------------------------------- | -------------------------------------------- |
| ![Quests](docs/screenshots/quests-desktop.png) | ![Character](docs/screenshots/character-desktop.png) | ![Coach](docs/screenshots/coach-desktop.png) |

<p align="center">
  <img src="docs/screenshots/home-mobile.png" width="180" alt="Home on mobile" />
  <img src="docs/screenshots/today-mobile.png" width="180" alt="Today on mobile" />
  <img src="docs/screenshots/focus-mobile.png" width="180" alt="Forge Mode on mobile" />
  <img src="docs/screenshots/onboarding-mobile.png" width="180" alt="Onboarding on mobile" />
</p>

## Demo

```bash
git clone https://github.com/akshatlthakur14-bot/OnePunchMan.git forge
cd forge && npm install && npm run dev
```

Open http://localhost:5173, pick what you're forging, and complete your first
habit. To explore with realistic history, run the screenshot suite once
(`SCREENSHOTS=1 npm run test:e2e -- screenshots`) or import a backup from
Profile → Your data.

## Features

**Core loop**

- Habits with types (done / quantity / duration / by-a-time), frequencies
  (daily, weekdays, weekends, specific days, N× per week), targets, time of
  day, reminders, goals, attributes and notes
- One-tap completion with XP pop → streak → attributes → quest → boss → score
- **Forge Mode**: a distraction-free timer / counter screen
- Back-fill past days honestly; undo any completion

**Progression**

- XP (Easy 10 · Medium 20 · Hard 40 · Epic 75, configurable) and a level curve
  with six ranks: ROOKIE → DISCIPLINED → WARRIOR → ELITE → MASTER → LEGEND
- Streaks with at-risk detection, perfect days, milestones at 7/30/100/365
- **Forge Shields** protect a missed day; **Recovery mode** proposes a
  realistic comeback plan instead of a reset
- Daily score (completion · difficulty · consistency · streak)

**Character**

- Six attributes — Fitness, Focus, Discipline, Learning, Consistency,
  Recovery — computed from the last 30 days, with trends and contributing habits
- Goals that link habits to a destination

**Quests & battles**

- Daily, weekly and monthly quests generated from _your_ habit load
- A **weekly boss** (The Procrastinator, The Distractor, The Sleep Thief,
  The Comfort Zone, The Chaos) with HP scaled to your week and a weakness
  category that deals double damage
- 16 achievements across four rarities

**Insight**

- Analytics: completion trend, weekly XP, habit and category performance,
  GitHub-style heatmap, month calendar with day detail
- Momentum (this week vs last week, explained)
- Habit synergy ("on workout days, sleep is 23% more likely")
- Future self: 30- and 365-day projections
- Weekly review with best/weakest habit, boss result and one recommendation
- **Forge AI**: explainable, rule-based insight cards — not a chatbot

**Platform**

- Local-first: everything in the browser, export/import JSON backups
- Installable PWA with offline precache
- Dark-first design, responsive from phone to desktop, keyboard-friendly,
  screen-reader labels, reduced-motion support

## Tech stack

| Layer   | Choice                                                               |
| ------- | -------------------------------------------------------------------- |
| UI      | React 19, TypeScript (strict), Vite 7                                |
| Styling | Tailwind CSS v4 (CSS-first tokens), Radix primitives, Framer Motion  |
| State   | Zustand with a swappable `StateStorage` adapter (localStorage today) |
| Charts  | Recharts for line/bar; hand-built accessible heatmap & calendar      |
| Icons   | lucide-react (curated registry, tree-shaken)                         |
| PWA     | vite-plugin-pwa (Workbox)                                            |
| Tests   | Vitest (domain + store), Playwright (E2E, desktop + mobile)          |
| Quality | ESLint 9 (typescript-eslint, React Hooks v7), Prettier               |

## Architecture

```
src/
  domain/       pure engines: dates, schedule, xp, streaks, score, momentum,
                quests, boss, achievements, attributes, synergy, projection,
                analytics, insights, review, shields, starter, notifications
  store/        Zustand store, storage adapter, selectors (memoised derived state)
  components/   ui/ primitives · widgets/ · charts/ · habit editor · reward layer
  pages/        home · today · quests · analytics · character · coach · profile
                onboarding · focus
  hooks/        useToday · useCompleteHabit · useReconcile · useMotionSetting
  app/          shell (rail + bottom nav + header), nav config
e2e/            Playwright specs + deterministic seed
docs/           architecture · product-spec · data-model · roadmap · screenshots
```

The domain layer is pure TypeScript with no React or IO, so every number in
the app is unit-tested and can later run server-side for validation. Read
[docs/architecture.md](docs/architecture.md) and
[docs/data-model.md](docs/data-model.md) for the full picture.

## Getting started

Requirements: Node 20+.

```bash
npm install          # install dependencies
npm run dev          # start the dev server at http://localhost:5173
npm run build        # typecheck + production build to dist/
npm run preview      # serve the production build
```

Copy `.env.example` to `.env` when you reach Phase 5 (API + sync); Phase 1
needs no environment variables and never embeds secrets.

## Testing

```bash
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run format:check # prettier
npm test             # vitest — 71 unit tests for XP, levels, streaks, score,
                     #   momentum, quests, boss, achievements, attributes,
                     #   synergy, projection, insights, review, store
npm run test:e2e     # playwright — onboarding, create/validate habit,
                     #   complete/undo, focus mode, streak & at-risk,
                     #   shield recovery, level-up, data pages (desktop + mobile)
```

Regenerate the README screenshots:

```bash
SCREENSHOTS=1 npx playwright test screenshots --project=desktop --project=mobile
```

CI (`.github/workflows/ci.yml`) runs install → typecheck → lint → format →
unit tests with coverage → build → Playwright.

## Deployment

FORGE is a static site. `npm run build` produces `dist/` with the PWA
manifest and service worker; deploy it to any static host (Vercel, Netlify,
Cloudflare Pages, GitHub Pages) with SPA fallback to `index.html`.

```bash
npm run build
npx serve dist   # or your host's equivalent
```

## Roadmap

See [docs/roadmap.md](docs/roadmap.md). Phases 1–3 are shipped; Phase 4
(Forge AI) is rule-based with a clear path to a hosted model; Phase 5
(auth, API, PostgreSQL, sync, push) and Phase 6 (social, challenges,
wearables) have their data-model hooks reserved.

## Product principles

- Simple to understand, deep to master.
- Every feature must make the user more likely to build and keep a habit.
- Don't restart. Recover.
- Premium, not playful: it should feel like something you'd install from the
  App Store.

## License

MIT — see [LICENSE](LICENSE).
