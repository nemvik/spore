/** Prepared regression scenes; all play after import uses native inputs and normal RAF. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { clickUiAction, revealDetailsFor } from './ui-actions.mjs';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const out = path.resolve(process.env.LUMAVORA_EVIDENCE ?? 'evidence/playtest-20261004');
const base = process.env.LUMAVORA_URL ?? 'http://127.0.0.1:5234';
await mkdir(out, { recursive: true });
const ssr = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
try {
  const { creatureStageFixture } = await ssr.ssrLoadModule('/tests/fixtures/creature-stage.ts');
  const { makeCheckpoint } = await ssr.ssrLoadModule('/src/game/simulation.ts');
  const { serializeGame, parseGame } = await ssr.ssrLoadModule('/src/game/persistence.ts');
  const { spawnCreature } = await ssr.ssrLoadModule('/src/game/world.ts');
  const { groundHeight } = await ssr.ssrLoadModule('/src/game/random.ts');
  const { speciesGroundClearance, organismGroundClearance } = await ssr.ssrLoadModule('/src/game/anatomy.ts');
  const { worldSpecies } = await ssr.ssrLoadModule('/src/game/npc-genome.ts');
  for (const kind of ['social', 'hostile']) {
    const s = creatureStageFixture();
    const nest = s.creatureStage.nests[0], x = -14, z = 0;
    s.world.obstacles = s.world.obstacles.filter(o => Math.hypot(o.pos.x - x, o.pos.z - z) > o.radius + 22);
    nest.pos = { x, y: groundHeight(x, z, 2), z }; nest.discovered = true;
    s.player.pos = { x, y: groundHeight(x, z - 5, 2) + organismGroundClearance(s.player.genome), z: z - 5 };
    s.player.heading = 0;
    const residents = s.world.creatures.filter(c => nest.residents.includes(c.id));
    residents.forEach((c, i) => { c.pos = { x: x + (kind === 'social' ? i * 3 : 0), z, y: groundHeight(x, z, 2) + speciesGroundClearance(worldSpecies(s.world, c.species)) }; c.cooldown = 0; });
    if (kind === 'hostile') {
      nest.relationship = -80;
      for (let i = 0; i < 3; i++) {
        const c = spawnCreature(s.world, 'crest', 0); c.pos = { ...residents[0].pos }; c.hunger = 85; c.cooldown = 0;
        s.world.creatures.push(c);
      }
    }
    makeCheckpoint(s); const serialized = serializeGame(s); parseGame(serialized);
    await writeFile(path.join(out, `${kind}.fixture.json`), serialized);
  }
} finally { await ssr.close(); }

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: process.platform === 'darwin' ? ['--use-gl=angle', '--use-angle=metal'] : [] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
const page = await context.newPage(), errors = [], checks = [];
page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => {
  const events = []; window.__musicEvidence = events;
  const create = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function (...args) {
    const node = create.apply(this, args), record = { frequency: 0, start: null, stop: null, ended: false, disconnected: false };
    events.push(record); window.__observedAudioContext = this;
    const frequency = node.frequency.setValueAtTime.bind(node.frequency);
    node.frequency.setValueAtTime = (hz, at) => { record.frequency = hz; return frequency(hz, at); };
    const start = node.start.bind(node), stop = node.stop.bind(node), disconnect = node.disconnect.bind(node);
    node.start = at => { record.start = at ?? this.currentTime; start(at); };
    node.stop = at => { record.stop = at ?? this.currentTime; stop(at); };
    node.disconnect = (...args) => { record.disconnected = true; return disconnect(...args); };
    node.addEventListener('ended', () => record.ended = true);
    return node;
  };
});
const read = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
const action = name => clickUiAction(page, name);
async function importScene(kind) {
  await page.goto(base); await action('saves'); await page.locator('#import-save').setInputFiles(path.join(out, `${kind}.fixture.json`));
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).mode === 'game');
}
async function slider(name, value) {
  const input = page.locator(`[data-setting="${name}"]`); await input.focus(); await input.press('Home');
  for (let i = 0; i < Math.round(value / .05); i++) await input.press('ArrowRight');
  assert.equal(Number(await input.inputValue()), value);
}
async function release() { for (const key of ['w', 'a', 's', 'd', 'Shift']) await page.keyboard.up(key); }
async function approach(id, stop = 4) {
  for (let i = 0; i < 60; i++) {
    const s = await read(), c = s.world.creatures.find(c => c.id === id); assert.ok(c);
    const dx = c.pos.x - s.player.pos.x, dz = c.pos.z - s.player.pos.z;
    if (Math.hypot(dx, dz) < stop) { await release(); return; }
    await release();
    if (Math.abs(dx) > Math.abs(dz) * .3) await page.keyboard.down(dx > 0 ? 'd' : 'a');
    if (Math.abs(dz) > Math.abs(dx) * .3) await page.keyboard.down(dz > 0 ? 's' : 'w');
    await page.waitForTimeout(120);
  }
  await release(); throw new Error('Failed native approach');
}
try {
  await importScene('social'); assert.equal(await page.evaluate(() => typeof window.advanceTime), 'undefined');
  let s = await read(), id = s.creatureStage.nests[0].residents[0];
  await action('species-focus:bell'); await approach(id, 3.5); await action('communicate');
  await page.waitForFunction(() => !!JSON.parse(window.render_game_to_text()).creatureStage.encounter);
  for (let round = 0; round < 10; round++) {
    s = await read(); if (!s.creatureStage.encounter) break;
    await page.waitForFunction(() => { const s = JSON.parse(window.render_game_to_text()); return s.creatureStage.recharge === 0 && s.player.cooldown === 0; });
    s = await read(); const e = s.creatureStage.encounter; if (!e) break;
    await page.keyboard.press(String(['sing', 'dance', 'charm', 'pose'].indexOf(e.requested) + 1)); await page.waitForTimeout(100);
  }
  s = await read(); assert.equal(s.creatureStage.nests[0].relationship, 80);
  await approach(id, 4); assert.equal(await page.locator('[data-action="species-recruit"]').isEnabled(), true);
  await page.screenshot({ path: path.join(out, 'friend-recruit.png') });
  await action('species-recruit'); await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).creatureStage.pack.length === 1);
  await page.waitForFunction(() => document.querySelector('[data-action="species-recruit"]')?.disabled);
  assert.equal(await page.locator('[data-action="species-recruit"]').isDisabled(), true);
  assert.match(await page.locator('.species-target').innerText(), /Člen tvé smečky/);
  await page.keyboard.down('s'); await page.waitForTimeout(1800); await page.keyboard.up('s');
  s = await read(); assert.ok(Math.hypot(s.world.creatures.find(c => c.id === id).pos.x - s.player.pos.x, s.world.creatures.find(c => c.id === id).pos.z - s.player.pos.z) < 9);
  checks.push('Native social responses earn friendship; eligible recruitment button recruits real follower and then explains membership');
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 640 });
    for (const button of await page.locator('.species-controls button').all()) {
      const b = await button.boundingBox(); assert.ok(b && b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= 640);
    }
    const panel = page.locator('.objective'); assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await revealDetailsFor(page.locator('.species-pack'));
    await page.locator('.species-pack').scrollIntoViewIfNeeded();
    if (width === 1024) await page.screenshot({ path: path.join(out, 'pack-1024.png') });
  }
  checks.push('Optional pack dossier opens through its summary; recruitment and action controls fit 1024×640 and 1280×640');
  await page.setViewportSize({ width: 1280, height: 800 });
  const beforeAudio = await page.evaluate(() => window.__musicEvidence.length);
  await page.waitForTimeout(6500);
  const notes = await page.evaluate(start => window.__musicEvidence.slice(start), beforeAudio);
  assert.ok(notes.length >= 10); assert.ok(new Set(notes.map(n => Math.round(n.frequency))).size >= 6);
  assert.ok(notes.every(n => n.stop !== null && n.stop > n.start && n.stop - n.start < 4));
  assert.ok(notes.some(n => n.ended && n.disconnected));
  await action('pause'); await page.waitForFunction(() => window.__observedAudioContext.state === 'suspended');
  const clock = await page.evaluate(() => window.__observedAudioContext.currentTime); await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => window.__observedAudioContext.currentTime), clock);
  await slider('ambience', 0); await slider('effects', 0); await action('close');
  const silentCount = await page.evaluate(() => window.__musicEvidence.length); await page.waitForTimeout(1000);
  assert.equal(await page.evaluate(() => window.__musicEvidence.length), silentCount);
  await action('pause'); await slider('ambience', .55); await slider('effects', .65); await action('close');
  await page.waitForTimeout(700); assert.ok(await page.evaluate(() => window.__musicEvidence.length) > silentCount);
  checks.push('Production music schedules multiple finite pitches, releases notes, freezes on pause, silences and resumes through public volume controls');

  await importScene('hostile'); await action('species-focus:bell');
  s = await read(); const originalHealth = s.player.health, clusterIds = [...s.creatureStage.nests[0].residents, ...s.world.creatures.slice(-3).map(c => c.id)];
  let maxAttackers = 0, warningCaptured = false;
  for (let i = 0; i < 28; i++) {
    s = await read(); assert.equal(s.mode, 'game');
    const guards = s.creatureStage.guards.filter(g => g.target === -1), hunters = s.creatureThreats.filter(h => ['windup', 'lunge'].includes(h.phase) && h.target === -1);
    maxAttackers = Math.max(maxAttackers, guards.length + hunters.length);
    if (!warningCaptured && guards.length) { await page.screenshot({ path: path.join(out, 'hostile-warning.png') }); warningCaptured = true; }
    await page.waitForTimeout(120);
  }
  assert.ok(warningCaptured); assert.ok(maxAttackers <= 1); assert.ok(s.player.health > originalHealth * .55);
  const bodies = s.world.creatures.filter(c => clusterIds.includes(c.id));
  const distances = bodies.flatMap((c, i) => bodies.slice(i + 1).map(other => Math.hypot(c.pos.x - other.pos.x, c.pos.z - other.pos.z)));
  assert.ok(Math.min(...distances) > 1, `coincident cluster disperses: ${Math.min(...distances)}`);
  await page.keyboard.down('Shift'); await page.keyboard.down('s'); await page.waitForTimeout(4500); await release();
  s = await read(); assert.equal(s.mode, 'game'); const escapedHealth = s.player.health;
  await page.waitForTimeout(1700); s = await read(); assert.ok(s.player.health >= escapedHealth - .5);
  assert.equal(s.creatureStage.guards.filter(g => g.target === -1).length, 0);
  await page.screenshot({ path: path.join(out, 'escaped.png') });
  checks.push('Five overlapping enemies separate, at most one attacks player, player survives and escapes with native sprint');

  await importScene('social'); await action('species-focus:bell');
  s = await read(); id = s.creatureStage.nests[0].residents[0]; await approach(id, 3.2);
  await page.keyboard.press('b'); await page.keyboard.press('3'); await page.waitForTimeout(90);
  s = await read(); assert.equal(s.creatureStage.cue?.action, 'strike');
  await page.screenshot({ path: path.join(out, 'strike-impact.png') });
  await page.keyboard.down('Shift'); await page.keyboard.down('s'); await page.waitForTimeout(1200); await release();
  await page.waitForFunction(() => { const s = JSON.parse(window.render_game_to_text()); return s.creatureStage.recharge === 0 && s.player.cooldown === 0; });
  await approach(id, 8); await page.keyboard.press('4'); await page.waitForTimeout(150);
  s = await read(); assert.equal(s.creatureStage.cue?.action, 'spit');
  await page.screenshot({ path: path.join(out, 'spit-projectile.png') });
  await action('pause'); await action('saves'); const downloading = page.waitForEvent('download'); await action('export');
  const exported = path.join(out, 'combat-export.save.json'); await (await downloading).saveAs(exported);
  const saved = JSON.parse(await readFile(exported, 'utf8')).state;
  await page.locator('#import-save').setInputFiles(exported); await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).mode === 'game');
  assert.equal((await read()).creatureStage.nests[0].relationship, saved.creatureStage.nests[0].relationship);
  checks.push('Native strike and spit have separate action cues; active combat export/import preserves relationships');
  assert.deepEqual(errors, []);
  await writeFile(path.join(out, 'result.json'), JSON.stringify({ checks, errors, maxAttackers, originalHealth, escapedHealth, minClusterDistance: Math.min(...distances), sampledNotes: notes.length, pitches: [...new Set(notes.map(n => Math.round(n.frequency)))], provenance: 'Prepared regression saves imported through public UI, real RAF/keys/clicks, passive audio observations. No injected live state or clock. Not human playtest or listening.' }, null, 2));
  console.log(JSON.stringify({ checks, errors }));
} catch (error) {
  await page.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
  await writeFile(path.join(out, 'failure.json'), JSON.stringify({ error: String(error), checks, errors, state: await read().catch(() => null) }, null, 2)); throw error;
} finally { await release().catch(() => {}); await context.close(); await browser.close(); }
