#!/usr/bin/env node
/**
 * Render the original 3D "Muscles worked" images for every exercise.
 *
 * The mannequin in muscle-3d-shader.glsl is our own procedural signed-
 * distance 3D model (smooth-union body + anatomical muscle volumes),
 * ray-marched in WebGL2 with a perspective camera, studio lighting,
 * ambient occlusion, a soft shadow and a ground plane. No photograph,
 * stock asset, anatomy chart or third-party model is involved.
 *
 * Highlights come exactly from src/data/exercises.ts: primaryMuscles red,
 * secondaryMuscles green, everything else neutral grey. Identical muscle
 * combinations are rendered once and copied, so files stay deterministic.
 *
 * Usage: node scripts/render-muscle-3d.mjs   (needs a Chromium; $CHROMIUM
 * or a Playwright browser cache, like scripts/check-responsive.mjs)
 * Writes public/muscles-3d/<slug>-front.webp / -back.webp and
 * src/data/muscle3dManifest.json.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WIDTH = 440;
const HEIGHT = 600;

// Shader ids: 0 is the base body, 1..19 the muscle volumes.
export const MUSCLE_IDS = {
  Chest: 1, Lats: 2, 'Upper back': 3, 'Mid back': 4, 'Lower back': 5,
  'Front delts': 6, 'Side delts': 7, 'Rear delts': 8, Biceps: 9,
  Triceps: 10, Forearms: 11, Quads: 12, Hamstrings: 13, Glutes: 14,
  Calves: 15, Abs: 16, Core: 17, 'Hip abductors': 18, 'Hip adductors': 19,
};

function parseExercises() {
  const src = readFileSync(join(ROOT, 'src/data/exercises.ts'), 'utf8');
  const list = (s) => [...s.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const out = [...src.matchAll(
    /slug: '([^']+)'[\s\S]*?primaryMuscles: \[([^\]]*)\],\s+secondaryMuscles: \[([^\]]*)\]/g,
  )].map((m) => ({ slug: m[1], primary: list(m[2]), secondary: list(m[3]) }));
  if (out.length === 0) throw new Error('No exercises parsed');
  for (const e of out) {
    for (const m of [...e.primary, ...e.secondary]) {
      if (!(m in MUSCLE_IDS)) throw new Error(`${e.slug}: muscle "${m}" has no 3D volume`);
    }
  }
  return out;
}

function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const cache = join(homedir(), '.cache', 'ms-playwright');
  if (existsSync(cache)) {
    for (const d of readdirSync(cache).sort().reverse()) {
      for (const rel of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux64/chrome', 'chrome-linux/chrome']) {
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

const shader = readFileSync(join(ROOT, 'scripts/muscle-3d-shader.glsl'), 'utf8');
const html = `<!doctype html><meta charset=utf-8><body style="margin:0">
<canvas id="c" width="${WIDTH}" height="${HEIGHT}"></canvas><script>
const gl = c.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
function sh(t, s) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
  if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, ${JSON.stringify(shader)}));
gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
gl.useProgram(pr); gl.viewport(0, 0, c.width, c.height);
gl.uniform2f(gl.getUniformLocation(pr, 'uRes'), c.width, c.height);
window.renderMuscles = (view, prim, sec) => {
  gl.uniform1f(gl.getUniformLocation(pr, 'uView'), view);
  const cols = [];
  for (let i = 0; i < 20; i++) {
    let v = i === 0 ? [0.54, 0.58, 0.63] : [0.62, 0.66, 0.71];
    if (sec.includes(i)) v = [0.07, 0.50, 0.25];
    if (prim.includes(i)) v = [0.72, 0.13, 0.10];
    cols.push(...v);
  }
  gl.uniform3fv(gl.getUniformLocation(pr, 'uColors'), cols);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  return c.toDataURL('image/webp', 0.88);
};
</script>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pagePath = join(ROOT, '.muscle-render.html');
writeFileSync(pagePath, html);
const profile = join(ROOT, '.muscle-render-profile');
const port = 9500 + (process.pid % 300);
const chrome = spawn(findChromium(), [
  '--headless', '--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  `--window-size=${WIDTH},${HEIGHT}`, `file://${pagePath}`,
], { stdio: 'ignore' });

let ws; let msgId = 0; const pending = new Map();
for (let i = 0; i < 80 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = list.find((t) => t.type === 'page');
    if (page) {
      ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
      };
    }
  } catch { /* not up yet */ }
  if (!ws) await sleep(250);
}
if (!ws) throw new Error('Chromium DevTools port never came up');
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++msgId;
  pending.set(id, (m) => resolve(m.result ?? m.error));
  ws.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r?.result?.value;
}
for (let i = 0; i < 60; i++) {
  if (await evaluate('typeof window.renderMuscles === "function"')) break;
  await sleep(250);
}

const exercises = parseExercises();
const outDir = join(ROOT, 'public/muscles-3d');
mkdirSync(outDir, { recursive: true });
const cache = new Map();
const manifest = [];
let renders = 0;
for (const ex of exercises) {
  const entry = { slug: ex.slug, primary: ex.primary, secondary: ex.secondary };
  for (const [viewName, view] of [['front', 0], ['back', 1]]) {
    const key = `${view}|${ex.primary.join(',')}|${ex.secondary.join(',')}`;
    if (!cache.has(key)) {
      const prim = ex.primary.map((m) => MUSCLE_IDS[m]);
      const sec = ex.secondary.map((m) => MUSCLE_IDS[m]);
      const url = await evaluate(`window.renderMuscles(${view}, ${JSON.stringify(prim)}, ${JSON.stringify(sec)})`);
      if (!String(url).startsWith('data:image/webp;base64,')) throw new Error(`Render failed for ${ex.slug} ${viewName}`);
      cache.set(key, Buffer.from(url.split(',')[1], 'base64'));
      renders++;
      if (renders % 20 === 0) console.log(`${renders} unique renders…`);
    }
    const buf = cache.get(key);
    const file = `${ex.slug}-${viewName}.webp`;
    writeFileSync(join(outDir, file), buf);
    entry[viewName] = {
      path: `/muscles-3d/${file}`,
      width: WIDTH,
      height: HEIGHT,
      bytes: buf.length,
      sha256: createHash('sha256').update(buf).digest('hex'),
    };
  }
  manifest.push(entry);
}
writeFileSync(join(ROOT, 'src/data/muscle3dManifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
ws.close(); chrome.kill();
rmSync(pagePath, { force: true });
rmSync(profile, { recursive: true, force: true });
const total = manifest.reduce((n, e) => n + e.front.bytes + e.back.bytes, 0);
console.log(`${exercises.length} exercises, ${renders} unique renders, ${manifest.length * 2} files, ${(total / 1048576).toFixed(2)} MiB total`);
