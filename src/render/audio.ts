import { resolveCreatureAnatomy, type CreatureAnatomy } from '../game/creature-anatomy';
import type { CreatureGenome } from '../game/types';
import type { Settings, Stage } from '../game/types';
import { musicPhrase, type MusicPhrase, type ScoreMood } from './music-score';
import { playNote } from './music-voices';
import { SoundEffects, type SfxCue } from './sfx';
import { AcousticPalette, glide, masterOutput, ScoreRoom } from './sound-room';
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
/** The simulation emits facts. Music uses an independent, monotonic clock:
 * cue changes never reset meter and cannot influence a save, replay or RNG. */
export class Soundscape {
  private context?: AudioContext;
  private master?: GainNode;
  private ambient?: GainNode;
  private effects?: GainNode;
  private duck?: GainNode;
  private palette?: AcousticPalette;
  private room?: ScoreRoom;
  private outgoing?: ScoreRoom;
  private sfx?: SoundEffects;
  private voices = new Set<OscillatorNode>();
  private timer?: ReturnType<typeof setInterval>;
  private paused = false;
  private stageId: Stage = 0;
  private scene: ScoreMood = 'explore';
  private mood: ScoreMood = 'explore';
  private threats = false;
  private dangerUntil = 0;
  private actionUntil = 0;
  private arrivalUntil = 0;
  private moving = false;
  private phrase!: MusicPhrase;
  private phraseStart = 0;
  private phraseNumber = 0;
  private nextNote = 0;
  private scheduledThrough = 0;
  constructor(private settings: Settings) {}

