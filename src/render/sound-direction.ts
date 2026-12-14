import type { GameState, Input, Vec3 } from '../game/types';
import { cellOpeningReady } from '../game/cell-growth';
import type { Soundscape } from './audio';

export function sitePan(s: GameState, yaw: number) {
  const contact = s.cellGrowth?.contact;
  if (!contact || Math.abs(contact.tick - s.tick) > 1) return 0;
  const {pos} = contact;
  return Math.max(-.72, Math.min(.72,
    ((pos.x - s.player.pos.x) * Math.cos(yaw) - (pos.z - s.player.pos.z) * Math.sin(yaw)) / 5));
}

/** Compare outcomes, not key repeats. All latches are transient; observing a
 * save in flight, in danger or at an open gate never replays an old cue. */
export class SoundDirection {
  private wet = false;
  private boost = false;
  private homing = false;
  private gateReady = false;
  private vertical = 0;
  private level = -1;
  private lineage?: GameState;

  constructor(private sound: Soundscape) {}
  enter(s: GameState) {
    const replace = this.lineage !== s;
    if (!replace && this.level === s.stage) return;
    this.lineage = s; this.level = s.stage;
    this.sound.stage(s.stage, replace);
    this.wet = this.boost = this.homing = false;
    this.gateReady = cellOpeningReady(s);
    this.vertical = s.player.velocity.y;
  }

  body(s: GameState, input: Input) {
    const p = s.player;
    const swimming = s.stage < 2 && !!(input.x || input.z || input.vertical)
      && Math.hypot(p.velocity.x, p.velocity.y, p.velocity.z) > .6;
    if (swimming && !this.wet) this.sound.play('swim');
    this.wet = swimming;
    const ready = cellOpeningReady(s);
    if (ready && !this.gateReady) this.sound.play('gate');
    this.gateReady = ready;
    if (s.stage === 2 && this.vertical < -2 && p.velocity.y >= 0) this.sound.play('land');
    this.vertical = p.velocity.y;
    const danger = (s.stage <= 2 && p.health < 25) || (s.stage === 1 && p.oxygen < 24)
      || (s.stage === 2 && !!s.creatureStage?.attack);
    this.sound.activity(swimming || (s.stage === 2 && !!(input.x || input.z)), danger,
      !!s.creatureStage?.encounter || (s.stage <= 2 && input.sprint && !!(input.x || input.z)));
  }

  flight(s: GameState, input: Input, wasInTransit: boolean, from: Vec3, couldBoost: boolean) {
    const space = s.space!, location = space.location!;
    const pos = location.pos;
    // Manual steering still works at zero energy, while combat may consume
    // energy without moving the ship. Observe position, not the energy bar.
    const moving = !wasInTransit && (pos.x !== from.x || pos.y !== from.y || pos.z !== from.z);
    const homing = moving && input.homeBeacon && !(input.x || input.z || input.vertical);
    const boost = moving && couldBoost && input.sprint;
    if (wasInTransit && !space.leg) this.sound.play('arrive');
    if (homing && !this.homing) this.sound.play('beacon');
    if (boost && !this.boost) this.sound.play('boost');
    if (homing && Math.hypot(location.pos.x, location.pos.y - (location.scale === 'surface' ? 4 : 0), location.pos.z) < 1e-5) {
      this.sound.play('arrive');
    }
    this.boost = boost; this.homing = !!homing;
    const battle = space.combat?.battles.at(-1);
    this.sound.activity(moving || !!space.leg, !!battle && !battle.end, boost || !!space.leg);
  }
}
