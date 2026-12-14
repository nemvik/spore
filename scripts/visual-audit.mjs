/** Matched presentation audit, not a campaign run or a hardware performance claim.
 * Run from repo root: node scripts/visual-audit.mjs [output directory].
 * CHROME_PATH may select an installed Chromium. SOFTWARE_GL=1 opts into SwiftShader.
 * Optional: SCENES=cell,reef QUALITY=low REDUCED=1 WIDTH=1024 HEIGHT=640 SAMPLES=30.
 * Captures real UI and render loops at a fixed simulation tick using the existing DEV switch.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'vite';
import { chromium } from 'playwright';
import { clickUiAction } from './ui-actions.mjs';

const env = process.env;
const output = path.resolve(process.argv[2] ?? 'evidence/visual-audit');
const viewport = { width: Number(env.WIDTH || 1280), height: Number(env.HEIGHT || 720) };
const quality = env.QUALITY || 'medium', reducedMotion = env.REDUCED === '1';
const count = Number(env.SAMPLES || 30), warmup = Number(env.WARMUP || 8);
assert(['low', 'medium', 'high'].includes(quality));
assert(Number.isInteger(count) && count > 0 && Number.isInteger(warmup) && warmup >= 0);
const tribe = 'evolution/creature-social-tribe-start.save.json';
const cases = [
  ['menu', 'menu'],
  ['cell', 'game', null, ['new']],
  ['reef', 'game', 'evolution/spines-reef.save.json'],
  ['land', 'game', 'saves/won-current-coast.fixture.json'],
  ['tribe', 'game', tribe],
  ['machines', 'game', 'evolution/earned-civilization-budget.save.json'],
  ['city', 'game', 'geography/sp-009b-economy.save.json'],
  ['planet', 'game', 'saves/stable-sandbox.save.json'],
  ['orbit', 'game', 'space/native-d3b-ally-suspended.save.json'],
  ['battle', 'game', 'space/native-d3a-battle.save.json'],
  ['climate', 'game', 'space/native-c3a2-cold-stable.save.json'],
  ['colony', 'game', 'space/native-d3b-occupied.save.json'],
  ['system', 'game', 'space/native-d5-flight.save.json'],
  ['creature-editor', 'editor', null, ['library', 'library-new']],
  ['vehicle-editor', 'editor', null, ['vehicle-open', 'vehicle-new:tank']],
  ['building-editor', 'buildings', null, ['building-open', 'building:new,house']],
  ['ship-editor', 'ships', null, ['ship-open', 'ship:new']],
  ['culture-editor', 'culture', tribe, ['tribe-culture']],
  ['legacy', 'game', 'saves/legacy-initial.fixture.json'],
];
const subset = env.SCENES?.split(',') ?? cases.map(([name]) => name);
assert(subset.every(name => cases.some(([id]) => id === name)), 'Unknown scene');
await mkdir(output, { recursive: true });

// Bundle once in memory so repeated isolated contexts don't each refetch hundreds
// of source files. Keep only the existing manual-time test entry point enabled.
// The on-disk production build, storage and shipped app stay untouched.
const bundle = await build({
  logLevel: 'error', define: { 'import.meta.env.DEV': 'true' },
  build: { write: false, minify: false },
});
const files = new Map(bundle.output.map(chunk => [chunk.fileName, chunk.code ?? chunk.source]));
const origin = 'http://127.0.0.1';
const contentTypes = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
let browser;
const report = { viewport, quality, reducedMotion, count, warmup, scenes: {}, errors: [] };
const percentile = (values, p) => values[Math.ceil(values.length * p) - 1];
const digest = value => createHash('sha256').update(value).digest('hex');
try {
  browser = await chromium.launch({
    executablePath: env.CHROME_PATH || undefined,
    args: env.SOFTWARE_GL === '1' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
  });
  report.browser = browser.version();
  for (const [name, mode, fixture, actions = []] of cases) {
    if (!subset.includes(name)) continue;
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    await context.addInitScript(settings => {
      localStorage.setItem('lumavora:settings', JSON.stringify(settings));
    }, { quality, reducedMotion, muted: true });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const key = url.pathname.substring(1) || 'index.html';
      if (url.origin !== origin) return route.abort();
      if (key === 'favicon.svg') return route.fulfill({ path: 'public/favicon.svg' });
      if (!files.has(key)) return route.fulfill({ status: 404 });
      return route.fulfill({ body: files.get(key), contentType: contentTypes[key.split('.').pop()] });
    });
    page.on('pageerror', e => report.errors.push([name, String(e)]));
    page.on('console', m => { if (m.type() === 'error') report.errors.push([name, m.text()]); });
    try {
      await page.goto(origin + '/?test=1');
      await page.waitForFunction(() => !!window.render_game_to_text);
      assert(await page.evaluate(() => typeof window.advanceTime === 'function'), 'DEV flag required');
      let fixtureHash;
      if (fixture) {
        const file = path.resolve('tests/fixtures', fixture);
        fixtureHash = digest(await readFile(file));
        await clickUiAction(page, 'saves');
        await page.locator('#import-save').setInputFiles(file);
        await page.waitForFunction(() => ['won', 'game'].includes(JSON.parse(window.render_game_to_text()).mode));
        if (await page.evaluate(() => JSON.parse(window.render_game_to_text()).mode === 'won')) {
          await clickUiAction(page, 'sandbox');
        }
      }
      for (const action of actions) await clickUiAction(page, action);
      const data = await page.evaluate(async ({ count, warmup }) => {
        const raf = () => new Promise(resolve => requestAnimationFrame(resolve));
        for (let i = 0; i < warmup; i++) await raf();
        const gl = document.querySelector('#world').getContext('webgl2');
        const extension = gl.getExtension('WEBGL_debug_renderer_info');
        const gpu = extension && gl.getParameter(extension.UNMASKED_RENDERER_WEBGL);
        const durations = [];
        const start = JSON.parse(window.render_game_to_text());
        const tick = start.tick;
        let prev = await raf();
        for (let i = 0; i < count; i++) {
          const next = await raf();
          durations.push(next - prev); prev = next;
        }
        const { samples, ...metrics } = window.lumavora_metrics();
        const state = JSON.parse(window.render_game_to_text());
        if (tick !== state.tick || start.space?.elapsed !== state.space?.elapsed) throw new Error('Unstable simulation clock');
        return {
          durations, gpu, metrics, mode: state.mode, tick, elapsed: state.space?.elapsed,
          spaceScale: state.space?.location?.scale,
          colony: state.space?.economy?.colonies?.some(c => c.planetId === state.space.location?.planetId),
          camera: state.spaceCamera ?? state.fieldCamera ?? state.camera ?? null,
          jsHeapBytes: performance.memory?.usedJSHeapSize,
          titleHeight: document.querySelector('h1')?.clientHeight,
        };
      }, { count, warmup });
      assert.equal(data.mode, mode);
      assert.equal(data.metrics.quality, quality);
      assert(data.metrics.drawCalls > 0);
      if (name === 'colony') assert(data.colony, 'Must show an actual colony');
      if (name === 'orbit') assert.equal(data.spaceScale, 'orbit');
      const { durations, gpu, ...scene } = data;
      report.gpu = gpu;
      durations.sort((a, b) => a - b);
      const result = {
        fixture, fixtureHash, actions, ...scene,
        p50: percentile(durations, .50), p95: percentile(durations, .95),
        fps: count * 1000 / durations.reduce((a, b) => a + b, 0),
      };
      if (env.NO_SHOTS !== '1') await page.screenshot({path: path.join(output, name + '.png')});
      report.scenes[name] = result;
      console.log(name, result.metrics.stage, result.metrics.drawCalls, result.fps.toFixed(1), 'fps');
    } catch (e) {
      console.error(name, String(e));
      report.errors.push([name, String(e)]);
      await page.screenshot({ path: path.join(output, name + '-failed.png') }).catch(() => {});
    } finally {
      await context.close();
      await writeFile(path.join(output, 'results.json'), JSON.stringify(report, null, 2));
    }
  }
  assert.deepEqual(report.errors, []);
} finally {
  await browser?.close();
}
