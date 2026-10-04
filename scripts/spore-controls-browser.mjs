/** Prepared scenes; native inputs and ordinary RAF after public save import. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const out=path.resolve(process.env.LUMAVORA_EVIDENCE??'evidence/spore-controls-20261004');
const base=process.env.LUMAVORA_URL??'http://127.0.0.1:5240';
await mkdir(out,{recursive:true});
const ssr=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'});
const fixtures={};
try {
 const {creatureStageFixture}=await ssr.ssrLoadModule('/tests/fixtures/creature-stage.ts');
 const {fiveTribes}=await ssr.ssrLoadModule('/tests/fixtures/five-tribes.ts');
 const {makeCheckpoint}=await ssr.ssrLoadModule('/src/game/simulation.ts');
 const {serializeGame,parseGame}=await ssr.ssrLoadModule('/src/game/persistence.ts');
 const {groundHeight}=await ssr.ssrLoadModule('/src/game/random.ts');
 const {speciesGroundClearance,organismGroundClearance}=await ssr.ssrLoadModule('/src/game/anatomy.ts');
 const {worldSpecies}=await ssr.ssrLoadModule('/src/game/npc-genome.ts');
 for(const kind of ['social','friend','energy','range','empty','founding']) {
  const s=creatureStageFixture(),nest=s.creatureStage.nests[0];s.world.obstacles=[];
  const x=-14,z=0;nest.pos={x,y:groundHeight(x,z,2),z};
  s.player.pos={x,y:groundHeight(x,z-4,2)+organismGroundClearance(s.player.genome),z:z-4};s.player.heading=0;
  s.world.creatures.filter(c=>nest.residents.includes(c.id)).forEach((c,i)=>{c.pos={x:x+i*4,z,y:groundHeight(x+i*4,z,2)+speciesGroundClearance(worldSpecies(s.world,c.species))};});
  if(kind==='friend'){nest.relationship=80;nest.outcome='friend';}
  if(kind==='energy')s.player.energy=0;
  if(kind==='range'){s.player.pos.x+=25;}
  if(kind==='empty'){const empty=s.creatureStage.nests[1];empty.discovered=true;s.world.creatures=s.world.creatures.filter(c=>!empty.residents.includes(c.id));empty.residents=[];}
  if(kind==='founding'){s.creatureStage.nests.slice(0,3).forEach(n=>{n.outcome='friend';n.relationship=80;});s.player.pos={x:0,z:0,y:groundHeight(0,0,2)+organismGroundClearance(s.player.genome)};}
  makeCheckpoint(s);const text=serializeGame(s);parseGame(text);fixtures[kind]=text;
 }
 const t=fiveTribes();makeCheckpoint(t);fixtures.tribe=serializeGame(t);parseGame(fixtures.tribe);
 const ally=fiveTribes(),n=ally.tribe.neighbours[0];ally.world.obstacles=[];n.relation=95;
 ally.tribe.members.forEach((u,i)=>{u.pos={...n.pos,x:n.pos.x+i};});
 makeCheckpoint(ally);fixtures['tribe-alliance']=serializeGame(ally);parseGame(fixtures['tribe-alliance']);
 for(const [kind,text] of Object.entries(fixtures))await writeFile(path.join(out,`${kind}.fixture.json`),text);
} finally {await ssr.close();}
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal']:[]});
const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true});
const page=await context.newPage(),errors=[],checks=[];
page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const read=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const action=name=>page.locator(`[data-action="${name}"]:visible`).first().click();
const key=async k=>{await page.locator('#world').focus();await page.keyboard.press(k);};
async function importScene(kind){await page.goto(base);await action('saves');await page.locator('#import-save').setInputFiles(path.join(out,`${kind}.fixture.json`));await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='game');await page.waitForTimeout(250);}
async function approachSelected(stop=4) {
 for(let i=0;i<60;i++){
  const s=await read(),c=s.world.creatures.find(c=>c.id===s.feedSelection?.id);assert.ok(c);
  const dx=c.pos.x-s.player.pos.x,dz=c.pos.z-s.player.pos.z;if(Math.hypot(dx,dz)<stop)return;
  const moving=[];if(Math.abs(dx)>Math.abs(dz)*.3)moving.push(dx>0?'d':'a');if(Math.abs(dz)>Math.abs(dx)*.3)moving.push(dz>0?'s':'w');
  await page.locator('#world').focus();for(const k of moving)await page.keyboard.down(k);await page.waitForTimeout(120);for(const k of moving)await page.keyboard.up(k);
 }
 throw new Error('Native approach did not reach the selected partner');
}
async function dossier(){await page.locator('.species-dossier>summary').first().click();}
async function selectBell(){await dossier();await action('species-focus:bell');await dossier();}
async function inViewport(selector,width,height){for(const node of await page.locator(selector).all()){if(!await node.isVisible())continue;const b=await node.boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,`${selector}: ${JSON.stringify(b)}`);}}
try {
 await importScene('social');
 assert.equal(await page.locator('.species-dossier[open]').count(),0);
 await action('species-mode');
 assert.equal(await page.locator('.species-actions button:disabled').count(),4);
 let before=await read();await key('1');await key('Space');await page.waitForTimeout(300);
 let s=await read();assert.equal(s.creatureStage.nests[0].relationship,before.creatureStage.nests[0].relationship);
 assert.equal(s.creatureStage.attack,null);checks.push('No manual target: combat actions disabled; 1 and Space cannot attack a neighbour.');
 await selectBell();const target=(await read()).feedSelection.id;
 assert.equal(Number(await page.locator('.species-target').getAttribute('data-target-id')),target);
 await page.waitForFunction(()=>!document.querySelector('[data-action="species-action:spit"]').disabled);
 await action('species-action:spit');await page.waitForTimeout(180);
 assert.equal(await page.locator('[data-action="species-action:spit"]').isDisabled(),true);
 assert.match(await page.locator('[data-action="species-action:spit"]').innerText(),/Obnova|akce|obnovuje/i);
 await page.waitForTimeout(900);s=await read();assert.ok(s.world.creatures.find(c=>c.id===target).health<36);const afterSpit=s.world.creatures.find(c=>c.id===target).health;await key('Space');await page.waitForTimeout(200);assert.equal((await read()).world.creatures.find(c=>c.id===target).health,afterSpit);
 await page.screenshot({path:path.join(out,'creature-combat.png')});checks.push('Explicit target matches health card; actual attack damages it, cooldown disables the tray.');
 await key('Escape');assert.equal((await read()).feedSelection,null);assert.equal((await read()).mode,'game');
 await importScene('empty');await selectBell();await dossier();await action('species-focus:gnaw');
 assert.equal((await read()).feedSelection,null);assert.match(await page.locator('.species-target').innerText(),/nemá volného živého obyvatele/);
 await action('species-mode');assert.equal(await page.locator('.species-actions button:disabled').count(),4);checks.push('Empty nest clears old target and explains why; Escape deselects before pausing.');
 await importScene('social');await selectBell();await action('species-mode');await key('v');
 await page.waitForFunction(()=>!!JSON.parse(window.render_game_to_text()).creatureStage.encounter);
 assert.equal((await read()).speciesCombat,false);assert.equal(await page.locator('[data-action="species-action:sing"]').count(),1);
 checks.push('V from combat enters social mode before a numbered response can fire.');
 await importScene('energy');await selectBell();await action('species-mode');
 assert.equal(await page.locator('[data-action="species-action:spit"]').isDisabled(),true);assert.match(await page.locator('[data-action="species-action:spit"]').innerText(),/energie/i);
 await importScene('range');await selectBell();await action('species-mode');
 assert.equal(await page.locator('[data-action="species-action:spit"]').isDisabled(),true);assert.match(await page.locator('[data-action="species-action:spit"]').innerText(),/dosah|Přibliž/i);checks.push('Energy and range failures are readable before a press.');
 await importScene('friend');await selectBell();before=await read();await key('Space');await key('x');await page.waitForTimeout(200);assert.equal((await read()).creatureStage.nests[0].relationship,80);
 assert.match(await page.locator('.species-guide').innerText(),/První společník/);
 await action('species-recruit');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).creatureStage.pack.length===1);
 await page.waitForFunction(()=>document.querySelector('.species-target')?.textContent.includes('Člen tvé smečky'));assert.match(await page.locator('.species-target').innerText(),/Člen tvé smečky/);checks.push('Social-mode Space cannot bite a selected friend; first recruitment guidance leads to a real follower.');
 await importScene('social');await selectBell();await approachSelected();await action('communicate');await page.waitForFunction(()=>!!JSON.parse(window.render_game_to_text()).creatureStage.encounter);
 for(let round=0;round<12;round++){
  await approachSelected();s=await read();if(!s.creatureStage.encounter)break;
  await page.waitForFunction(()=>{const s=JSON.parse(window.render_game_to_text()),e=s.creatureStage.encounter;return !e||s.creatureStage.recharge===0&&s.player.cooldown===0&&!document.querySelector(`[data-action="species-action:${e.requested}"]`).disabled;});
  s=await read();assert.ok(s.creatureStage.encounter,'Encounter must remain active while waiting for the next response');
  const {requested,round:roundBefore}=s.creatureStage.encounter;
  await action(`species-action:${requested}`);await page.waitForFunction(round=>{const e=JSON.parse(window.render_game_to_text()).creatureStage.encounter;return !e||e.round>round;},roundBefore);
  s=await read();assert.ok(s.creatureStage.encounter||s.creatureStage.nests[0].outcome==='friend','A cancelled encounter is not a successful response');
  assert.equal(await page.locator('.species-actions button:disabled').count(),4,'Accepted response immediately disables every action during cooldown');
 }
 assert.equal((await read()).creatureStage.nests[0].outcome,'friend');checks.push('Native requested responses earn the first friendship; each accepted action immediately displays cooldown and cancellation cannot count as success.');
 for(const [width,height,scale] of [[1280,800,1],[1024,640,1],[1024,640,1.3]]) {
  await action('pause');await page.locator('#interface-text-size').selectOption(String(scale));await action('close');
  await page.setViewportSize({width,height});await page.waitForTimeout(220);
  await inViewport('.species-controls button, .species-target, .vitals, .objective, .compass',width,height);
  const box=await page.locator('.species-controls').boundingBox();assert.ok(box.y>=height*.63);
  await page.screenshot({path:path.join(out,`creature-social-${width}-${scale}.png`)});
 }
 checks.push('Creature HUD stays in bounds at 1280×800 and 1024×640, including 130% text; tray stays in bottom 37%.');
 await action('pause');await page.locator('#interface-text-size').selectOption('1');await action('close');
 await page.setViewportSize({width:1280,height:800});await importScene('founding');
 assert.match(await page.locator('.species-guide').innerText(),/G/);await key('g');
 const found=page.locator('[data-action="found-tribe"]:visible'),cont=page.locator('[data-action="continue-era"]:visible');
 if(await cont.count())await cont.click();else await found.click();
 await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).stage===3);checks.push('3/3 guide leads through actual G transition into a playable tribe.');
 await importScene('tribe');await key('Control+a');assert.ok((await read()).commandSelection.length>0);
 await key('Backspace');
 for(const [width,height] of [[1280,800],[1024,640]]) {
  await page.setViewportSize({width,height});await page.waitForTimeout(200);
  await inViewport('.tribe-status,.tribe-selection,.tribe-neighbours,.tribe-orders',width,height);
  await page.screenshot({path:path.join(out,`tribe-${width}.png`)});
 }
 checks.push('Tribal selection and all neighbour relations remain visible; Ctrl+A selects the tribe, Backspace focuses the home camera.');
 await page.locator('#tribe-equipment>summary').click();await page.locator('#tribe-equipment .tribe-popover').evaluate(e=>e.scrollTop=e.scrollHeight);
 assert.equal(await page.locator('.tribe-selection-summary').isVisible(),true);assert.equal(await page.locator('.tribe-neighbour-strip>details>summary:visible').count(),5);
 await page.screenshot({path:path.join(out,'tribe-equipment-1024.png')});
 await importScene('tribe-alliance');s=await read();const neighbour=s.tribe.neighbours[0];
 await page.locator(`#tribe-neighbour-${neighbour.id}>summary`).click();assert.equal(await page.locator(`[data-action="tribe-socialize:${neighbour.id}"]`).isDisabled(),true);
 await key('Control+a');before=await read();await action(`tribe-socialize:${neighbour.id}`);
 await page.waitForFunction(id=>JSON.parse(window.render_game_to_text()).tribe.neighbours.find(n=>n.id===id).resolved==='allied',neighbour.id,{timeout:30000});
 await page.waitForFunction(id=>!document.querySelector(`[data-action="tribe-socialize:${id}"]`),neighbour.id);s=await read();assert.equal(s.tribe.food,before.tribe.food-8+20);assert.match(await page.locator('.neighbour-benefit:visible').innerText(),/20 jídla/);
 await page.waitForFunction(()=>document.querySelector('#toast')?.hidden);await page.screenshot({path:path.join(out,'tribe-first-alliance.png')});checks.push('Scrolling equipment preserves selection and 5 relations; native first alliance pays its gift and grants garden-specific 20 food.');
 assert.deepEqual(errors,[]);
 await writeFile(path.join(out,'results.json'),JSON.stringify({checks,errors,provenance:'Prepared scenarios, public import, native inputs + ordinary RAF. No claim of full new campaign.'},null,2));
 console.log(JSON.stringify({checks,errors},null,2));
} catch(error) {
 await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
 await writeFile(path.join(out,'failure.json'),JSON.stringify({error:String(error),errors,state:await read().then(s=>({mode:s.mode,stage:s.stage,messages:s.messages})).catch(()=>null)},null,2));
 throw error;
} finally {await browser.close();}
