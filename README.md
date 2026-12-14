# Workout Planner — v1 public release

A web app for choosing a training plan, logging every set, planning meals and
seeing progress over time. Built from the v1.0 build specification (10 Dec 2026).

## What is in this release

- **Landing + public demo** (`/`, `/demo`) — the 6-day Push/Pull/Legs example week
  (Sat Push A, Sun Pull A, Mon Legs A, Tue Push B, Wed Pull B, Thu Legs B, Fri Rest),
  with two weeks of seeded demo history.
- **Onboarding** (`/onboarding`) — 6 steps: account (18+), goal, training, optional
  measurements (BMI), food preferences, preview + activate.
- **Exercise library** (`/exercises`) — 80 reviewed exercises with search and
  muscle / equipment / level filters, start/end SVG illustrations, cues, common
  mistakes and alternatives, plus per-exercise **Do's and Don'ts** (4 each) and a
  real-time **3D animated figure** (see below).
- **Plans** (`/plans`) — Full Body 2–3d, Upper/Lower 4d, PPL 3d, PPL 6d (A/B),
  Muscle-group split 3–5d, Home Bodyweight 2–3d, Full Body Home 2–3d
  (dumbbell + band) and PPL 6-day Home (same 6 days as the gym PPL with a
  home-friendly swap for every barbell/cable/machine exercise), plus a custom
  plan builder with
  draft autosave and explicit publish. The **PPL 6-day template is seeded with the
  exact reference schedule** (Push A / Pull A / Legs A / Push B / Pull B / Legs B,
  Sat–Thu, Friday rest, 60–70 min sessions, 10,000 steps/day) with per-exercise
  coaching tips, a 7-rule Training Rules section and a Fuel It Right sample
  nutrition note (1,650 kcal example — an example, not a prescription).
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
  start, reminder prefs with quiet hours, JSON + CSV export, delete all data, and a
  **theme toggle** (Dark is the default — near-black `#0a0a0a` with a bright
  green `#22c55e` accent, inspired by the reference PPL site — or Light).
- **All Visuals** (`/visuals`) — the PPL exercises grouped Push / Pull / Legs as
  photo/GIF thumbnails; tapping a card mounts a single 3D viewer with the
  red/green muscle diagram beside it. Linked from the exercise library and the
  PPL template page. A sticky day-tab pill row (Sat–Fri) sits on Today and Plan
  for quick day jumps.
- **Exercise detail pages** (`/exercises/[slug]`) — FitnessProgrammer-style layout:
  animated GIF or 3D demo at the top, Overview, numbered How to Perform steps,
  Tips for Proper Form, Do's and Don'ts, Common Mistakes with why each matters,
  Benefits, Beginner / Hypertrophy / Strength routine variants, Muscles Worked
  with photos and grouped roles (Target, Synergists, Dynamic Stabilizers,
  Stabilizers, Antagonist Stabilizers), FAQs, and related exercises.

## Photos, muscle diagrams and real animated GIFs

- **Genuine photographs** (`public/hero.jpg`, five section photos, and
  `public/photos/<slug>.jpg`) — 48 real camera photographs total: 6 hero/section
  images and 42 accurately matching exercise photos, sourced from Pexels under
  the Pexels License plus one CDC PHIL public-domain image. They are local copies,
  not hotlinks; EXIF was stripped and files were resized/compressed for the web.
  `src/data/photoCredits.json` records every local path, photographer, source
  page, original image URL, licence, access date, alt text and accuracy note;
  `/credits` is the visible attribution page. Tests require every JPEG under
  `public/` to be in that manifest and every manifest file to exist.
  Accuracy was put ahead of coverage: 38 exercises have no genuine photo and use
  the animated GIF (where available), live 3D demo, SVG and muscle diagram.
  The previous AI/photorealistic exercise and section images are no longer
  displayed; unmatched old exercise images were removed rather than mislabelled.
