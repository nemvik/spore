import { resolveCreatureAnatomy, type CreatureAnatomy } from '../game/creature-anatomy';
import type { CreatureGenome } from '../game/types';
import type { Settings, Stage } from '../game/types';
import { midiFrequency, musicPhrase, type MusicPhrase, type ScoreNote } from './music-score';
export interface CreatureVoiceRecipe { wave: OscillatorType; frequency: number; gain: number; duration: number; endFrequency?: number }
/** One deterministic prescription for both world and practice voices. */
export function creatureVoiceRecipe(g: CreatureGenome, derived?: CreatureAnatomy): CreatureVoiceRecipe | null {
 const mouths=g.parts.filter(p=>p.kind==='jaw'||p.kind==='filter'||p.kind==='proboscis');
 if(!mouths.length)return null;
 const strength=mouths.reduce((sum,p)=>sum+p.scale*(p.mirrored?1.6:1),0);
 const strongest=mouths.reduce((a,b)=>a.scale*(a.mirrored?1.6:1)>=b.scale*(b.mirrored?1.6:1)?a:b);
 return {wave:strongest.kind==='jaw'?'triangle':strongest.kind==='filter'?'sine':'sawtooth',
  frequency:Math.max(100,Math.min(620,280/Math.cbrt((derived??resolveCreatureAnatomy(g)).bodyVolume))),
  gain:.045+.025*Math.min(2,strength),duration:.8};
}
/** Short, distinguishable confirmations of the player's actual combat action. */
export function speciesCombatVoiceRecipe(action:'bite'|'charge'|'strike'|'spit'):CreatureVoiceRecipe {
 const recipes:Record<typeof action,CreatureVoiceRecipe>={
  bite:{wave:'triangle',frequency:240,endFrequency:80,gain:.09,duration:.12},
  charge:{wave:'sawtooth',frequency:210,endFrequency:85,gain:.045,duration:.28},
  strike:{wave:'sine',frequency:88,endFrequency:45,gain:.12,duration:.17},
  spit:{wave:'sine',frequency:620,endFrequency:1050,gain:.07,duration:.14},
 };
 return recipes[action];
}
/** A newly loaded identity is already seen, even midway through an action. */
export class CreatureCommunicationObserver {
 private genome:CreatureGenome|undefined; private serial=0;
 observe(g:CreatureGenome,serial:number,derived?:CreatureAnatomy):CreatureVoiceRecipe|null {
  if(this.genome!==g){this.genome=g;this.serial=serial;return null;}
  if(this.serial===serial)return null;
  this.serial=serial;
  return creatureVoiceRecipe(g,derived);
 }
}
/** Original synthesised score. All oscillators are local Web Audio, no downloads. */
export class Soundscape {
 private context:AudioContext|null=null;private master:GainNode|null=null;private ambient:GainNode|null=null;private effects:GainNode|null=null;private settings:Settings;
 private musicInput:GainNode|null=null;
 private musicTimer:ReturnType<typeof setInterval>|null=null;
 private musicNotes=new Set<OscillatorNode>();
 private musicRestart=false;
 private musicStage:Stage=0;private paused=false;
 private phrase:MusicPhrase=musicPhrase(0);private phraseNumber=0;private phraseStart=0;private noteIndex=0;
 constructor(settings:Settings){this.settings=settings;}
 start(){
  if(!this.context){
   const c=this.context=new AudioContext();
   this.master=c.createGain();this.master.connect(c.destination);
   this.ambient=c.createGain();this.ambient.connect(this.master);
   this.effects=c.createGain();this.effects.connect(this.master);
   this.musicInput=c.createGain();this.musicInput.connect(this.ambient);
   // A single quiet echo adds room to the plucked voices without feedback or
   // infinite tails. Both dry and wet sound obey the existing ambience slider.
   const echo=c.createDelay(1),wet=c.createGain();echo.delayTime.value=.24;wet.gain.value=.17;
   this.musicInput.connect(echo);echo.connect(wet);wet.connect(this.ambient);
   this.resetPhrase();
  }
  if(!this.paused)void this.context.resume();
  this.update(this.settings);
 }
 update(s:Settings){
  this.settings=s;
  if(this.master){this.master.gain.value=s.muted?0:s.master;this.ambient!.gain.value=s.ambience;this.effects!.gain.value=s.effects;}
  this.syncMusic();
 }
 stage(stage:Stage){
  if(this.musicStage===stage)return;
  this.musicStage=stage;this.stopMusic();this.resetPhrase();this.syncMusic();
 }
 pause(paused:boolean){
  this.paused=paused;
  if(this.context){if(paused)void this.context.suspend();else void this.context.resume();}
  // The Web Audio clock stops on pause, preserving notes and their position.
  // No wall-clock queue runs while suspended, so resume never dumps old notes.
  this.syncMusic();
 }
 private resetPhrase(){
  this.phraseNumber=0;this.noteIndex=0;this.phrase=musicPhrase(this.musicStage);
  this.phraseStart=(this.context?.currentTime??0)+.05;
 }
 private stopMusic(){
  if(this.musicTimer!==null){clearInterval(this.musicTimer);this.musicTimer=null;}
  for(const note of this.musicNotes)note.stop();
  this.musicNotes.clear();this.musicRestart=true;
 }
 private syncMusic(){
  if(!this.context||!this.musicInput)return;
  if(this.settings.muted||this.settings.master<=0||this.settings.ambience<=0){this.stopMusic();this.resetPhrase();return;}
  if(this.paused){if(this.musicTimer!==null){clearInterval(this.musicTimer);this.musicTimer=null;}return;}
  if(this.musicTimer===null){
   if(this.musicRestart){this.resetPhrase();this.musicRestart=false;}
   this.scheduleMusic();this.musicTimer=setInterval(()=>this.scheduleMusic(),100);
  }
 }
 private scheduleMusic(){
  if(!this.context||!this.musicInput)return;
  const now=this.context.currentTime,horizon=now+.3;
  // A throttled tab can miss multiple phrases. Skip them arithmetically rather
  // than allocating all of the notes that nobody would have heard.
  const phraseSeconds=this.phrase.beats*60/this.phrase.bpm;
  if(now>=this.phraseStart+phraseSeconds){
   const skipped=Math.floor((now-this.phraseStart)/phraseSeconds);
   this.phraseNumber+=skipped;this.phraseStart+=skipped*phraseSeconds;
   this.phrase=musicPhrase(this.musicStage,this.phraseNumber);this.noteIndex=0;
  }
  for(;;){
   if(this.noteIndex>=this.phrase.notes.length){
    if(this.phraseStart+phraseSeconds>horizon)break;
    this.phraseStart+=phraseSeconds;this.phrase=musicPhrase(this.musicStage,++this.phraseNumber);this.noteIndex=0;
   }
   const note=this.phrase.notes[this.noteIndex],at=this.phraseStart+note.beat*60/this.phrase.bpm;
   if(at>horizon)break;
   this.noteIndex++;
   if(at>=now)this.scheduleNote(note,at,60/this.phrase.bpm);
  }
 }
 private scheduleNote(note:ScoreNote,at:number,beatSeconds:number){
  const c=this.context!,o=c.createOscillator(),g=c.createGain();
  const duration=note.duration*beatSeconds,frequency=midiFrequency(note.midi);
  o.type=note.instrument==='harp'||note.instrument==='bass'?'triangle':'sine';
  o.frequency.setValueAtTime(frequency,at);
  if(note.instrument==='pulse')o.frequency.exponentialRampToValueAtTime(frequency*.45,at+duration);
  const attack=note.instrument==='bass'?.035:note.instrument==='pulse'?.008:.015;
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(note.gain,at+attack);
  g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  o.connect(g);g.connect(this.musicInput!);this.musicNotes.add(o);
  o.onended=()=>{o.disconnect();g.disconnect();this.musicNotes.delete(o);};
  o.start(at);o.stop(at+duration+.02);
 }
 voice(recipe:CreatureVoiceRecipe|null){
  if(!recipe||!this.context||!this.effects||this.settings.muted||this.settings.master<=0||this.settings.effects<=0)return;
  const c=this.context,t=c.currentTime,o=c.createOscillator(),gain=c.createGain();
  o.type=recipe.wave;o.frequency.setValueAtTime(recipe.frequency,t);
  o.frequency.exponentialRampToValueAtTime(recipe.endFrequency??recipe.frequency*.88,t+recipe.duration);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(recipe.gain,t+.04);
  gain.gain.exponentialRampToValueAtTime(.0001,t+recipe.duration);
  o.connect(gain);gain.connect(this.effects);o.onended=()=>{o.disconnect();gain.disconnect();};
  o.start(t);o.stop(t+recipe.duration+.02);
 }
 play(event:'eat'|'hurt'|'evolve'|'bond'|'click'|'discover'|'death'|'tend'){
  if(!this.context||!this.effects||this.settings.muted||this.settings.master<=0||this.settings.effects<=0)return;
  const c=this.context,t=c.currentTime,notes={eat:[440,660],hurt:[150,70],evolve:[261.63,329.63,392,523.25],bond:[392,587.33,783.99],click:[520],discover:[293.66,440,587.33],death:[220,164,110],tend:[349,523,698]}[event];
  notes.forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type=event==='hurt'?'triangle':'sine';o.frequency.setValueAtTime(f,t+i*.09);o.frequency.exponentialRampToValueAtTime(f*1.02,t+i*.09+.18);g.gain.setValueAtTime(0,t+i*.09);g.gain.linearRampToValueAtTime(.10,t+i*.09+.014);g.gain.exponentialRampToValueAtTime(.001,t+i*.09+.5);o.connect(g);g.connect(this.effects!);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t+i*.09);o.stop(t+i*.09+.55);});
 }
}

