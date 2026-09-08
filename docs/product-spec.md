# FORGE — Product specification

> Forge your habits. Forge yourself.

FORGE converts **Goals → Habits → Actions → XP → Streaks → Attributes → Levels
→ Quests → Progress → Transformation**. You are not completing habits; you are
building yourself.

Every feature must answer: _does this make the user more likely to build and
maintain meaningful habits?_ If not, it is not in FORGE.

## Information architecture

| Route             | Purpose                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/welcome`        | Onboarding: what are you forging → ambition → starter habits → name                                                                   |
| `/`               | **Home — Your Forge**: level hero, today's progress, daily score, momentum, boss, daily quest, top insight, recovery/shield prompt    |
| `/today`          | Execute: due habits grouped by time of day, day navigation for back-filling, all-habits management, habit editor                      |
| `/quests`         | Daily / weekly / monthly quests, weekly boss with history, achievements                                                               |
| `/analytics`      | Stats, completion trend, weekly XP, habit & category performance, activity heatmap, calendar with day detail, future-self projections |
| `/character`      | Level & rank ladder, six attributes with trends and contributors, goals                                                               |
| `/coach`          | Forge AI: structured insight cards, habit synergy, weekly review                                                                      |
| `/profile`        | Identity, shields, preferences, XP table, export / import / reset                                                                     |
| `/focus/:habitId` | Forge Mode: distraction-free timer / counter / complete                                                                               |

Desktop uses a navigation rail; mobile uses a five-slot bottom bar
(Home, Today, Quests, Analytics, More → Character / AI Coach / Profile).

## Core loop

```
open FORGE → see Today → complete habit → XP pop → streak update
→ attribute update → quest progress → boss damage → daily score → done
```

Completion feedback is fast (< 1 s) and layered: check animation, XP pop from
the button, then at most **one** full-screen celebration (level-up > boss
defeated > streak milestone > perfect day), then achievement toasts.

## Systems

### Habits

Name, description, icon, category, accent, difficulty, custom XP, type
(binary / quantity / duration / by-a-time), frequency (daily, weekdays,
weekends, specific days, N× per week), target & unit, time of day, reminder,
start/end date, goal, attribute, notes. Archive keeps history; delete removes it.

### XP & levels

Easy 10 · Medium 20 · Hard 40 · Epic 75 (configurable). Level _n → n+1_ costs
`100 + 50·(n−1)` XP. Ranks: ROOKIE (1) · DISCIPLINED (5) · WARRIOR (10) ·
ELITE (20) · MASTER (35) · LEGEND (50).

### Streaks

A day counts when at least one habit is completed _or_ a shield covers it.
Rest days (nothing due) pass through. Today never breaks the streak until it
ends — it is flagged **at risk** instead. Perfect days (every due habit) are
tracked separately. Milestones at 7 / 30 / 100 / 365 pay a bonus and celebrate.

### Daily score (0–100)

Completion 60 · Difficulty 15 · 7-day consistency 15 · Streak 10. `null` when
nothing is due.

### Momentum

This week's completion rate vs last week's, in percentage points. Improving
≥ +5, declining ≤ −5, else stable — with a one-sentence explanation.

### Quests

Generated per period from the user's own load: daily "complete ~80% of due
habits" (+100 XP), weekly "N sessions" (+500 XP), monthly "85% consistency"
(+1500 XP, only claimable once 70% of the month has elapsed). Paid out
automatically; never twice.

### Weekly boss

One of five bosses per week (deterministic by week). HP ≈ 65% of the XP the
user could earn that week (floor 300). Every completion deals its XP as
damage; the boss's weakness category deals 2×. Defeat pays 250 XP + 10% of HP.
Survived weeks are re-evaluated if the user back-fills days.

### Attributes

Fitness · Focus · Discipline · Learning · Consistency · Recovery, scored from
the last 30 days with diminishing returns (~450 XP → 85). Consistency blends in
overall completion rate; Discipline adds a streak bonus. Trend = vs the
previous 30-day window.

### Achievements

16 collectibles across Common / Rare / Epic / Legendary, each with an XP reward.

### Forge Shields

Start with 1, max 3, earn 1 per 7 streak days. A shield covers one missed day.
Auto-protect (default on) spends one when a streak of 3+ would break.
**Recovery mode** appears when the week is under 40%: a plan of the 2–3 most
reliable, easiest habits. _Don't restart. Recover._

### Forge AI (rule-based, explainable)

Cards, not chat. Rules: streak at risk (evening), one away from a perfect day,
morning/evening profile, weakest-habit recommendation (with a concrete fix),
hardest weekday, overload warning, synergy, milestone approaching, momentum.
Insights are dismissible and regenerate as behaviour changes.

### Weekly review

Score, XP, sessions, completion rate, best/weakest habit, longest streak, boss
result, attribute growth, momentum, insight and next week's recommendation.
Generated once per completed week.

### Future self

"If you keep this pace…" projections for 30 and 365 days from the last 30
days of behaviour. New habits assume 70%.

### Notifications

Rule-generated, idempotent per day, in-app first; browser notifications are
opt-in. No spam: at most four rule types.

## Design principles

Dark-first · premium · minimal · fast · accessible · mobile-first. Restrained
accents (ember, gold, sky, violet, mint, rose, lime, slate). Subtle gradients
and glow only where they signal progress. Every page has an empty state,
error boundary and loading skeleton. Motion respects reduced-motion.
