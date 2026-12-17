import type { Stage } from '../game/types';

/** All times are seconds on the audio clock. Reserve the last voices for
 * milestones and danger so a shower of pickups can't bury a critical cue.
 * Columns: repeat interval, admission limit, dry peak, tuned to score. */
export const SFX = {
  click:    [.065, 2, .13, false], select:  [.09, 2, .14, false],
  part:     [.095, 3, .19, false], reject:  [.30, 3, .18, false],
  swim:     [.42,  2, .15, false], eat:     [.12, 3, .23, false],
  bite:     [.13,  3, .24, false], spit:    [.16, 3, .21, false],
  strike:   [.19,  3, .29, false], charge:  [.32, 3, .24, false],
  land:     [.22,  3, .23, false], hurt:    [.30, 4, .27, false],
  death:    [1.3,  5, .29, true],  tend:    [.35, 2, .17, true],
  bond:     [.48,  3, .22, true],  signal:  [.14, 3, .18, true],
  growth:   [.55,  4, .22, true],  discover:[.45, 3, .21, true],
  gate:     [1.25, 4, .24, true],  evolve:  [1.1, 5, .30, true],
  command:  [.12,  3, .21, false], build:   [.31, 3, .26, false],
  success:  [.58,  4, .24, true],  warning: [.85, 4, .23, false],
  boost:    [.56,  2, .21, false], beacon:  [.73, 3, .18, true],
  jump:     [1.05, 4, .30, true],  arrive:  [.65, 4, .24, true],
  pulse:    [.12,  3, .22, false], surf:    [.8,  4, .27, false],
} as const;
export type SfxCue = keyof typeof SFX;
export const SFX_RATE = 24000;
const tau = 2 * Math.PI;
let cycle: Float32Array | undefined;
const root = 293.665; // D4, transposed to D / F / G / A / C / D in the player
const transpose = [0, 3, 5, -5, -2, 0] as const;

/**
 * Original, finite one-shots. Render layers into one short PCM buffer on
 * first use. The audio thread only plays one voice per event, including for
 * complex transitions. No network, samples, game RNG or per-frame DSP.
 */
