import { afterEach, describe, expect, it, vi } from 'vitest';
import { musicPhrase, midiFrequency, SCORE_CYCLE, type ScoreMood } from '../src/render/music-score';
import { Soundscape, speciesCombatVoiceRecipe } from '../src/render/audio';
import type { Settings, Stage } from '../src/game/types';

describe('original background score',()=>{
 const stages:Stage[]=[0,1,2,3,4,5];
 const moods:ScoreMood[]=['title','explore','arrival','danger','engaged','workshop'];
 it('opens with the four-note tide and gives each stage its own ensemble and gait',()=>{
  const title=musicPhrase(0,0,'title').notes.filter(n=>n.instrument==='melody');
  expect(title.slice(0,4).map(n=>n.midi)).toEqual([62,69,67,64]);
  const ensembles=new Set<string>();
  for(const stage of stages){
   const {notes}=musicPhrase(stage), melody=notes.filter(n=>n.instrument==='melody');
   expect(new Set(notes.map(n=>n.instrument))).toEqual(new Set(['melody','harp','bass','pulse','strings']));
   expect(new Set(melody.map(n=>n.midi)).size).toBeGreaterThanOrEqual(5);
   expect(new Set(notes.filter(n=>n.instrument==='bass').map(n=>n.midi)).size).toBeGreaterThanOrEqual(4);
   expect(melody.some((n,i)=>i>0&&n.beat>melody[i-1].beat+melody[i-1].duration+.2)).toBe(true);
   ensembles.add(JSON.stringify(notes.filter(n=>n.beat<4).map(n=>[n.voice,n.beat])));
  }
  expect(ensembles.size).toBe(stages.length);
  expect(midiFrequency(69)).toBe(440);
 });
 it('returns to the tonic after 64 bars without repeating a statement or using game randomness',()=>{
  const random=vi.spyOn(Math,'random');
  try {
   for(const stage of stages){
    const lines=new Set<string>();
    for(let v=0;v<SCORE_CYCLE;v++){
     const phrase=musicPhrase(stage,v);
     const line=phrase.notes.filter(n=>n.instrument==='melody');
     lines.add(JSON.stringify(line.map(n=>[n.beat,n.midi])));
     if(v===SCORE_CYCLE-1)expect(line.at(-1)!.midi).toBe(line[0].midi);
    }
    expect(lines.size).toBe(8);
    expect(musicPhrase(stage,SCORE_CYCLE)).toEqual(musicPhrase(stage));
   }
   expect(random).not.toHaveBeenCalled();
  } finally {random.mockRestore();}
 });
 it('switches moods on a shared clock, with bounded voices and no notes leaking across bars',()=>{
  for(const stage of stages){
   const {bpm,beats}=musicPhrase(stage);
   expect(beats).toBe(32);
   for(const mood of moods)for(let v=0;v<SCORE_CYCLE;v++){
    const phrase=musicPhrase(stage,v,mood);
    expect([phrase.bpm,phrase.beats]).toEqual([bpm,beats]);
    expect(phrase.notes.every((n,i,a)=>
     n.beat>=0&&n.beat<beats&&(!i||n.beat>=a[i-1].beat)&&
     n.duration>0&&n.duration<4&&n.beat+n.duration<=4*(1+Math.floor(n.beat/4))+1e-8&&
     n.gain>0&&n.gain<.13&&Math.abs(n.pan)<=1&&
     midiFrequency(n.midi)>20&&midiFrequency(n.midi)<1500&&
     [0,2,4,5,7,9,11].includes(n.midi%12))).toBe(true);
    const pulses=phrase.notes.filter(n=>n.instrument==='pulse');
    if(mood==='workshop')expect(pulses).toHaveLength(0);
    if(mood==='danger')expect(pulses.length).toBeGreaterThan(30);
    expect(phrase.notes.length).toBeLessThan(180);
   }
  }
 });
 it('distinguishes all four combat actions from one another',()=>{
  const recipes=(['bite','charge','strike','spit'] as const).map(speciesCombatVoiceRecipe);
  expect(new Set(recipes.map(r=>JSON.stringify(r))).size).toBe(4);
  for(const recipe of recipes){expect(recipe.duration).toBeLessThan(.3);expect(recipe.gain).toBeLessThanOrEqual(.12);}
 });
});

import { audioHarness } from './fixtures/audio';
import { safetyCurve } from '../src/render/sound-room';

afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});

