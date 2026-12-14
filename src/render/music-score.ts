import type { Stage } from '../game/types';

export type ScoreMood = 'title' | 'explore' | 'engaged' | 'danger' | 'workshop' | 'arrival';
export type ScoreInstrument = 'melody' | 'harp' | 'bass' | 'pulse' | 'strings';
export type ScoreVoice = 'glass' | 'bamboo' | 'reed' | 'horn' | 'felt' | 'lyre' | 'kalimba'
  | 'viola' | 'choir' | 'cello' | 'sub' | 'frame' | 'skin' | 'wood';

export interface ScoreNote {
  beat: number;
  duration: number;
  midi: number;
  instrument: ScoreInstrument;
  voice: ScoreVoice;
  pan: number;
  gain: number;
}
export interface MusicPhrase { bpm: number; beats: number; notes: ScoreNote[] }

export const midiFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
export const SCORE_CYCLE = 8;

// "The Returning Tide". D–A–G–E: a fifth out to sea, a step back, a falling
// third. Eight written statements, including two with almost no foreground.
// Each bar starts with its harmonic root, followed by [beat, degree, length].
// Degrees are zero-based; the same contour changes colour in each world's mode.
type Bar = readonly [number, ...[number, number, number][]];
const TIDE: readonly Bar[] = [
  [0, [0,0,.69], [.75,4,1.13], [2,3,.61], [2.75,1,1.19]],
  [-2, [.5,0,.88], [1.5,-2,1.68]],
  [2, [0,2,1.32], [1.5,4,.4], [2,5,.71], [2.75,4,.98]],
  [-3, [.5,1,1.62], [2.5,-1,.5]],
  [-4, [0,0,.61], [.75,4,.98], [1.75,3,1.4], [3.25,1,.56]],
  [-2, [0,2,1.84], [2.5,0,.83]],
  [-1, [0,3,.87], [1,1,.46], [1.5,-1,1.04], [3,1,.54]],
  [-3, [0,1,1.21], [1.5,0,1.73]],
];
const SHOALS: readonly Bar[] = [
  [0, [.75,4,.52], [1.5,5,.49], [2,7,1.47]],
  [-4, [0,5,.86], [1,3,1.14], [2.5,2,.52], [3,0,.86]],
  [-2, [.5,0,.92], [1.5,-2,.39], [2,-3,.6], [2.75,-2,.88]],
  [-1, [0,-1,1.36], [1.5,1,1.27]],
  [2, [0,2,.6], [.75,6,.96], [1.75,5,.55], [2.5,4,1.11]],
  [0, [0,2,1.82], [2,1,.73], [2.75,0,.85]],
  [-4, [.5,-2,.88], [1.5,0,.96], [2.5,3,1.17]],
  [-3, [0,1,2.15]],
];
const CROSSING: readonly Bar[] = [
  [0, [0,0,.84], [1,4,.39], [1.5,3,1.08], [3,1,.8]],
  [3, [0,0,1.22], [1.5,-2,.56], [2.25,0,1.08]],
  [-1, [0,-1,.55], [.75,1,.39], [1.5,3,1.62]],
  [-3, [.75,1,1.65]],
  [-2, [0,2,1.22], [1.5,4,.33], [2,5,.37], [2.5,7,1.32]],
  [-4, [0,5,1.29], [1.5,3,.72], [2.5,0,.77]],
  [0, [0,2,.86], [1,1,.38], [1.5,0,1.5]],
  [-1, [1,-1,.64], [2,1,1.24]],
];
const COUNCIL: readonly Bar[] = [
  [0, [0,-3,.55], [.75,0,.82], [1.75,2,.46], [2.5,4,.98]],
  [-1, [.5,3,.45], [1.25,1,.7], [2.25,-1,.39], [3,1,.51]],
  [-4, [0,0,1.38], [1.5,3,.78], [2.5,5,.69]],
  [0, [0,4,.51], [.75,2,1.48]],
  [-2, [.75,0,.51], [1.5,-2,.8], [2.5,2,1.38]],
  [-1, [0,1,.76], [1,3,.53], [1.75,5,.56], [2.5,3,.97]],
  [-3, [0,4,.74], [.75,3,.4], [1.5,1,.75], [3,-1,.42]],
  [0, [0,0,1.92]],
];
const LANTERNS: readonly Bar[] = [
  [0, [0,4,1.27], [1.5,0,.59], [2.25,1,.68], [3,2,.79]],
  [2, [0,4,.69], [.75,6,1.11], [2,7,.45], [2.5,6,.97]],
  [-2, [0,5,1.36], [1.5,4,.47], [2,2,1.2]],
  [-4, [.75,3,.43], [1.5,0,1.28]],
  [1, [0,1,.76], [1,5,1.25], [2.5,4,.5], [3,3,.64]],
  [-2, [0,2,.7], [.75,4,.5], [1.5,5,.86], [2.5,7,1.4]],
  [-1, [0,6,1.82], [2,3,.83], [3,1,.65]],
  [-3, [0,4,1.39], [1.5,1,1.44]],
];
const ECLIPSE: readonly Bar[] = [
  [0, [0,0,1.35], [1.5,4,2.14]], [-4, [0,3,1.23], [1.5,1,1.81]],
  [-2, [.75,2,2.72]], [2, [1,4,1.57], [2.75,6,.79]],
  [0, [0,7,2.78]], [-1, [.75,6,.91], [1.75,3,1.56]],
  [-4, [0,0,1.07], [1.5,-2,1.9]], [-3, [.75,1,2.08]],
];
const LOW_WATER: readonly Bar[] = [
  [0, [0,0,1.18], [.75,4,1.62]], [-2], [-4, [.75,3,.95], [2.5,0,1.22]], [0],
  [2, [0,2,1.4], [2,4,1.16]], [-3], [-1, [0,1,1.25], [1.5,-1,.87]], [-3],
];
const HOMECOMING: readonly Bar[] = [
  [0, [0,0,.64], [.75,4,1.04], [2,3,.61], [2.75,1,1.19]],
  [-4, [0,0,1.38], [1.5,3,.42], [2,5,1.8]],
  [-2, [0,7,1.42], [1.5,5,.69], [2.25,2,1.52]],
  [-1, [.5,3,1.38], [2,1,1.04]],
  [1, [0,1,.79], [1,3,.41], [1.5,5,1.4]],
  [-3, [0,4,.78], [1.5,1,1.15]],
  [-4, [0,0,1.49], [1.5,-2,.86], [2.5,0,.67]],
  [0, [0,0,2.56]],
];

