import assert from 'node:assert/strict';

/** Continue the very same new lineage in real time, without importing a
 * fixture. The only acceleration used here is the ordinary in-game U key. */
export async function playToCore({page,shot,press,read,frame,record,action,status,settlement,restore,take}){
  const first=await read(), started=Date.now();
  const wait=ms=>page.waitForTimeout(ms);
  const mark=async title=>{
    const s=await read();
    assert.equal(s.seed,first.seed);
    assert.deepEqual(s.player.genome,first.player.genome);
    record(title,{stage:s.stage,seconds:Math.round((Date.now()-started)/1000),
      amber:Math.floor(s.machines?.resource??0),generation:s.player.generation});
  };
  async function until(label,ready,seconds=75,key=''){
    const end=Date.now()+seconds*1000;
    if(key)await page.keyboard.down(key);
    try{
      while(Date.now()<end){
        const s=await read();
        if(ready(s))return s;
        assert.equal(s.mode,'game',label);
        await wait(key==='k'?110:360);
      }
      throw Error('Timed out during '+label);
    }finally{if(key)await page.keyboard.up(key);}
  }
  async function arrange(){
    await press('p');await press('l');await press('p');
  }
  async function home(){
    await action('tribe-all');await action('tribe-retreat');
    await until('return to camp',s=>s.tribe.members.every(u=>!u.orders.length),90,'u');
    const t=(await read()).tribe.elapsed;
    await until('dinner',s=>s.tribe.elapsed>=t+5,10,'u');
    await action('tribe-home');await wait(550);
  }
  async function harvest(goal){
    for(let i=0;i<20&&(await read()).tribe.food<goal;i++){
      await arrange();
      const t=(await read()).tribe.elapsed;
      await until('harvest',s=>s.tribe.elapsed>=t+15,29,'u');
    }
    await home();
    assert.ok((await read()).tribe.food>=goal-9);
  }
  await action('tribe-all');await action('tribe-recruit');
  await harvest(136);
  await action('tribe-all');await action('tribe-home');await wait(600);
  await action('tribe-build:drum');
  const huts=(await read()).tribe.huts.length;
  for(const [x,y] of [[820,326],[780,430],[802,403],[540,360],[480,380],[541,288],[510,397],[600,244]]){
    await page.mouse.move(x,y);await frame();
    if(await page.locator('.build-site:not(.blocked)').count()===0)continue;
    await page.mouse.click(x,y);await frame();
    if((await read()).tribe.huts.length>huts)break;
  }
  await until('instrument workshop',s=>s.tribe.unlocked.includes('drum'),55,'u');
  await home();await action('tribe-equip:drum');await frame();
  assert.ok((await read()).tribe.members.every(u=>u.tool==='drum'));
  await page.mouse.click(238,237);
  for(let i=0;i<5;i++){
    if((await read()).tribe.food<30)await harvest(54);
    await action('tribe-all');await frame();
    const advice=()=>page.locator('.command-tip').getAttribute('data-suggest');
    // Raiders can interrupt a visit. Replace casualties at camp, then let
    // injured visitors recover before setting out for the next village.
    if((await read()).tribe.members.some(m=>m.health<55)){
      const t=(await read()).tribe.elapsed;
      await until('recovery at camp',s=>s.tribe.elapsed>t+40||s.tribe.members.every(m=>m.health>=85),50,'u');
    }
    for(let n=0;n<3&&(await advice())==='tribe-recruit';n++){
      if((await read()).tribe.food<42)await harvest(65);
      await action('tribe-recruit');await action('tribe-all');
      await action('tribe-equip:drum');await frame();await page.mouse.click(238,237);
    }
    await action('tribe-all');await frame();
    const proposal=await advice();
    assert.match(proposal,/^tribe-socialize:/);
    const id=Number(proposal.split(':')[1]);
    await action(proposal);
    const result=await until('alliance '+id,s=>s.tribe.neighbours.find(n=>n.id===id).resolved,118);
    assert.equal(result.tribe.neighbours.find(n=>n.id===id).resolved,'allied');
    record('Alliance '+id,{members:result.tribe.members.length,food:Math.floor(result.tribe.food)});
    await home();
  }
  await mark('Five allied neighbours');await shot('allies');
  await action('tribe-next');await until('machine era',s=>s.stage===4);

  const factory=async carrier=>{
    await action('machine-editor:'+carrier);
    const name=page.locator('[data-genome="name"]');
    await name.fill(carrier==='tank'?'Vrba':'Vážka');await name.press('Tab');
    await action('confirm-editor');await frame();
    const id=(await read()).machines.fleet.at(-1).id;
    await action('machine-select:'+id);
  };
  const settleRegion=async r=>{
    await action('machine-region:'+r.id);
    const settled=s=>s.machines.regions.find(a=>a.id===r.id).owner==='player';
    const loaded=s=>s.machines.fleet.some(u=>u.cargo>0);
    // U stops at each delivery. Wait for the next paid load before
    // pressing again, exactly as with the on-screen speed control.
    for(let i=0;i<3;i++){
      const ready=await until('load for '+r.id,s=>settled(s)||loaded(s),95);
      if(settled(ready))break;
      const arrival=await until('unload at '+r.id,s=>settled(s)||!loaded(s),95,'u');
      if(settled(arrival))break;
    }
    assert.ok(settled(await read()));
    await mark('Settlement of '+r.identity);
  };
  await factory('tank');await frame();await take?.(4);await arrange();
  const base=(await until('first source',s=>s.machines.springs.some(x=>x.owner==='player'),65,'u')).machines;
  for(const r of base.regions.filter(r=>!r.airOnly))await settleRegion(r);
  const another=(await read()).machines.springs.find(x=>x.owner==='neutral');
  await action('machine-capture:'+another.id);
  await until('second source',s=>s.machines.springs.filter(x=>x.owner==='player').length===2,70,'u');
  await until('aircraft materials',s=>s.machines.resource>=112,90,'u');
  await factory('air');await settleRegion(base.regions.find(r=>r.airOnly));
  await until('all regions',s=>s.machines.completed,20);
  await until('founding and town budget',s=>s.machines.resource>=140,75,'u');
  await mark('Two vehicles and three regions');

  await settlement();
  // Towns are visited before terraforming, so plate 7 precedes plate 6.
  await take?.(6,6);
  await action('travel-home');await frame();
  await until('civic and ship budget',s=>s.machines.resource>=900,330,'u');
  const cities=(await read()).cities.entries.filter(c=>c.owner.kind==='state');
  for(const {id,name} of cities){
    await press('n');await action('city-select:'+id);await action('city-enter:'+id);await frame();
    const before=await read(),cost=before.path.visit.remaining;
    await page.locator('.visit-options [data-action="city-jump:rites"]').click();await frame();
    for(let i=0;i<8;i++){
      const s=await until('walk to assembly',s=>['response','final'].includes(s.path?.rite),38,'k');
      await action('city-jump:reply');await frame();
      if(s.path.rite==='final'){
        await action('conversion:offer');await action('conversion:cancel');
        assert.equal((await read()).cities.entries.find(c=>c.id===id).owner.kind,'state');
        await action('conversion:offer');await action('conversion:confirm');await frame();
        break;
      }
      const objection=await page.locator('.conversion-objection').innerText();
      const choice=objection.includes('Paměť')?'memory':objection.includes('Smíření')?'peace':'sharing';
      await action('conversion:'+choice);await frame();
      assert.equal((await read()).cities.entries.find(c=>c.id===id).conversion.events.at(-1).after,i+1);
    }
    const now=await read();
    assert.equal(now.cities.entries.find(c=>c.id===id).owner.kind,'lineage');
    assert.ok(Math.abs(before.machines.resource-now.machines.resource-cost)<1e-4);
    record('Joined '+name,cost);
  }
  await action('travel-home');await frame();await mark('Unified planet');
  await restore(false);await action('sandbox');await status('game');await frame();
  await mark('Stable T3 and open play');await take?.(5,7);

  await action('ship-open');await action('ship:new');await frame();
  const field=async(key,value)=>{
    const control=page.locator('[data-ship="'+key+'"]');
    await control.fill(String(value));await control.press('Tab');
  };
  await field('name','Rosnička');await field('scale.x',1.5);await field('scale.z',2.1);
  await action('ship:select,left');await field('position.x',-2.2);await field('yaw',-25);
  await action('ship:select,right');await field('position.x',2.2);await field('yaw',25);
  await action('ship:add,fin');await field('position.y',1.5);await field('position.z',.8);await field('scale.x',.6);
  await action('ship:save');
  const ship=(await read()).shipStudio.entries.find(e=>e.blueprint.name==='Rosnička');
  await action('ship:use,'+ship.id);await frame();
  if(await page.locator('[data-action="ship-return"]').count()){
    await action('ship-return');await frame();
    await until('return to dock',s=>s.path?.dock,30,'k');
    await action('ship-dock');await frame();
  }
  await action('ship-confirm');await frame();
  assert.equal((await read()).space.ship.creation.blueprint.name,'Rosnička');
  const choose=async prefix=>{
    const button=page.locator('button[data-action^="'+prefix+'"]').first();
    await action(await button.getAttribute('data-action'));await frame();
  };
  await choose('space-economy:deposit|');await choose('space-economy:deposit|');
  assert.equal((await read()).space.economy.balance,40);
  await mark('Built ship and paid expedition deposit');
  await action('space-launch');await frame();
  const space=async()=>(await read()).space;
  const landed=async scale=>until('arrival '+scale,s=>!s.space.leg&&s.space.location?.scale===scale,22);
  await landed('surface');
  const change=async(up,scale)=>{await action(up?'space-up':'space-down');await landed(scale);};
  const down=async(count=2)=>{
    await change(false,'orbit');if(count===2)await change(false,'surface');
  };
  const ascend=async()=>{
    if((await space()).location.scale==='surface'){
      await until('gain height',s=>s.space.location.pos.y>=20,15,'q');
      await change(true,'orbit');
    }
    if((await space()).location.scale==='orbit')await change(true,'system');
  };

  const chart=async()=>{
    if(!await page.locator('#space-star-map[open]').count())await press('m');
    await page.locator('#space-target').waitFor();
  };
  const course=async(index,end=index)=>{
    await ascend();await chart();
    await page.locator('[data-action="star-route:'+index+'"]').click();await frame();
    const route=(await read()).starRoute;
    if(route.passage>=0)await shot('shortcut');
    let paid=0;
    for(const i of route.stops){
      await chart();
      const next=await until('ready to jump',s=>s.starRoute?.next&&!s.starRoute.next.reason,30);
      assert.equal(next.starRoute.stops[0],i);
      await action('star-go:'+next.starRoute.next.id);
      const leg=(await space()).leg;
      assert.equal(leg.to.systemId,next.starRoute.next.id);
      assert.equal(leg.energyPaid,next.starRoute.next.price);
      assert.equal(leg.passage?.kind==='wormhole',next.starRoute.next.passage);
      paid+=leg.energyPaid;
      await landed('system');
    }
    if(await page.locator('#space-star-map[open]').count())await press('m');
    assert.equal(paid,route.energy);
    assert.ok((await space()).location.systemId.endsWith(':star-'+end));
    record('Arrival '+end,{stops:route.stops,paid});
  };
  const interact=async()=>{
    await page.locator('.path-offer[data-action^="site:"]').click();
    await frame();
  };
  const site=async id=>{
    await until('site '+id,s=>s.path?.id===id,5);
    await until('approach '+id,s=>s.path?.site&&!s.path.moving,25,'k');
    await interact();
  };
  await course(5);await down(1);await take?.(7);await change(false,'surface');await site('passage');
  await course(20);await down();await site('memory');
  const society=Number((await space()).discoveries.society.planetId.match(/:star-(\d+):planet/)[1]);
  await course(society);await down();await site('society');await interact();await interact();
  await choose('space-discovery:accept-patronage|');await choose('space-discovery:support|');
  assert.equal((await space()).economy.balance,0);
  await mark('Assisted the young society');
  await course(31,23);await down(1);
  await choose('space-core:contact|');await choose('space-core:diplomacy|');
  await course(31);await down();await site('core');
  await until('lineage imprint',s=>s.path?.id==='imprint',6);
  await interact();await status('lens');await shot('ancestry');await press('Escape');await status('game');
  await take?.(8);await mark('Imprint and climate reward');
  await course(24);await down();
  await until('descent',s=>s.space.location.pos.y<=6,12,'c');
  await choose('space-core:root|');
  const end=await space();
  assert.equal(end.core.actions.at(-1).kind,'root');
  assert.equal(end.core.actions.at(-1).planetId,end.location.planetId);
  await mark('Restored foreign climate with the core reward');
  await action('save');await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.menu-continue').click();await status('game');
  assert.deepEqual((await space()).core,end.core);
  await mark('Reloaded same lineage after the core');
}