describe('Web Audio music lifecycle',()=>{
 it('schedules finite envelopes and disconnects every completed note and both air layers',()=>{
  const {sound,notes,beds,advance}=audioHarness();sound.start();
  expect(notes().length).toBeGreaterThan(0);expect(notes().length).toBeLessThan(10);
  expect(beds()).toHaveLength(2);expect(vi.getTimerCount()).toBe(1);
  for(const note of notes()){
   const at=note.start.mock.calls[0][0],end=note.stop.mock.calls[0][0];
   expect(at).toBeGreaterThanOrEqual(0);expect(at).toBeLessThanOrEqual(.44);
   expect(end).toBeGreaterThan(at);expect(end-at).toBeLessThan(4);
   const envelope=note.connect.mock.calls[0][0];
   expect(envelope.gain.setValueAtTime).toHaveBeenCalledWith(0,at);
   note.end();expect(note.disconnect).toHaveBeenCalledOnce();expect(envelope.disconnect).toHaveBeenCalledOnce();
  }
  const count=notes().length;sound.start();sound.start();vi.advanceTimersByTime(300);
  expect(vi.getTimerCount()).toBe(1);expect(notes()).toHaveLength(count);
  advance(.35);advance(.70);expect(notes().length).toBeGreaterThan(count);
  sound.dispose();
  for(const bed of beds())expect(bed.disconnect).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
 });
 it('honors ambience/master/mute and never queues disabled music or delayed returns',()=>{
  for(const setting of ['ambience','master','muted'] as const){
   const {c,sound,settings,notes,beds,gains,advance}=audioHarness();sound.start();const first=notes();
   sound.update({...settings,[setting]:setting==='muted'?true:0});
   expect(vi.getTimerCount()).toBe(0);
   for(const n of [...first,...beds()])expect(n.stop).toHaveBeenLastCalledWith();
   expect(gains()[setting==='ambience'?1:0].gain.value).toBe(0);
   advance(45);expect(notes()).toHaveLength(first.length);
   sound.update(settings);expect(vi.getTimerCount()).toBe(1);
   expect(notes().length).toBeGreaterThan(first.length);expect(notes().length).toBeLessThan(first.length+10);
   expect(notes()[first.length].start.mock.calls[0][0]).toBeCloseTo(45.05);
   sound.dispose();expect(c.close).toHaveBeenCalledOnce();
  }
 });
 it('keeps effects available at zero music volume, with separate bounded voices and no music timer',()=>{
  const {sound,settings,notes,clips,beds}=audioHarness();sound.update({...settings,ambience:0});sound.start();
  expect(notes()).toHaveLength(0);expect(beds()).toHaveLength(0);expect(vi.getTimerCount()).toBe(0);
  sound.play('eat');sound.play('eat');expect(clips()).toHaveLength(1);
  const recipe=speciesCombatVoiceRecipe('spit');sound.voice(recipe);expect(notes()).toHaveLength(1);
  expect(notes()[0].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(recipe.endFrequency,recipe.duration);
 });
 it('unlocks without allocating music when initially muted; picks up the chosen stage',()=>{
  const {c,sound,settings,notes,beds}=audioHarness();sound.update({...settings,muted:true});sound.stage(4);sound.start();
  expect(notes()).toHaveLength(0);expect(beds()).toHaveLength(0);expect(vi.getTimerCount()).toBe(0);
  c.currentTime=7;sound.update(settings);expect(vi.getTimerCount()).toBe(1);expect(notes().length).toBeGreaterThan(0);
  expect(notes()[0].start.mock.calls[0][0]).toBeCloseTo(7.05);
 });
 it('freezes the music clock across pause without stale actions or a duplicate timer',()=>{
  const {c,sound,notes,clips,advance}=audioHarness();sound.start();const count=notes().length;
  sound.play('eat');sound.pause(true);sound.play('hurt');
  expect(clips()).toHaveLength(1);expect(clips()[0].disconnect).toHaveBeenCalledOnce();
  expect(c.suspend).toHaveBeenCalledOnce();expect(vi.getTimerCount()).toBe(0);
  const resumed=c.resume.mock.calls.length;
  vi.advanceTimersByTime(60000);sound.start();expect(c.resume).toHaveBeenCalledTimes(resumed);
  expect(notes()).toHaveLength(count);
  sound.pause(false);expect(vi.getTimerCount()).toBe(1);expect(notes()).toHaveLength(count);
  advance(.35);advance(.70);expect(notes().length).toBeGreaterThan(count);
 });
 it('skips stale notes after a scheduling stall and does not repeat attacks on mood changes',()=>{
  const {sound,notes,advance}=audioHarness();sound.start();const count=notes().length;
  sound.activity(true,true);advance(.01);sound.activity(false);advance(.02);
  expect(notes()).toHaveLength(count);
  advance(600);const created=notes().slice(count);expect(created.length).toBeLessThan(10);
  for(const note of created)expect(note.start.mock.calls[0][0]).toBeGreaterThanOrEqual(600);
 });
 it('crossfades once per stage, stops the old tail and resets on same-stage replacement',()=>{
  const {sound,notes,beds}=audioHarness();sound.stage(3);sound.start();
  const first=notes(),firstPitch=first[0].frequency.setValueAtTime.mock.calls[0][0];
  sound.stage(3);expect(notes()).toHaveLength(first.length);
  sound.stage(5);expect(vi.getTimerCount()).toBe(1);
  expect(beds()[0].stop).toHaveBeenCalledWith(.32);beds()[0].end();
  for(const n of first)expect(n.stop).toHaveBeenLastCalledWith();
  expect(notes()[first.length].frequency.setValueAtTime.mock.calls[0][0]).not.toBe(firstPitch);
  sound.stage(5,true);expect(beds()).toHaveLength(6);expect(beds()[2].disconnect).toHaveBeenCalledOnce();
 });
 it('crossfades the opt-in title into a new game without launching a second title room',()=>{
  const {sound,beds}=audioHarness();
  sound.view('title');sound.start();expect(beds()).toHaveLength(2);
  sound.stage(0,true);sound.view('explore');
  expect(beds()).toHaveLength(4);
  expect(beds()[0].stop).toHaveBeenCalledWith(.32);
  expect(vi.getTimerCount()).toBe(1);sound.dispose();
 });
 it('keeps unity around zero and bounds overload at the master output',()=>{
  const curve=safetyCurve();
  expect(curve[2048]).toBe(0);expect(curve[2304]).toBeCloseTo(.375,5);
  expect(Math.min(...curve)).toBeGreaterThan(-.921);expect(Math.max(...curve)).toBeLessThan(.921);
  expect([...curve].every((v,i)=>i===0||v>=curve[i-1])).toBe(true);
 });
 it('fails silent on a browser without an output device',()=>{
  const {sound}=audioHarness();vi.stubGlobal('AudioContext',function(){throw Error('No output');});
  expect(sound.start()).toBe(false);sound.play('eat');sound.stage(3);sound.pause(true);
  expect(vi.getTimerCount()).toBe(0);
 });
});
