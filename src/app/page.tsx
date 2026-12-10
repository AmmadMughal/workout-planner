import Link from 'next/link';
import Image from 'next/image';
import { Btn } from '@/components/ui';
import { AnimatedCounter } from '@/components/Engagement';
import { EXERCISES } from '@/data/exercises';
import { RECIPES } from '@/data/recipes';
import { TEMPLATES } from '@/data/templates';
import { Marquee } from '@/components/Marquee';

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
      <header className="flex items-center justify-between py-2">
        <span className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#133632] text-lg font-bold text-[#C9F477]" aria-hidden="true">
            W
          </span>
          <span className="text-lg font-bold">Workout Planner</span>
        </span>
        <nav className="flex gap-2" aria-label="Public">
          <Link href="/demo" className="flex min-h-[44px] items-center rounded-xl px-3 font-semibold text-[#133632] hover:bg-[#e6efe9]">
            View demo
          </Link>
          <Link href="/sign-in" className="flex min-h-[44px] items-center rounded-xl bg-[#133632] px-4 font-semibold text-white">
            Sign in
          </Link>
        </nav>
      </header>

      <section className="relative mt-8 overflow-hidden rounded-3xl text-white">
        <Image
          src="/hero.jpg"
          alt="Athlete performing a barbell squat in a dark gym"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 1024px"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#0b211e]/95 via-[#133632]/80 to-[#133632]/30" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0b211e]/70 via-transparent to-transparent" />
        <div className="relative p-6 sm:p-10">
          <p className="inline-block rounded-full border border-[#C9F477]/70 bg-black/30 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#C9F477]">
            6-day Push / Pull / Legs · Friday rest
          </p>
          <h1 className="mt-4 max-w-3xl text-6xl leading-[0.98] font-extrabold tracking-tight sm:text-7xl lg:text-8xl">
            Train hard.<br />Live fully.<br /><span className="text-[#C9F477]">Stronger every week.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg font-semibold text-white sm:text-xl">
            Gym or home — your plan, your pace.
          </p>
          <p className="mt-2 max-w-xl text-white/85">
            Pick a training plan that fits the days you actually have, record what really happened in
            the gym, plan meals with reviewed recipes, and watch your streak grow. No sign-in needed
            to look around.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/demo">
              <Btn className="!bg-[#C9F477] !text-[#133632] hover:!bg-[#b8e866]">Try the public demo</Btn>
            </Link>
            <Link href="/onboarding">
              <Btn variant="secondary" className="!border-white/40 !bg-white/10 !text-white backdrop-blur hover:!bg-white/20">
                Set up my plan
              </Btn>
            </Link>
          </div>
          <p className="mt-4 text-sm text-white/60">
            Adults 18+. Your data stays on your device in this release — export or delete it any time.
          </p>
          <dl className="mt-6 flex flex-wrap gap-6 text-white">
            <div>
              <dt className="text-sm text-white/60">Exercises</dt>
              <dd className="text-3xl font-bold"><AnimatedCounter value={EXERCISES.length} /></dd>
            </div>
            <div>
              <dt className="text-sm text-white/60">Recipes</dt>
              <dd className="text-3xl font-bold"><AnimatedCounter value={RECIPES.length} /></dd>
            </div>
            <div>
              <dt className="text-sm text-white/60">Plan templates</dt>
              <dd className="text-3xl font-bold"><AnimatedCounter value={TEMPLATES.length} /></dd>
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
        <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
          {WEEK.map((d, i) => (
            <div
              key={d.day}
              className={`animate-fade-up rounded-xl border p-2 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-3 ${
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
            { href: '/plans/template/ppl-6d', img: '/hero.jpg', alt: 'Athlete performing a barbell squat', title: 'PPL 6-day · Gym', meta: 'Push / Pull / Legs · 6 days · barbell, cable, machine' },
            { href: '/plans/template/ppl-6d-home', img: '/home-workout.jpg', alt: 'Athlete training with dumbbells at home', title: 'PPL 6-day · Home', meta: 'Same 6 days, home swaps · dumbbells, bands, bodyweight' },
            { href: '/plans/template/home-full-body', img: '/home-band.jpg', alt: 'Athlete training with a resistance band at home', title: 'Full Body · Home', meta: '2–3 days a week · dumbbell + band' },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="group relative block h-56 overflow-hidden rounded-2xl sm:h-64">
              <Image src={c.img} alt={c.alt} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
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

      <section className="mt-10 grid gap-4 sm:grid-cols-3" aria-label="What you get">
        {[
          {
            title: 'Training plans that fit',
            body: 'Full Body, Upper/Lower, Push/Pull/Legs and muscle splits — or build your own. Days are fully dynamic: any weekday can be training, rest, active recovery or unscheduled.',
            img: '/gym-dumbbells.jpg',
            imgAlt: 'Dumbbell rack in a dark gym',
          },
          {
            title: 'A logger built for the gym floor',
            body: 'One-handed set entry, copy-previous values, a rest timer that survives screen lock, and progression suggestions only after two full top-of-range sessions.',
            img: '/gym-stretch.jpg',
            imgAlt: 'Athlete stretching on a gym mat before training',
          },
          {
            title: 'Meals and progress, honestly counted',
            body: 'Reviewed recipes including South Asian meals, allergen exclusions that actually exclude, planned vs eaten totals, streaks and adherence that treat rest days as neutral.',
            img: '/meal-healthy.jpg',
            imgAlt: 'Healthy high-protein meal bowl with chicken, rice and vegetables',
          },
        ].map((f, i) => (
          <article key={f.title} className="animate-fade-up overflow-hidden rounded-2xl border border-[#CBDAD2] bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg" style={{ animationDelay: `${i * 0.1}s` }}>
            <span className="relative block h-36 w-full overflow-hidden">
              <Image src={f.img} alt={f.imgAlt} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition-transform duration-300 hover:scale-105" />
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
            <strong className="text-[#172B29]">Preview the demo</strong> — see a real plan, a logged
            workout and a meal week without signing in.
          </li>
          <li>
            <strong className="text-[#172B29]">Set up in six steps</strong> — goal, training days and
            equipment, optional measurements, food preferences, then a preview before you activate.
          </li>
          <li>
            <strong className="text-[#172B29]">Train, log, eat, repeat</strong> — Today tells you what
            is due; Progress shows streaks, volume and records.
          </li>
        </ol>
        <div className="mt-5">
          <Link href="/demo">
            <Btn>Open the demo</Btn>
          </Link>
        </div>
      </section>
    </div>
  );
}
