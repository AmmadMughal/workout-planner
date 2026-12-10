#!/usr/bin/env node
/**
 * Render real animated GIFs from the live 3D exercise viewer.
 *
 * How it works: builds the app, serves it with `next start`, then opens each
 * PPL exercise page in headless Chromium with `?frame=<phase>` (the viewer
 * renders one frozen rep phase per URL) and screenshots the WebGL canvas
 * 12 times per exercise. Frames are encoded to a looping GIF with gifenc.
 *
 * Requirements (checked at runtime, with clear errors):
 *   - playwright + a Chromium build (`npx playwright install chromium`)
 *   - pngjs + gifenc (npm packages)
 *   - WebGL in headless Chromium (SwiftShader software rendering)
 *
 * The `gl` npm package (native headless-GL) was tried first on 10 Dec 2026
 * and failed to build in this environment (node-gyp error, no X11/OSMesa),
 * and no system Chromium exists — so this script is the only working route
 * to real GIFs here.
 *
 * Usage:
 *   node scripts/render-gifs.mjs [--check] [--slugs a,b,c] [--frames 12]
 *   --check   only verify Chromium + WebGL work, then exit
 *   --slugs   comma-separated exercise slugs (default: all 41 PPL exercises)
 *
 * On success the script writes public/gifs/<slug>.gif and updates
 * RENDERED_GIF_SLUGS in src/lib/exerciseDetail.ts so the detail pages
 * show the GIF as the hero visual.
 */
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3110 + Math.floor(Math.random() * 80);
const BASE = `http://localhost:${PORT}`;
const FRAMES = Number(process.env.GIF_FRAMES ?? 12);
const GIF_DIR = path.join(ROOT, 'public', 'gifs');

const requireFrom = (id) => {
  const candidates = [
    path.join(ROOT, 'node_modules', id),
    path.join('/tmp/gifrender/node_modules', id),
  ];
  for (const c of candidates) {
    try {
      return createRequire(c + '/package.json')(id);
    } catch {
      // try next candidate
    }
  }
  return null;
};

