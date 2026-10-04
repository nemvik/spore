import type { Stage } from '../game/types';

export type ScoreInstrument = 'melody' | 'harp' | 'bass' | 'pulse';
export interface ScoreNote {
  beat: number;
  duration: number;
  midi: number;
  instrument: ScoreInstrument;
  gain: number;
}
export interface MusicPhrase { bpm: number; beats: number; notes: ScoreNote[] }

// An original eight-bar call and response, in a major pentatonic melody over
// I / vi / IV / V. Empty beats deliberately let the world and its voices breathe.
const MELODY: readonly (readonly [number, number, number][])[] = [
  [[0, 12, .8], [1, 16, .65], [2, 19, 1.2], [3.5, 16, .35]],
  [[.5, 14, .65], [1.5, 16, .65], [2.5, 12, 1]],
  [[0, 9, .9], [1.5, 12, .6], [2.5, 16, .8]],
  [[0, 14, .8], [1, 12, 1.3]],
  [[0, 12, .6], [.75, 16, .6], [1.5, 19, .7], [2.5, 21, 1]],
  [[0, 19, .9], [1.5, 16, .7], [2.5, 12, 1]],
  [[0, 14, .7], [1, 12, .7], [2, 9, 1.2]],
  [[0, 7, .8], [1.5, 14, .8], [2.5, 12, .8]],
];
const CHORDS = [[0, 4, 7], [0, 4, 7], [-3, 0, 4], [-7, -3, 0],
  [0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]] as const;
const ARRANGEMENTS: Record<Stage, { root: number; bpm: number; pulse: number }> = {
  0: { root: 60, bpm: 76, pulse: .011 }, // cell: light droplets
  1: { root: 62, bpm: 80, pulse: .014 }, // reef: flowing harp
  2: { root: 65, bpm: 88, pulse: .020 }, // creature: walking rhythm
  3: { root: 60, bpm: 94, pulse: .033 }, // tribe: audible hand-drum pulse
  4: { root: 62, bpm: 100, pulse: .026 }, // civilization: brighter, quicker
  5: { root: 57, bpm: 72, pulse: .009 }, // space: quieter, open phrases
};

/** Pure score data; no game RNG, timers or audio resources are consumed here. */
export function musicPhrase(stage: Stage, variation = 0): MusicPhrase {
  const { root, bpm, pulse } = ARRANGEMENTS[stage], notes: ScoreNote[] = [];
  const answer = variation % 2 === 1;
  const add = (bar: number, beat: number, semitones: number, duration: number, instrument: ScoreInstrument, gain: number) => {
    notes.push({ beat: bar * 4 + beat, midi: root + semitones, duration, instrument, gain });
  };
  for (let bar = 0; bar < 8; bar++) {
    const chord = CHORDS[bar];
    for (const [beat, pitch, duration] of MELODY[bar]) {
      // The second phrase answers an octave lower, with the last bars returning
      // to the original register. This keeps a recognizable theme without a drone.
      add(bar, beat, pitch - (answer && bar < 6 ? 12 : 0), duration, 'melody', .083);
    }
    for (const [index, beat] of [0, .75, 1.5, 2.5].entries()) {
      const voice = chord[(index + (answer ? 1 : 0)) % 3];
      add(bar, beat, voice + (index === 3 ? 12 : 0), .85, 'harp', index === 0 ? .026 : .021);
    }
    add(bar, 0, chord[0] - 12, 1.4, 'bass', .041);
    if (bar % 2 === 0) add(bar, 2, chord[0] - 5, .8, 'bass', .027);
    // Stop the percussion before phrase endings; the melody has an actual rest.
    for (const beat of bar === 3 || bar === 7 ? [0] : [0, 2]) add(bar, beat, -24, .22, 'pulse', pulse);
    if (stage === 3 || stage === 4) for (const beat of [1, 3]) add(bar, beat, -12, .14, 'pulse', pulse * .45);
  }
  return { bpm, beats: 32, notes: notes.sort((a, b) => a.beat - b.beat) };
}

export const midiFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