export function sfxSamples(cue: SfxCue): Float32Array {
  const rate = SFX_RATE;
  // One interpolated cycle for the whole library. Never built while silent.
  const sine = cycle ??= Float32Array.from({length: 2049}, (_, i) => Math.sin(i * tau / 2048));
  const pcm = new Float32Array(Math.ceil(rate * 1.8));
  let length = 0, seed = 0x7182d3;
  // A curved decay with both endpoints at zero. The shape of the attack
  // separates a tactile contact from the slower pressure waves and swells.
  function layer(at: number, duration: number, gain: number, attack: number, sample: (u: number) => number) {
    const offset = Math.round(at * rate), count = Math.round(duration * rate);
    const peak = Math.max(1, Math.round(attack * rate));
    length = Math.max(length, offset + count);
    for (let i = 0; i < count; i++) {
      const env = i < peak ? i / peak : (count - i - 1) / (count - peak - 1);
      pcm[offset + i] += gain * env * env * sample(i / count);
    }
  }
  // A struck membrane settles onto its resonant frequency; no step in phase.
  function bend(at: number, seconds: number, from: number, to: number, gain: number, attack = .004) {
    let phase = 0;
    layer(at, seconds, gain, attack, u => {
      phase += (to + (from - to) * (1-u) * (1-u)) * 2048 / rate;
      const step = Math.floor(phase), i = step & 2047;
      return sine[i] + (sine[i+1] - sine[i]) * (phase - step);
    });
  }
  // A gust of deterministic air through a moving resonator. The two
  // differently damped low passes subtract out the DC and the sub-bass.
  function air(at: number, seconds: number, from: number, to: number, gain: number, attack = .008) {
    let high = 0, low = 0;
    const alpha = (f: number) => 1 - Math.exp(-tau * f / rate);
    const start = alpha(from), end = alpha(to);
    layer(at, seconds, gain, attack, u => {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const k = start + (end - start) * u;
      high += (seed / 2147483648 - high) * k;
      low += (high - low) * k * .19;
      return high - low;
    });
  }
  function glass(at: number, hz: number, duration: number, level: number) {
    bend(at, duration, hz * 1.003, hz, level, .009);
    bend(at, duration * .42, hz * 2.04, hz * 2.01, level * .36, .004);
    bend(at, duration * .24, hz * 3.29, hz * 3.26, level * .13, .002);
  }
  function knock(at: number, hz: number, level: number) {
    bend(at, .109, hz * 1.26, hz, level, .002);
    bend(at, .053, hz * 2.6, hz * 2.42, level * .6, .001);
    air(at, .036, 5800, 750, level * .94, .001);
  }
  function thump(at: number, hz: number, level: number) {
    bend(at, .24, hz * 1.7, hz, level);
    bend(at, .11, hz * 3.3, hz * 2, level * .44, .002);
    air(at, .175, 1150, 240, level * 1.2, .003);
  }
  switch (cue) {
    case 'select':
      knock(0, 695, 1); bend(.015, .085, 1510, 1525, .27); break;
    case 'click':
      knock(0, 430, 1); knock(.021, 780, .46); break;
    case 'part': // two latches seat, with a short flex in between
      knock(0, 740, .65); air(.008, .073, 3100, 880, .9);
      knock(.054, 311, 1.1); bend(.05, .166, 178, 110, .62); break;
    case 'reject':
      bend(0, .12, 290, 213, .77); bend(.086, .14, 196, 146, 1);
      air(.065, .12, 1260, 360, .7); break;
    case 'swim':
      air(0, .43, 1600, 270, 1.3, .067); air(.069, .24, 380, 2200, .38, .052);
      bend(.033, .19, 128, 216, .24, .047); bend(.17, .062, 310, 590, .074); break;
    case 'surf': // pressure gives way to a sheet of foam and falling droplets
      air(0, 1.68, 285, 1360, 1.4, .48); air(.3, 1.22, 4500, 880, .76, .13);
      bend(.04, .52, 94, 172, .12, .29); bend(.31, .12, 216, 521, .09);
      bend(.62, .13, 506, 922, .06); bend(.79, .10, 610, 1160, .04); break;
    case 'eat':
      air(0, .115, 1850, 270, .8); bend(.007, .101, 237, 625, 1);
      bend(.054, .136, 506, 998, .4); bend(.10, .068, 906, 1610, .13); break;
    case 'bite':
      air(0, .094, 1880, 6200, 1, .023); knock(.032, 382, .92);
      thump(.039, 102, 1); knock(.073, 510, .65); knock(.093, 828, .23); break;
    case 'spit':
      air(0, .13, 2310, 6800, .68, .023); bend(.018, .15, 370, 1240, 1, .013);
      bend(.06, .14, 480, 1860, .32); bend(.12, .115, 235, 770, .25); break;
    case 'strike':
      air(0, .08, 730, 4900, .7, .04); thump(.039, 69, 1.1);
      knock(.042, 220, .82); air(.064, .265, 2240, 330, .75); break;
    case 'charge':
      air(0, .38, 580, 4590, .9, .13); bend(.006, .33, 78, 267, .72, .085);
      bend(.02, .312, 133, 508, .34, .094); thump(.235, 71, .87); break;
    case 'land':
      thump(0, 75, 1); air(.014, .34, 2460, 225, .82, .023);
      knock(.084, 590, .15); knock(.127, 350, .13); knock(.178, 815, .08); break;
    case 'hurt':
      air(0, .24, 4900, 390, .97, .002); bend(0, .29, 264, 77, .88);
      bend(.011, .28, 496, 160, .37); bend(.068, .26, 128, 64, .55); break;
    case 'death':
      thump(0, 76, 1); air(.01, 1.29, 2460, 260, .6, .13);
      bend(.021, 1.38, root, root / 4, .81, .042);
      bend(.05, .97, root * 1.49, root * .38, .41, .063);
      glass(.48, root / 2, 1.03, .36); break;
    case 'signal':
      bend(0, .16, root * 2, root * 3, .85, .025);
      bend(.031, .17, root * 4, root * 6, .27, .025);
      air(0, .14, 4400, 1800, .6); break;
    case 'bond':
      bend(0, .275, root * 1.96, root * 1.5, .73, .037);
      bend(.151, .37, root * 1.5, root * 2, .85, .053);
      glass(.256, root * 3, .49, .44); air(.04, .54, 6300, 1240, .41, .11); break;
    case 'tend':
      air(0, .41, 3810, 830, 1, .031);
      glass(.066, root * 1.5, .355, .69); glass(.169, root * 2, .299, .42); break;
    case 'growth':
      bend(0, .54, root * .44, root * .5, .9, .076);
      air(.02, .48, 1100, 3800, .57, .13);
      glass(.077, root, .43, .76); glass(.229, root * 1.5, .4, .57); break;
    case 'discover':
      glass(0, root * 2, .35, .74); glass(.069, root * 3, .51, .62);
      glass(.24, root * 4, .34, .27); air(0, .29, 3900, 7700, .42, .068); break;
    case 'gate': // hovering unresolved fifth, not the crossing itself
      bend(0, 1.06, root * .5, root * .5, .52, .093);
      bend(.056, 1.19, root * .75, root * .75, .77, .23);
      air(0, .98, 490, 3800, .69, .32);
      glass(.295, root * 1.5, .9, .64); glass(.365, root * 3, .72, .34); break;
    case 'evolve':
      air(0, .72, 760, 5360, .88, .209); thump(.193, root / 4, .86);
      bend(.072, 1.42, root * .49, root / 2, .72, .23);
      glass(.005, root, .69, .63); glass(.12, root * 1.5, .88, .73);
      glass(.244, root * 2.25, .59, .57); glass(.423, root * 2, 1.12, .77);
      glass(.45, root * 3, .89, .52); glass(.55, root * 4, 1.03, .23); break;
    case 'command':
      knock(0, 287, 1); bend(0, .19, 161, 96, .72);
      knock(.072, 481, .67); air(.086, .12, 5100, 1600, .34); break;
    case 'build':
      knock(0, 610, .57); thump(.061, 91, 1); knock(.062, 266, .73);
      glass(.079, 872, .39, .37); glass(.097, 1324, .31, .19); break;
    case 'warning':
      for (const at of [0, .207]) {
        bend(at, .187, 256, 199, .92, .013); bend(at, .195, 485, 398, .68, .016);
        air(at, .097, 2460, 650, .55);
      }
      break;
    case 'success':
      glass(0, root, .41, .8); glass(.087, root * 1.5, .63, .74);
      glass(.158, root * 2, .75, .77); bend(.15, .68, root / 2, root / 2, .63, .041); break;
    case 'pulse':
      air(0, .23, 3650, 530, .99); bend(0, .31, 1290, 164, .93);
      bend(.026, .26, 802, 92, .48); bend(.012, .21, 222, 83, .7); break;
    case 'boost':
      air(0, .67, 3700, 440, 1.15, .086); air(.027, .53, 390, 1680, 1.35, .097);
      bend(0, .491, 71, 226, .47, .094); bend(.042, .46, 213, 689, .16, .11); break;
    case 'beacon':
      glass(0, root * 2, .49, 1); glass(.137, root * 2, .52, .34);
      bend(.073, .41, root, root, .27, .033); break;
    case 'jump': // induction swell, collapse of the air, then a low wake
      air(0, .63, 330, 4280, .97, .37); bend(0, .59, 89, root, .74, .31);
      bend(.067, .54, 203, root * 2, .28, .34);
      thump(.448, 69, 1); air(.44, .92, 6200, 130, 1.31, .012);
      bend(.46, 1.058, root, root / 4, .74, .025); break;
    case 'arrive':
      air(0, .54, 4390, 410, .79, .031);
      bend(.019, .924, root * .71, root / 2, .73, .03);
      glass(.044, root * 1.5, .68, .65); glass(.14, root, .79, .79); break;
  }
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(pcm[i]));
  // A gentle rounded shoulder gives the breath and resonance a little
  // room under the initial contact, without clipping the attack.
  const ceiling = SFX[cue][2];
  for (let i = 0; i < length; i++) {
    const x = pcm[i] / peak;
    pcm[i] = ceiling * x / Math.sqrt(.4 + .6 * x * x);
  }
  return pcm.subarray(0, length);
}

