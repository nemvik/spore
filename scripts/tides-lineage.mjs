import assert from 'node:assert/strict';

/** Continue the new lineage after its first photo. This run uses the actual
 * page clock and keys, including the time spent waiting for wild grazers.
 * There are no imports, storage writes or fixture substitutions en route. */
export async function playToTribe({page,shot,press,read,frame,record,action,status,take}){
  const wait=ms=>page.waitForTimeout(ms);
  const started=Date.now();
  const summary=()=>page.evaluate(()=>{
    const s=JSON.parse(window.render_game_to_text());
    return {stage:s.stage,mode:s.mode,cue:s.cellPrompt,goal:s.path,health:s.player.health,
      requested:s.creatureStage?.encounter?.requested,
      recharge:Math.max(s.player.cooldown,s.creatureStage?.recharge??0)};
  });
  async function draft(steps){
    await press('Tab');await status('editor');
    for(const step of steps){
      const target=page.locator('.cell-suggestion:enabled');
      await target.waitFor();
      assert.equal(await target.getAttribute('data-action'),step);
      await target.click();
    }
    await status('game');await frame();
  }
  await page.locator('#world').focus();
  let resumed=false;
  for(let turn=0;turn<240;turn++){
    const {cue,stage}=await summary();
    if(stage===1)break;
    assert.ok(cue,'One visible cell instruction is required');
    if(cue.waiting){await wait(130);continue;}
    if(cue.action==='editor'){
      await draft(['add:spines','confirm-editor']);
    }else if(cue.action==='gate'||cue.action==='tend'){
      await press(cue.action==='gate'?'g':'t');
      if(cue.action==='gate')await status('game');
      await wait(220);
    }else{
      const keys=cue.action==='feed'?['Space']:cue.keys.map(k=>k.toLowerCase());
      for(const key of keys)await page.keyboard.down(key);
      await wait(162);
      for(const key of keys)await page.keyboard.up(key);
      await wait(65);
    }
    if(!resumed&&cue.action==='feed'&&(await read()).cellGrowth.nutrition===1){
      await action('save');await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('.menu-continue').click();await status('game');
      assert.equal((await read()).cellGrowth.nutrition,1);
      resumed=true;
    }
  }
  const reef=await read();
  assert.ok(resumed);
  assert.equal(reef.stage,1);assert.equal(reef.player.generation,2);
  record('New cell, first bite, reload, evolution and reef',reef.player.genome.parts.map(p=>p.kind));
  await take?.(1);
  let held=false,last='',changed=Date.now(),gifts=0,coast=false,replies=0;
  const release=async()=>{if(held)await page.keyboard.up('k');held=false;};
  try{
    while(Date.now()-started<360000){
      const s=await summary(),g=s.goal;
      if(s.mode==='won')break;
      if(s.mode==='passage'){await release();await status('game');continue;}
      assert.equal(s.mode,'game');
      if(!coast&&s.stage===2){
        coast=true;
        const land=await read();assert.equal(land.player.generation,3);
        assert.ok(['legs','lungs'].every(kind=>land.player.genome.parts.some(p=>p.kind===kind)));
        record('All three reef sites, land body and crossing',{gifts,health:s.health});
        if(take){await release();await take(2);continue;}
      }
      const mark=[s.stage,g?.id,g?.key,s.requested].join('/');
      if(last!==mark){last=mark;changed=Date.now();}
      assert.ok(Date.now()-changed<32000,'No progress at '+mark+' '+g?.hint);
      if(held&&(!g?.moving||g.key))await release();
      if(s.requested&&!g?.id.startsWith('partner-')){
        if(s.recharge>0){await wait(Math.min(1800,Math.ceil(s.recharge*1000)+75));continue;}
        const response=page.locator('.species-response kbd');
        const key=await response.innerText();
        assert.match(key,/^[1-4]$/);
        await press(key);replies++;
      }else if(g?.key){
        if(g.key==='Tab')await draft(['add:legs','add:lungs','confirm-editor']);
        else if(g.key==='B'){
          if(!gifts){await shot('first-offer');await action('reef-gift:'+g.ration);}
          else await press('b');
          gifts++;
        }else await press(g.key==='Mezerník'?'Space':g.key.toLowerCase());
      }else if(g&&!held){
        await page.keyboard.down('k');held=true;
      }
      await wait(167);
    }
  }finally{await release();}
  const end=await read();
  assert.equal(end.mode,'won');assert.equal(end.creatureStage.completed,'social');
  assert.equal(end.creatureStage.nests.filter(n=>n.outcome==='friend').length,3);
  assert.ok(replies>=3);
  await action('continue-era');await status('game');await frame();
  const tribe=await read();
  assert.equal(tribe.stage,3);
  assert.deepEqual(tribe.player.genome,end.player.genome);
  assert.ok(tribe.tribe.members.length>0);
  await shot('first-tribe');await take?.(3);
  record('Continuous new lineage from origin to tribe',{seconds:Math.round((Date.now()-started)/1000),replies,members:tribe.tribe.members.length});
}
