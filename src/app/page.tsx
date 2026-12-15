import Link from 'next/link';
import Image from 'next/image';
import { BtnLink } from '@/components/ui';
import { EXERCISES } from '@/data/exercises';
import { RECIPES } from '@/data/recipes';
import { TEMPLATES } from '@/data/templates';
import { Marquee } from '@/components/Marquee';
import { PHOTO_CREDITS } from '@/data/exercisePhotos';

/** Alt text comes from the photo manifest, so it can never drift from the
 *  photograph actually shown. */
function photoAlt(path: string): string {
  return PHOTO_CREDITS.find((photo) => photo.localPath === path)?.alt ?? '';
}

const WEEK = [
  { day: 'Sat', label: 'Push A' },
  { day: 'Sun', label: 'Pull A' },
  { day: 'Mon', label: 'Legs A' },
  { day: 'Tue', label: 'Push B' },
  { day: 'Wed', label: 'Pull B' },
  { day: 'Thu', label: 'Legs B' },
  { day: 'Fri', label: 'Rest' },
];

export default function LandingPage() {
  return (
    <div>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
        <span className="mr-auto flex min-w-0 items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#133632] text-lg font-bold text-[#C9F477]" aria-hidden="true">
            W
          </span>
          <span className="text-base font-bold leading-tight min-[400px]:text-lg">Workout Planner</span>
        </span>
        <nav className="flex flex-wrap gap-2" aria-label="Public">
          <Link href="/demo" className="flex min-h-[44px] items-center rounded-xl px-3 font-semibold text-[#133632] hover:bg-[#e6efe9]">
            Sample data
          </Link>
          <Link href="/sign-in" className="flex min-h-[44px] items-center rounded-xl bg-[#133632] px-4 font-semibold text-white">
            Your profile
          </Link>
        </nav>
      </header>

      <section className="relative mt-8 overflow-hidden rounded-3xl text-white">
        <Image
          src="/hero.jpg"
          alt={photoAlt('/hero.jpg')}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 1024px"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#0b211e]/95 via-[#133632]/80 to-[#133632]/30" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0b211e]/70 via-transparent to-transparent" />
        <div className="relative p-5 min-[400px]:p-6 sm:p-10">
          <p className="inline-block rounded-full border border-[#C9F477]/70 bg-black/30 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#C9F477]">
            6-day Push / Pull / Legs · Friday rest
          </p>
          <h1 className="mt-4 max-w-3xl text-[2.6rem] leading-[0.98] font-extrabold tracking-tight min-[400px]:text-6xl sm:text-7xl lg:text-8xl">
            Train hard.<br />Live fully.<br /><span className="text-[#C9F477]">Stronger every week.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg font-semibold text-white sm:text-xl">
            Gym or home — your plan, your pace.
          </p>
          <p className="mt-2 max-w-xl text-white/85">
            Choose a plan for the days you actually have, log what you actually did, plan meals,
            and see your progress. Your data stays on this device, and there is no account to make.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <BtnLink href="/demo" className="!bg-[#C9F477] !text-[#133632] hover:!bg-[#b8e866]">Try the sample data</BtnLink>
            <BtnLink href="/onboarding" variant="secondary" className="!border-white/40 !bg-white/10 !text-white backdrop-blur hover:!bg-white/20">
              Set up my plan
            </BtnLink>
          </div>
          <p className="mt-4 text-sm text-white/80">
            Adults 18+. No account · works in your browser · export or delete your data any time.
          </p>
          <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-white">
            <div>
              <dt className="text-sm text-white/80">Exercises</dt>
              <dd className="text-3xl font-bold">{EXERCISES.length}</dd>
            </div>
            <div>
              <dt className="text-sm text-white/80">Recipes</dt>
              <dd className="text-3xl font-bold">{RECIPES.length}</dd>
            </div>
            <div>
              <dt className="text-sm text-white/80">Plan templates</dt>
              <dd className="text-3xl font-bold">{TEMPLATES.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mt-6 overflow-hidden rounded-2xl">
        <Marquee />
      </div>

      <section className="mt-10" aria-labelledby="week-heading">
        <h2 id="week-heading" className="text-2xl font-bold">
          The example week — Push / Pull / Legs, 6 days
        </h2>
        <p className="mt-1 text-[#172B29]/70">
          Saturday to Thursday training, Friday rest. Every day is yours to change: turn any day
          off or back on and the plan adapts.
        </p>
        <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-2">
          {WEEK.map((d, i) => (
            <div
              key={d.day}
              className={`animate-fade-up min-w-0 rounded-xl border p-2 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-3 ${
                d.label === 'Rest' ? 'border-[#CBDAD2] bg-white' : 'border-[#133632] bg-[#C9F477]/40'
              }`}
              style={{ animationDelay: `${i * 0.07}s` }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70 sm:text-xs">{d.day}</p>
              <p className="mt-1 text-sm font-bold sm:text-base">{d.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[#172B29]/60">
          Only have 3 days? The same plan runs Push / Pull / Legs across those 3 days instead.
        </p>
      </section>

      <section className="mt-10" aria-labelledby="plans-heading">
        <h2 id="plans-heading" className="text-2xl font-bold">Choose your plan</h2>
        <p className="mt-1 text-[#172B29]/70">Gym or home — the same Push / Pull / Legs structure, with the right equipment for where you train.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            { href: '/plans/template/ppl-6d', img: '/hero.jpg', title: 'PPL 6-day · Gym', meta: 'Push / Pull / Legs · 6 days · barbell, cable, machine' },
            { href: '/plans/template/ppl-6d-home', img: '/home-workout.jpg', title: 'PPL 6-day · Home', meta: 'Same 6 days, home swaps · dumbbells, bands, bodyweight' },
            { href: '/plans/template/home-full-body', img: '/home-band.jpg', title: 'Full Body · Home', meta: '2–3 days a week · dumbbell + band' },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="group relative block h-56 overflow-hidden rounded-2xl sm:h-64">
              <Image src={c.img} alt={photoAlt(c.img)} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" aria-hidden="true" />
              <span className="absolute inset-x-0 bottom-0 p-5">
                <span className="block text-2xl font-extrabold leading-tight text-white">{c.title}</span>
                <span className="mt-1 block text-sm font-semibold text-white/80">{c.meta}</span>
                <span className="mt-2 inline-block rounded-full bg-[#C9F477] px-3 py-1 text-xs font-bold text-[#133632]">View plan →</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <h2 className="mt-10 text-2xl font-bold">What you get</h2>
      <section className="mt-4 grid gap-4 sm:grid-cols-3" aria-label="What you get">
        {[
          {
            title: 'Training plans that fit',
            body: 'Full Body, Upper/Lower, Push/Pull/Legs and muscle splits — or build your own. Any weekday can be training, rest, active recovery or unscheduled, and you can change it later.',
            img: '/gym-dumbbells.jpg',
          },
          {
            title: 'A logger built for the gym floor',
            body: 'One-handed set entry, copy-previous values, a rest timer that keeps correct time if the screen locks, and progression suggestions only after two full top-of-range sessions.',
            img: '/gym-stretch.jpg',
          },
          {
            title: 'Meals and progress, honestly counted',
            body: 'Recipes with ingredient weights and estimated nutrition, including South Asian meals. Allergen and diet exclusions apply to suggestions and the starter week, and rest days never count against adherence.',
            img: '/meal-healthy.jpg',
          },
        ].map((f, i) => (
          <article key={f.title} className="animate-fade-up overflow-hidden rounded-2xl border border-[#CBDAD2] bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg" style={{ animationDelay: `${i * 0.1}s` }}>
            <span className="relative block h-36 w-full overflow-hidden">
              <Image src={f.img} alt={photoAlt(f.img)} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition-transform duration-300 hover:scale-105" />
            </span>
            <span className="block p-5">
              <h3 className="text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-[#172B29]/70">{f.body}</p>
            </span>
          </article>
        ))}
      </section>

      <section className="mt-10 rounded-2xl border border-[#CBDAD2] bg-white p-6">
        <h2 className="text-xl font-bold">How it works</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[#172B29]/80">
          <li>
            <strong className="text-[#172B29]">Preview the sample data</strong> — an example plan
            with sample logged workouts and a meal week, so you can try the features first. Nothing
            in it is a real person&apos;s training.
          </li>
          <li>
            <strong className="text-[#172B29]">Set up in six steps</strong> — goal, training days and
            equipment, optional measurements, food preferences, then a preview before you activate.
          </li>
          <li>
            <strong className="text-[#172B29]">Train, log, eat, repeat</strong> — Today tells you what
            is due; Progress shows streaks, adherence, volume and per-exercise trends.
          </li>
        </ol>
        <div className="mt-5">
          <BtnLink href="/demo">Open the sample data</BtnLink>
        </div>
        <p className="mt-5 border-t border-[#CBDAD2] pt-4 text-sm text-[#172B29]/70">
          What this isn&apos;t: there is no app server or cloud account, no coach and no notifications.
          Plans, recipes and example starting loads are general wellness content, not medical or
          dietitian advice — choose loads you can control, and check labels for allergens.
        </p>
      </section>
    </div>
  );
}
