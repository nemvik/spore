import { describe, expect, it } from 'vitest';
import { creatureVoiceRecipe, CreatureCommunicationObserver } from '../src/render/audio';
import { creatureBodyFixture } from './fixtures/creature-bodies';
describe('shared voice feedback',()=>{
 it('derives timbre from mouths, pitch from volume and intensity from voice strength without RNG',()=>{
  const g=creatureBodyFixture('biped'),before=JSON.stringify(g),jaw=creatureVoiceRecipe(g)!;
  expect(jaw.wave).toBe('triangle');expect(JSON.stringify(g)).toBe(before);
  const large=structuredClone(g);large.width=1.8;expect(creatureVoiceRecipe(large)!.frequency).toBeLessThan(jaw.frequency);
  g.parts.find(p=>p.kind==='jaw')!.scale=1.6;expect(creatureVoiceRecipe(g)!.gain).toBeGreaterThan(jaw.gain);
  g.parts.find(p=>p.kind==='jaw')!.kind='filter';expect(creatureVoiceRecipe(g)!.wave).toBe('sine');
  g.parts.find(p=>p.kind==='filter')!.kind='proboscis';expect(creatureVoiceRecipe(g)!.wave).toBe('sawtooth');
  g.parts=g.parts.filter(p=>p.kind!=='proboscis');expect(creatureVoiceRecipe(g)).toBeNull();
 });
 it('seeds loaded serial, emits exactly once on change including wrap, and resets on changed genome',()=>{
  const observer=new CreatureCommunicationObserver(),g=creatureBodyFixture('biped');
  expect(observer.observe(g,999999999)).toBeNull();expect(observer.observe(g,999999999)).toBeNull();
  expect(observer.observe(g,1000000000)).not.toBeNull();expect(observer.observe(g,1000000000)).toBeNull();
  expect(observer.observe(g,0)).not.toBeNull();expect(observer.observe(g,0)).toBeNull();
  const loaded=structuredClone(g);expect(observer.observe(loaded,3)).toBeNull();expect(observer.observe(loaded,4)).not.toBeNull();
  const gesture=structuredClone(g);gesture.parts=gesture.parts.filter(p=>p.kind!=='jaw');expect(observer.observe(gesture,0)).toBeNull();expect(observer.observe(gesture,1)).toBeNull();
 });
});

import { afterEach, vi } from 'vitest';
import { audioHarness } from './fixtures/audio';
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});

it('routes samples and creature voices through the same adjustable effects bus',()=>{
 const {c,sound,settings,gains,clips}=audioHarness();
 sound.start();const start=gains().length;
 sound.play('evolve');sound.voice({wave:'sine',frequency:400,gain:.08,duration:.8});
 const effects=gains()[2];
 expect(gains().length).toBe(start+2);
 for(const gain of gains().slice(start))expect(gain.connect).toHaveBeenCalledWith(effects);
 expect(effects.gain.value).toBe(.65);
 sound.pause(true);sound.update({...settings,effects:0});sound.pause(false);
 expect(c.suspend).toHaveBeenCalledOnce();expect(effects.gain.value).toBe(0);
 expect(clips()[0].disconnect).toHaveBeenCalledOnce();expect(gains()[0].gain.value).toBe(.65);
 sound.update({...settings,effects:.7});expect(effects.gain.value).toBe(.7);
});

it('honors mute/master/effects and disconnects both finite samples and learned voice envelopes',()=>{
 const {c,sound,settings,notes,clips,gains}=audioHarness();c.currentTime=12;
 const silentScore={...settings,ambience:0};sound.update(silentScore);sound.start();
 const recipe=creatureVoiceRecipe(creatureBodyFixture('biped'))!;
 for(const setting of [{...silentScore,muted:true},{...silentScore,master:0},{...silentScore,effects:0}]){
  sound.update(setting);sound.voice(recipe);sound.play('evolve');expect(notes()).toHaveLength(0);expect(clips()).toHaveLength(0);
 }
 sound.update(silentScore);const first=gains().length;sound.voice(recipe);sound.play('evolve');
 expect(notes()).toHaveLength(1);expect(clips()).toHaveLength(1);
 expect(notes()[0].frequency.setValueAtTime).toHaveBeenCalledWith(recipe.frequency,12);
 expect(gains()[first].gain.linearRampToValueAtTime).toHaveBeenCalledWith(recipe.gain,12.04);
 expect(notes()[0].stop).toHaveBeenCalledWith(12.82);
 for(const node of [notes()[0],clips()[0]]){node.end();expect(node.disconnect).toHaveBeenCalledOnce();}
 for(const gain of gains().slice(first))expect(gain.disconnect).toHaveBeenCalledOnce();
});
