# Workout Planner

A browser-based workout planner for choosing a training plan, logging sets,
planning meals, and reviewing progress.

- **Live app:** https://workout-planner-orpin-psi.vercel.app
- **Public repository:** https://github.com/AmmadMughal/workout-planner

## Highlights

- 8 gym and home training templates
- 80-exercise library with workout and meal logging and progress charts
- Genuine camera video for 55 exercises; where an exact video is not available, the app uses written guidance instead of a close variant
- Local-first, with no account or cloud sync; the limits are explained below
- Built with Next.js, React, TypeScript and Tailwind CSS

## Local-only limits — read first

This is a local-only web app. There is **no backend, no real authentication,
no cloud account, no encryption, and no multi-device sync**. Plans, workout
logs, meals, measurements, drafts, timers, and settings are stored in the
browser's `localStorage`, separated by local profile.

- The email entered at `/sign-in` is unverified and only selects a profile in
  that browser. There is no password. Anyone who can use the device or browser
  profile may be able to open, read, change, or delete the data.
- `localStorage` is not a backup. Clearing site data, switching browsers, or
  losing the device loses the data unless a JSON/CSV export was made first.
- **Reminders and notifications are not delivered.** There is no notification
  service, coach, or server-side scheduling.
- The sample/demo data is seeded example data — an example plan, logged
  sessions, weight entries, and meal week. It is not a real person's training.
- Exercise, plan, and recipe content is general wellness information, not
  medical, physiotherapy, or dietitian advice. Choose loads you can control
  and check food labels for allergens.

The hosting provider may keep ordinary web-server logs for page requests, but
the app itself has no analytics, tracking, advertising, or account system and
does not send plans or logs to an application server.

## Features

- **Home and sample data** (`/`, `/demo`) — an introduction, the example
  six-day Push / Pull / Legs week (Saturday to Thursday, Friday rest), and
  seeded sample data for trying the interface.
- **Onboarding** (`/onboarding`) — six steps covering adult eligibility, goal,
  training days and equipment, optional measurements, food preferences, and a
  preview before activation.
- **Plans** (`/plans`) — eight templates: Push / Pull / Legs 6-day (A/B) and
  3-day, Full Body 2–3 days, Upper / Lower 4 days, Muscle-Group Split 3–5
  days, Home Bodyweight 2–3 days, Full Body Home (dumbbell + band), and Push /
  Pull / Legs 6-day Home. A custom plan builder supports draft autosave and
  explicit publishing. Any weekday can be training, rest, active recovery, or
  unscheduled, and templates adapt to the selected days.
- **Exercise library** (`/exercises`, `/exercises/[slug]`) — 80 exercises with
  search and muscle, equipment, and level filters; written start/finish
  positions, steps, cues, do's and don'ts, common mistakes, alternatives, and
  original 3D muscles-worked renders. Media coverage is exact and limited; see below.
- **Exercise videos and visuals** (`/visuals`) — Push / Pull / Legs exercises
  grouped by day type. Cards use still posters, photographs, or diagrams;
  selecting one mounts a single player or fallback view.
- **Today and workout logger** (`/today`, `/workouts/[id]`) — start or resume a
  session, enter sets (reps/load, warm-up or working, RIR, and notes), copy
  previous values, use a rest timer with a stored deadline, and finish as
  complete or partial. Progression suggestions require two consecutive
  top-of-range exposures and are suppressed by a discomfort flag.
- **Meals** (`/meals`) — starter week or blank planning, 24 recipes including
  South Asian meals, allergen/diet exclusions in suggestions, a separate food
  log with portion confirmation, planned versus eaten totals, optional
  calorie/macro goals, and a hide-calories option. Nutrition values are
  estimates.
- **Progress and calendar** (`/progress`, `/calendar`) — workout counts,
  working sets, volume, per-exercise trends, weight history, adherence and
  streaks, chart table equivalents, and local schedule changes, skips, and
  pauses.
- **Settings, privacy, terms, and credits** (`/settings`, `/privacy`,
  `/terms`, `/credits`) — display and measurement settings, JSON/CSV export,
  local profile deletion, the local-storage limits, and media attribution.
- **Gym/Home mode** — filters templates and exercises by available equipment.
  Home mode excludes barbell-, cable-, machine-, and pull-up-bar-only work.

## Exercise media: exact coverage and provenance

Accuracy was preferred over coverage. A close variant is not treated as a
match, and media is shown only when a complete manifest record exists for that
exact exercise.