function pplSlugs() {
  const src = readFileSync(path.join(ROOT, 'src/data/templates.ts'), 'utf8');
  const start = src.indexOf("id: 'ppl-6d'");
  if (start === -1) throw new Error('ppl-6d template not found in src/data/templates.ts');
  const nextId = src.indexOf("id: '", start + 10);
  const block = nextId === -1 ? src.slice(start) : src.slice(start, nextId);
  const slugs = [...new Set([...block.matchAll(/ex\('([^']+)'/g)].map((m) => m[1]))];
  if (slugs.length === 0) throw new Error('no exercise slugs found in ppl-6d template');
  return slugs;
}

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  for (;;) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    if (Date.now() - start > timeoutMs) throw new Error(`server did not start at ${url}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
}

async function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes('--check');
  const slugsArg = args.find((a) => a.startsWith('--slugs='));
  const slugs = slugsArg ? slugsArg.slice('--slugs='.length).split(',').filter(Boolean) : pplSlugs();

  const playwright = requireFrom('playwright');
  if (!playwright) {
    console.error('MISSING: playwright is not installed. Run: npm install playwright && npx playwright install chromium');
    process.exit(1);
  }
  const pngjs = requireFrom('pngjs');
  const gifenc = requireFrom('gifenc');
  if (!pngjs || !gifenc) {
    console.error('MISSING: pngjs and gifenc are required. Run: npm install pngjs gifenc');
    process.exit(1);
  }
  const { PNG } = pngjs;
  const { GIFEncoder, quantize, applyPalette } = gifenc;

  const browser = await playwright.chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--no-sandbox'],
  });
  try {
    // WebGL capability check.
    const probe = await browser.newPage();
    const webgl = await probe.evaluate(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      return gl ? gl.getParameter(gl.VERSION) : null;
    });
    await probe.close();
    console.log('WebGL:', webgl ?? 'NOT AVAILABLE');
    if (!webgl) {
      console.error('BLOCKED: headless Chromium has no WebGL context (SwiftShader unavailable). Real GIFs cannot be rendered here.');
      process.exit(2);
    }
    if (checkOnly) {
      console.log('OK: Chromium + WebGL work — GIF rendering is possible.');
      return;
    }

    // Build + serve the app.
    console.log('Building the app…');
    execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
    const server = spawn('npx', ['next', 'start', '-p', String(PORT)], {
    cwd: ROOT,
    stdio: 'ignore',
    // Detached process group so killing the group also kills the
    // next-server child (killing the npx wrapper alone leaves it listening).
    detached: true,
  });
  const killServer = () => {
    try { process.kill(-server.pid, 'SIGTERM'); } catch {}
    try { server.kill('SIGTERM'); } catch {}
  };
    try {
      await waitForServer(`${BASE}/`);
      console.log(`Serving at ${BASE}`);
      mkdirSync(GIF_DIR, { recursive: true });

      const rendered = [];
      for (const slug of slugs) {
        const page = await browser.newPage({ viewport: { width: 480, height: 700 } });
        const gif = GIFEncoder();
        for (let i = 0; i < FRAMES; i++) {
          const phase = i / FRAMES;
          // One retry: cold production servers can be slow on the first hit.
          let shot;
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              await page.goto(`${BASE}/exercises/${slug}?frame=${phase.toFixed(3)}`, { waitUntil: 'networkidle', timeout: 30000 });
              await page.waitForSelector('canvas', { timeout: 30000 });
              // Hide the app shell inline after every navigation (injected
              // <style> tags are stripped by the framework on load). The
              // fixed mobile bottom nav would otherwise paint over the
              // bottom of the canvas bounding box in the screenshot.
              await page.evaluate(() => {
                document.querySelectorAll('header, nav, footer, aside').forEach((el) => {
                  el.style.display = 'none';
                });
              });
              // Wait until the ?frame= effect has run: the viewer unmounts
              // its Pause/Play controls and label in frozen mode. Shooting
              // before that bakes the controls into the GIF.
              await page.waitForFunction(
                () => !document.querySelector('button[aria-label="Pause 3D demo"], button[aria-label="Play 3D demo"]'),
                { timeout: 15000 },
              );
              await page.waitForTimeout(400);
              shot = await page.locator('canvas').first().screenshot({ type: 'png' });
              break;
            } catch (err) {
              if (attempt === 1) throw err;
              console.log(`retry frame ${i} of ${slug} (${String(err && err.message ? err.message : err).slice(0, 80)})`);
            }
          }
          const png = PNG.sync.read(shot);
          const palette = quantize(png.data, 256);
          const index = applyPalette(png.data, palette);
          gif.writeFrame(index, png.width, png.height, { palette, delay: 100 });
        }
        await page.close();
        gif.finish();
        const bytes = gif.bytes();
        writeFileSync(path.join(GIF_DIR, `${slug}.gif`), bytes);
        rendered.push(slug);
        console.log(`GIF ${slug}.gif — ${(bytes.length / 1024).toFixed(0)} KB`);
      }
      console.log(`Rendered ${rendered.length} GIFs.`);

      // Wire the detail pages to the new GIFs.
      const detailPath = path.join(ROOT, 'src/lib/exerciseDetail.ts');
      const detailSrc = readFileSync(detailPath, 'utf8');
      const list = JSON.stringify(rendered);
      const next = detailSrc.replace(
        /export const RENDERED_GIF_SLUGS: string\[\] = \[[^\]]*\];/,
        `export const RENDERED_GIF_SLUGS: string[] = ${list};`,
      );
      if (next === detailSrc) throw new Error('could not update RENDERED_GIF_SLUGS in src/lib/exerciseDetail.ts');
      writeFileSync(detailPath, next);
      console.log('Updated RENDERED_GIF_SLUGS in src/lib/exerciseDetail.ts');
    } finally {
      killServer();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('render-gifs failed:', err.message);
  process.exit(1);
});
