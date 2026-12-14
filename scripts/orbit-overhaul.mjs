/** Hosted production build only. Import real old saves through the menu, no game-state edits.
 * Freeze only the screenshot pass, not performance samples. Each pass gets a clean browser context.
 * LUMAVORA_URL=http://127.0.0.1:5328 CHROME=/usr/bin/chromium node scripts/orbit-overhaul.mjs before */
import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const base = process.env.LUMAVORA_URL ?? 'http://127.0.0.1:5328';
const label = process.argv[2] ?? 'after';
const out = process.env.LUMAVORA_OUT ?? 'evidence/orbit';
const scenes = {
  orbit: ['d3b-ally-suspended', 'orbit'], system: ['c1-in-flight', 'system'],
  battle: ['d3c-battle', 'orbit'], colony: ['d3c-quarantine', 'surface'],
  climate: ['c3a1-climate-on', 'surface'], root: ['d5-root', 'surface'],
  transit: ['d5-flight', 'system'],
};
const sha = data => createHash('sha256').update(data).digest('hex');
const browser = await chromium.launch({executablePath:process.env.CHROME, args:['--enable-unsafe-swiftshader']});
const errors = [];
await mkdir(out, {recursive:true});

async function run(scene, quality, reducedMotion, frames) {
  const [fixture, scale] = scenes[scene];
  const file = 'tests/fixtures/space/native-' + fixture + '.save.json';
  const low = quality === 'low';
  const viewport = low ? {width:960,height:540} : {width:1440,height:900};
  const page = await browser.newPage({viewport, deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => {console.error(e);errors.push(String(e))});
  page.on('console', m => {if (m.type() === 'error') {console.error(m.text());errors.push(m.text())}});
  page.on('dialog', d=>d.accept());
  await page.addInitScript(settings => localStorage.setItem('lumavora:settings',JSON.stringify(settings)),
    {quality,reducedMotion,muted:true});
  if (!frames) {
    await page.clock.install({time:new Date('2026-03-01T10:00:00Z')});
    await page.clock.pauseAt(new Date('2026-03-01T10:01:00Z'));
  }
  await page.goto(base);
  await page.locator('button[data-action="saves"]:visible').first().dispatchEvent('click');
  await page.locator('#import-save').setInputFiles(file);
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode === 'game', null, {polling:100});
  if (!frames) {
    await page.clock.runFor(64);
    // Inspect the paid native flight around mid-jump without setting any
    // state, and stay under the simulation's quarter-second catch-up cap.
    if (scene==='transit') {
      for(let n=0;n<10;n++) await page.clock.fastForward(240);
      const leg = await page.evaluate(()=>JSON.parse(window.render_game_to_text()).space.leg);
      assert.ok(leg && leg.elapsed > 2.5 && leg.elapsed < 3.5);
    }
  }
  const read=()=>page.evaluate(()=>{
    const {mode,spaceCamera,space,render,camera} = JSON.parse(window.render_game_to_text());
    return {mode, spaceCamera,seed:space.homePlanetId,location:space.location,elapsed:space.elapsed,render,
      camera:[camera.yaw,camera.pitch,camera.zoom], heap:performance.memory?.usedJSHeapSize,
      ship:space.ship.creation.blueprint.name,cols:space.economy?.colonies.filter(c=>c.planetId===space.location.planetId).length};
  });
  const result = {label,scene,fixture,sha256:sha(await readFile(file)),quality,reducedMotion,viewport,browser:browser.version()};
  const name = out+'/'+label+'-'+scene+'-'+quality+(frames?'-perf':'');
  if (frames) {
    const times = await page.evaluate(async n => {
      const t=[]; for (let i=0;i<n+11;i++) t.push(await new Promise(resolve=>requestAnimationFrame(resolve)));
      return t.slice(11).map((v,i)=>v-t[i+10]);
    },frames);
    times.sort((a,b)=>a-b);
    result.performance={frames, fps:frames*1000/times.reduce((a,b)=>a+b),p50:times[Math.ceil(frames*.5)-1],p95:times[Math.ceil(frames*.95)-1]};
  } else {
    await page.screenshot({path:name+'.png'});
  }
  Object.assign(result,await read(),{errors});
  assert.equal(result.location.scale,scale);
  assert.ok(result.spaceCamera?.ship);
  assert.ok(result.render.drawCalls > 0);
  assert.deepEqual(errors,[]);
  if (!frames && label==='after') {
    const before = JSON.parse(await readFile(name.replace('/after-','/before-')+'.json','utf8'));
    // Camera inputs and ship coordinates are invariant; the new horizon
    // deliberately places the globe beyond the volume navigable by the ship.
    const {globe: currentGlobe,...currentView} = result.spaceCamera;
    const {globe: previousGlobe,...previousView} = before.spaceCamera;
    assert.deepEqual(currentView,previousView);
    assert.ok(currentGlobe?.every(Number.isFinite) && previousGlobe?.every(Number.isFinite));
    for (const key of ['sha256','camera','location','elapsed']) assert.deepEqual(result[key],before[key],key);
  }
  await writeFile(name+'.json',JSON.stringify(result,null,2));
  console.log(name, result.elapsed,result.render.drawCalls, result.performance??'ok');
  await page.close();
}
try {
  for (const scene of (process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(scenes).filter(scene=>scene!=='transit'))) {
    for (const q of scene==='orbit' ? ['medium','low','high'] : ['medium']) {
      if (!process.env.PERF_ONLY) await run(scene,q,q==='low',0);
      if (process.env.FRAMES && ["orbit", "system"].includes(scene) && q !== 'high') await run(scene,q,q==='low',Number(process.env.FRAMES));
    }
  }
} finally { await browser.close(); }