interface Ensemble {
  bpm:number; tonic:number; theme:readonly Bar[];
  lead:ScoreVoice; pluck:ScoreVoice; pad:ScoreVoice; low:ScoreVoice;
  ripples:readonly number[]; rhythm:readonly number[]; weight:number;
}

// The first minute is different at every scale. Note groups imply a changing
// metre (lilting triplets, a walking gait, 3+3+2, machinery) on the same grid.
const WORLDS: Record<Stage, Ensemble> = {
  0: { bpm:74, tonic:1, theme:LOW_WATER, lead:'glass', pluck:'felt', pad:'choir', low:'cello',
    ripples:[.75,2.5,3.5], rhythm:[0], weight:.022 },
  1: { bpm:81, tonic:3, theme:SHOALS, lead:'bamboo', pluck:'lyre', pad:'viola', low:'cello',
    ripples:[0,2/3,4/3,2,8/3,10/3], rhythm:[0,8/3], weight:.033 },
  2: { bpm:89, tonic:-3, theme:CROSSING, lead:'reed', pluck:'lyre', pad:'viola', low:'cello',
    ripples:[.75,1.5,2.75], rhythm:[0,2,3.5], weight:.052 },
  3: { bpm:98, tonic:-2, theme:COUNCIL, lead:'bamboo', pluck:'kalimba', pad:'choir', low:'sub',
    ripples:[.5,1.5,2,3.5], rhythm:[0,.75,1.5,2.5,3,3.55], weight:.084 },
  4: { bpm:108, tonic:0, theme:LANTERNS, lead:'horn', pluck:'felt', pad:'viola', low:'cello',
    ripples:[0,.5,1,1.5,2.5,3,3.5], rhythm:[0,1,2,2.75,3.5], weight:.055 },
  5: { bpm:66, tonic:1, theme:ECLIPSE, lead:'choir', pluck:'glass', pad:'choir', low:'sub',
    ripples:[.75,2.75], rhythm:[0], weight:.021 },
};
const TITLE: Ensemble = { ...WORLDS[0], theme:TIDE, lead:'horn', pluck:'felt', pad:'viola',
  ripples:[0,.75,1.5,2.75,3.5], rhythm:[0,2.75], weight:.048 };
const STATEMENTS=[TIDE,SHOALS,LOW_WATER,CROSSING,ECLIPSE,COUNCIL,LANTERNS];
const MODES = [0,2,4,5,7,9,11];
const tone = (degree:number) => 60 + Math.floor(degree/7)*12 + MODES[(degree%7+7)%7];
const register = (midi:number, floor:number) => floor + ((midi-floor)%12+12)%12;
const shape = [1,.88,1.02,.82,1.07,1.02,.96,.83];

/** Pure music data. The clock and section length never depend on mood:
 * an alert can take over on a downbeat without moving the bar under it. */