  /** Called by user interaction only. Lack of audio hardware/permission is
   * never a reason to block playing, saving or opening the settings menu. */
  start() {
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return false;
      try {
        const c = this.context = new AudioContext();
        this.master = c.createGain(); this.ambient = c.createGain(); this.effects = c.createGain();
        masterOutput(c, this.master);
        this.ambient.connect(this.master); this.effects.connect(this.master);
        this.duck = c.createGain(); this.duck.connect(this.ambient);
        this.sfx = new SoundEffects(c, this.effects);
        this.update(this.settings);
        if (this.paused) void c.suspend().catch(() => {});
      } catch {
        this.dispose();
        return false;
      }
    }
    if (!this.paused && this.context.state !== 'running') void this.context.resume().catch(() => {});
    return true;
  }
  update(s: Settings) {
    this.settings = s;
    if (!this.context) return;
    const master = s.muted ? 0 : s.master;
    this.master!.gain.value = master;
    this.ambient!.gain.value = s.ambience;
    this.effects!.gain.value = s.effects;
    if (!master || !s.effects) this.stopEffects();
    this.syncMusic();
  }
  stage(stage: Stage, replace = false) {
    if (this.stageId === stage && !replace) return;
    this.stageId = stage;
    this.dangerUntil = this.actionUntil = this.arrivalUntil = 0;
    this.moving = this.threats = false;
    // Entering a game from the optional title theme gets one crossfade,
    // not a second launch of the motif before view('explore') arrives.
    const fromTitle = replace && this.scene === 'title';
    if (fromTitle) this.scene = 'explore';
    this.stopEffects(); this.stopMusic((!replace || fromTitle) && !this.paused); this.syncMusic();
  }
  view(scene: ScoreMood) {
    if (this.scene === scene) return;
    const title = scene === 'title' || this.scene === 'title';
    this.scene = scene;
    if (title) {
      this.stopMusic(!this.paused); this.syncMusic();
    }
  }
  activity(moving: boolean, danger = false, busy = false) {
    this.moving = moving;
    this.threats = danger;
    if (busy && this.context) this.actionUntil = this.context.currentTime + 2;
    this.room?.motion(moving);
  }
  pause(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (!this.context) return;
    if (paused) {
      this.stopEffects();
      void this.context.suspend().catch(() => {});
    } else void this.context.resume().catch(() => {});
    this.syncMusic();
  }
  dispose() {
    this.stopMusic(false); this.stopEffects();
    if (this.context) void this.context.close().catch(() => {});
    this.context = this.sfx = this.palette = undefined;
    this.master = this.ambient = this.effects = this.duck = undefined;
  }
  private stopEffects() {
    this.sfx?.stop();
    for (const voice of this.voices) voice.stop();
    this.voices.clear();
    if (this.duck) {
      this.duck.gain.cancelScheduledValues(0);
      this.duck.gain.value = 1;
    }
  }
  private stopClock() {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }
  private stopMusic(fade: boolean) {
    this.stopClock();
    this.outgoing?.stop(); this.outgoing = undefined;
    if (fade && this.room) {
      this.outgoing = this.room; this.outgoing.fade();
    } else this.room?.stop();
    this.room = undefined;
  }
  private syncMusic() {
    const c = this.context;
    if (!c || !this.duck) return;
    if (this.settings.muted || this.settings.master <= 0 || this.settings.ambience <= 0) {
      this.stopMusic(false); return;
    }
    if (this.paused) { this.stopClock(); return; }
    if (this.timer !== undefined) return;
    if (!this.room) {
      this.palette ??= new AcousticPalette(c);
      this.room = new ScoreRoom(c, this.duck, this.palette, this.stageId);
      this.room.motion(this.moving);
      this.mood = this.currentMood(c.currentTime);
      this.phraseNumber = this.nextNote = this.scheduledThrough = 0;
      this.phrase = musicPhrase(this.stageId, 0, this.mood);
      this.phraseStart = c.currentTime + .05;
    }
    this.scheduleMusic();
    this.timer = setInterval(() => this.scheduleMusic(), 90);
  }
  private currentMood(now: number): ScoreMood {
    if (this.scene !== 'explore') return this.scene;
    if (this.threats || now < this.dangerUntil) return 'danger';
    if (now < this.arrivalUntil) return 'arrival';
    return now < this.actionUntil ? 'engaged' : 'explore';
  }
  private scheduleMusic() {
    const c = this.context, room = this.room;
    if (!c || !room || this.paused) return;
    const now = c.currentTime, horizon = now + .44;
    const beat = 60 / this.phrase.bpm, period = this.phrase.beats * beat;
    const mood = this.currentMood(now);
    // Every arrangement of one stage shares meter + tempo. Swap only music
    // BEYOND the existing lookahead. After a stall, jump over missed bars.
    const skip = Math.max(0, Math.floor((now - this.phraseStart) / period));
    if (mood !== this.mood || skip) {
      this.mood = mood;
      this.phraseStart += skip * period;
      this.phraseNumber += skip;
      this.phrase = musicPhrase(this.stageId, this.phraseNumber, mood);
      this.nextNote = 0;
    }
    while (this.phraseStart <= horizon) {
      while (this.nextNote < this.phrase.notes.length) {
        const note = this.phrase.notes[this.nextNote];
        const at = this.phraseStart + note.beat * beat;
        if (at > horizon) break;
        this.nextNote++;
        if (at >= now && at > this.scheduledThrough && room.active.size < 32)
          room.track(playNote(c, room.input, note, at, beat));
      }
      if (this.phraseStart + period > horizon) break;
      this.phraseStart += period;
      this.phrase = musicPhrase(this.stageId, ++this.phraseNumber, mood);
      this.nextNote = 0;
    }
    this.scheduledThrough = horizon;
  }
  private dip(seconds: number, level = .62) {
    if (!this.duck || !this.room || !this.context) return;
    const gain = this.duck.gain, t = this.context.currentTime;
    glide(gain, t, level, .027);
    gain.setTargetAtTime(1, t + seconds, .23);
  }
  private canPlay() {
    const s = this.settings;
    return !this.paused && !s.muted && s.master > 0 && s.effects > 0;
  }
  voice(recipe: CreatureVoiceRecipe | null) {
    if (!recipe || !this.context || !this.effects || !this.canPlay() || this.voices.size >= 6) return;
    const c = this.context, t = c.currentTime, o = c.createOscillator(), gain = c.createGain();
    // Keep the pitches of learned calls and instrument challenges exact.
    this.dip(Math.min(.72, recipe.duration), .43);
    o.type = recipe.wave; o.frequency.setValueAtTime(recipe.frequency, t);
    o.frequency.exponentialRampToValueAtTime(recipe.endFrequency ?? recipe.frequency * .88, t + recipe.duration);
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(recipe.gain, t + .04);
    gain.gain.exponentialRampToValueAtTime(.0001, t + recipe.duration);
    o.connect(gain); gain.connect(this.effects); this.voices.add(o);
    o.onended = () => { o.disconnect(); gain.disconnect(); this.voices.delete(o); };
    o.start(t); o.stop(t + recipe.duration + .02);
  }
  play(cue: SfxCue, pan = 0) {
    if (!this.context || this.paused) return;
    const t = this.context.currentTime;
    if (['hurt','warning','strike','charge','spit','bite'].includes(cue)) this.dangerUntil = t + 4;
    if (['evolve','gate','success','arrive','growth'].includes(cue)) this.arrivalUntil = t + 4.5;
    if (['command','pulse','boost','bond','signal','discover','build','eat'].includes(cue)) this.actionUntil = t + 3.2;
    if (this.canPlay() && this.sfx?.play(cue, this.stageId, pan)
        && ['evolve','death','discover','warning','signal','gate','jump','growth','success'].includes(cue)) this.dip(.37);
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
