import type { Stage } from '../game/types';

/** Unity below the knee; no compressor look-ahead. */
export function safetyCurve() {
  const shape = new Float32Array(4097);
  for (let i = 0; i < shape.length; i++) {
    const x = 3 * (i / (shape.length - 1) * 2 - 1);
    shape[i] = Math.abs(x) < .56 ? x : Math.sign(x) * (.56 + .36 * Math.tanh((Math.abs(x) - .56) / .36));
  }
  return shape;
}

export function masterOutput(c: BaseAudioContext, master: GainNode) {
  const headroom = c.createGain(), guard = c.createWaveShaper();
  // Keep input peaks > 1 inside the shaper's domain.
  headroom.gain.value = 1 / 3; guard.curve = safetyCurve();
  master.connect(headroom); headroom.connect(guard); guard.connect(c.destination);
}

function texture(c: BaseAudioContext, seconds: number, impulse: boolean) {
  const rate = impulse ? c.sampleRate : 16000;
  const buffer = c.createBuffer(2, Math.ceil(seconds * rate), rate);
  // Local noise sequence, independent from simulation and Math.random.
  let bits = 0x5baad372;
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      bits ^= bits << 13; bits ^= bits >>> 17; bits ^= bits << 5;
      const t = i / rate;
      samples[i] = (bits / 2147483648) * (impulse
        ? (t < .018 ? 0 : Math.exp(-7 * t / seconds))
        : Math.min(1, i / 220, (samples.length - i - 1) / 220));
    }
  }
  return buffer;
}

export class AcousticPalette {
  readonly noise: AudioBuffer;
  readonly impulse: AudioBuffer;
  constructor(c: BaseAudioContext) {
    this.noise = texture(c, 4.93, false); this.impulse = texture(c, .83, true);
  }
}

// Low currents, surf, canopy, coals, turbines, solar wind. The wider noise
// band follows swimming or flight. Incommensurate loops need no timers.
const WIND = [
  [180, 640, .026], [440, 1280, .020], [660, 2900, .015],
  [310, 1600, .017], [130, 910, .024], [94, 550, .021],
] as const;

/** Retire reflections as well as source nodes. No feedback loops. */
export class ScoreRoom {
  readonly input: GainNode;
  readonly active = new Set<AudioScheduledSourceNode>();
  private readonly output: GainNode;
  private readonly breeze: GainNode;
  private readonly beds: AudioBufferSourceNode[] = [];
  private readonly nodes: AudioNode[] = [];
  private travelling = false;

  constructor(private c: BaseAudioContext, bus: AudioNode, palette: AcousticPalette, stage: Stage) {
    const own = <T extends AudioNode>(n:T) => { this.nodes.push(n); return n; };
    const gain = (value: number) => { const g = own(c.createGain()); g.gain.value = value; return g; };
    this.output = gain(0); this.output.connect(bus);
    this.output.gain.setTargetAtTime(1, c.currentTime, .10);
    this.input = gain(1); this.input.connect(this.output);
    for (const [seconds, pan, amount] of [[.19,-.7,.12],[.29,.7,.09]]) {
      const tap = own(c.createDelay(1)), stereo = own(c.createStereoPanner()), send = gain(amount);
      tap.delayTime.value = seconds; stereo.pan.value = pan;
      this.input.connect(tap); tap.connect(stereo); stereo.connect(send); send.connect(this.output);
    }
    const room = own(c.createConvolver()), early = gain(.14);
    room.buffer = palette.impulse;
    this.input.connect(room); room.connect(early); early.connect(this.output);
    const [base, air, level] = WIND[stage];
    this.breeze = gain(.32);
    for (const [index, centre] of [base, air].entries()) {
      const source = own(c.createBufferSource()), focus = own(c.createBiquadFilter());
      const levelNode = gain(level);
      focus.type = 'bandpass'; focus.frequency.value = centre; focus.Q.value = index ? 1.8 : .92;
      source.buffer = palette.noise; source.loop = true; source.playbackRate.value = index ? 1.17 : .81;
      source.connect(focus); focus.connect(levelNode);
      levelNode.connect(index ? this.breeze : this.output);
      this.beds.push(source); source.start(c.currentTime, index * 1.73);
    }
    this.breeze.connect(this.output);
  }
  motion(moving: boolean) {
    if (this.travelling === moving) return;
    this.travelling = moving;
    glide(this.breeze.gain, this.c.currentTime, moving ? 1.8 : .32, moving ? .36 : .85);
  }
  track(nodes: AudioScheduledSourceNode[]) {
    for (const node of nodes) {
      this.active.add(node);
      node.addEventListener('ended', () => this.active.delete(node), {once:true});
    }
  }
  fade() {
    const t = this.c.currentTime;
    glide(this.output.gain, t, 0, .049);
    // Retire on the audio clock, even when RAF is behind. Never extend notes.
    this.beds[0].addEventListener('ended', () => this.stop(), {once:true});
    for (const bed of this.beds) bed.stop(t + .32);
  }
  stop() {
    if (!this.nodes.length) return;
    for (const node of this.active) node.stop();
    this.active.clear();
    for (const bed of this.beds) bed.stop();
    for (const node of this.nodes) node.disconnect();
    this.nodes.length = this.beds.length = 0;
  }
}

export function glide(param: AudioParam, at: number, target: number, seconds: number) {
  const value = param.value;
  param.cancelScheduledValues(at); param.setValueAtTime(value, at);
  param.setTargetAtTime(target, at, seconds);
}
