/** Production check: no real profile, no userdata, no debug clock. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const entries = [];
for (const fixture of ['saves/legacy-initial.fixture.json', 'evolution/spines-reef.save.json']) {
  const raw = await readFile(new URL('../tests/fixtures/' + fixture, import.meta.url), 'utf8');
  entries.push(['lumavora:save:' + JSON.parse(raw).state.id, raw]);
}
// A slot the current reader cannot parse must not be "repaired" or discarded.
entries.push(['lumavora:save:unrecognised', '{"version":999,']);
const server = await preview({ preview: { host: '127.0.0.1', port: 5298, strictPort: true, open: false } });
let browser;
try {
  const origin = new URL(server.resolvedUrls.local[0]).origin;
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, storageState: {
    cookies: [], origins: [{ origin, localStorage: entries.map(([name, value]) => ({ name, value })) }],
  } });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(75000);
  const checkSlots = async extra => {
    const { slots, count, testClock } = await page.evaluate(keys => ({
      slots: keys.map(key => localStorage.getItem(key)),
      count: Object.keys(localStorage).filter(key => key.startsWith('lumavora:save:')).length,
      testClock: typeof window.advanceTime,
    }), entries.map(([key]) => key));
    assert.equal(testClock, 'undefined');
    for (const [i, [, raw]] of entries.entries()) assert.ok(slots[i] === raw, 'Slot ' + i + ' changed');
    assert.equal(count, entries.length + extra);
  };
  await page.goto(origin + '/?test=1');
  await page.locator('#start-btn').waitFor();
  await checkSlots(0);
  await page.reload();
  await page.locator('#start-btn').waitFor();
  await checkSlots(0);
  await page.locator('#start-btn').click();
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).mode === 'game');
  await checkSlots(1);
  await page.reload();
  await page.locator('#start-btn').waitFor();
  await checkSlots(1);
  assert.deepEqual(errors, []);
  console.log('Title, reload, new lineage, reload: all original bytes preserved; exactly one new slot.');
} finally {
  await browser?.close();
  server.httpServer.close();
}
