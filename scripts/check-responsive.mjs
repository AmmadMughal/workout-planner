#!/usr/bin/env node
/**
 * Mobile responsive check: no page-level horizontal scrolling, no internal
 * horizontal scrollers, and no content sticking out of the viewport.
 *
 * No dependencies. Drives an already-installed Chromium/Chrome headless
 * shell over the DevTools protocol (Node >= 22 for the global WebSocket).
 * Chromium is found via $CHROMIUM, a Playwright browser cache, or PATH.
 *
 * Usage (with the app already running, e.g. `npm run dev` or `npm start`):
 *   BASE=http://127.0.0.1:3000 node scripts/check-responsive.mjs
 * Env: WIDTHS=320,360,390,430,768,1024,1280  OUT=responsive-results.json
 *      SHOTS=dir (save 320px screenshots of key routes)  ONLY=substring
 * Exit code 1 if any route/width fails. The demo account auto-seeds in a
 * throwaway browser profile, so populated routes are reached for real;
 * a final "stress" pass re-checks key routes with long unbroken user text.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const WIDTHS = (process.env.WIDTHS || '320,360,390,430,768,1024,1280').split(',').map(Number);
const OUT = process.env.OUT || '';
const SHOTS = process.env.SHOTS || '';
const ONLY = process.env.ONLY || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const cache = join(homedir(), '.cache', 'ms-playwright');
  if (existsSync(cache)) {
    for (const d of readdirSync(cache).sort().reverse()) {
      for (const rel of [
        'chrome-headless-shell-linux64/chrome-headless-shell',
        'chrome-linux64/chrome',
        'chrome-linux/chrome',
      ]) {
        const p = join(cache, d, rel);
        if (existsSync(p)) return p;
      }
    }
  }
  for (const p of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']) {
    if (existsSync(p)) return p;
  }
  throw new Error('No Chromium found; set CHROMIUM=/path/to/chrome');
}

/* ---------------- minimal CDP client ---------------- */
const profile = join(tmpdir(), `wp-responsive-${process.pid}`);
const port = 9300 + (process.pid % 400);
const chrome = spawn(findChromium(), [
  '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

let ws; let msgId = 0; const pending = new Map(); const listeners = [];
async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
        ws.onmessage = (e) => {
          const m = JSON.parse(e.data);
          if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
          else listeners.forEach((f) => f(m));
        };
        return;
      }
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('Chromium DevTools port never came up');
}
function send(method, params = {}) {
  const id = ++msgId;
  return new Promise((resolve) => {
    pending.set(id, (m) => resolve(m.result ?? m.error));
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r?.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || ''));
  return r?.result?.value;
}
async function navigate(path) {
  const loaded = new Promise((resolve) => {
    const f = (m) => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(f), 1); resolve(); } };
    listeners.push(f);
    setTimeout(resolve, 20000);
  });
  await send('Page.navigate', { url: BASE + path });
  await loaded;
  // Wait for hydration / localStorage seed to render real content.
  for (let i = 0; i < 40; i++) {
    const ready = await evaluate(`document.readyState==='complete' && document.body && document.body.innerText.trim().length>20`);
    if (ready) break;
    await sleep(250);
  }
  await evaluate('window.scrollTo(0, 0)');
  await sleep(450);
}
async function setWidth(w) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: w, height: w < 600 ? 740 : 900, deviceScaleFactor: 1, mobile: w < 600,
  });
  await sleep(220);
}

