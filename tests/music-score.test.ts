import { afterEach, describe, expect, it, vi } from 'vitest';
import { musicPhrase, midiFrequency } from '../src/render/music-score';
import { Soundscape, speciesCombatVoiceRecipe } from '../src/render/audio';
import type { Settings, Stage } from '../src/game/types';

describe('original background score',()=>{
 it('has an articulated melody, harmony, bass and rests in every stage',()=>{
  for(const stage of [0,1,2,3,4,5] as Stage[]){
   const phrase=musicPhrase(stage),melody=phrase.notes.filter(n=>n.instrument==='melody');
   expect(new Set(phrase.notes.map(n=>n.instrument))).toEqual(new Set(['melody','harp','bass','pulse']));
   expect(new Set(melody.map(n=>n.midi)).size).toBeGreaterThanOrEqual(5);
   expect(new Set(phrase.notes.filter(n=>n.instrument==='bass').map(n=>n.midi)).size).toBeGreaterThanOrEqual(4);
   expect(melody.some((n,i)=>i>0&&n.beat>melody[i-1].beat+melody[i-1].duration+.2)).toBe(true);
   for(const n of phrase.notes){
    expect(n.beat).toBeGreaterThanOrEqual(0);expect(n.beat+n.duration).toBeLessThanOrEqual(phrase.beats);
    expect(n.duration).toBeGreaterThan(0);expect(n.duration).toBeLessThan(2);
    expect(midiFrequency(n.midi)).toBeGreaterThan(20);expect(midiFrequency(n.midi)).toBeLessThan(1500);
   }
   expect(phrase.notes).toEqual([...phrase.notes].sort((a,b)=>a.beat-b.beat));
  }
 });
 it('varies each stage and alternates answering phrases without consuming game randomness',()=>{
  const random=vi.spyOn(Math,'random');
  const scores=([0,1,2,3,4,5] as Stage[]).map(stage=>musicPhrase(stage));
  expect(new Set(scores.map(p=>JSON.stringify(p))).size).toBe(6);
  expect(musicPhrase(0,0)).toEqual(musicPhrase(0,2));expect(musicPhrase(0,1)).not.toEqual(musicPhrase(0,0));
  expect(random).not.toHaveBeenCalled();random.mockRestore();
  expect(midiFrequency(69)).toBe(440);
 });
 it('distinguishes all four combat actions from one another',()=>{
  const recipes=(['bite','charge','strike','spit'] as const).map(speciesCombatVoiceRecipe);
  expect(new Set(recipes.map(r=>JSON.stringify(r))).size).toBe(4);
  for(const recipe of recipes){expect(recipe.duration).toBeLessThan(.3);expect(recipe.gain).toBeLessThanOrEqual(.12);}
 });
});

function audioHarness(){
 vi.useFakeTimers();
 const param=()=>({value:0,setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()});
 const oscillator=()=>({frequency:param(),type:'sine',connect:vi.fn(),disconnect:vi.fn(),start:vi.fn(),stop:vi.fn(),onended:null as null|(()=>void)});
 const gain=()=>({gain:param(),connect:vi.fn(),disconnect:vi.fn()});
 const c={currentTime:0,destination:{},resume:vi.fn(),suspend:vi.fn(),createOscillator:vi.fn(oscillator),createGain:vi.fn(gain),createDelay:vi.fn(()=>({delayTime:{value:0},connect:vi.fn()}))};
 vi.stubGlobal('AudioContext',function(){return c;});
 const settings={muted:false,master:.65,effects:.65,ambience:.55} as Settings;
 return {c,settings,sound:new Soundscape(settings),notes:()=>c.createOscillator.mock.results.map(r=>r.value)};
}
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});