/** Distinct local instrument voices, with text/shape feedback remaining authoritative. */
export function musicVoiceRecipe(instrument: Instrument, success = true): CreatureVoiceRecipe {
 const recipe: Record<Instrument, CreatureVoiceRecipe> = {
  drum:{wave:'triangle',frequency:120,gain:.12,duration:.35},
  flute:{wave:'sine',frequency:660,gain:.085,duration:.7},
  rattle:{wave:'square',frequency:1800,gain:.035,duration:.16},
 };
 return success ? recipe[instrument] : {wave:'triangle',frequency:85,gain:.08,duration:.45};
}
import type { GameState } from '../game/types';
import { musicRequest, type Instrument } from '../game/tribe-music';
export class MusicObserver {
 private state: GameState | null = null; private key = '';
 observe(s: GameState): CreatureVoiceRecipe | null {
  const t=s.stage===3&&s.tribe?.version===2?s.tribe:null, e=t?.music?.active, r=t?.music?.result;
  const key=e?`${e.neighbour}:${e.phase}:${e.rounds.length}`:r?`result:${r.neighbour}:${r.reason}`:'';
  if(this.state!==s){this.state=s;this.key=key;return null;}
  if(this.key===key)return null;this.key=key;
  if(e?.phase==='listen'){const n=t!.neighbours.find(n=>n.id===e.neighbour)!;return musicVoiceRecipe(musicRequest(n,e).instrument);}
  if(e?.phase==='respond')return {wave:'sine',frequency:880,gain:.04,duration:.15};
  if(e?.phase==='feedback'){const last=e.rounds.at(-1)!;return musicVoiceRecipe(last.response??'drum',last.success);}
  if(r)return {wave:r.reason==='success'?'sine':'triangle',frequency:r.reason==='success'?784:95,gain:.08,duration:.75};
  return null;
 }
}
