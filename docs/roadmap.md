# FORGE — Roadmap

Status legend: ✅ shipped · 🔶 partial / architecture in place · ⬜ planned

## Phase 1 — The beautiful core ✅

- ✅ Design system (Tailwind v4 tokens, primitives)
- ✅ Navigation: desktop rail, mobile bottom bar
- ✅ Home dashboard (level hero, today, score, momentum, boss, quest, insight)
- ✅ Habit engine (types, frequencies, targets, schedule, editor)
- ✅ Local persistence behind a storage adapter, import/export
- ✅ Streaks, XP, levels, ranks
- ✅ Calendar, activity heatmap, day detail
- ✅ Responsive UI, reduced-motion support

## Phase 2 — Progression ✅

- ✅ Character page with six attributes and trends
- ✅ Goals linked to habits
- ✅ Daily / weekly / monthly quests
- ✅ 16 achievements with rarity
- ✅ Forge Shields + Recovery mode
- ✅ Weekly boss battles with history

## Phase 3 — Intelligence ✅

- ✅ Analytics dashboard (trend, weekly XP, habit/category performance)
- ✅ Momentum engine
- ✅ Habit synergy (statistical)
- ✅ Future-self projections
- ✅ Weekly review

## Phase 4 — Forge AI 🔶

- ✅ Rule-based insight engine with cards (not chat)
- ✅ Recommendations, risk warnings, celebrations, dismissal
- ⬜ Optional hosted model to _phrase_ insights and answer "why" (server-side
  only, behind the API; the rule engine remains the source of truth)
- ⬜ Habit optimisation suggestions (move time of day, shrink target) as
  one-tap actions that edit the habit

## Phase 5 — Platform 🔶

- ✅ PWA: manifest, icons, service worker precache, installable
- ✅ Notification content rules; in-app centre; browser permission flow
- ⬜ Push notifications via the service worker
- ⬜ IndexedDB storage adapter with an action outbox
- ⬜ Authentication (email magic link / OAuth) — `User.email`, `User.remoteId` reserved
- ⬜ Node/TypeScript API + PostgreSQL; domain engines re-run server-side for
  reward validation; rate limiting; env-based configuration (`.env.example`)
- ⬜ Cloud sync (last-write-wins per record, outbox replay)

## Phase 6 — Social & integrations ⬜

- ⬜ Friends and accountability partners (`Friend` type reserved)
- ⬜ Challenges reuse `QuestRule` (`Challenge` type reserved)
- ⬜ Leaderboards scoped to friends, never global by default
- ⬜ Teams
- ⬜ Wearable imports (steps, sleep) mapped to quantity/time habits
- Rule: social never clutters the core loop — it lives under Profile until it
  earns a place.

## Quality backlog

- Custom categories UI (data model already supports `custom: true`)
- Habit reordering (drag) — `reorderHabits` action exists
- Per-habit detail page with its own calendar and stats
- Visual regression tests on the screenshot suite
- i18n