describe('Web Audio music lifecycle',()=>{
 it('schedules a bounded look-ahead with finite envelopes and disconnects every completed note',()=>{
  const {c,sound,notes}=audioHarness();sound.start();
  expect(notes().length).toBeGreaterThan(0);expect(notes().length).toBeLessThan(8);
  expect(vi.getTimerCount()).toBe(1);
  for(const note of notes()){
   const at=note.start.mock.calls[0][0],end=note.stop.mock.calls[0][0];
   expect(at).toBeGreaterThanOrEqual(c.currentTime);expect(at).toBeLessThanOrEqual(c.currentTime+.3);
   expect(end).toBeGreaterThan(at);expect(end-at).toBeLessThan(1.5);
   const envelope=note.connect.mock.calls[0][0];
   expect(envelope.gain.setValueAtTime).toHaveBeenCalledWith(0,at);
   note.onended!();expect(note.disconnect).toHaveBeenCalledOnce();expect(envelope.disconnect).toHaveBeenCalledOnce();
  }
  const count=notes().length;sound.start();sound.start();vi.advanceTimersByTime(300);
  expect(vi.getTimerCount()).toBe(1);expect(notes()).toHaveLength(count);
  c.currentTime=.6;vi.advanceTimersByTime(100);expect(notes().length).toBeGreaterThan(count);
 });
 it('honors music volume and mute immediately, stops scheduling, and starts one fresh phrase on re-enable',()=>{
  for(const setting of ['ambience','master','muted'] as const){
   const {c,sound,settings,notes}=audioHarness();sound.start();const first=notes();
   sound.update({...settings,[setting]:setting==='muted'?true:0});
   expect(vi.getTimerCount()).toBe(0);for(const n of first)expect(n.stop).toHaveBeenLastCalledWith();
   const master=c.createGain.mock.results[0].value,ambient=c.createGain.mock.results[1].value;
   expect(setting==='ambience'?ambient.gain.value:master.gain.value).toBe(0);
   c.currentTime=45;vi.advanceTimersByTime(3000);expect(notes()).toHaveLength(first.length);
   sound.update(settings);expect(vi.getTimerCount()).toBe(1);
   expect(notes().length).toBeGreaterThan(first.length);expect(notes().length).toBeLessThan(first.length+8);
   for(const n of notes().slice(first.length))expect(n.start.mock.calls[0][0]).toBeCloseTo(45.05);
   sound.pause(true);vi.clearAllTimers();
  }
 });
 it('keeps effects available at zero music volume',()=>{
  const {sound,settings,notes}=audioHarness();sound.update({...settings,ambience:0});sound.start();
  expect(notes()).toHaveLength(0);expect(vi.getTimerCount()).toBe(0);
  sound.play('eat');expect(notes()).toHaveLength(2);
 });
 it('renders the combat pitch sweep through the ordinary effects bus',()=>{
  const {sound,settings,notes}=audioHarness();sound.update({...settings,ambience:0});sound.start();
  const recipe=speciesCombatVoiceRecipe('spit');sound.voice(recipe);
  expect(notes()).toHaveLength(1);
  expect(notes()[0].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(recipe.endFrequency,recipe.duration);
 });
 it('unlocks without allocating music when initially muted, and starts on a later unmute',()=>{
  const {c,sound,settings,notes}=audioHarness();sound.update({...settings,muted:true});sound.stage(4);sound.start();
  expect(notes()).toHaveLength(0);expect(vi.getTimerCount()).toBe(0);
  c.currentTime=7;sound.update(settings);expect(vi.getTimerCount()).toBe(1);expect(notes().length).toBeGreaterThan(0);
  for(const n of notes())expect(n.start.mock.calls[0][0]).toBeCloseTo(7.05);
 });
 it('preserves the audio-clock position through pause and does not wake music on menu button start()',()=>{
  const {c,sound,notes}=audioHarness();sound.start();const count=notes().length;
  sound.pause(true);expect(c.suspend).toHaveBeenCalledOnce();expect(vi.getTimerCount()).toBe(0);
  const resumed=c.resume.mock.calls.length;
  vi.advanceTimersByTime(60000);sound.start();expect(c.resume).toHaveBeenCalledTimes(resumed);
  expect(notes()).toHaveLength(count);
  sound.pause(false);expect(vi.getTimerCount()).toBe(1);expect(notes()).toHaveLength(count);
  c.currentTime=.6;vi.advanceTimersByTime(100);expect(notes().length).toBeGreaterThan(count);
 });
 it('skips stale notes after a long scheduling stall rather than bursting all missed music',()=>{
  const {c,sound,notes}=audioHarness();sound.start();const count=notes().length;
  c.currentTime=600;vi.advanceTimersByTime(100);
  const created=notes().slice(count);expect(created.length).toBeLessThan(8);
  for(const note of created)expect(note.start.mock.calls[0][0]).toBeGreaterThanOrEqual(600);
 });
 it('changes arrangements once per stage, including a stage chosen before audio is unlocked',()=>{
  const {sound,notes}=audioHarness();sound.stage(3);sound.start();
  const first=notes(),firstPitch=first[0].frequency.setValueAtTime.mock.calls[0][0];
  sound.stage(3);expect(notes()).toHaveLength(first.length);
  sound.stage(5);expect(vi.getTimerCount()).toBe(1);
  for(const n of first)expect(n.stop).toHaveBeenLastCalledWith();
  expect(notes()[first.length].frequency.setValueAtTime.mock.calls[0][0]).not.toBe(firstPitch);
 });
});
