/** Native keyboard, mouse, file input and real RAF. The only prepared states
 * are campaign fixtures. No writes into a running game or its player storage. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { clickUiAction } from './ui-actions.mjs';
import { playToTribe } from './tides-lineage.mjs';
import { playToCore } from './tides-campaign.mjs';

const url=process.env.LUMAVORA_URL??'http://127.0.0.1:5274/';
const production=process.env.LUMAVORA_PRODUCTION==='1';
const out=process.env.LUMAVORA_EVIDENCE??'evidence/tides';
const flags=new Set(process.argv.slice(2));
const evidence=flags.has('--evidence');
await mkdir(out,{recursive:true});

async function coast(){
  const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},
    appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'});
  try{
    const {creatureStageFixture}=await server.ssrLoadModule('/tests/fixtures/creature-stage.ts');
    const {parseGame,serializeGame}=await server.ssrLoadModule('/src/game/persistence.ts');
    const raw=serializeGame(creatureStageFixture('biped',481516,true));
    parseGame(raw);
    return {name:'coast.save.json',mimeType:'application/json',buffer:Buffer.from(raw)};
  }finally{await server.close();}
}

const voyage=flags.has('--voyage');
const land=voyage?null:await coast();
const browser=await chromium.launch({
  ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),
  args:process.platform==='darwin'?['--use-gl=angle','--use-angle=metal']:[],
});
const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});
const page=await context.newPage(),errors=[],checks=[];
page.setDefaultTimeout(15000);
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{if(m.type()==='error')errors.push({error:m.text(),url:m.location().url});});
page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);});
const record=(name,value=true)=>{checks.push({name,value});console.log(name,JSON.stringify(value));};
const action=name=>clickUiAction(page,name);
const press=key=>page.keyboard.press(key);
const read=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const playTime=s=>s.space?.location ? s.space.elapsed : (s.navigation?.field?.world.time ?? s.tick/60);
const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const shot=async label=>{if(evidence)await page.screenshot({path:join(out,label+'.jpg'),quality:90});};
const status=mode=>page.waitForFunction(mode=>JSON.parse(window.render_game_to_text()).mode===mode,mode);
const menu=async()=>{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#start-btn');await status('menu');
};
async function load(file){
  await menu();await action('saves');
  await page.locator('#import-save').setInputFiles(typeof file==='string'?'tests/fixtures/'+file+'.save.json':file);
  await page.waitForFunction(()=>['won','game'].includes(JSON.parse(window.render_game_to_text()).mode));
  if((await read()).mode==='won')await action('sandbox');
  await status('game');await frame();
}

async function editor(){
  await action('library');await action('library-new');await status('editor');await frame();
  assert.ok((await read()).editor.handles.length);
  await action('creature-panel:skin');await frame();
  const base=(await read()).editor;
  assert.equal(base.handles.length,0);
  await action('creature-vary');await frame();
  const next=(await read()).editor;
  assert.notEqual(next.draft.hue,base.draft.hue);
  assert.deepEqual(next.draft.parts,base.draft.parts);assert.deepEqual(next.cost,base.cost);
  await page.mouse.move(640,350);await page.mouse.down();await page.mouse.move(776,334,{steps:7});await page.mouse.up();
  assert.deepEqual((await read()).editor.draft,next.draft);
  await shot('studio');
  await action('undo');assert.deepEqual((await read()).editor.draft,base.draft);
  await action('redo');assert.deepEqual((await read()).editor.draft,next.draft);
  await action('creature-panel:body');await frame();assert.ok((await read()).editor.handles.length);
  record('Editor colour, anatomy, cost and history');
}

async function take(slot,expectedSize=slot+1){
  if(slot===4&&!voyage){
    // Photograph the first playable machine in place, using its current
    // projection instead of coordinates from an editor or a save file.
    await page.waitForTimeout(500);
    const unit=(await read()).commandTargets.find(t=>t.target.kind==='machine'&&t.screen);
    assert.ok(unit);
    const {width,height}=page.viewportSize();
    await page.mouse.click(unit.screen.x*width/100,unit.screen.y*height/100);
    assert.deepEqual((await read()).commandSelection,[unit.target]);
  }
  const before=await read();
  if(slot===4)assert.equal(before.commandSelection[0]?.kind,'machine');
  await press('o');await status('lens');
  const shutter=page.locator('[data-action="photo:take"]:enabled');
  await shutter.waitFor();
  const photo=await read();
  assert.equal(photo.album.slot,slot);
  assert.equal(photo.album.temporary,false);
  if(slot===0){
    await action('photo:grid');await action('photo:in');await press('ArrowRight');
    assert.equal((await read()).album.zoom,1.25);
  }
  if(slot===3||slot===4){
    await press('ArrowRight');
    for(let i=0;i<(slot===3?2:5);i++)await press('ArrowUp');
    assert.ok((await read()).camera.pitch<before.camera.pitch);
    if(slot===4&&voyage){
      // Check the view through the camp roof before orbiting to the flank.
      await shot('machine-portrait');
      for(let i=0;i<5;i++)await press('ArrowRight');
    }
  }
  if(slot===5){await action('photo:in');await press('ArrowLeft');await press('ArrowDown');}
  if(slot===6){await action('photo:in');await action('photo:in');await press('ArrowRight');}
  await page.waitForTimeout(380);
  await shutter.click();
  await page.waitForFunction(n=>JSON.parse(window.render_game_to_text()).album?.size===n,expectedSize);
  await shutter.waitFor();
  assert.equal(playTime(await read()),playTime(photo));
  assert.equal((await read()).album.temporary,false);
  if(slot===0){
    await shutter.click();await page.waitForSelector('[data-action="photo:cancel"]');await press('Escape');
    await page.waitForSelector('[data-action="photo:cancel"]',{state:'detached'});
    assert.equal((await read()).album.size,1);
  }
  await press('Escape');await status('game');
  const back=await read();
  assert.equal(back.camera.yaw,before.camera.yaw);
  assert.equal(back.camera.pitch,before.camera.pitch);
  assert.equal(back.camera.zoom,before.camera.zoom);
  if(slot===4)assert.deepEqual(back.commandSelection,before.commandSelection);
  record('Photo '+(slot+1),{slot,frozen:true});
}

async function guide(key){
  await page.keyboard.down('k');
  try{
    await page.waitForFunction(k=>{
      const s=JSON.parse(window.render_game_to_text());
      return !s.path?.moving&&(s.path?.key===k||s.path?.blocked);
    },key,{timeout:26000});
    const p=(await read()).path;
    assert.equal(p?.blocked,false,JSON.stringify(p));
    assert.equal(p?.key,key);
  }finally{await page.keyboard.up('k');}
}

async function reef(){
  const initial=(await read()).path;
  assert.ok(initial?.id);await press('l');assert.notEqual((await read()).path?.id,initial.id);
  await press('Shift+l');assert.equal((await read()).path?.id,initial.id);
  await page.keyboard.down('k');
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).path?.moving);
  await page.keyboard.down('a');await frame();await page.keyboard.up('a');await page.keyboard.up('k');
  assert.equal((await read()).path.moving,false);
  await guide('T');
  await shot('reef');
  const before=await read();
  await press('t');
  await page.waitForFunction(h=>JSON.parse(window.render_game_to_text()).path?.hint!==h,before.path.hint);
  assert.notEqual((await read()).path?.hint,before.path.hint);
  record('Reef route, reverse, interruption and explicit interaction',before.path.hint);
}

async function social(){
  await page.waitForSelector('#ui[data-guidance="nest"]');
  assert.equal(await page.locator('.species-actions').isVisible(),false);
  await guide('V');
  assert.equal((await read()).creatureStage.encounter,null);
  await press('v');await page.waitForSelector('.species-response');
  assert.equal(await page.locator('.species-actions button:visible').count(),4);
  assert.equal(await page.locator('.path-panel:visible').count(),0);
  const response=page.locator('.species-response');
  assert.equal(await page.locator('.species-guide').isVisible(),false);
  await press(await response.locator('kbd').innerText());
  await page.waitForSelector('.species-response[data-beat="listen"] .echo-timing');
  const first=(await read()).creatureStage.encounter;
  assert.equal(first.round,1);
  await action('pause');await status('pause');
  const paused=(await read()).creatureStage.encounter.remaining;
  await page.waitForTimeout(300);
  assert.equal((await read()).creatureStage.encounter.remaining,paused);
  await action('close');await status('game');
  await page.waitForSelector('.species-response[data-beat="echo"]');
  assert.match(await response.innerText(),/\+0,75/);
  await shot('coast');
  await press(await response.locator('kbd').innerText());
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).creatureStage.encounter?.round===2);
  const next=(await read()).creatureStage.encounter;
  assert.ok(next.progress>first.progress+.75);
  assert.equal(next.mistakes,0);
  record('Voluntary greeting, paused beat and timed answer',next.progress);
}

async function build(){
  await load('evolution/creature-social-tribe-start');
  await page.waitForSelector('[data-suggested][data-action="tribe-all"]');
  await action('tribe-all');
  await page.waitForSelector('[data-suggested][data-action="tribe-recruit"]');
  // A click in the world dismisses the floating menu. Escape from the
  // keyboard should instead return to its summary without losing selection.
  await press('p');
  await page.locator('#tribe-equipment > summary').click();
  await page.waitForSelector('#tribe-equipment[open]');
  const selected=(await read()).commandSelection;
  await press('Escape');
  assert.equal(await page.locator('#tribe-equipment[open]').count(),0);
  assert.deepEqual((await read()).commandSelection,selected);
  assert.equal((await read()).tactics.frozen,true);
  await action('tribe-build:shelter');
  const before=await read();
  await page.mouse.move(640,360);
  await page.waitForSelector('.build-site.blocked');
  await page.mouse.click(640,360);await frame();
  assert.equal((await read()).tribe.huts.length,before.tribe.huts.length);
  await page.mouse.move(820,326);
  await page.waitForSelector('.build-site:not(.blocked)');
  await shot('placement');
  await press('Escape');await frame();
  assert.equal(await page.locator('.build-site').count(),0);
  assert.equal((await read()).tribe.food,before.tribe.food);
  await action('tribe-build:shelter');
  await page.mouse.move(820,326);
  await page.waitForSelector('.build-site:not(.blocked)');
  await page.mouse.click(820,326);await frame();
  const after=await read();
  assert.equal(after.tribe.food,before.tribe.food-18);
  assert.equal(after.tribe.huts.length,before.tribe.huts.length+1);
  assert.equal(after.tick,before.tick);
  record('Highlighted commands, blocked hut, free cancellation and one paid order');
}

async function tempoCheck(kind){
 const speed=page.locator('.plan-speed');
 await speed.waitFor({state:'visible'});
 assert.equal(await speed.getAttribute('aria-disabled'),'false');
 const key=kind==='tribe';
 const rect=await speed.boundingBox();
 if(key)await page.keyboard.down('u');
 else{
   await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
   await page.mouse.down();
 }
 const start=await read();
 assert.equal(start.tactics.speed,4);
 await page.waitForTimeout(620);
 const end=await read();
 assert.equal(end.tactics.speed,4);
 assert.ok(end.tick-start.tick>65,'expected an accelerated clock');
 if(key)await page.keyboard.up('u');
 else {
  await page.mouse.move(88,412);
  await page.mouse.up();
 }
 assert.equal((await read()).tactics.speed,1);
 await page.keyboard.down('u');
 await press('p');
 assert.equal((await read()).tactics.speed,0);
 await press('p');
 assert.equal((await read()).tactics.speed,1);
 await page.keyboard.up('u');
 return end.tick-start.tick;
}

async function plan(kind){
  record(kind+' temporary 4× speed, release and interruption',await tempoCheck(kind));
  await press('p');await page.waitForSelector('.planning-bar');
  const base=await read();
  assert.ok(base.tactics.frozen);
  await press('l');const jobs=await read();
  if(kind==='tribe')assert.ok(jobs.tactics.orders.some(o=>o.queue.length>0));
  else{
    // This earned fleet already owns all springs. Idle work must not start
    // paid region orders or replace queued player orders.
    assert.deepEqual(jobs.tactics.orders,base.tactics.orders);
    assert.ok(await page.locator('[data-action="plan:work"]').isDisabled());
  }
  await press('Control+a');await press('r');await page.mouse.move(520,260);await frame();
  assert.equal((await read()).tactics.shape,'line');
  await page.mouse.click(520,260,{button:'right'});
  await page.keyboard.down('Shift');await page.mouse.click(755,245,{button:'right'});await page.keyboard.up('Shift');
  const queued=await read();
  assert.ok(queued.tactics.orders.some(o=>o.queue.length===2));
  await shot('orders-'+kind);
  await press('z');
  const trimmed=await read();
  assert.ok(trimmed.tactics.orders.every(o=>o.queue.length===1));
  assert.equal(trimmed.tick,base.tick);
  const unit=trimmed.commandSelection[0];
  await page.keyboard.down('Shift');await action(kind+'-select:'+unit.id);await page.keyboard.up('Shift');
  assert.equal((await read()).commandSelection.length,trimmed.commandSelection.length-1);
  await press('F1');await status('help');await press('Escape');await status('game');await frame();
  assert.equal((await read()).tactics.frozen,true);assert.equal((await read()).tick,base.tick);
  await press('p');await page.waitForFunction(t=>JSON.parse(window.render_game_to_text()).tick>t+15,base.tick);
  record(kind+' frozen orders, line, trim, toggle, help and resume',queued.commandSelection.length);
}

async function atlasCheck(){
  await press('n');
  const map=page.locator('#travel-map'),input=page.locator('#atlas-cell');
  await map.waitFor();
  const base=await read(),cities=page.locator('.city-list [data-action^="city-select:"]');
  assert.equal(await cities.count(),base.cities.entries.length);
  for(let i=0;i<5;i++)await press('-');
  assert.equal((await read()).navigation.camera.zoom,1);
  const label=map.locator('g[data-action^="city-select:"]').first();
  const id=(await label.getAttribute('data-action')).slice('city-select:'.length);
  await shot('atlas');
  await label.locator('text').click();await frame();
  assert.equal(await page.locator('.city-selected h2').textContent(),base.cities.entries.find(c=>c.id===id).name);
  assert.equal(await page.locator('.city-list button[aria-pressed=true]').count(),1);
  const selection=(await read()).navigation.selectedCell;
  await input.fill('');await input.press('Tab');await frame();
  assert.equal(await input.inputValue(),String(selection));
  await input.fill('10000');await input.press('Tab');
  assert.equal((await read()).navigation.selectedCell,selection);
  await input.fill('736');await input.press('Enter');await frame();
  assert.equal((await read()).navigation.selectedCell,736);
  assert.equal((await read()).navigation.mode,'global');
  for(let i=0;i<5;i++)await press('-');
  const r=await map.boundingBox(),x=r.x+r.width*.43,y=r.y+r.height*.58;
  const tile=await map.locator('[data-cell="736"]').elementHandle();
  await page.mouse.move(x,y);await page.mouse.wheel(0,-360);
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).navigation.camera.zoom>1);
  const zoomed=(await read()).navigation.camera;
  assert.ok(Math.abs((zoomed.x-360)+.07*720*(1-1/zoomed.zoom))<1.6);
  await page.mouse.down();await page.mouse.move(x+72,y-58,{steps:10});await page.mouse.up();await frame();
  const after=await read();
  assert.ok(after.navigation.camera.x<zoomed.x&&after.navigation.camera.y>zoomed.y);
  assert.ok(await tile.evaluate(el=>el.isConnected));
  assert.equal(after.navigation.selectedCell,736);
  assert.equal(after.tick,base.tick);
  assert.equal(after.machines.resource,base.machines.resource);
  await press('n');await map.waitFor({state:'detached'});
  record('Atlas labels, address, anchored wheel and drag without travel or payment',selection);
}

async function race(){
  await press('p');await page.waitForSelector('.course-card');
  const current=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()).currents);
  const held=new Set();
  const hold=async keys=>{
    for(const k of held)if(!keys.includes(k)){await page.keyboard.up(k);held.delete(k);}
    for(const k of keys)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}
  };
  const end=Date.now()+95000;
  let previous=-1,run;
  try{
    while(Date.now()<end){
      run=await current();
      assert.ok(run,'Course was interrupted');
      if(run.result)break;
      const dx=run.target.x-run.pos.x,dz=run.target.z-run.pos.z,dy=run.target.y-run.pos.y;
      const d=Math.hypot(dx,dz);
      if(run.next!==previous){
        previous=run.next;
        if(previous===2)await shot('course');
      }
      if(d>run.heart*.65)await press('k');
      await hold([...(d>run.heart*.74?['w']:[]),...(Math.abs(dy)>1.15?[dy>0?'q':'c']:[])]);
      await page.waitForTimeout(d>10?215:94);
    }
  }finally{await hold([]);}
  assert.ok(run?.result,JSON.stringify(run));assert.ok(run.result.hearts>=1);
  await action('currents:retry');await frame();
  assert.deepEqual((await current()).best,run.result);
  assert.equal((await current()).replay,true);
  await press('l');assert.equal((await current()).replay,false);
  await action('currents:trace');assert.equal((await current()).replay,true);
  await press('p');assert.equal(await current(),null);
  record('Ten gates via steering, elevation, thrust and retry',run.result);
}

async function settlement(){
  await press('n');await action('atlas-center');
  const pick=page.locator('aside [data-action^="atlas-select:"]').first();
  await pick.click();await action('travel-enter');await frame();
  const start=await read(),cell=start.navigation.field.cellId,amber=start.machines.resource;
  for(let i=0;i<3;i++){
    await guide('E');await press('e');
    await page.waitForFunction(count=>JSON.parse(window.render_game_to_text()).navigation.field.world.patches
      .filter(p=>p.discovered).length===count,i+1);
  }
  assert.equal((await read()).path?.founding,'proposal');
  await page.keyboard.down('k');
  try{await page.waitForSelector('[data-action="city-jump:name"]',{timeout:26000});}
  finally{await page.keyboard.up('k');}
  await action('city-jump:name');await page.keyboard.type('Novohrad');
  assert.equal(await page.locator('#city-name').inputValue(),'Novohrad');
  assert.equal((await read()).machines.resource,amber);
  await shot('square');
  await action('city-found');await press('p');await frame();
  const frozen=await read(),time=frozen.navigation.field.world.time;
  assert.ok(Math.abs(frozen.machines.resource-(amber-60))<1e-8);
  assert.equal(frozen.tactics.frozen,true);
  const tip=page.locator('.city-plan button');
  for(const kind of ['open','house','garden','workshop','invite','invite']){
    const building=!['open','invite'].includes(kind);
    const expected=building?'city-layout:'+kind:'city-econ:'+kind;
    assert.equal(await tip.getAttribute('data-action'),expected);
    const before=await read();
    await tip.click();await frame();
    if(building){
      assert.ok((await read()).fieldCamera.construction);
      assert.equal(await tip.getAttribute('data-action'),'city-econ:build');
      await tip.click();
    }
    const after=await read();
    assert.equal(after.navigation.field.world.time,time);
    assert.deepEqual(after.cities.entries,before.cities.entries);
    assert.equal(after.machines.resource,before.machines.resource);
    await action('city-econ:confirm');await frame();
    if(kind==='garden'){await press('F1');await status('help');await press('Escape');await status('game');}
  }
  const plan=await read(),city=plan.cities.entries.at(-1),e=city.economy;
  assert.equal(city.name,'Novohrad');
  assert.equal(plan.navigation.field.world.time,time);
  assert.ok(Math.abs(plan.machines.resource-(amber-140))<1e-8);
  assert.deepEqual([e.residents.length,e.buildings.length,e.cycle,e.treasury,e.food],[4,3,0,4,8]);
  assert.equal(await tip.getAttribute('data-action'),'plan');
  await tip.click();await frame();
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).cities.entries.at(-1).economy.cycle>0,null,{timeout:30000});
  const result=(await read()).cities.entries.at(-1).economy;
  assert.deepEqual([result.cycle,result.treasury,result.food],[1,6,10]);
  await shot('first-city');
  record('Three surveys, paid square, planned buildings, four residents and first cycle',
    {cell,amber:amber-plan.machines.resource,treasury:result.treasury,food:result.food});
}

async function parley(){
  const town=(await read()).cities.entries.find(c=>c.owner.kind==='state');
  await press('n');
  await action('city-select:'+town.id);await action('city-enter:'+town.id);await frame();
  const first=await read(),cost=first.path.visit,amber=first.machines.resource;
  assert.ok(cost.remaining>=80&&cost.price>0);
  await page.locator('.visit-options [data-action="city-jump:trade"]').click();await frame();
  assert.equal((await read()).machines.resource,amber);
  await page.locator('.visit-options [data-action="city-jump:rites"]').click();await frame();
  assert.equal((await read()).path?.id,'pilgrimage');
  await page.keyboard.down('k');
  try{
    await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).path?.rite==='response',null,{timeout:26000});
  }finally{await page.keyboard.up('k');}
  await action('city-jump:reply');await frame();
  const text=await page.locator('.conversion-objection').innerText();
  const reply=text.includes('Paměť')?'memory':text.includes('Smíření')?'peace':'sharing';
  assert.equal((await read()).machines.resource,amber);
  await action('conversion:'+reply);await frame();
  const result=await read(),events=result.cities.entries.find(c=>c.id===town.id).conversion.events;
  assert.equal(events.at(-1).after,1);
  assert.equal(result.machines.resource,amber-20);
  record('Visit and one manually paid answer',{cost,reply});
}

async function starChart(){
  await load('space/native-d3b-ally-suspended');
  await press('r');
  const chart=page.locator('#space-star-map'),target=page.locator('#space-target');
  await press('m');await target.waitFor();
  await page.waitForFunction(()=>{
    const p=JSON.parse(window.render_game_to_text()).space;
    return !p.leg&&p.location.scale==='system'&&!document.querySelector('.space-cue');
  });
  assert.equal(await chart.evaluate(e=>e.open),true);
  await chart.locator('[data-action="star-route:31"]').click();await frame();
  const border=(await read()).starRoute;
  assert.ok(border.restriction.includes('Tichý val'));
  assert.equal(border.stops.at(-1),23);
  await shot('chart');
  await target.selectOption('');await frame();
  assert.equal((await read()).starRoute,null);
  await target.selectOption('5');await frame();
  const course=(await read()).starRoute;
  assert.ok(course.stops.length>=2);
  assert.equal((await read()).space.leg,null);
  let paid=0;
  for(const [index,stop] of course.stops.entries()){
    if(!await chart.evaluate(e=>e.open))await press('m');
    const before=await read();
    assert.equal(before.starRoute.stops[0],stop);
    const next=before.starRoute.next;
    await action('star-go:'+next.id);
    const {leg}=(await read()).space;
    assert.equal(leg.to.systemId,next.id);
    assert.equal(leg.energyPaid,next.price);
    paid+=leg.energyPaid;
    await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).space.leg);
    const atRest=await read();
    assert.equal(atRest.space.location.systemId,next.id);
    assert.equal(atRest.starRoute.stops.length,course.stops.length-index-1);
  }
  assert.equal(paid,course.energy);
  assert.equal((await read()).starRoute.next,null);
  record('Plan, cancel and confirm each interstellar jump',{via:course.stops,paid});
}

async function city(){
  const census=async()=> (await read()).cities.entries.map(c=>[c.id,c.economy?.residents.length,c.economy?.buildings.length]);
  const before=await census();
  await action('city-jump:economy');await action('city-econ:invite');
  await page.waitForSelector('.city-comparison');
  assert.equal(await page.locator('.city-comparison [data-change]').count(),4);
  await shot('city-budget');
  await action('city-econ:cancel');
  await action('city-jump:build');await action('city-econ:kind,garden');
  const lots=await page.locator('.city-lot[aria-label*="volná"]').evaluateAll(list=>list.map(b=>b.dataset.action));
  assert.ok(lots.length);
  const choice=lots.find(n=>n.endsWith(',49')||n.endsWith(',61'))||lots[Math.floor(lots.length/2)];
  await action(choice);
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).fieldCamera?.construction?.focused);
  await shot('city-plot');
  await page.locator('.city-construction>summary').click();await frame();
  assert.equal((await read()).fieldCamera.construction,null);
  assert.deepEqual(await census(),before);
  record('Forecast, cancellation and reversible construction preview',choice);
}

async function ship(){
  await page.setViewportSize({width:1024,height:640});
  await load('commerce/native-sea-crossing');
  await page.waitForSelector('[data-action="commerce:unload"]:enabled');
  assert.equal((await read()).commerceCamera.cargo,true);
  await action('commerce:unload');
  await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).commerceCamera?.cargo===false);
  await shot('sea-return');
  await page.waitForSelector('[data-action="commerce:dock"]:enabled');
  await action('commerce:dock');await frame();
  const s=await read();
  assert.equal(s.commerceCamera,null);
  assert.ok(s.commerce.contracts.some(c=>c.deliveries.some(d=>d.phase==='returned'&&d.delivered)));
  record('Sea delivery unloaded and returned at 1024 × 640');
  await page.setViewportSize({width:1280,height:720});
}

/** Take only the suggested route and the offered action. Test against the
 * ticking simulation, including its full 30-second self-sufficiency wait. */