- **Muscle diagrams** (`src/components/MuscleBodyMap.tsx`, geometry in
  `src/lib/muscleDiagram.ts`) — front and back body silhouettes as clean vector
  diagrams: primary/target muscle in vivid red (`#e5484d`), secondary muscles in
  green (`#22c55e`), everything else flat grey. The detail page's Muscles Worked
  section shows the diagram with a grouped list (Target, Synergists, Dynamic
  Stabilizers, Stabilizers, Antagonist Stabilizers — derived per exercise in
  `src/lib/exerciseDetail.ts`, with hand-checked overrides for 14 exercises).
  An earlier set of 12 generated muscle photos was cut and replaced by these
  diagrams. Tests assert the diagram covers every muscle in the library.
- **Real animated GIFs** (`public/gifs/<slug>.gif`) — rendered from the live 3D
  viewer by `scripts/render-gifs.mjs`: headless Chromium (Playwright, SwiftShader
  WebGL) opens each PPL exercise page with `?frame=<phase>`, screenshots the
  WebGL canvas 12 times per rep, and encodes a looping GIF with gifenc. The
  detail page shows the GIF as the hero visual when one exists, with the
  interactive 3D viewer underneath. Rendered slugs are listed in
  `RENDERED_GIF_SLUGS` in `src/lib/exerciseDetail.ts` (updated by the script).
  Run it with `node scripts/render-gifs.mjs` (needs `playwright` +
  `npx playwright install chromium`, plus `pngjs` + `gifenc`). The script
  serves the production build on a random port, opens each page at desktop
  width (900 px) with `?frame=<phase>`, waits for the frozen viewer (controls
  unmounted), hides the app shell, and screenshots only the WebGL canvas — an
  earlier run shot the canvas bounding box at mobile width and baked the
  viewer controls and the bottom nav into the GIFs, so the script now guards
  against both. GIFs are resized to 360 px wide after rendering (~3.0 MB for
  all 37). An earlier attempt at native headless-GL (`gl` npm package) failed
  to build in this environment (node-gyp, no X11/OSMesa) — see the script header.
- **3D viewer realism.** ACES filmic tone mapping, a green rim light, a soft
  contact shadow under the figure, and a **Muscles highlight toggle** that tints
  the body parts an exercise works in lime green. The viewer also supports a
  frozen rep phase (`frozenPhase` prop / `?frame=` URL param) for GIF capture.

## Home / Gym mode

- **Gym / Home toggle** (`src/components/ModeToggle.tsx`) on onboarding, Today
  and the plan builder. Switching mode re-filters templates, the exercise
  library and plan-builder search. Home mode hides every barbell / cable /
  machine / pull-up-bar-only exercise; Gym mode keeps all 80.
