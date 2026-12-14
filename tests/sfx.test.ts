import { describe, expect, it, vi } from 'vitest';
import { SFX, SFX_RATE, SoundEffects, sfxSamples, type SfxCue } from '../src/render/sfx';

const cues = Object.keys(SFX) as SfxCue[];

function harness() {
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const context = {
    currentTime: 0,
    createBuffer: vi.fn((channels: number, size: number, rate: number) => {
      const samples = new Float32Array(size);
      return { getChannelData: () => samples, channels, rate };
    }),
    createBufferSource: vi.fn(() => ({ ...node(), playbackRate: { value: 1 }, buffer: null,
      onended: null as null | (() => void), start: vi.fn(), stop: vi.fn() })),
    createGain: vi.fn(() => ({ ...node(), gain: { value: 1 } })),
    createStereoPanner: vi.fn(() => ({ ...node(), pan: { value: 0 } })),
  };
  const bus = {} as AudioNode;
  const bank = new SoundEffects(context as unknown as BaseAudioContext, bus);
  const last = () => context.createBufferSource.mock.results.at(-1)!.value;
  return { context, bank, bus, last };
}

describe('original gameplay foley', () => {
  it('renders distinct finite deterministic gestures, without touching simulation randomness', () => {
    const random = vi.spyOn(Math, 'random');
    const signatures = new Set<string>();
    try {
      for (const name of cues) {
        const pcm = sfxSamples(name);
        expect(pcm.length / SFX_RATE).toBeLessThan(1.8);
        expect(pcm.length / SFX_RATE).toBeGreaterThan(.075);
        expect(Math.abs(pcm[0]) + Math.abs(pcm.at(-1)!)).toBe(0);
        let peak = 0, squares = 0, mean = 0;
        for (const x of pcm) {
          peak = Math.max(peak, Math.abs(x));
          squares += x * x;
          mean += x;
        }
        expect(peak).toBeCloseTo(SFX[name][2], 5);
        expect(peak).toBeLessThan(.31);
        expect(Math.abs(mean/pcm.length)).toBeLessThan(.001);
        const rms = Math.sqrt(squares / pcm.length);
        expect(rms).toBeGreaterThan(.02);
        expect(rms).toBeLessThan(.12);
        signatures.add([pcm.length, ...Array.from({ length: 40 }, (_,i) => pcm[Math.floor(i*pcm.length/40)])].join(','));
      }
      const original = sfxSamples('bite');
      sfxSamples('jump');
      const copy = sfxSamples('bite');
      expect(original.every((v, i) => v === copy[i])).toBe(true);
      expect(random).not.toHaveBeenCalled();
      expect(signatures.size).toBe(cues.length);
    } finally { random.mockRestore(); }
  });

  it('deduplicates only on the audio clock, varies repeated contacts and reuses their PCM', () => {
    const {context, bank, last} = harness();
    expect(bank.play('eat')).toBe(true);
    const dry = last();
    dry.onended!();
    expect(bank.active).toBe(0);
    context.currentTime = .05;
    expect(bank.play('eat')).toBe(false);
    expect(context.createBufferSource).toHaveBeenCalledTimes(1);
    context.currentTime = .13;
    expect(bank.play('eat')).toBe(true);
    expect(dry.buffer).toBe(last().buffer);
    expect(last().playbackRate.value).not.toBe(dry.playbackRate.value);
    expect(context.createBuffer).toHaveBeenCalledTimes(1);
    expect(context.createBuffer).toHaveBeenCalledWith(1, expect.any(Number), SFX_RATE);
  });

  it('preserves priority slots under a burst, stays below a summed dry peak of one and frees every node', () => {
    const {context, bank, bus, last} = harness();
    const accepted: SfxCue[] = ['click','swim','bite','hurt','evolve'];
    let peak = 0;
    for (const name of accepted) {
      expect(bank.play(name)).toBe(true);
      const gain = context.createGain.mock.results.at(-1)!.value;
      expect(last().connect).toHaveBeenCalledWith(gain);
      expect(gain.connect).toHaveBeenCalledWith(bus);
      peak += Math.max(...cues.map(x=>SFX[x][2])) * gain.gain.value;
      expect(bank.play(name)).toBe(false);
    }
    for (const name of cues) expect(bank.play(name)).toBe(false);
    expect(peak).toBeLessThan(1);
    expect(bank.active).toBe(5);
    expect(context.createBuffer).toHaveBeenCalledTimes(5);
    const stale = last().onended!;
    bank.stop(); stale(); bank.stop();
    expect(bank.active).toBe(0);
    for (const {value} of context.createBufferSource.mock.results) {
      expect(value.disconnect).toHaveBeenCalledOnce();
      expect(value.stop).toHaveBeenCalledOnce();
      expect(value.onended).toBeNull();
    }
    for (const {value} of context.createGain.mock.results) expect(value.disconnect).toHaveBeenCalledOnce();
    expect(bank.play('evolve')).toBe(true); // no stale cooldown on a new scene
  });

  it('tunes the same bell to the current musical centre, clamps pan and releases the pan on natural completion', () => {
    const {context, bank, bus, last} = harness();
    bank.play('discover', 1, -2);
    const panner = context.createStereoPanner.mock.results[0].value;
    expect(last().playbackRate.value).toBeCloseTo(2**(3/12));
    expect(panner.pan.value).toBe(-1);
    expect(panner.connect).toHaveBeenCalledWith(bus);
    last().onended!();
    expect(panner.disconnect).toHaveBeenCalledOnce();
    expect(last().stop).not.toHaveBeenCalled();
    expect(bank.active).toBe(0);
    context.currentTime = 1;
    bank.play('discover', 3, NaN);
    expect(context.createStereoPanner).toHaveBeenCalledOnce();
    expect(last().playbackRate.value).toBeCloseTo(2**(-5/12));
    expect(context.createBuffer).toHaveBeenCalledOnce();
  });

  it('reclaims cold clips after visiting multiple stages instead of retaining a growing bank', () => {
    const {context, bank, last} = harness();
    for (const name of cues) {
      context.currentTime += 2;
      bank.play(name);
      last().onended!();
    }
    expect(bank.active).toBe(0);
    expect(context.createBuffer).toHaveBeenCalledTimes(cues.length);
    bank.play(cues[0]);
    expect(context.createBuffer).toHaveBeenCalledTimes(cues.length + 1);
  });
});
