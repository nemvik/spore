import { CurrentRecorder, type CurrentReplay } from './current-replay';
import { bodyCollisionRadius } from './body-shape';
import { activeCell, cellScale, cellTier } from './cell-growth';
import { machineDesign, activeMachines } from './machines';
import { obstacleSegmentEntry } from './obstacle-geometry';
import { planetVehicle } from './planet';
import { atSea } from './maritime';
import { inCommerce } from './commerce';
import { activeField, navigation } from './planet-travel';
import { groundHeight, horizontalDistance } from './random';
import { activeSpaceBattle } from './space-combat-content';
import type { GameState, Input, Vec3 } from './types';

export type CurrentTrack = 'cell' | 'reef' | 'coast' | 'ground' | 'air' | 'surface' | 'orbit' | 'system';
export const TRACK_NAMES: Record<CurrentTrack, string> = {
  cell:'Tanec planktonu', reef:'Mezi korály', coast:'Pobřežní vítr', ground:'Prašná stopa',
  air:'Nad korunami', surface:'Nízký průlet', orbit:'Na kraji noci', system:'Hvězdný slalom',
};
export type CurrentEvent = 'start' | 'heart' | 'outer' | 'finish';
export type Track = {
  kind: CurrentTrack; key: string; gates: Vec3[]; spatial: boolean;
  radius: number; heart: number; boostSeconds: number;
};

/** A race is a local challenge. No race state, RNG draw or reward enters a save. */
export function currentTrack(s: GameState): CurrentTrack | null {
  if (s.deathReason || s.player.health <= 0 || navigation(s)?.mode === 'global' || activeField(s) || atSea(s) || inCommerce(s)) return null;
  const p = s.space;
  if (p?.location) return !p.leg && p.ship && p.ship.health > 0 && !activeSpaceBattle(p) ? p.location.scale : null;
  if (s.stage === 0) return activeCell(s) && cellTier(s) >= 1 ? 'cell' : null;
  if (s.stage === 1) return 'reef';
  if (s.stage === 2) return s.creatureStage?.encounter || s.creatureStage?.attack ? null : 'coast';
  if (s.stage !== 5) return null;
  const unit = planetVehicle(s);
  return unit ? machineDesign(activeMachines(s)!, unit).carrier === 'air' ? 'air' : 'ground' : null;
}

export function currentRider(s: GameState): Vec3 {
  return s.space?.location?.pos ?? (s.stage === 5 ? planetVehicle(s)!.pos : s.player.pos);
}

const shape = [
  [0, -.38], [.56, -.94], [1.32, -.78], [1.56, .10],
  [.86, .86], [.03, .68], [-.72, 1.06], [-1.23, .42],
  [-1.08, -.36], [-.54, -.75],
];
// The same loop has different vertical phrasing in the shallows and in space.
const dives = [-1.6, -.4, 3.8, 6, 3, -.8, -2.2, 1, 4.5, 1.6];

function open(s: GameState, a: Vec3, b: Vec3, radius: number) {
  return !s.world.obstacles.some(o => {
    if (s.stage === 1) return obstacleSegmentEntry(a, b, o, radius) !== null;
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((o.pos.x-a.x)*dx + (o.pos.z-a.z)*dz)/(dx*dx + dz*dz)));
    return Math.hypot(a.x + t*dx - o.pos.x, a.z + t*dz - o.pos.z) < radius + o.radius;
  });
}

/** Try a finite set of rotated, differently sized loops. Both the approach
 * and every segment need clearance. Never move an obstacle or the player. */