- **Home PPL** (`ppl-6d-home`) is derived from the gym PPL at load time: same
  6 days, labels, sets/reps/rest, with a home-friendly swap for every exercise
  (dumbbell, band or bodyweight, from the library's alternatives data). Every
  PPL exercise has a home alternative (tested). **Full Body Home**
  (`home-full-body`, 2–3 days, dumbbell + band) joins the existing Home
  Bodyweight template. The library has a "Home friendly — no barbell, cable or
  machine" equipment filter that actually filters. Each exercise page shows the
  Gym version and the Home alternative side by side ("Do it at home: …").

## Colour system

One palette, combined from the reference sites — no invented colours. Dark is
the default and the most polished theme; light stays clean and consistent.
- Dark: background `#0a0a0a`, cards `#171717`, borders `#2a2a2a`, text `#f5f5f5`,
  muted `#a3a3a3`. Light: background `#F7FAF7`, text `#172B29`, primary `#133632`.
- Accent green `#22c55e`, used boldly but sparingly (primary CTAs, active tabs,
  key numbers, progress). Lime emphasis `#C9F477` (same green family) for
  hero accents and the "View plan" pills. Blue `#3b82f6` is the secondary accent;
  amber `#f59e0b` marks warnings.
- Muscle diagrams: primary red `#e5484d`, secondary green `#22c55e`, inactive
  grey `#9aa1af` — readable on dark cards. Tokens live in `src/app/globals.css`
  (`@theme` + `.theme-dark` overrides); buttons/chips use the semantic
  `.btn-primary/.btn-secondary/.btn-ghost/.btn-danger` and
  `.chip-good/.chip-warn/.chip-bad/.chip-accent/.chip-default` classes.

## Shared session / exercise components

- **`ExerciseRow`** (`src/components/ExerciseRow.tsx`) — one shared row used in
  every context (Today, plan pages, template pages, workout logger, library):
  photo/GIF/diagram thumbnail, muscle chips (red primary / green secondary),
  big sets × reps + load numbers, previous load, rest, sets-progress bar, and a
  "View technique" button opening the 3D demo + muscle diagram.
- **`SessionCard`** (`src/components/SessionCard.tsx`) — photo header, 3-stat
  strip (exercises / working sets / approx minutes), sets progress, optional
  "Muscles today" front/back diagram, and the exercise rows.
- **Landing** (`src/app/page.tsx`) — full-bleed photo hero with an oversized
  headline, a scrolling marquee strip ("Train every day • Push • Pull • Legs • …"),
  big photography cards for the plan family, feature cards, "How it works", and
  the shared footer. The exercise detail page follows the FitnessProgrammer-style
  layout (GIF/photo + 3D demo, Overview, numbered How to Perform, Tips, Do's and
  Don'ts, Common Mistakes with why each matters, Benefits, Beginner / Hypertrophy /
  Strength routine variants, Muscles Worked, FAQs, Related exercises) — structure
  only, all copy and visuals are our own.

## Animated figures, 3D viewer and do/don't data

- **3D animated figure and real GIFs.** Every exercise has a real-time
  3D demo (see below) and the 41 PPL exercises also have a **real animated GIF**
  rendered from that same 3D viewer (`public/gifs/<slug>.gif`, via
  `scripts/render-gifs.mjs`). The detail page shows the GIF first, with the
  interactive viewer underneath. An articulated Three.js mannequin (head, torso,
  limbs, hands, feet as capsules/spheres, shaded materials, soft shadows, ground
  grid) loops the rep for that exercise's movement pattern. The viewer
  auto-plays, supports drag-to-orbit, zoom, play/pause, speed (0.5×–2×),
  Start/End pose buttons that freeze the figure at each end of the rep, and a
  Muscles toggle that highlights the worked body parts in lime. It is
  labelled "3D demo" in the UI. Three.js is lazy-loaded (client-only dynamic
  import) only on pages that show the viewer — landing, Today, Meals and Progress
  never ship it. The static SVG figure is the fallback when WebGL is unavailable
  or reduced-motion is on.
- **Motion patterns.** `src/lib/motion3d.ts` maps each exercise to one of 31
  motion variants (squat, hinge, bench-press, overhead-press, vertical/horizontal
  pull, curl, leg-curl, shrug, fly, dip, leg-extension, calf-raise, lunge, core
  and more) with per-variant tempo, orientation (standing / lying-back / prone /
  seated / hanging) and prop (barbell / dumbbell / kettlebell / bench / bar).
  Tests assert no exercise falls back to the generic variant.
- **Do's and Don'ts.** Every exercise carries `dos` (4) and `donts` (4), derived
  from its cues and common mistakes plus standard safe-training guidance
  (neutral spine, controlled tempo, full range, no bouncing or locking out).
  They render as green/red panels on the exercise detail page (WCAG AA contrast)
  and the top 2 don'ts show inline in the workout logger technique sheet.
  Tests assert ≥3 dos and ≥3 don'ts per exercise, no duplicates, and don'ts that
  start with "Don't " and use base verbs.

## Demo mode and persistence

- **No sign-in required.** `/demo` shows the public example. “Sign in” on
  `/sign-in` only selects a **local profile**: any email-shaped value works, with
  no password, verification, server or cloud account. It is not secure
  authentication, and anyone with the device or browser profile may open it.
- **Persistence is localStorage**, scoped per account: `wp:v1:<accountId>`.
  The demo account is `wp:v1:demo` and ships seeded with a PPL plan, two weeks of
  logged sessions, a weight log and a starter meal week. Your own account gets a
  fresh, empty state. Persisted state, drafts and timers are rebuilt through
  allowlist validators with bounded values and per-item corrupt-data recovery;
  drafts/timers are profile-scoped. Deleting a profile removes its state,
  drafts and timer without deleting other profiles or files already exported.
  localStorage is unencrypted, is not a backup, and can be read or changed by
  anyone or software with access to that browser profile.
- Offline: sets save locally with a Pending state and flip to Synced; finishing
  with pending sets asks for acknowledgement first.

## Security

Production responses set a same-origin Content Security Policy,
`frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, no-referrer,
a restrictive Permissions Policy, same-origin COOP/CORP and HSTS, and Next's
powered-by header is disabled. Statically prerendered Next/React currently
requires inline script/style allowances, so the CSP is defence in depth, not a
complete XSS guarantee. There are no analytics, external runtime requests,
unsafe HTML injection paths or stored passwords/secrets. CSV exports neutralize
spreadsheet formulas, export filenames do not contain the profile identifier,
and JSON exports should be treated as private because they contain profile data.

## Supabase — planned, not wired in v1

The specification plans Supabase (PostgreSQL + Auth, row-level security) as the
backend for multi-device sync, verified email, and server-side exports. **It is
not wired in this release**: there are no credentials, no server calls, and no
network dependency. When it is added, sign-in, sync and deletion behaviour will be
re-documented here first. The data model in `src/lib/types.ts` mirrors the spec's
schema (plans, occurrences, sessions, sets, meals, food log, measurements) so the
migration is a storage swap, not a redesign.

## Design polish

Eye-catching but readable: bold hero typography (5xl/6xl headline, lime accent on
the key phrase), the lime accent used sparingly (primary CTAs, active nav states,
streak/progress highlights), generous whitespace, consistent cards (soft shadow,
rounded 2xl corners) and one primary action per screen. User-friendly: sticky
bottom nav with labels on mobile (plus a Library shortcut in the mobile header),
breadcrumbs on detail pages, library search with muscle/equipment/level filters,
empty states that explain the next step, friendly plain-language microcopy, and
skeleton loading states. All interactive targets are at least 44px; the dark
theme covers the same surfaces as the light one. Images are compressed (48 genuine JPEG photographs plus 37 app-rendered GIFs; see the photo manifest for provenance) and served with `next/image` (GIFs as plain
`<img>` with explicit dimensions) to avoid layout shift. Three.js is
lazy-loaded and below-fold images are lazy. The store loads localStorage state
in an effect after mount so the first client render matches SSR (no hydration
errors). Reduced-motion is respected (marquee stops, viewer falls back to the
static SVG figure) and focus states are visible.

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
No external API keys. Photographs are genuine licensed camera images recorded
in `src/data/photoCredits.json`; muscle diagrams are app-drawn vectors and GIFs
are rendered from the app's own 3D viewer. Exercise start/end positions also have CSS/SVG
illustrations with text descriptions as a fallback. Design tokens from the spec:
bg `#F7FAF7`, text `#172B29`, primary `#133632`, emphasis `#C9F477`,
border `#CBDAD2`; the dark theme uses `#0a0a0a` / `#22c55e`.

## Tests

`src/lib/__tests__/domain.test.ts` covers BMI (70 kg / 175 cm = 22.9, CDC labels
only age 20+), streak rules (the spec's Mon/Wed/Fri example = 3), adherence,
progression (20 kg → 22 kg after two top-of-range exposures; discomfort
suppression), nutrition (150 g at 20 g/100 g = 30 g protein; allergen exclusion),
volume (per-hand doubling, warm-ups excluded), 7-day weight averages, and
template fit against dynamic days.
