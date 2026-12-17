/**
 * node scripts/playable-audit.mjs [output directory]  (CHROME_PATH, SOFTWARE_GL=1 optional)
 * Fresh lineage through a real earned gate. Real keys, clicks, wheel and drag;
 * fixed 60 Hz simulation using DEV's existing clock, not a human speedrun or FPS test.
 * No save injection, fixture imports, production hooks or browser profile reuse.
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { clickUiAction } from './ui-actions.mjs';

const out = path.resolve(process.argv[2] ?? 'evidence/playable-audit');
const viewport = { width: 1280, height: 720 };
const report = { seed: 481516, viewport, clock: 'DEV 60Hz', milestones: [], errors: [] };
await mkdir(out, { recursive: true });
const server = await createServer({
  logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
});
let browser, page;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: process.env.SOFTWARE_GL === '1' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
  });
  report.browser = browser.version();
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => report.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') report.errors.push(m.text()); });
  const action = name => clickUiAction(page, name);
  const read = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  async function hold(ms, ...keys) {
    for (const key of keys) await page.keyboard.down(key);
    try { await page.evaluate(ms => window.advanceTime(ms), ms); }
    finally { for (const key of keys.reverse()) await page.keyboard.up(key); }
  }
  async function milestone(name, capture = true) {
    const s = await read();
    assert.equal(s.mode, 'game', name);
    assert.ok(s.player.health > 0 && !s.deathReason, name);
    const hud = await page.locator('#objective-next').evaluate(el => {
      const r = el.getBoundingClientRect();
      const arrow = el.querySelector('.quest-bearing');
      const matrix = arrow && new DOMMatrix(getComputedStyle(arrow).transform);
      return {
        goal: el.innerText.trim(),
        bearing: matrix && Math.atan2(matrix.b, matrix.a),
        growth: el.querySelector('[role="meter"]')?.getAttribute('aria-valuenow'),
        interaction: document.querySelector('#interaction')?.innerText.trim(),
        inside: r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 &&
          r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
        centre: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.id,
      };
    });
    report.milestones.push({
      name, tick: s.tick, stage: s.stage, generation: s.player.generation, meals: s.player.meals,
      nutrition: s.cellGrowth.nutrition, dna: s.player.dna, position: s.player.pos, camera: s.camera, hud,
    });
    console.log(name, 'tick', s.tick, 'stage', s.stage, 'meals', s.player.meals);
    assert.ok(hud.inside && hud.goal.length > 0, name + ': objective must remain readable');
    assert.equal(hud.centre, 'world', name + ': HUD blocks direct control at screen centre');
    if (s.stage === 0) assert.equal(hud.growth, String(s.cellGrowth.nutrition), name + ': progress meter');
    if (capture && process.env.NO_SHOTS !== '1') await page.screenshot({ path: path.join(out, name + '.png') });
    return s;
  }

  await page.goto(server.resolvedUrls.local[0] + '?test=1');
  await page.locator('#seed').fill(String(report.seed));
  await action('new');
  // This route verifies the full HUD's growth meter, compass and interaction strip.
  await action('cell-guide');
  const birth = await milestone('01-birth');
  report.quality = await page.evaluate(() => window.lumavora_metrics().quality);
  assert.equal(birth.seed, report.seed);
  assert.equal(birth.stage, 0);
  assert.equal(birth.player.meals, 0);
  const food = birth.feedTarget;
  assert.equal(food.kind, 'food');
  const amount = s => s.world.resources.find(r => r.id === food.id)?.amount ?? 0;
  // Lock the default composition: at this viewport the visible pink bloom is
  // directly ahead. One click must approach it and take exactly one bite.
  await hold(0);
  assert.equal(birth.camera.projection, 'OrthographicCamera');
  await page.mouse.click(640, 156);
  const selected = (await read()).feedSelection;
  assert.equal(selected?.kind, 'food', 'Opening bloom must be clickable');
  assert.equal(selected.id, food.id);
  await hold(3200);
  const clicked = await milestone('01-click', false);
  assert.ok(clicked.player.pos.z < birth.player.pos.z - 1);
  assert.equal(clicked.player.meals, 1);
  assert.ok(amount(clicked) < amount(birth));

  // Independent keyboard route from a fresh lineage, no inherited click.
  await page.reload();
  await action('new');
  assert.equal((await read()).tick, 0);
  await hold(1000, 'w', 'Space');
  const bite = await milestone('02-bite', false);
  assert.ok(bite.player.pos.z < birth.player.pos.z - 1);
  assert.ok(bite.player.meals > 0 && amount(bite) < amount(birth), 'Food was actually eaten');
  await hold(1000, 'Space');
  const growth = await milestone('03-growth');
  assert.ok(growth.camera.bodyScale > birth.camera.bodyScale);
  assert.ok(growth.camera.effectiveZoom > birth.camera.effectiveZoom);
  assert.ok(growth.player.dna > bite.player.dna);
  assert.equal(growth.cellGrowth.contact?.kind, 'growth');
  assert.ok((await page.locator('#dna').innerText()).includes(String(growth.player.dna)),
    'Visible DNA tracks the earned growth');

  // Follow the nursery fan east into discovery range.
  async function finishGrowth() {
    await hold(4000, 'Space');
    await hold(1000, 'd', 'Space');
    await hold(1000, 'Space');
  }
  await finishGrowth();
  const shell = await milestone('04-shell');
  const spikes = shell.cellGrowth.sites.find(site => site.part === 'spines');
  assert.deepEqual(shell.journeyGuide.target, spikes.pos, 'Marked objective matches nearby shell');
  assert.ok(shell.player.cooldown > 0 && shell.player.cooldown < .75);
  const tend = page.locator('[data-action="tend"]:visible:not(.unavailable):enabled');
  assert.ok(await tend.count(), 'T action must not appear unavailable while it can be buffered');
  // One short T edge during a bite cooldown. Holding Space through the next
  // second must not win the race or force a second T press.
  await page.keyboard.down('Space');
  try {
    await hold(100, 'w', 'd', 't');
    const pending = await page.locator('#interaction').innerText();
    assert.ok(pending && pending !== report.milestones.at(-1).hud.interaction,
      'Buffering T must show feedback before discovery completes');
    report.pending = pending;
    await hold(1000, 'w', 'd');
  } finally { await page.keyboard.up('Space'); }
  await hold(400);
  const found = await read();
  assert.ok(found.cellGrowth.parts.some(p => p.part === 'spines'));
  assert.ok(found.player.dna > shell.player.dna);
  await hold(2000, 'a', 's');
  await page.keyboard.press('Tab');
  assert.equal((await read()).mode, 'editor');
  await action('category:all');
  await action('add:spines');
  await action('cell-adaptation:spines');
  await action('confirm-editor');
  const built = await milestone('05-rebuilt', false);
  assert.equal(built.player.generation, birth.player.generation + 1);
  assert.ok(built.player.genome.parts.some(p => p.kind === 'spines'));
  assert.ok(built.requirements.length && built.requirements.every(r => r.met));

  await hold(12000, 'w');
  await hold(200);
  const gate = await milestone('06-gate');
  assert.equal(gate.stage, 0);
  await page.keyboard.press('g');
  const departure = await read();
  assert.equal(departure.mode, 'passage');
  assert.equal(departure.passage.kind, 'current');
  await hold(2800, 'w', 'q');
  const surface = await read();
  assert.equal(surface.mode, 'passage');
  assert.equal(surface.tick, gate.tick);
  assert.deepEqual(surface.player, departure.player, 'Film input must not move or feed the saved player');
  await action('skip-passage');
  const reef = await milestone('07-reef');
  assert.equal(reef.tick, gate.tick);
  assert.equal(reef.camera.reefAssist, true);
  assert.equal(reef.stage, 1);
  assert.equal(reef.lineageHistory.cellAdaptation.part, 'spines');
  assert.notDeepEqual(reef.world.landmarks, gate.world.landmarks);
  assert.notEqual(report.milestones.at(-1).hud.goal, report.milestones.at(-2).hud.goal,
    'HUD must switch objectives on reef entry');
  await hold(1300, 'w', 'q', 'Space');
  assert.ok((await read()).player.pos.y > reef.player.pos.y);
  await hold(3000, 'd', 'q', 'Space');
  await hold(3500, 's', 'q', 'Space');
  await hold(500, 'x');
  assert.ok((await read()).player.abilityRecharge > 0, 'Inherited pulse accepted');
  await hold(7000, 'w', 'q');
  await hold(7000, 'a', 'q');
  await hold(7000, 's', 'q');
  await hold(7000, 'd', 'q');
  const minute = await milestone('08-minute', false);
  assert.equal(minute.tick, 3600);

  const x = viewport.width / 2, y = viewport.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(x + 75, y + 30);
  await page.mouse.up({ button: 'right' });
  const locked = await read();
  assert.equal(locked.camera.yaw, minute.camera.yaw);
  assert.equal(locked.camera.pitch, minute.camera.pitch);
  // Free orbit is available when the swimmer opts out of the assisted view.
  await page.keyboard.press('Escape');
  await page.locator('[data-setting="reefAssist"]').uncheck();
  await page.keyboard.press('Escape');
  const manual = await milestone('08-manual', false);
  assert.equal(manual.camera.reefAssist, false);
  await page.mouse.move(x, y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(x + 75, y + 30);
  await page.mouse.up({ button: 'right' });
  await page.mouse.wheel(0, -160);
  await page.waitForFunction(old => JSON.parse(window.render_game_to_text()).camera.zoom < old, minute.camera.zoom);
  await hold(0); // Refresh the bearing, not the simulation.
  const moved = await milestone('09-look');
  assert.notEqual(moved.camera.yaw, manual.camera.yaw);
  assert.notEqual(moved.camera.pitch, manual.camera.pitch);
  assert.deepEqual(moved.player.pos, minute.player.pos, 'Rotating camera should not displace the player');
  const bearings = report.milestones.slice(-2).map(m => m.hud.bearing);
  assert.ok(bearings.every(Number.isFinite), 'Distant reef objective should have a direction arrow');
  const angleError = bearings[1] - bearings[0] - (moved.camera.yaw - manual.camera.yaw);
  assert.ok(Math.cos(angleError) > .999, 'Arrow follows yaw to within the displayed degree rounding');

  await action('save');
  await page.reload();
  await action('saves');
  const saves = page.locator('[data-action^="load:"]');
  assert.equal(await saves.count(), 2, 'Starting afresh keeps the earlier lineage');
  await saves.first().click();
  const restored = await milestone('10-resumed', false);
  assert.equal(restored.stage, 1);
  assert.equal(restored.camera.reefAssist, false);
  assert.equal(restored.tick, minute.tick);
  assert.deepEqual(restored.player.genome, minute.player.genome);
  assert.deepEqual(restored.lineageHistory.cellAdaptation, minute.lineageHistory.cellAdaptation);

  // A third fresh lineage takes a different eligible shell first. An ordinal
  // guide that always points at spines disagrees with T's actual target here.
  await page.reload();
  await action('new');
  await hold(1000, 'w', 'Space');
  await hold(1000, 'Space');
  await finishGrowth();
  await hold(1100, 'w', 'd');
  await hold(300);
  await hold(1800, 'w', 'd');
  await hold(300);
  const alternate = await milestone('11-alternate', false);
  assert.ok(await tend.count());
  await hold(100, 't');
  const actual = (await read()).cellGrowth.parts[0]?.part;
  report.discoveredAlternate = actual;
  assert.equal(actual, 'toxin');
  const actualShell = alternate.cellGrowth.sites.find(site => site.part === actual);
  assert.deepEqual(alternate.journeyGuide.target, actualShell.pos, 'T and the guide must pick the same eligible shell');
  assert.deepEqual(report.errors, []);
} catch (error) {
  report.failure = String(error);
  await page?.screenshot({ path: path.join(out, 'failure.png'), timeout: 10000 }).catch(() => {});
  throw error;
} finally {
  await browser?.close();
  await server.close();
  await writeFile(path.join(out, 'results.json'), JSON.stringify(report, null, 2));
}