async function restore(fromFixture=true){
  if(fromFixture)await load('civilization/native-conversion-before-space');
  await press('g');await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).stage===5);
  await status('game');
  const start=Date.now(), clicks=[];
  let reported=false;
  while(Date.now()-start<210000){
    const s=await read(),g=s.path;
    if(s.mode==='won')break;
    assert.ok(g?.restoration,JSON.stringify([s.mode,g]));
    const step=g.restoration.action;
    if(step){
      if(!reported&&step.startsWith('planet-introduce:')){
        await shot('restoration');reported=true;
      }
      await action('restore:'+step);clicks.push(step);
      await frame();
    }else{
      const unit=s.machines.fleet.find(u=>u.id===s.planet.activeMachine);
      if(Math.hypot(unit.pos.x-g.pos.x,unit.pos.z-g.pos.z)>g.radius){
        await page.keyboard.down('k');
        try{
          await page.waitForFunction(()=>{
            const g=JSON.parse(window.render_game_to_text()).path;
            return !g?.moving;
          },null,{timeout:21000});
          assert.ok(!(await read()).path?.blocked);
        }finally{await page.keyboard.up('k');}
      }else{
        await page.waitForFunction(id=>{
          const g=JSON.parse(window.render_game_to_text()).path;
          return !g||g.id!==id||g.restoration?.action;
        },g.id,{timeout:50000});
      }
    }
  }
  const done=await read();
  assert.equal(done.mode,'won');assert.equal(done.planet.stableTime,30);
  assert.equal(clicks.filter(a=>a.startsWith('planet-introduce:')).length,15);
  await shot('planet-won');
  record('Native T0 to T3 and stable climate',{steps:clicks.length,seconds:Math.round((Date.now()-start)/1000)});
}

