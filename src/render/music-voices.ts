import { midiFrequency, type ScoreNote, type ScoreVoice } from './music-score';

interface Colour {
  partials: number[];   // harmonic weights, starting with the fundamental
  attack: number;       // seconds, capped by the scored note length
  level: number;        // relative body level before release
  hold: number;         // position of the shoulder in the amplitude envelope
  onset: number;        // cents at the tongue, bow or hammer attack
  vibrato?: number;     // cents; no separate audio-rate LFO required
  darken?: number;      // finish a pluck at this many multiples of the fundamental
}

// Hand-drawn, phase-offset additive spectra. Keep the middle clear for the
// creature voices. Bright upper partials die away independently of the body.
const COLOURS: Record<ScoreVoice, Colour> = {
  glass:  {partials:[1,.04,.23,.02,.025,.112,0,0,.055], attack:.019, level:.44, hold:.53, onset:4, darken:2},
  bamboo: {partials:[1,.22,.11,.029,.014,.011], attack:.047, level:.80, hold:.73, onset:-22, vibrato:6},
  reed:   {partials:[1,.095,.35,.09,.16,.04,.062,.021,.031], attack:.042, level:.74, hold:.67, onset:-14, vibrato:4},
  horn:   {partials:[1,.52,.24,.13,.072,.02,.012], attack:.098, level:.87, hold:.72, onset:-18, vibrato:3},
  felt:   {partials:[1,.36,.18,.1,.087,.041,.02,.016,.026], attack:.006, level:.28, hold:.56, onset:5, darken:1.75},
  lyre:   {partials:[1,.41,.06,.25,.025,.16,.034,.07,.012,.052], attack:.004, level:.30, hold:.42, onset:9, darken:2},
  kalimba:{partials:[1,.028,.02,.05,.51,.018,.037,0,0,.096], attack:.003, level:.26, hold:.43, onset:15, darken:2.4},
  viola:  {partials:[1,.57,.39,.29,.13,.22,.064,.092,.04,.031,.018,.039], attack:.39, level:.79, hold:.72, onset:-6, vibrato:5},
  choir:  {partials:[1,.2,.15,.21,.32,.108,.03,.021,.036,.014], attack:.44, level:.85, hold:.74, onset:7, vibrato:4},
  cello:  {partials:[1,.68,.33,.27,.25,.16,.07,.1,.065,.031,.01], attack:.081, level:.75, hold:.66, onset:-9, vibrato:2},
  sub:    {partials:[1,.36,.15,.038,.012], attack:.092, level:.89, hold:.69, onset:-6},
  frame:  {partials:[1,.41,.089,.037,.04], attack:.006, level:.23, hold:.54, onset:1460, darken:2.7},
  skin:   {partials:[1,.46,.024,.18,.084,.16,.033], attack:.004, level:.32, hold:.46, onset:771, darken:3.1},
  wood:   {partials:[1,.04,.3,.56,.033,.17,.09,.27,.035], attack:.002, level:.11, hold:.38, onset:355, darken:2.8},
};

// PeriodicWave belongs to a single BaseAudioContext. A closed world should
// never be retained by the soundtrack or be asked to service a second device.
const waves = new WeakMap<BaseAudioContext, Map<ScoreVoice, PeriodicWave>>();
function wave(c: BaseAudioContext, voice: ScoreVoice): PeriodicWave {
  let bank=waves.get(c);
  if(!bank){bank=new Map();waves.set(c,bank);}
  const existing=bank.get(voice);
  if(existing)return existing;
  const partials=COLOURS[voice].partials;
  const re=new Float32Array(partials.length+1),im=new Float32Array(partials.length+1);
  partials.forEach((weight,i)=>{
    const phase=.61*i*i;
    re[i+1]=weight*Math.sin(phase);
    im[i+1]=weight*Math.cos(phase);
  });
  const result=c.createPeriodicWave(re,im);
  bank.set(voice,result);
  return result;
}

/** One source per scored note, including the drums. The caller owns the
 * transport; stopping the returned source also releases its private strip. */
export function playNote(c:BaseAudioContext, out:AudioNode, note:ScoreNote,
  at:number, beatSeconds:number):AudioScheduledSourceNode[]{
  const colour=COLOURS[note.voice], oscillator=c.createOscillator(), volume=c.createGain();
  const length=note.duration*beatSeconds, end=at+length;
  const frequency=midiFrequency(note.midi);
  const struck=note.instrument==='pulse';
  const attack=Math.min(colour.attack,length*.24);
  const settle=Math.min(length*.27,struck?.062:.103);
  const skew=note.instrument==='strings'?note.pan*7:0;
  oscillator.setPeriodicWave(wave(c,note.voice));
  oscillator.frequency.setValueAtTime(frequency*2**((colour.onset+skew)/1200),at);
  oscillator.frequency.exponentialRampToValueAtTime(frequency*2**(skew/1200),at+settle);
  if(colour.vibrato && length>.32){
    const rate=4.1+.8*Math.sin(note.midi+note.beat);
    for(let i=0,t=.16;t<length;t+=.5/rate,i++){
      const bend=colour.vibrato*Math.min(1,(t-.16)*3)*(i%2?1:-1);
      oscillator.detune.linearRampToValueAtTime(bend,at+t);
    }
  }

  const gain=volume.gain;
  gain.setValueAtTime(0,at);
  gain.linearRampToValueAtTime(note.gain,at+attack);
  gain.exponentialRampToValueAtTime(note.gain*colour.level,at+length*colour.hold);
  gain.exponentialRampToValueAtTime(.000015,end-Math.min(.009,length*.08));
  gain.linearRampToValueAtTime(0,end);
  oscillator.connect(volume);
  const strip: AudioNode[]=[oscillator,volume];
  if(colour.darken){
    const filter=c.createBiquadFilter();
    filter.type='lowpass'; filter.Q.value=.45;
    const cutoff=Math.min(c.sampleRate*.42,frequency*10);
    filter.frequency.setValueAtTime(cutoff,at);
    filter.frequency.exponentialRampToValueAtTime(Math.min(cutoff,frequency*colour.darken),at+length*.64);
    volume.connect(filter);strip.push(filter);
  }
  if(note.pan!==0){
    const pan=c.createStereoPanner();pan.pan.value=note.pan;
    strip.at(-1)!.connect(pan);strip.push(pan);
  }
  strip.at(-1)!.connect(out);
  const release=()=>{for(const node of strip)node.disconnect();};
  oscillator.addEventListener('ended',release,{once:true});
  oscillator.start(at);oscillator.stop(end+.003);
  return [oscillator];
}