/* ---------------- in-page audit ---------------- */
const AUDIT = `(() => {
  const de = document.documentElement, cw = de.clientWidth;
  const desc = (el) => {
    const c = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '');
    return el.tagName.toLowerCase() + (c ? '.' + String(c).trim().split(/\\s+/).slice(0,6).join('.') : '')
      + ' "' + (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\\s+/g,' ').slice(0,60) + '"';
  };
  const offenders = [], scrollers = [], clipped = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    // Decorative marquee/confetti live inside overflow-hidden wrappers by design.
    let contained = false, a = el.parentElement;
    while (a && a !== document.body) {
      const o = getComputedStyle(a).overflowX;
      if (['hidden','clip','auto','scroll'].includes(o)) { contained = true; break; }
      a = a.parentElement;
    }
    if (!contained && (r.right > cw + 1 || r.left < -1)) {
      offenders.push({ el: desc(el), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width) });
    }
    if (['auto','scroll'].includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) {
      scrollers.push({ el: desc(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
    }
    // Text wider than its box and not an intentional ellipsis truncation.
    if (el.children.length === 0 && (el.innerText||'').trim() && el.scrollWidth > el.clientWidth + 2
        && cs.textOverflow !== 'ellipsis' && !el.closest('.marquee-track') && cs.overflowX === 'visible') {
      clipped.push({ el: desc(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
    }
  }
  const smallTargets = [...document.querySelectorAll('a,button,input,select,textarea,[role=button],[role=tab]')]
    .filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return r.width > 0 && cs.display !== 'none' && el.type !== 'checkbox' && el.type !== 'radio' && (r.height < 40 || r.width < 24); })
    .slice(0, 12).map((el) => { const r = el.getBoundingClientRect();
      return { el: desc(el), w: Math.round(r.width), h: Math.round(r.height) }; });
  return {
    url: location.pathname + location.search, title: document.title,
    clientWidth: cw, scrollWidth: de.scrollWidth, bodyScrollWidth: document.body.scrollWidth,
    innerWidth, pageScroll: de.scrollWidth > cw + 1,
    text: document.body.innerText.trim().replace(/\\s+/g,' ').slice(0,140),
    offenders: offenders.slice(0, 14), scrollers, clipped: clipped.slice(0, 10), smallTargets,
    // An open dialog must actually be on screen (a fixed element inside a
    // transformed ancestor can end up parked at the bottom of the page).
    dialogs: [...document.querySelectorAll('[role=dialog]')].map((el) => {
      const r = el.getBoundingClientRect(); const card = el.firstElementChild?.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height),
        cardTop: card ? Math.round(card.top) : null, cardBottom: card ? Math.round(card.bottom) : null,
        viewport: innerHeight, scrollY: Math.round(scrollY),
        trappedBy: (() => { const out=[]; let a=el.parentElement;
          while (a) { const c=getComputedStyle(a);
            if (c.transform!=='none'||c.filter!=='none'||c.backdropFilter!=='none'||c.willChange==='transform'||c.contain.includes('paint'))
              out.push(a.tagName+'.'+String(a.className).slice(0,60)+' t='+c.transform+' f='+c.filter+' b='+c.backdropFilter+' w='+c.willChange+' c='+c.contain);
            a=a.parentElement; } return out; })() };
    }),
  };
})()`;

const clickText = (t, n = 1) => `(async () => { for (let i=0;i<${n};i++) {
  const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim().startsWith(${JSON.stringify(t)}));
  if(!b) return 'not found: ' + ${JSON.stringify(t)}; b.click(); await new Promise(r=>setTimeout(r,300)); } return 'ok'; })()`;

/* ---------------- run ---------------- */
await connect();
await send('Page.enable'); await send('Runtime.enable');
await setWidth(390);
await navigate('/today'); // auto-seeds the demo account in this throwaway profile
const ids = await evaluate(`(() => {
  for (const k of Object.keys(localStorage)) { try { const s = JSON.parse(localStorage.getItem(k));
    if (s && s.plans && s.plans.length) return { key: k, plan: s.plans[0].id,
      sessions: s.sessions.map(x => ({ id: x.id, date: x.localDate, status: x.status })) };
  } catch {} } return null; })()`);
if (!ids) throw new Error('Demo seed not found in localStorage');
const recent = ids.sessions[ids.sessions.length - 1];
const older = ids.sessions[0];
console.log(`seeded: plan=${ids.plan} sessions=${ids.sessions.length} recent=${recent.date}/${recent.status}`);

const expandAll = `(async () => { for (const b of document.querySelectorAll('button[aria-expanded="false"]')) b.click();
  for (const d of document.querySelectorAll('details')) d.open = true;
  await new Promise(r=>setTimeout(r,400)); return 'ok'; })()`;