- **Genuine camera video: 55 of 80 exercises.** The 55 same-origin MP4 clips in
  `public/videos/`, each with a poster still, comprise:
  - **40 Pexels clips** under the
    [Pexels License (Free)](https://www.pexels.com/license/); and
  - **15 wger clips by Goulart** under
    [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en).
    Those clips were trimmed, muted, resized, and had metadata removed. The
    adapted clips are offered under CC BY-SA 4.0; that licence covers the
    clips, not the whole app.

  All clips are muted (no audio track), trimmed/resized for the web, and
  served from this site rather than hotlinked. `src/data/videoCredits.json`
  records the slug, creator, source page, original URL, licence and licence
  URL, access date, accuracy notes, local paths, dimensions, duration, and
  trim/change notes. `/credits` is the visible attribution page.
- **Genuine photographs: 48 total, covering 42 of 80 exercises.** The other six
  are hero/section photographs. Forty-seven are Pexels photographs and one is
  a CDC PHIL public-domain/free-use image with attribution. They are local,
  resized/compressed copies with EXIF stripped. `src/data/photoCredits.json`
  records each path, photographer, source page, original URL, licence, access
  date, alt text, and accuracy notes.
- **No GIFs.** All former app-rendered exercise GIFs have been removed and no
  GIF demo is displayed.
- **The 3D movement model is not currently shown.** Code retains a narrow stylised-3D allowlist —
  `overhead-press`, `lateral-raise`, and `biceps-curl` — for use only where an
  allowlisted exercise has no video. All three now have genuine video, and
  video wins in `demoDecisionFor`, so no exercise currently displays the 3D
  computer model. It is not footage and is not presented as a complete form
  reference.
- **Fallbacks:** an exercise without video shows an accurately matching
  photograph if one exists; otherwise it shows written start/finish positions
  and a muscle diagram, with no “watch demo” claim. Muscle regions are
  approximate.
- **Original 3D muscles-worked images.** Each exercise detail page shows
  front/back WebP renders of our own procedural signed-distance 3D
  mannequin (`scripts/muscle-3d-shader.glsl`, rendered by
  `scripts/render-muscle-3d.mjs` into `public/muscles-3d/`, manifest in
  `src/data/muscle3dManifest.json`). Primary muscles are red, secondary
  green, the rest grey, driven exactly by the catalogue data. No
  photograph, stock image, anatomy chart or third-party model is used;
  regions are approximate teaching regions, not medical anatomy or a form
  reference. Small list thumbnails keep the lightweight SVG body map.

Video files are not attached until detail-page autoplay conditions are met or
the user presses Play. Autoplay is suppressed for reduced motion, data saver,
slow connections, hidden tabs, and off-screen players. Players preserve the
manifest aspect ratio without cropping; portrait clips are height-capped.

## Security

Production responses set a same-origin Content Security Policy,
`frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, no-referrer, a
restrictive Permissions Policy, same-origin COOP/CORP, and HSTS; Next's
powered-by header is disabled. Statically prerendered Next/React currently
requires inline script and style allowances (`'unsafe-inline'`), so the CSP
blocks external scripts, plugins, framing, and related hijacking but is
defence in depth, not a complete XSS guarantee. React escaping and allowlist
validation of persisted local data carry the remaining load.

Persisted state, drafts, and timers are rebuilt through bounded allowlist
validators with per-item corrupt-data recovery. CSV exports neutralize
spreadsheet formulas. JSON exports contain profile data and should be treated
as private. These measures do not change the fundamental local-only limits
above: storage remains unauthenticated and unencrypted.

## Development

Requirements: Node.js and npm. The responsive harness additionally needs
Node.js 22 or newer (global WebSocket) and an installed Chromium/Chrome.

```bash
npm install
npm run dev        # development server, http://localhost:3000
npm test           # Vitest unit and manifest tests
npm run lint       # ESLint
npm run build      # production build
npm start          # serve the production build
```

### Responsive check

With the app already running (production preferred):

```bash
npm run build
npm start
# in another terminal:
BASE=http://127.0.0.1:3000 node scripts/check-responsive.mjs
```

`scripts/check-responsive.mjs` has no npm dependencies. It drives headless
Chromium over the DevTools protocol and checks populated, empty, modal,
long-text stress, portrait-video, landscape-video, and no-video fallback
states for page-level horizontal scrolling, internal horizontal scrollers,
clipped text, and off-screen dialogs. Defaults are widths
`320,360,390,430,768,1024,1280`. Optional environment variables are
`WIDTHS`, `OUT` (JSON results), `SHOTS` (320 px screenshots), `ONLY`, and
`CHROMIUM` (explicit browser path). It exits non-zero on any failure.

## Technology and tests

Next.js 15 (App Router), React 19, TypeScript, and Tailwind CSS v4. Three.js
is lazy-loaded only if the allowlisted stylised model is ever mounted; with
current video coverage it is not shown. No external API keys are required.

Tests under `src/lib/__tests__/` cover domain calculations (BMI, streaks,
adherence, progression, nutrition, volume, weight averages, and template
fit), exercise and home/gym data, security sanitizers and headers, starter
meals, and photo/video manifests — including licence records, file existence,
and the video/3D/fallback decision.

## Contributing

Focused issues and pull requests are welcome. Please run the tests, lint and build before submitting. Exercise media must show the exact exercise and include source and licence records. Do not add medical claims or unlicensed media.

## Licence

`package.json` declares the code licence as **ISC**; no separate code licence
is claimed here. Media licences are separate and remain as recorded in
`src/data/videoCredits.json`, `src/data/photoCredits.json`, and `/credits` —
in particular, the 15 adapted wger/Goulart clips remain CC BY-SA 4.0.
