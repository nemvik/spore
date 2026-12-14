import { vi } from 'vitest';
import { Soundscape } from '../../src/render/audio';
import type { Settings } from '../../src/game/types';

/** A graph spy, not a synthesizer. Browser tests measure the actual PCM. */
export function audioHarness() {
  vi.useFakeTimers();
  const param = () => ({
    value:1, setValueAtTime:vi.fn(), linearRampToValueAtTime:vi.fn(), exponentialRampToValueAtTime:vi.fn(),
    cancelScheduledValues:vi.fn(), setTargetAtTime:vi.fn(),
  });
  const node = () => ({ connect:vi.fn(), disconnect:vi.fn() });
  const source = () => {
    const ended: (()=>void)[]=[];
    return {
      ...node(), start:vi.fn(), stop:vi.fn(), onended:null as null | (()=>void),
      addEventListener:(name:string, fn:()=>void)=>{ if(name==='ended')ended.push(fn); },
      end(){this.onended?.();for(const fn of ended.splice(0))fn();},
    };
  };
  const c = {
    currentTime:0, sampleRate:44100, state:'suspended', destination:{},
    resume:vi.fn(async()=>{c.state='running';}),suspend:vi.fn(async()=>{c.state='suspended';}),
    close:vi.fn(async()=>{c.state='closed';}),
    createBuffer:vi.fn((channels:number,n:number)=>({getChannelData:()=>new Float32Array(n)})),
    createOscillator:vi.fn(()=>({...source(),frequency:param(),detune:param(),type:'sine',setPeriodicWave:vi.fn()})),
    createBufferSource:vi.fn(()=>({...source(),loop:false,playbackRate:param()})),
    createGain:vi.fn(()=>({...node(),gain:param()})),createDelay:()=>({...node(),delayTime:param()}),
    createStereoPanner:()=>({...node(),pan:param()}), createConvolver:node, createWaveShaper:node,
    createPeriodicWave:vi.fn(()=>({})),createBiquadFilter:()=>({...node(),frequency:param(),Q:param()}),
  };
  vi.stubGlobal('AudioContext',function(){return c;});
  const settings={muted:false,master:.65,effects:.65,ambience:.55} as Settings;
  return {
    c, settings, sound:new Soundscape(settings),
    notes:()=>c.createOscillator.mock.results.map(r=>r.value),
    beds:()=>c.createBufferSource.mock.results.map(r=>r.value).filter(n=>n.loop),
    clips:()=>c.createBufferSource.mock.results.map(r=>r.value).filter(n=>!n.loop),
    gains:()=>c.createGain.mock.results.map(r=>r.value),
    advance:(t:number)=>{c.currentTime=t;vi.advanceTimersByTime(100);},
  };
}