export function buildTrack(s: GameState): Track | null {
  const kind = currentTrack(s);
  if (!kind) return null;
  const space = !!s.space?.location, free = space || kind === 'air';
  const seed = s.seed >>> 0, spatial = space || kind === 'reef';
  const clearance = free ? 0 : kind === 'ground' ? 1.8 : Math.max(1.7, bodyCollisionRadius(s.player.genome, s.stage)*cellScale(s)+.8);
  const base = space ? 36 : kind === 'air' ? 29 : kind === 'cell' ? 13 : 20;
  const side = seed % 2 ? 1 : -1;
  const trait = s.lineageHistory?.cellAdaptation?.part;
  const height = (x: number, z: number, i: number) => {
    if (space) return kind === 'surface' ? 8 + dives[i]*2 : dives[i]*(kind === 'orbit' ? 2 : 3.5);
    if (kind === 'reef') return dives[i];
    if (kind === 'cell') return s.player.pos.y;
    return groundHeight(x,z,2) + (kind === 'air' ? 15 : kind === 'ground' ? .7 : 1.4);
  };
  const radius = space ? 4.5 : kind === 'cell' ? 1.95 : 2.85;
  for (const factor of [1, .88, .75, .64, .54]) {
    const scale = base * factor;
    for (let j = 0; j < 24; j++) {
      const turn = ((seed % 31) - 15) / 85 + (j % 2 ? 1 : -1) * Math.ceil(j/2) * Math.PI/12;
      const cos = Math.cos(turn), sin = Math.sin(turn);
      const gates = shape.map(([u,v],i) => {
        const x = scale*(side*u*cos - v*sin), z = scale*(v*cos + side*u*sin);
        return {x, y:height(x,z,i), z};
      });
      if (!free && (!open(s,{x:0,y:gates[0].y,z:0},gates[0],clearance)
          || gates.some((to,i) => !open(s, gates[(i+gates.length-1)%gates.length],to,clearance)))) continue;
      return {
        kind, gates, spatial, radius, key:[kind, seed, factor, j].join('/'),
        heart: radius * (trait === 'antenna' ? .72 : .49),
        boostSeconds: trait === 'spines' ? 2.35 : 1.65,
      };
    }
  }
  return null;
}

export interface RunRecord { time: number; hearts: number; replay?:CurrentReplay }
export class CurrentRun {
  readonly rider: object;
  readonly scene: object;
  next = 0;
  elapsed = 0;
  hearts = 0;
  streak = 0;
  boost = 0;
  bestStreak = 0;
  result: RunRecord | null = null;
  readonly recording=new CurrentRecorder();
  showReplay=true;
  splitDelta:number|null=null;
  private grace = 0;
  private closest = Infinity;
  private assisted: Input['slipstream'];

  constructor(s: GameState, readonly track: Track, readonly opponent?:CurrentReplay) {
    this.scene = s.space?.location ?? s.world;
    this.rider = s.space?.ship && s.space.location ? s.space.ship : s.stage === 5 ? planetVehicle(s)! : s.player.genome;
  }
  matches(s: GameState) {
    return currentTrack(s) === this.track.kind && (s.space?.location ?? s.world) === this.scene &&
      (s.space?.location ? s.space.ship : s.stage === 5 ? planetVehicle(s) : s.player.genome) === this.rider;
  }
  get target() { return this.track.gates[this.next % this.track.gates.length]; }
  get thrust() { return this.boost > 0 && !this.result ? this.assisted : undefined; }

  /** Called after a normal physics step. The near side of a gate never
   * steals a perfect pass. Wait for the closest approach or a short dwell. */
  advance(pos: Vec3, dt: number): CurrentEvent | null {
    if (this.result || !Number.isFinite(dt) || dt <= 0) return null;
    const target = this.target, track = this.track;
    if (this.next > 0) this.elapsed += dt;
    this.boost = Math.max(0, this.boost - dt);
    const d = Math.hypot(horizontalDistance(pos,target),track.spatial ? pos.y-target.y : 0);
    if (d > track.radius && this.closest === Infinity) {
      if(this.next)this.recording.record(pos,this.elapsed,false);
      return null;
    }
    const passing = d > this.closest + .001;
    this.closest = Math.min(this.closest, d);
    this.grace += dt;
    if (this.next && this.closest > track.heart && !passing && this.grace < .55) {
      this.recording.record(pos,this.elapsed,false);
      return null;
    }
    const heart = this.closest <= track.heart;
    this.closest = Infinity;
    this.grace = 0;
    this.recording.record(pos,this.elapsed,this.next>0);
    if(this.opponent&&this.next)this.splitDelta=Math.round(1000*this.elapsed)-this.opponent.splits[this.next-1];
    this.next++;
    if (this.next === 1) return 'start';
    if (heart) {
      this.hearts++;
      this.streak++;
      this.bestStreak = Math.max(this.streak, this.bestStreak);
    } else this.streak = 0;
    if (this.next > track.gates.length) {
      this.boost = 0;
      this.result = {time:Math.round(this.elapsed * 1000)/1000, hearts:this.hearts};
      return 'finish';
    }
    this.boost = heart ? track.boostSeconds : .7;
    this.assisted = heart ? 'heart' : 'outer';
    return this.assisted;
  }
}
