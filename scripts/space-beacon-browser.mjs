/** Smoke test the keyboard wiring and actual pilot movement in a production build. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:1024,height:640}});
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => {if (m.type()==='error') errors.push(m.text());});
  page.on('dialog', d=>d.accept());
  await page.addInitScript(()=>localStorage.setItem('lumavora:settings',JSON.stringify({quality:'low',reducedMotion:true,muted:true})));
  await page.goto(process.env.LUMAVORA_URL ?? 'http://127.0.0.1:5328');
  await page.locator('button[data-action="saves"]:visible').first().dispatchEvent('click');
  await page.locator('#import-save').setInputFiles('tests/fixtures/space/native-c1-in-flight.save.json');
  const read = () => page.evaluate(()=>JSON.parse(window.render_game_to_text()).space);
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='game');
  const start = await read();
  assert.ok(Math.hypot(start.location.pos.x,start.location.pos.z)>8);
  await page.keyboard.down('b');
  await page.waitForFunction(()=>{
    const {x,y,z} = JSON.parse(window.render_game_to_text()).space.location.pos;
    return Math.hypot(x,y,z)<1e-5;
  },null,{timeout:60000});
  await page.keyboard.up('b');
  const end = await read();
  assert.equal(end.location.scale,start.location.scale);
  assert.equal(end.leg,null);
  assert.deepEqual(end.log,start.log);
  assert.deepEqual(errors,[]);
  console.log('Production B returned to the local beacon:', start.location.pos, '→', end.location.pos);
} finally { await browser.close(); }