async function album(){
  await menu();await action('album');await status('album');
  await page.waitForSelector('[data-action="photo:open-8"]:enabled');
  assert.equal(await page.locator('.album-card:enabled').count(),9);
  assert.equal(await page.locator('.album-card img').evaluateAll(async images=>{
    await Promise.all(images.map(i=>i.decode()));return images.filter(i=>i.naturalWidth>0).length;
  }),9);
  const jpeg=async(label,min)=>{
    const [download]=await Promise.all([page.waitForEvent('download'),action('photo:print')]);
    assert.match(download.suggestedFilename(),/\.jpg$/);
    const stream=await download.createReadStream();let size=0;
    for await(const chunk of stream)size+=chunk.length;
    assert.ok(size>min,'Image contains rendered scene data');
    if(evidence&&label==='album')await download.saveAs(join(out,'album.jpg'));
    await download.delete();return size;
  };
  await action('photo:open-0');const single=await jpeg('single',12000);
  await press('Escape');await page.waitForSelector('.album-card');
  record('Album after reload and two JPEG exports',{single,album:await jpeg('album',95000)});
}

async function scan(){
  const before=await read();
  // A stationary nectar plant in the native cold-world save, then a different
  // species via the accessible biology panel. Neither action may spend energy.
  await page.waitForTimeout(320);
  await page.mouse.click(708,452);
  await frame();
  const picked=await read();
  assert.equal(picked.path?.id,'specimen-culture:6');
  assert.equal(picked.path.specimen,picked.spaceSelected);
  await page.locator('#space-biology > summary').click();
  const survey=page.locator('.space-survey');
  assert.equal(await survey.locator('button').count(),6);
  assert.match(await survey.innerText(),/6\/6/);
  const animal=survey.getByRole('button',{name:/Predátor/});
  await animal.click();await frame();
  const chosen=await read();
  assert.equal(chosen.path?.id,'specimen-species:crest');
  assert.equal(chosen.path.specimen,await page.locator('#space-specimen').inputValue());
  assert.equal(chosen.space.expedition.nextAction,before.space.expedition.nextAction);
  await shot('survey');
  await page.locator('#space-biology > summary').click();
  await page.locator('canvas').first().focus();
  record('Pick a visible organism and target a different species without payment');
  let sample;
  for(let i=0;i<12;i++){
    const s=await read();
    sample=s.spaceTargets.find(t=>t.id===s.path?.specimen&&!t.scanned);
    if(sample)break;
    await press('l');
  }
  assert.ok(sample,'Foreign site contains an unscanned species');
  await guide('E');
  assert.equal((await read()).space.expedition.scans.length,before.space.expedition.scans.length);
  await press('e');
  await page.waitForFunction(id=>JSON.parse(window.render_game_to_text()).spaceTargets.some(t=>t.id===id&&t.scanned),sample.id);
  record('Manual scan of the indicated species',sample.key);
}

