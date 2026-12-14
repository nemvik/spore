/** Visual fixture harness: DEV/test only, saved state and UI actions, no live setters.
 * RAF timings reflect renderer throughput with simulation stopped, NOT play FPS. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';


import { createServer } from 'vite';
const server = await createServer({ server: { host: '127.0.0.1', port: 5277, watch: null, hmr: false }, logLevel: 'error' });
await server.listen();
const url = new URL(server.resolvedUrls.local[0]);
url.searchParams.set('test', '1');
const output = process.env.SOCIETY_OUTPUT ?? 'evidence/society';
const samples = Math.max(3,Number(process.env.SOCIETY_SAMPLES ?? 30));
const fixtures = {
  tribe: ['evolution/creature-social-tribe-start.save.json', 'tribe-all'],
  fleet: ['vehicles/library-campaign.save.json', 'machine-select:14'],
  city: ['geography/sp-009c-buildings.save.json', 'city-camera'],
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--enable-unsafe-swiftshader'] });
await mkdir(output, { recursive: true });
try {
  for (const [phase, [fixture, ...actions]] of Object.entries(fixtures)) {
    if (process.env.PHASE && !process.env.PHASE.includes(phase)) continue;
    const quality = process.env.SOCIETY_QUALITY ?? 'medium', reducedMotion = quality === 'low';
    const viewport = reducedMotion ? { width: 1024, height: 640 } : { width: 1280, height: 800 };
    const page = await browser.newPage({ viewport }), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(settings => localStorage.setItem('lumavora:settings',JSON.stringify(settings)), { quality, reducedMotion, muted: true });
    const path = 'tests/fixtures/' + fixture;
    const inputSHA = createHash('sha256').update(await readFile(path)).digest('hex');
    console.log(phase, quality);
    page.setDefaultTimeout(120000); await page.goto(url.href);
    const act = name => page.locator(`[data-action="${name}"]`).first().evaluate(button => button.click());
    await act('saves');
    await page.locator('#import-save').setInputFiles(path);
    await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).mode === 'game');
    for (const action of actions) await act(action);
    console.log('Actions done');
    // Allow command camera to converge without advancing the simulation.
    const metrics = await page.evaluate(async ({ count, phase }) => {
      const raf = () => new Promise(resolve => requestAnimationFrame(resolve));
      const state = () => JSON.parse(window.render_game_to_text());
      const initial = state();
      const signature = () => JSON.stringify(state().commandTargets ?? [], (_,v) => typeof v === 'number' ? Math.round(v*10) : v);
      let last = signature(), stable = 0;
      for (let i=0; i<28 && stable<2; i++) {
        await raf();
        const current = signature();
        stable = current === last ? stable+1 : 0;
        last = current;
      }
      const deltas = [];
      let prev = await raf();
      for (let i=0; i<count; i++) {
        const t = await raf(); deltas.push(t-prev); prev=t;
      }
      deltas.sort((a,b)=>a-b);
      const { samples, ...info } = window.lumavora_metrics();
      const gl = document.querySelector('#world').getContext('webgl2');
      const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      const final = state();
      if (initial.tick !== final.tick || final.mode !== 'game') throw Error('simulation advanced unexpectedly');
      return { ...info, selection:final.commandSelection, fieldCamera:final.fieldCamera, time:final.world.time,
        targets:final.commandTargets?.filter(t=>phase==='tribe'?t.target.kind==='member':t.target.kind==='machine'),
        rendererInfo:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
        heapBytes:performance.memory?.usedJSHeapSize, count, medianMs:deltas[Math.ceil(count*.5)-1],
        p95Ms:deltas[Math.ceil(count*.95)-1], fps:1000*count/deltas.reduce((a,b)=>a+b,0) };
    }, { count:samples, phase });
    console.log(JSON.stringify({metrics,errors}));
    assert.equal(metrics.quality,quality);
    if (phase === 'city') assert.ok(metrics.fieldCamera?.cityView); else assert.equal(metrics.selection[0].id, phase==='tribe'?2:14);
    await page.screenshot({path:output+'/'+phase+'-'+quality+'.png'});
    await writeFile(output+'/'+phase+'-'+quality+'.json',JSON.stringify({fixture,inputSHA,actions,quality,reducedMotion,viewport,metrics,errors},null,2));
    await page.close();
    assert.deepEqual(errors,[]);
  }
} finally { await browser.close(); await server.close(); }