export function musicPhrase(stage:Stage, variation=0, mood:ScoreMood='explore'):MusicPhrase {
  const title=mood==='title', danger=mood==='danger', workshop=mood==='workshop';
  const engaged=mood==='engaged', arrival=mood==='arrival';
  const w=title ? TITLE : WORLDS[stage];
  const section=(variation%SCORE_CYCLE+SCORE_CYCLE)%SCORE_CYCLE;
  const entry=STATEMENTS.indexOf(w.theme);
  const period=section===7 ? HOMECOMING : STATEMENTS[(entry+section)%STATEMENTS.length];
  const spare=period===LOW_WATER || workshop;
  const foreground = workshop ? .62 : danger ? .69 : engaged ? .88 : arrival ? 1.08 : 1;
  const notes: ScoreNote[]=[];
  for(let bar=0;bar<8;bar++){
    const [root,...line]=period[bar];
    const chord=w.tonic+root, ending=bar===3||bar===7;
    const add=(beat:number, duration:number, midi:number, instrument:ScoreInstrument,
      voice:ScoreVoice, gain:number, pan=0)=>{
      notes.push({beat:bar*4+beat, duration:Math.min(duration,4-beat),
        midi,instrument,voice,gain:gain*shape[bar],pan});
    };
    const tonicBass=register(tone(w.tonic),35);
    const bass=register(tone(chord),35);
    const third=register(tone(chord+2),51), fifth=register(tone(chord+4),55);
    const pedal=danger && bar%2===1;
    // The body of the harmony: a rounded attack followed by a delayed,
    // contrary-moving pair of bowed voices. Never a block chord on every tick.
    add(0, danger?1.16:spare?2.85:2.1, pedal ? tonicBass : bass,'bass',w.low,workshop?.047:.089);
    if(!ending && !workshop && (engaged || danger || stage>1 && stage<5 && !spare)){
      add(danger?1.5:2.5,danger?.89:1.12,danger?bass:register(tone(chord+4),38),
        'bass',w.low,.063);
    }
    const body=workshop?.022:danger?.042:.038;
    add(0,ending?3.22:3.87,third,'strings',w.pad,body,-.49);
    add(.58,3.37,fifth,'strings',w.pad,body*.93,.48);
    if(title || arrival || stage===5 && !danger && !workshop){
      add(1.56,2.41,register(tone(chord+8),61),'strings','choir',.026,.66);
    }
    // Ramp down the lead around hands-on actions. A danger passage only
    // recalls the first tone of each call, leaving the alarm transients clear.
    line.forEach(([beat,degree,length],i)=>{
      if((danger||workshop) && i>0 && !(workshop&&i===2))return;
      const pitch=tone(w.tonic+degree);
      const voice=workshop?'felt':danger?'reed':arrival?'horn':w.lead;
      const amplitude=(i===0?.088:i===1?.079:.073)*foreground;
      add(beat,danger?Math.min(length,1.18):length,pitch,'melody',voice,amplitude,.13*Math.sin(bar*2.9));
      if((arrival || title) && length>=1.1 && i===0){
        add(beat+.04,length*.94,pitch-12,'strings','cello',.027,-.26);
      }
    });
    // The pluck hand rolls under the sung line. Successive responses put
    // the ninth on a different subdivision and answer from the other side.
    const ripples=danger?[.75,1.5,2.75]:workshop?[.75,2.25,3.5]:w.ripples;
    const turns=section%2 ? [2,4,8,7,4,2,9] : [0,4,8,9,7,4,2];
    ripples.forEach((beat,i)=>{
      if(ending&&beat>2.6 || spare&&bar%2===0&&i>1)return;
      const step=turns[(i+(bar%2)*2+section)%turns.length];
      const pitch=tone(chord+step)+(w.tonic<0?12:0);
      const pan=((i+bar)%2===0?-.56:.57);
      const pluck=danger?'kalimba':workshop?'felt':w.pluck;
      const level=workshop?.044:stage===5?.034:danger?.037:.049;
      add(beat+(i%2?.018:0),1.28,pitch,'harp',pluck,level*(i===0?1:.79),pan);
    });
    // Arriving and shaping a body both thin the percussion. Danger keeps
    // the same metre but compresses it into paired, breath-like strokes.
    const strokes=danger?[0,.5,1.5,2,2.5,3.5]:w.rhythm;
    if(!workshop) strokes.forEach((beat,i)=>{
      if(ending && i>0 || arrival&&i>0 || spare&&i>1&&!danger)return;
      const heavy=i===0||beat===2||stage===3&&beat===1.5;
      const voice=heavy?'frame':i%2?'wood':'skin';
      const weight=danger?.088:engaged?Math.max(.06,w.weight):w.weight;
      add(beat,heavy?.54:.23,heavy?tonicBass:tonicBass+(i%2?24:12),
        'pulse',voice,weight*(heavy?1:.53),heavy?0:-.28);
    });
    if(engaged&&!ending) add(3.25,.28,tonicBass+19,'pulse','wood',.032,.43);
  }
  return {bpm: WORLDS[stage].bpm, beats:32, notes:notes.sort((a,b)=>a.beat-b.beat)};
}