try{
  await menu();
  const version=await page.evaluate(()=>({
    script:document.querySelector('script[type=module][src*="assets/"]')?.getAttribute('src'),
    testClock:typeof window.advanceTime,
  }));
  if(production){assert.equal(version.testClock,'undefined');assert.ok(version.script);}
  record('Runtime',version);
  if(voyage){
    const inputs={page,shot,press,read,frame,record,action,status,
      take:flags.has('--album')?take:undefined};
    await action('new');await status('game');await frame();
    await inputs.take?.(0);
    await playToTribe(inputs);
    await playToCore({...inputs,settlement,restore});
    if(inputs.take)await album();
  }else await checkpoints();
  assert.deepEqual(errors,[]);
  record('No page, console or HTTP errors');
}catch(e){
  await page.screenshot({path:join(out,'failure.jpg'),quality:80}).catch(()=>{});
  const state=await read().catch(()=>({}));
  errors.push({message:String(e).slice(0,512),mode:state.mode,path:state.path,route:state.currents?.next});
  if(voyage&&evidence&&state.mode==='game'){
    try{
      await action('pause');await action('saves');
      const [save]=await Promise.all([page.waitForEvent('download'),action('export')]);
      await save.saveAs(join(out,'failure.save.json'));await save.delete();
    }catch{ /* A failure to export should not replace the original diagnostic. */ }
  }
  console.error(JSON.stringify(errors).slice(-960));throw e;
}finally{
  await writeFile(join(out,'tides.json'),JSON.stringify({url,checks,errors},null,2));
  await browser.close();
}

async function checkpoints(){
  await editor();await menu();await action('new');await status('game');await frame();
  assert.equal(await page.locator('.current-launch').count(),0);
  await take(0);
  if(flags.has('--lineage'))await playToTribe({page,shot,press,read,frame,record,action,status});
  await load('evolution/spines-reef');await take(1);await reef();
  await load(land);await take(2);await social();
  await load('evolution/creature-social-tribe-start');await take(3);await plan('tribe');await build();
  await load('evolution/earned-civilization-budget');await take(4);await plan('machine');await atlasCheck();
  if(flags.has('--settle')){await settlement();await parley();}
  await load('saves/stable-sandbox');await take(5);
  const biome=(await read()).path?.id;
  await press('l');assert.notEqual((await read()).path?.id,biome);
  await load('geography/sp-009b-economy');await take(6);await city();
  await load('space/native-d3b-ally-suspended');await take(7);
  if(flags.has('--race'))await race();
  if(flags.has('--stars'))await starChart();
  await load('space/native-c3a2-cold-stable');await take(8);await scan();
  await album();await ship();
  if(flags.has('--restore'))await restore();
}