// Onboarding opens at step 1; walk forward with real clicks to reach each step.
const onboardingTo = (step) => `(async () => {
  const wait = () => new Promise(r => setTimeout(r, 280));
  const click = (t) => { const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()===t && !x.disabled);
    if (b) b.click(); return Boolean(b); };
  for (let s = 1; s < ${step}; s++) {
    if (s === 1) { document.querySelectorAll('input[type=checkbox]').forEach(c => { if (!c.checked) c.click(); }); click('20 or older'); }
    if (s === 2) click('Muscle gain');
    if (s === 3) { click('Intermediate'); click('Gym'); }
    await wait();
    if (!click('Continue')) return 'stuck at step ' + s + ': ' + document.body.innerText.slice(0, 120);
    await wait();
  }
  return document.body.innerText.includes('Step ${step} of 6') ? 'ok' : 'not on step ${step}';
})()`;

// Mount the real player: press Play if autoplay has not already attached the MP4.
const mountVideo = `(async () => {
  const v = document.querySelector('video'); if (!v) return 'no video element';
  if (!v.getAttribute('src')) { const b=[...document.querySelectorAll('button')].find(x=>(x.getAttribute('aria-label')||'').startsWith('Play ')); if(b) b.click(); }
  for (let i=0;i<40 && !(v.getAttribute('src') && v.readyState>=1);i++) await new Promise(r=>setTimeout(r,250));
  v.pause();
  return v.getAttribute('src') ? 'ok' : 'video src never attached';
})()`;

const routes = [
  ['home', '/'], ['demo', '/demo'], ['sign-in', '/sign-in'],
  ...[1, 2, 3, 4, 5, 6].map((s) => [`onboarding-${s}`, '/onboarding', s > 1 ? onboardingTo(s) : null]),
  ['today', '/today', expandAll],
  ['plans', '/plans'], ['plans-new', '/plans/new'],
  ['plan-detail', `/plans/${ids.plan}`], ['plan-edit', `/plans/${ids.plan}/edit`],
  ['template-gym', '/plans/template/ppl-6d'], ['template-home', '/plans/template/home-bodyweight'],
  ['calendar', '/calendar'],
  ['workout-recent', `/workouts/${recent.id}`, expandAll],
  ['workout-older', `/workouts/${older.id}`, expandAll],
  ['exercises', '/exercises'],
  ['exercise-video', '/exercises/dumbbell-bench-press', mountVideo],
  ['exercise-portrait-video', '/exercises/lat-pulldown', mountVideo],
  ['exercise-landscape-video', '/exercises/face-pull', mountVideo],
  ['exercise-fallback', '/exercises/hip-thrust'],
  ['exercise-long', '/exercises/single-leg-romanian-deadlift'],
  ['exercise-preview', '/exercise-preview'], ['visuals', '/visuals'],
  ['meals', '/meals'],
  ['meals-modal', '/meals', clickText('Log as eaten')],
  ['meals-logged', '/meals', clickText('Logged')],
  ['recipe', '/meals/recipes/masala-omelette-roti'],
  ['progress', '/progress'], ['history', '/progress/history'],
  ['settings', '/settings'], ['settings-privacy', '/settings/privacy'],
  ['privacy', '/privacy'], ['terms', '/terms'], ['credits', '/credits'],
  ['plan-edit-open', `/plans/${ids.plan}/edit`, clickText('Edit day')],
  ['meals-add', '/meals', clickText('Add a meal')],
  ['visuals-selected', '/visuals', `(async () => { const b=document.querySelector('section button'); if(!b) return 'no card'; b.click(); await new Promise(r=>setTimeout(r,600)); return 'ok'; })()`],
  ['settings-privacy-confirm', '/settings/privacy', clickText('Delete all my data')],
  ['not-found', '/no-such-page'], ['exercise-not-found', '/exercises/no-such-exercise'],
  ['plan-not-found', '/plans/no-such-plan'], ['workout-not-found', '/workouts/no-such'],
];
// Stress pass: long unbroken user-entered text must wrap, never widen the page.
const stressSetup = `(() => { const k = ${JSON.stringify(ids.key)}; const s = JSON.parse(localStorage.getItem(k));
  const long = 'SupercalifragilisticexpialidociousHypertrophyBlock2026';
  s.profile.displayName = long; s.profile.email = long.toLowerCase() + '@reallylongdomainname.example.com';
  s.plans[0].name = long + ' ' + long;
  s.plans[0].sessions.forEach(x => { x.label = 'Push' + long.slice(0, 26); });
  s.sessions.forEach(x => { x.planDayLabel = 'Push' + long.slice(0, 26); });
  const day = Object.values(s.mealPlan)[3]; if (day) day.lunch.forEach(m => { m.customLabel = long; });
  localStorage.setItem(k, JSON.stringify(s)); return 'stressed'; })()`;
