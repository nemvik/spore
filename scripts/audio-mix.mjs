/** Isolated Chromium Web Audio render. Bundle only the actual audio engine;
 * advance its scheduler against a real OfflineAudioContext without rendering
 * the whole game or adding test hooks to the release. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {build} from 'vite';
import {chromium} from 'playwright';

const built=await build({configFile:false, logLevel:'error', build:{write:false,
  lib:{entry:'src/render/audio.ts',formats:['es']}}});
const moduleURL='data:text/javascript;base64,'+Buffer.from(built[0].output[0].code).toString('base64');
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage();
 // Optional reference excerpt: the shipped graph with a short authored cue
 // sheet. This is a soundcheck, not a claim of a full campaign in 44 seconds.
 if(process.env.SONIC_PREVIEW){
  const take=await page.evaluate(async url=>{
   const {Soundscape}=await import(url);
   const rate=44100,seconds=44,c=new OfflineAudioContext(2,rate*seconds,rate);
   let transport;
   const resume=c.resume.bind(c);
   window.AudioContext=function(){return c;}; c.resume=()=>Promise.resolve();
   window.setInterval=cb=>{transport=cb;return 1;};window.clearInterval=()=>transport=null;
   const sound=new Soundscape({master:.65,ambience:.55,effects:.65,muted:false});
   sound.view('title');sound.start();
   const cues=[
    [6.48,()=>sound.view('explore')],[6.98,()=>{sound.activity(true);sound.play('swim',-.22);}],
    [8.24,()=>sound.play('eat',.30)],[9.77,()=>sound.play('growth')],
    [11.16,()=>sound.play('discover',-.18)],
    [12.96,()=>{sound.stage(1);sound.play('evolve');}],
    [15.94,()=>sound.play('pulse',.21)],
    [18.90,()=>{sound.stage(2);sound.play('land');}],[21.60,()=>sound.play('signal',-.22)],
    [22.95,()=>sound.play('bond',.25)],
    [24.30,()=>sound.stage(3)],[25.51,()=>sound.play('command',.27)],[26.76,()=>sound.play('build',-.28)],
    [29.20,()=>sound.stage(4)],[30.32,()=>sound.play('select')],[31.42,()=>sound.play('success')],
    [33.63,()=>{sound.stage(5);sound.play('jump');}],[36.63,()=>sound.play('arrive')],
    [39.07,()=>sound.play('beacon',-.19)],
   ];
   const stops=[];
   for(let i=1;i*.09<seconds-.03;i++){
    const t=i*.09;
    stops.push(c.suspend(t).then(async()=>{
     while(cues.length&&cues[0][0]<=t)cues.shift()[1]();
     transport?.();await resume();
    }));
   }
   const buffer=await c.startRendering();await Promise.all(stops);
   const l=buffer.getChannelData(0),r=buffer.getChannelData(1),raw=new Float32Array(l.length*2);
   let peak=0;
   for(let i=0;i<l.length;i++){
     raw[2*i]=l[i];raw[2*i+1]=r[i];peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
   }
   const bytes=new Uint8Array(raw.buffer),chunks=[];
   for(let i=0;i<bytes.length;i+=32768) chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+32768))));
   return {peak,chunks};
  },moduleURL);
  assert.ok(take.peak>.02&&take.peak<.921);
  await writeFile(process.env.SONIC_PREVIEW,Buffer.concat(take.chunks.map(s=>Buffer.from(s,'base64'))));
  console.log('Stereo f32le 44100 Hz preview peak:',take.peak);
 }
 const result=await page.evaluate(async url=>{
  const {Soundscape}=await import(url);
  const rate=24000;
  async function render(stress) {
   let advance, clockCount=0, playing=0, high=0, ended=0, clips=0, peakClips=0, events=0;
   const seconds=stress?12:75;
   const c=new OfflineAudioContext(2,rate*seconds,rate);
   const nativeResume=c.resume.bind(c);
   window.AudioContext=function(){ return c; };
   // The offline clock cannot be started by resume(). Only the rendering
   // harness advances it (and calls the game's real scheduler every 90ms).
   c.resume=()=>Promise.resolve();
   window.setInterval=cb=>{advance=cb;clockCount++;return 1;};
   window.clearInterval=()=>{advance=null;clockCount--;};
   const make=c.createOscillator.bind(c),makeBuffer=c.createBufferSource.bind(c);
   c.createOscillator=()=>{
    const n=make();playing++;high=Math.max(high,playing);
    n.addEventListener('ended',()=>{playing--;ended++;});return n;
   };
   c.createBufferSource=()=>{
    const n=makeBuffer(),start=n.start.bind(n);
    n.start=(...args)=>{
     if(!n.loop){events++;clips++;peakClips=Math.max(peakClips,clips);n.addEventListener('ended',()=>clips--);}
     start(...args);
    };
    return n;
   };
   const settings={muted:false,master:1,ambience:1,effects:1};
   const sound=new Soundscape(settings);
   sound.stage(stress?4:2);sound.start();
   const stops=[];
   for(let i=1;i*.09<seconds-.08;i++){
    const t=i*.09;
    stops.push(c.suspend(t).then(async()=>{
     advance?.();
     if (stress && t<seconds-1.4){
      sound.activity(true, i%12<8);
      for(const cue of ['click','strike','eat','hurt','evolve','signal','death'])sound.play(cue,Math.sin(i)*.8);
      if(i%9===0)for(let j=0;j<8;j++)sound.voice({wave:'triangle',frequency:200+j*20,duration:.4,gain:.09});
     }
     if (t>seconds-.6) sound.update({...settings,muted:true});
     await nativeResume();
    }));
   }
   const buffer=await c.startRendering();await Promise.all(stops);
   let peak=0,energy=0,tail=0;
   for(let ch=0;ch<2;ch++){
    const x=buffer.getChannelData(ch);
    for(let i=0;i<x.length;i++){
     peak=Math.max(peak,Math.abs(x[i]));energy+=x[i]*x[i];
     if(i>=x.length-rate*.25)tail=Math.max(tail,Math.abs(x[i]));
    }
   }
   return {seconds,peak,rms:Math.sqrt(energy/(seconds*rate*2)),tail,high,peakClips,ended,events,playing,clips,clockCount};
  }
  return {crowd:await render(true),idle:await render(false)};
 },moduleURL);
 console.log(JSON.stringify(result,null,2));
 for(const r of Object.values(result)){
  assert.ok(Number.isFinite(r.rms) && r.rms>.004 && r.peak<.921);
  assert.equal(r.tail,0);assert.equal(r.clockCount,0);
  assert.equal(r.playing,0);assert.equal(r.clips,0);
  assert.ok(r.high<=38);assert.ok(r.peakClips<=5);
 }
 assert.ok(result.crowd.events>15);assert.ok(result.idle.ended>120);
} finally{await browser.close();}