type Voice = { source: AudioBufferSourceNode; gain: GainNode; pan?: StereoPannerNode };
const variation = [1, 1.038, .963, 1.015, .987];
// Even five perfectly coincident peaks remain below unity at the dry bus.
const trim = [1, .8, .61, .46, .36];

export class SoundEffects {
  private readonly context: BaseAudioContext;
  private readonly bus: AudioNode;
  private readonly playing = new Set<Voice>();
  private readonly cache = new Map<SfxCue, AudioBuffer>();
  private readonly previous = new Map<SfxCue, { time: number; take: number }>();

  constructor(context: BaseAudioContext, bus: AudioNode) {
    this.context = context;
    this.bus = bus;
  }

  get active() { return this.playing.size; }

  private clip(cue: SfxCue) {
    const cached = this.cache.get(cue);
    if (cached) {
      this.cache.delete(cue);
      this.cache.set(cue, cached);
      return cached;
    }
    // Bounded LRU, one sample per cue regardless of stage or variation.
    if (this.cache.size >= 12) this.cache.delete(this.cache.keys().next().value!);
    const pcm = sfxSamples(cue);
    const sample = this.context.createBuffer(1, pcm.length, SFX_RATE);
    sample.getChannelData(0).set(pcm);
    this.cache.set(cue, sample);
    return sample;
  }

  play(cue: SfxCue, stage: Stage = 0, pan = 0): boolean {
    const [interval, limit, , tuned] = SFX[cue];
    const prev = this.previous.get(cue), now = this.context.currentTime;
    if (this.active >= limit || (prev && now - prev.time < interval)) return false;
    const take = ((prev?.take ?? -1) + 1) % variation.length;
    const buffer = this.clip(cue);
    const source = this.context.createBufferSource(), gain = this.context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = tuned ? 2 ** (transpose[stage] / 12) : variation[take];
    gain.gain.value = trim[this.active];
    source.connect(gain);
    const voice: Voice = {source, gain};
    if (pan && Number.isFinite(pan) && this.context.createStereoPanner) {
      voice.pan = this.context.createStereoPanner();
      voice.pan.pan.value = Math.max(-1, Math.min(1, pan));
      gain.connect(voice.pan);
      voice.pan.connect(this.bus);
    } else gain.connect(this.bus);
    this.playing.add(voice);
    this.previous.set(cue, {time: now, take});
    source.onended = () => this.release(voice);
    source.start();
    return true;
  }

  private release(voice: Voice) {
    if (!this.playing.delete(voice)) return;
    voice.source.onended = null;
    voice.source.disconnect();
    voice.gain.disconnect();
    voice.pan?.disconnect();
  }

  stop() {
    for (const voice of this.playing) {
      voice.source.stop();
      this.release(voice);
    }
    this.previous.clear();
  }
}
