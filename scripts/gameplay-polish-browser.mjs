/** Prepared imports and a fresh opening; native UI inputs + ordinary RAF only. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { revealDetailsFor } from './ui-actions.mjs';
const base=process.env.LUMAVORA_URL??'http://127.0.0.1:5242';
const out=path.resolve(process.env.LUMAVORA_EVIDENCE??'evidence/gameplay-polish-20261004');
await mkdir(out,{recursive:true});
const fixtures={};
const ssr=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'});
try {
 const {parseGame,serializeGame}=await ssr.ssrLoadModule('/src/game/persistence.ts');
 const {makeCheckpoint}=await ssr.ssrLoadModule('/src/game/simulation.ts');
 const {createMachines,buildMachine,machineHome}=await ssr.ssrLoadModule('/src/game/machines.ts');
 const {initialVehicle}=await ssr.ssrLoadModule('/src/game/blueprint.ts');
 const {planetVehicle}=await ssr.ssrLoadModule('/src/game/planet.ts');
 const {creatureStageFixture}=await ssr.ssrLoadModule('/tests/fixtures/creature-stage.ts');
 const m=parseGame(await readFile('tests/fixtures/saves/machines-restoration-completed.save.json','utf8'));
 m.machines=createMachines(m);m.machines.resource=300;m.stage=4;
 Object.assign(m.machines.regions[0],{owner:'player',method:'restoration',soil:100,settlers:2});m.machines.airUnlocked=true;
 assert.ok(buildMachine(m,initialVehicle('tank','restoration')).ok);assert.ok(buildMachine(m,initialVehicle('air','restoration')).ok);
 m.machines.fleet[0].health-=20;makeCheckpoint(m);fixtures.machines=serializeGame(m);
 const planet=parseGame(await readFile('tests/fixtures/saves/stable-sandbox.save.json','utf8'));
 planetVehicle(planet).pos={...machineHome(planet)};makeCheckpoint(planet);fixtures.planet=serializeGame(planet);
 const flight=parseGame(await readFile('tests/fixtures/space/native-c1-campaign.save.json','utf8'));
 planetVehicle(flight).pos={...machineHome(flight)};makeCheckpoint(flight);fixtures.dock=serializeGame(flight);
 fixtures.creature=serializeGame(creatureStageFixture());
 for(const [name,text] of Object.entries(fixtures)){parseGame(text);const file=path.join(out,`${name}.fixture.json`);await writeFile(file,text);fixtures[name]=file;}
}finally{await ssr.close();}
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal']:[]});
const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true});
const page=await context.newPage(),checks=[],errors=[];
page.setDefaultTimeout(12000);
page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const read=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const button=action=>page.locator(`button[data-action="${action}"]:visible`).first();
const act=action=>button(action).click();
const key=async key=>{await page.locator('#world').focus();await page.keyboard.press(key);};
const waitMode=mode=>page.waitForFunction(mode=>JSON.parse(window.render_game_to_text()).mode===mode,mode);
const check=message=>{checks.push(message);console.log(message);};
async function scene(file){await page.goto(base);await act('saves');await page.locator('#import-save').setInputFiles(file);await waitMode('game');await page.waitForTimeout(250);}
async function shot(name){await page.screenshot({path:path.join(out,`${name}.png`)});}
async function inside(selector){const box=await page.locator(selector).boundingBox();assert.ok(box,`${selector} absent`);const v=page.viewportSize();assert.ok(box.x>=-1&&box.y>=-1&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1,`${selector} outside viewport ${JSON.stringify(box)}`);}
try {
 await page.goto(base);assert.equal(await page.locator('.menu-library').getAttribute('open'),null);
 await act('new');await waitMode('game');const fresh=await read();
 await button('save').focus();await page.keyboard.press('Space');await page.waitForTimeout(150);assert.equal((await read()).mode,'game');
 await button('save').focus();await page.keyboard.press('Tab');assert.equal((await read()).mode,'game');assert.equal(await page.locator(':focus').getAttribute('data-action'),'pause');
 await page.keyboard.press('Space');await waitMode('pause');assert.equal(await page.locator('[role=dialog]').count(),1);
 const close=page.locator('[role=dialog] [data-action=close]').first();await close.focus();await page.keyboard.press('Shift+Tab');assert.equal(await page.locator(':focus').getAttribute('data-action'),'menu');
 await page.keyboard.press('Tab');assert.equal(await page.locator(':focus').getAttribute('data-action'),'close');
 await page.locator('[data-setting=master]').focus();await page.keyboard.press('Escape');await waitMode('game');assert.equal(await page.locator(':focus').getAttribute('data-action'),'pause');
 check('Fresh opening: native HUD Tab/Space, modal focus loop, Escape from range input and return focus work.');
 await page.locator('#world').focus();await page.keyboard.down('Escape');await waitMode('pause');await page.keyboard.down('Escape');assert.equal((await read()).mode,'pause');await page.keyboard.up('Escape');await page.keyboard.press('Escape');await waitMode('game');
 check('Holding Escape cannot automatically resume a paused game; release and a fresh press are required.');
 await key('F1');await waitMode('help');assert.match(await page.locator('[role=dialog]').innerText(),/První život/);await page.keyboard.press('Escape');await waitMode('game');
 await act('pause');await act('menu');await waitMode('menu');assert.match(await page.locator('.menu-continue').innerText(),/Pokračovat/);
 for(const width of [1280,1024]){await page.setViewportSize({width,height:width===1280?800:640});await inside('.menu-continue');await page.locator('.menu-library>summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.menu-library').getAttribute('open'),'');for(const action of ['library','building-open','vehicle-open','ship-open'])await inside(`.menu-library [data-action="${action}"]`);await shot(`menu-${width}`);await page.keyboard.press('Enter');}
 await page.locator('.menu-continue').click();await waitMode('game');assert.equal((await read()).seed,fresh.seed);
 check('Menu: latest valid lineage resumes in one click; all four library buttons fit at1280 and1024.');
 await scene('tests/fixtures/evolution/spines-reef.save.json');await key('F1');assert.match(await page.locator('[role=dialog]').innerText(),/Q \/ C/);await page.keyboard.press('Escape');await waitMode('game');
 await scene(fixtures.creature);await key('F1');assert.match(await page.locator('[role=dialog]').innerText(),/Přepnout přátelství/);await shot('creature-help');await page.keyboard.press('Escape');
 check('F1 guidance follows the actual opening, reef and creature stage; detailed controls are grouped.');
 await scene('tests/fixtures/evolution/creature-social-tribe-start.save.json');await key('Tab');assert.equal(await page.locator('#tribe-equipment').getAttribute('open'),'');assert.equal(await page.locator(':focus').evaluate(el=>el.tagName),'SUMMARY');
 check('Tribal Tab opens equipment directly and keeps native keyboard navigation.');
 await scene(fixtures.machines);const machineState=await read();const [tank,air]=machineState.machines.fleet;
 await key(process.platform==='darwin'?'Meta+a':'Control+a');assert.equal((await read()).commandSelection.length,2);await key('Escape');assert.equal((await read()).commandSelection.length,0);assert.equal((await read()).mode,'game');
 await button('machine-home').hover();await page.mouse.down();/* Headless tabs do not reliably emit OS blur; exercise the boundary event explicitly. */await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await waitMode('pause');await page.keyboard.press('Enter');await waitMode('game');await key(process.platform==='darwin'?'Meta+a':'Control+a');await page.waitForFunction(()=>document.querySelectorAll('.machine-roster .selected').length===2);await page.mouse.up();await key('Escape');
 check('Dispatched focus-loss event during a native held UI click pauses safely; keyboard resume keeps live HUD updates working.');
 await act(`machine-select:${air.id}`);await page.locator('#machine-springs>summary').click();const spring=machineState.machines.springs[0];assert.ok(await button(`machine-capture:${spring.id}`).isDisabled());assert.match(await button(`machine-capture:${spring.id}`).innerText(),/pozemní/);
 const summary=page.locator('#machine-springs>summary'),handle=await summary.elementHandle();await summary.focus();await page.waitForTimeout(1100);assert.ok(await handle.evaluate(el=>el.isConnected&&document.activeElement===el));assert.equal(await page.locator('#machine-springs').getAttribute('open'),'');
 await summary.click();await act(`machine-select:${tank.id}`);await page.locator('#machine-equipment>summary').click();assert.match(await page.locator('#machine-equipment').innerText(),/Základ konstrukce:[\s\S]*Výkon v regionu:/);await page.locator('#machine-equipment>summary').click();const hp=(await read()).machines.fleet.find(u=>u.id===tank.id).health;assert.ok(await button('machine-repair').isEnabled());await button('machine-repair').focus();await page.keyboard.press('Space');await page.waitForTimeout(250);assert.ok((await read()).machines.fleet.find(u=>u.id===tank.id).health>hp);assert.ok(await button('machine-repair').isDisabled());
 const high=machineState.machines.regions.find(r=>r.airOnly);
 await revealDetailsFor(page.locator(`#machine-region-${high.id}`));
 await page.locator(`#machine-region-${high.id}>summary`).click();assert.ok(await button(`machine-region:${high.id}`).isDisabled());assert.match(await button(`machine-region:${high.id}`).innerText(),/letoun/);await page.locator(`#machine-region-${high.id}>summary`).click();
 await page.locator('#machine-springs>summary').click();await act(`machine-capture:${spring.id}`);await page.waitForTimeout(200);assert.equal((await read()).machines.fleet.find(u=>u.id===tank.id).orders[0].target.id,spring.id);await page.locator('#machine-springs>summary').click();
 for(const width of [1280,1024]){await page.setViewportSize({width,height:width===1280?800:640});for(const selector of ['.machine-selection','.machine-regions','.machine-orders'])await inside(selector);await shot(`machines-${width}`);}
 check('Machines: exact carrier/repair gates, actual paid repair and capture order; Ctrl+A/Escape and drawer focus survive live updates.');
 await scene(fixtures.planet);const before=await read();const mapButton=page.locator('.planet-orders [data-action=planet-map]');await mapButton.focus();const mapHandle=await mapButton.elementHandle();await page.waitForTimeout(800);assert.ok(await mapHandle.evaluate(el=>el.isConnected&&document.activeElement===el));await page.keyboard.press('Space');await page.waitForTimeout(100);const after=await read();assert.equal(after.planetMap,true);assert.equal(after.planet.toolOn,before.planet.toolOn);await mapButton.focus();await page.keyboard.press('Space');await page.waitForTimeout(100);assert.equal((await read()).planetMap,false);
 await key('F1');assert.match(await page.locator('[role=dialog]').innerText(),/Obnova živé planety/);await page.keyboard.press('Escape');await shot('planet-1024');
 check('Planet: focused Space activates exactly the chosen map control without toggling climate tool; focus persists through simulation.');
 await scene(fixtures.dock);await page.locator('#space-dock>summary').click();assert.ok(await button('space-launch').isEnabled());await act('space-launch');await page.waitForFunction(()=>!!JSON.parse(window.render_game_to_text()).space?.location);
 assert.ok(await button('space-up').isDisabled());assert.match(await page.locator('#space-up-reason').innerText(),/20/);assert.ok(await button('space-down').isEnabled());
 await page.locator('#space-flight-help>summary').focus();await page.keyboard.press('Space');assert.equal(await page.locator('#space-flight-help').getAttribute('open'),'');await page.waitForTimeout(800);assert.equal(await page.locator('#space-flight-help').getAttribute('open'),'');await page.keyboard.press('Space');
 await page.locator('#world').focus();await page.keyboard.down('q');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).space.location.pos.y>=20);await page.keyboard.up('q');await page.waitForFunction(()=>!document.querySelector('[data-action="space-up"]').disabled);await key('r');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).space.location.scale==='orbit');
 for(const width of [1280,1024]){await page.setViewportSize({width,height:width===1280?800:640});for(const selector of ['.space-vitals','.space-flight','.space-guidance','.space-controls'])await inside(selector);await shot(`space-${width}`);}
 await key('v');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).space.location.scale==='surface');await page.waitForFunction(()=>!document.querySelector('[data-action="space-down"]').disabled);await key('v');await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).space.location);
 check('Flight: altitude reasons before pressing; native Q/R/V launch→orbit→surface→dock, preserved details and persistent cockpit at both sizes.');
 await act('pause');await page.locator('#interface-text-size').selectOption('1.3');await act('close');
 await scene('tests/fixtures/space/native-d5-flight.save.json');await page.locator('.space-system-list').hover();await page.mouse.wheel(0,650);await page.waitForTimeout(200);for(const selector of ['.space-vitals','.space-flight','.space-guidance'])await inside(selector);await shot('space-advanced-1024');
 check('Advanced flight at130% text: scrolling optional systems preserves status, next step and navigation.');
 await scene('tests/fixtures/space/native-d3b-battle.save.json');await inside('.space-flight');await inside('.space-urgent');await inside('.space-vitals');await inside('.space-system-list');assert.ok(await page.locator('.space-flight').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'Primary cockpit must fit without scrolling');const systemsBox=await page.locator('.space-system-list').boundingBox(),navigationBox=await page.locator('.space-navigation').boundingBox(),mapBox=await page.locator('.space-star-map').boundingBox();assert.ok(systemsBox.y+systemsBox.height<=navigationBox.y+navigationBox.height&&systemsBox.y+systemsBox.height<=mapBox.y,'Optional systems must stay inside navigation and above the map');await page.locator('#space-combat-help>summary').click();assert.ok(await page.locator('#space-combat-help p').isVisible());await page.locator('#space-combat-help>summary').click();assert.ok(await page.locator('.space-flight').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollTop===0),'Closing combat help must preserve the full cockpit');assert.equal(await page.locator('.space-urgent [data-action=space-pulse]').count(),1);await shot('space-combat-1024');await key('r');await page.waitForFunction(()=>!document.querySelector('.space-urgent'));check('Active space battle at130% text keeps health, target and retreat controls visible; R performs a real retreat.');
 assert.deepEqual(errors,[]);await writeFile(path.join(out,'results.json'),JSON.stringify({checks,errors,provenance:'Fresh opening plus prepared valid saves imported publicly, native input and ordinary RAF except explicit OS blur event dispatch for the focus-boundary regression; not a full campaign.'},null,2));
}catch(error){await shot('failure');await writeFile(path.join(out,'failure.json'),JSON.stringify({message:String(error),checks,errors,state:await read().catch(()=>null)},null,2));throw error;}
finally{await browser.close();}
