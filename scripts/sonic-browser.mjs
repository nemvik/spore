/** Production, native actions, no game hooks. The meter is a passive branch
 * of the final stereo output. Set SONIC_CAPTURE=1 for short stereo f32 clips. */
import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir, writeFile} from 'node:fs/promises';
import {preview} from 'vite';
import {chromium} from 'playwright';

const capture = process.env.SONIC_CAPTURE === '1';
const out = path.resolve(process.env.SONIC_OUTPUT ?? 'evidence/audio/production');
await mkdir(out,{recursive:true});
const server = await preview({preview:{host:'127.0.0.1', port:5344},logLevel:'error'});
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport:{width:1024,height:640}});
const checks = {}, errors = [];
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.setDefaultTimeout(90000);
await page.addInitScript(()=>{
 const qa = window.audioProbe = {parts:[],count:0,created:0,active:0,max:0,events:[],finished:0};
 const original = AudioNode.prototype.connect;
 AudioNode.prototype.connect = function(...args) {
   const result = original.apply(this,args);
   const c = this.context;
   if (args[0] === c.destination && !qa.context) {
     qa.context = c;
     // Test probe only. Leave the original destination intact and the output
     // of this branch at zero. No capture APIs or network in the game.
     const meter=c.createScriptProcessor(8192,2,2);
     meter.onaudioprocess=e=>{
       const left=e.inputBuffer.getChannelData(0), right=e.inputBuffer.getChannelData(1);
       const block=new Float32Array(16384);
       for(let i=0;i<8192;i++){block[2*i]=left[i];block[2*i+1]=right[i];}
       qa.parts.push(block);if(qa.parts.length>180)qa.parts.shift();qa.count++;
     };
     original.call(this,meter);original.call(meter,c.destination);qa.node=meter;
   }
   return result;
 };
 const Native = window.AudioContext;
 window.AudioContext = class extends Native {
   constructor(){super();qa.created++;}
   createOscillator(){
     const n=super.createOscillator();qa.active++;qa.max=Math.max(qa.max,qa.active);
     n.addEventListener('ended',()=>qa.active--);return n;
   }
   createBufferSource(){
     const n=super.createBufferSource(), start=n.start.bind(n);
     n.start=(...args)=>{
       if(!n.loop){
        qa.events.push({time:this.currentTime,duration:n.buffer.duration,rate:n.playbackRate.value});
        n.addEventListener('ended',()=>qa.finished++);
       }
       start(...args);
     };
     return n;
   }
 };
});
const action = name=>page.locator('button[data-action="'+name+'"]:visible').first().click();
const read = ()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const probe = ()=>page.evaluate(()=>{
 const q=window.audioProbe;
 return {created:q.created,rate:q.context?.sampleRate,state:q.context?.state,clock:q.context?.currentTime,
   attached:!!q.node,events:q.events.length,finished:q.finished,active:q.active,max:q.max,seenBlocks:q.count};
});
const begin = ()=>page.evaluate(()=>window.audioProbe.parts.length=0);
async function measure(name, duration, loud=true, record=false) {
 const mark = (await probe()).clock;
 await page.waitForFunction(end=>window.audioProbe.context.currentTime>=end, mark + duration);
 const m = await page.evaluate(()=>{
  const q=window.audioProbe;
  let energy=0, peak=0, diff=0;
  for(const x of q.parts)for(let i=0;i<x.length;i+=2){
    energy+=x[i]**2+x[i+1]**2;diff+=(x[i]-x[i+1])**2;
    peak=Math.max(peak,Math.abs(x[i]),Math.abs(x[i+1]));
  }
  return {blocks:q.parts.length,peak,rms:Math.sqrt(energy/(16384*q.parts.length)),stereo:Math.sqrt(diff/(8192*q.parts.length))};
 });
 checks[name]={...m,...await probe()}; console.log(name,checks[name]);
 assert.ok(m.blocks>2 && Number.isFinite(m.rms));
 assert.ok(m.peak<.93);assert.ok(loud ? m.rms>.00005 : m.peak===0);
 if(record && capture) {
  const encoded = await page.evaluate(()=>{
    const packets = window.audioProbe.parts.slice();
    return packets.map(p=>btoa(String.fromCharCode(...new Uint8Array(p.buffer))));
  });
  await writeFile(path.join(out,name+'.f32'),Buffer.concat(encoded.map(s=>Buffer.from(s,'base64'))));
 }
}
async function configure(name,value) {
 await action('pause');
 const input=page.locator('[data-setting="'+name+'"]');
 if(name==='muted') await input.setChecked(value);
 else {await input.focus();await input.press(value?'End':'Home');}
 await action('close');
 await page.waitForFunction(()=>window.audioProbe.context.state==='running');await page.waitForTimeout(650);await begin();
}
try{
 await page.addInitScript(()=>localStorage.setItem('lumavora:settings',JSON.stringify({quality:'low',reducedMotion:true})));
 await page.goto(server.resolvedUrls.local[0]);await page.waitForSelector('#start-btn');
 assert.equal(await page.evaluate(()=>typeof window.advanceTime),'undefined');
 assert.equal((await probe()).created,0);
 await action('theme');await page.waitForFunction(()=>audioProbe.count>3,null,{timeout:12000});
 assert.equal((await probe()).attached,true);
 await measure('title',capture?10:2,true,true);assert.ok(checks.title.stereo>.0002);
 await action('theme');await page.waitForFunction(()=>audioProbe.context.state==='suspended');
 const t=(await probe()).clock; await page.waitForTimeout(320);assert.equal((await probe()).clock,t);
 await action('new');await action('cell-guide');await begin();
 await page.keyboard.down('w');await page.keyboard.down('Space');
 await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).player.meals>=1);
 await page.keyboard.up('w');
 await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).player.meals>=2);
 await page.keyboard.up('Space');
 await measure('swim',capture?5:.9,true,true);assert.ok(checks.swim.events>=3);
 await configure('effects',0); const noFx = (await probe()).events;
 await action('editor'); await measure('workshop',1.8);assert.equal(checks.workshop.events,noFx);await action('cancel-editor');
 await configure('ambience',0);await measure('silent',.8,false);
 await configure('effects',1);await action('editor');await measure('click',.7);
 assert.equal(checks.click.events,noFx+1);assert.equal(checks.click.finished,checks.click.events);
 await action('cancel-editor');
 await configure('ambience',1);await configure('muted',true);
 const muted=(await probe()).events;await action('editor');await measure('muted',.7,false);
 assert.equal(checks.muted.events,muted);await action('cancel-editor');
 await configure('muted',false);await configure('master',0);await measure('masterZero',.8,false);
 await configure('master',1);
 await action('pause');await action('saves');
 await page.locator('#import-save').setInputFiles('tests/fixtures/space/native-c1-in-flight.save.json');
 await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='game');
 await begin();
 const events=(await probe()).events;
 await page.keyboard.down('b');
 await page.waitForFunction(()=>{const p=JSON.parse(window.render_game_to_text()).space.location.pos;return Math.hypot(p.x,p.y,p.z)<1e-5;});
 await page.keyboard.up('b');await measure('space',capture?8:2,true,true);
 assert.ok(checks.space.events>=events+2);
 assert.equal(checks.space.created,1);assert.ok(checks.space.max<=32);
 // Headless shell exposes no desktop tab switch. Drive its DOM visibility
 // signal explicitly; game pause and Web Audio suspension are real.
 await page.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true});
   document.dispatchEvent(new Event('visibilitychange'));
 });
 await page.waitForFunction(()=>audioProbe.context.state==='suspended');
 const frozen=(await probe()).clock;
 await page.waitForTimeout(400);
 await page.evaluate(()=>{
   delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
 });
 checks.hidden={simulatedVisibility:true,mode:(await read()).mode,...await probe()};
 assert.equal(checks.hidden.mode,'pause');assert.equal(checks.hidden.clock,frozen);
 await action('close');await page.waitForFunction(()=>audioProbe.context.state==='running');
 assert.deepEqual(errors,[]);
 console.log('PASS');
} catch(e) {
 console.error(await probe(),errors);throw e;
} finally {
 await writeFile(path.join(out,'probe.json'),JSON.stringify({checks,errors},null,2));
 await browser.close(); await server.close();
}