const stressRoutes = [
  ['stress-today', '/today'], ['stress-plans', '/plans'],
  ['stress-plan-detail', `/plans/${ids.plan}`], ['stress-plan-edit', `/plans/${ids.plan}/edit`],
  ['stress-calendar', '/calendar'], ['stress-meals', '/meals'],
  ['stress-progress', '/progress'], ['stress-settings', '/settings'],
  ['stress-workout', `/workouts/${recent.id}`, expandAll],
];

const results = [];
let failures = 0;
async function checkRoute([name, path, action]) {
  if (ONLY && !name.includes(ONLY)) return;
  await setWidth(390);
  await navigate(path);
  let actionResult = null;
  if (action) { actionResult = await evaluate(action); await sleep(250); }
  for (const w of WIDTHS) {
    await setWidth(w);
    const a = await evaluate(AUDIT);
    const dialogOffscreen = a.dialogs.some((d) => d.cardTop === null || d.cardBottom <= 0 || d.cardTop >= d.viewport);
    const fail = a.pageScroll || a.offenders.length > 0 || a.scrollers.length > 0 || a.clipped.length > 0 || dialogOffscreen;
    if (fail) failures++;
    results.push({ name, path, width: w, actionResult, fail, ...a });
    console.log(`${fail ? 'FAIL' : 'ok  '} ${name.padEnd(20)} ${String(w).padStart(4)} scroll=${a.scrollWidth}/${a.clientWidth}` +
      (a.offenders.length ? ` offenders=${a.offenders.length}` : '') +
      (a.scrollers.length ? ` scrollers=${a.scrollers.length}` : '') +
      (a.clipped.length ? ` clipped=${a.clipped.length}` : '') + (a.dialogs.length ? ` dialog=${JSON.stringify(a.dialogs)}` : '') +
      (actionResult && actionResult !== 'ok' ? ` action=${actionResult}` : ''));
    if (fail) for (const o of [...a.offenders.slice(0, 5), ...a.scrollers]) console.log('       ', JSON.stringify(o));
    if (SHOTS && w === 320) {
      mkdirSync(SHOTS, { recursive: true });
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      if (shot?.data) writeFileSync(join(SHOTS, `${name}-320.png`), Buffer.from(shot.data, 'base64'));
    }
  }
}
for (const r of routes) await checkRoute(r);
if (!ONLY || ONLY.startsWith('stress')) {
  console.log(await evaluate(stressSetup));
  for (const r of stressRoutes) await checkRoute(r);
}
// Empty states: no plan, no sessions, no meals, no weigh-ins.
if (!ONLY || ONLY.startsWith('empty')) {
  console.log(await evaluate(`(() => { const k = ${JSON.stringify(ids.key)};
    const s = JSON.parse(localStorage.getItem(k));
    Object.assign(s, { plans: [], activePlanId: null, sessions: [], weightLog: [],
      mealPlan: {}, foodLog: [], overrides: {}, skips: {}, pauses: [], starterMealsSeeded: false });
    s.profile.email = 'demo@workoutplanner.app'; s.profile.displayName = 'Demo member';
    localStorage.setItem(k, JSON.stringify(s)); return 'emptied'; })()`));
  for (const r of [
    ['empty-today', '/today'], ['empty-plans', '/plans'], ['empty-calendar', '/calendar'],
    ['empty-meals', '/meals'], ['empty-progress', '/progress'], ['empty-history', '/progress/history'],
    ['empty-demo', '/demo'],
  ]) await checkRoute(r);
}
if (OUT) writeFileSync(OUT, JSON.stringify(results, null, 2));
console.log(`\n${results.length} route/width checks, ${failures} failures`);
ws.close(); chrome.kill();
rmSync(profile, { recursive: true, force: true });
process.exit(failures ? 1 : 0);
