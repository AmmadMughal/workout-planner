# Workout Planner — v1 public release

A web app for choosing a training plan, logging every set, planning meals and
seeing progress over time. Built from the v1.0 build specification (10 Dec 2026).

## What is in this release

- **Landing + public demo** (`/`, `/demo`) — the 6-day Push/Pull/Legs example week
  (Sat Push A, Sun Pull A, Mon Legs A, Tue Push B, Wed Pull B, Thu Legs B, Fri Rest),
  with two weeks of seeded demo history.
- **Onboarding** (`/onboarding`) — 6 steps: account (18+), goal, training, optional
  measurements (BMI), food preferences, preview + activate.
- **Exercise library** (`/exercises`) — 70 reviewed exercises with search and
  muscle / equipment / level filters, start/end SVG illustrations, cues, common
  mistakes and alternatives.
- **Plans** (`/plans`) — Full Body 2–3d, Upper/Lower 4d, PPL 3d, PPL 6d (A/B),
  Muscle-group split 3–5d, Home Bodyweight 2–3d, plus a custom plan builder with
  draft autosave and explicit publish.
- **Dynamic days** — every weekday (Mon–Sun) has its own Training / Rest / Active
  recovery / Unscheduled toggle, in onboarding and in Plan → Edit schedule.
  Templates adapt to the days you turn on (PPL runs Push/Pull/Legs across 3 days,
  or the full A/B list across 6). Turning a day off mid-plan regenerates future
  occurrences from tomorrow (or a chosen future date); started/completed sessions
  stay pinned. The fit check re-runs on every change and shows compatible
  lower-frequency alternatives when a template needs more days than you have on.
- **Today + workout logger** (`/today`, `/workouts/[id]`) — start/resume, per-set
  entry (reps/load, warm-up/working, RIR, note), copy-previous values, rest timer
  with a stored deadline (survives screen lock), finish complete vs partial,
  summary with volume/time/records, edit/delete sets within 7 days, and a
  Pending/Synced queue state on set rows.
- **Progression** — after two consecutive exposures at the top of the rep range on
  all working sets, the smallest increment is offered (e.g. 20 kg → 22 kg per hand
  for dumbbell press). Accept / keep / dismiss. Suppressed on a discomfort flag.
  Records are separate per exercise variant.
- **Meals** (`/meals`) — starter week or blank, breakfast/lunch/dinner/snacks by
  date, 24 reviewed recipes including South Asian meals, allergen exclusions
  enforced (peanut-excluded members never see peanut or unknown-allergen recipes
  in suggestions), “Log as eaten” copies the plan to a separate food log with
  portion confirmation and a preserved nutrition snapshot, planned vs eaten totals,
  optional calorie/macro goals, hide-calories toggle.
- **Progress** (`/progress`) — weekly count, working sets, per-exercise trend,
  volume (per-hand rules, warm-ups excluded), weight log with 7/30/90-day views and
  7-day averages, adherence, current + longest streak (rest/paused neutral,
  partial/skipped/missed break, extra sessions never double-count), SVG charts with
  table equivalents.
- **Calendar** (`/calendar`) — move/swap once (with a warning before replacing an
  explicitly chosen rest day), skip with reason, pause windows, missed/partial handling.
- **Settings + Privacy** (`/settings`, `/settings/privacy`) — units, timezone, week
  start, reminder prefs with quiet hours, JSON + CSV export, delete all data.

## Demo mode and persistence

- **No sign-in required.** `/demo` shows the public example. “Sign in” on
  `/sign-in` is a **local demo sign-in**: any email works, no password, nothing
  leaves the device.
- **Persistence is localStorage**, scoped per account: `wp:v1:<accountId>`.
  The demo account is `wp:v1:demo` and ships seeded with a PPL plan, two weeks of
  logged sessions, a weight log and a starter meal week. Your own account gets a
  fresh, empty state. Deleting data clears that account's key.
- Offline: sets save locally with a Pending state and flip to Synced; finishing
  with pending sets asks for acknowledgement first.

## Supabase — planned, not wired in v1

The specification plans Supabase (PostgreSQL + Auth, row-level security) as the
backend for multi-device sync, verified email, and server-side exports. **It is
not wired in this release**: there are no credentials, no server calls, and no
network dependency. When it is added, sign-in, sync and deletion behaviour will be
re-documented here first. The data model in `src/lib/types.ts` mirrors the spec's
schema (plans, occurrences, sessions, sets, meals, food log, measurements) so the
migration is a storage swap, not a redesign.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint       # eslint
npm test           # vitest unit tests
```

## Tech

Next.js 15 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4.
No external API keys. No licensed images — exercise start/end positions are
CSS/SVG illustrations with text descriptions. Design tokens from the spec:
bg `#F7FAF7`, text `#172B29`, primary `#133632`, emphasis `#C9F477`,
border `#CBDAD2`.

## Tests

`src/lib/__tests__/domain.test.ts` covers BMI (70 kg / 175 cm = 22.9, CDC labels
only age 20+), streak rules (the spec's Mon/Wed/Fri example = 3), adherence,
progression (20 kg → 22 kg after two top-of-range exposures; discomfort
suppression), nutrition (150 g at 20 g/100 g = 30 g protein; allergen exclusion),
volume (per-hand doubling, warm-ups excluded), 7-day weight averages, and
template fit against dynamic days.
