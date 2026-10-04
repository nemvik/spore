import * as THREE from 'three';
import { activeCreatureStage, NEST_GUARD_RANGE, NEST_GUARD_TIMING } from '../game/creature-stage';
import { SOCIAL_ACTIONS } from '../game/creature-stage-types';
import { worldSpecies } from '../game/npc-genome';
import { groundHeight } from '../game/random';
import type { GameState, Vec3 } from '../game/types';

function material(color: number, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
}
function groundRing(inner: number, outer: number, color: number, opacity = 1) {
  const geometry = new THREE.RingGeometry(inner, outer, 48); geometry.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geometry, material(color, opacity));
}
function guardView(index: number) {
  const group = new THREE.Group(); group.name = `guard-warning-${index}`;
  const boundary = groundRing(NEST_GUARD_RANGE.impact - .12, NEST_GUARD_RANGE.impact, 0xff9472);
  const fill = groundRing(.2, NEST_GUARD_RANGE.impact - .18, 0xff9e73, .18);
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(.34, .9, 3), material(0xffd69a));
  pointer.rotation.z = Math.PI; pointer.position.y = 1.05;
  const path = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0xffd69a, transparent: true, opacity: .85, depthWrite: false }));
  path.frustumCulled = false;
  group.add(boundary, fill, pointer); group.visible = path.visible = false;
  return { group, boundary, fill, pointer, path };
}
function residentView(index: number) {
  const group = new THREE.Group(); group.name = `resident-relation-${index}`;
  const circle = groundRing(1, 1.09, 0xe7d5a5, .7);
  const neutral = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), material(0xe7d5a5));
  const friend = new THREE.Mesh(new THREE.OctahedronGeometry(.31), material(0xacecc3));
  const hostile = new THREE.Mesh(new THREE.ConeGeometry(.3, .65, 3), material(0xff9472)); hostile.rotation.z = Math.PI;
  group.add(circle, neutral, friend, hostile); group.visible = false;
  return { group, circle, neutral, friend, hostile };
}
function impactView(index: number) {
  const group = new THREE.Group(); group.name = `creature-impact-${index}`;
  const ring = groundRing(.8, 1.02, 0xffe0af);
  const sparks = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const spark = new THREE.Mesh(new THREE.ConeGeometry(.12, .7, 3), material(0xffb096));
    const a = i * Math.PI * 2 / 5; spark.position.set(Math.sin(a) * .65, .6 + i % 2 * .3, Math.cos(a) * .65);
    spark.rotation.set(Math.cos(a) * .7, 0, -Math.sin(a) * .7); sparks.add(spark);
  }
  group.add(ring, sparks); group.visible = false;
  return { group, ring, sparks, born: -Infinity };
}

/** Render-only observation of actual health loss. Importing a hurt save never replays a hit. */
export class CreatureCombatPresentation {
  readonly group = new THREE.Group();
  private world: unknown = null;
  private time = 0;
  private health = new Map<number, { value: number; pos: Vec3 }>();
  private guards = Array.from({ length: 8 }, (_, i) => guardView(i));
  private residents = Array.from({ length: 16 }, (_, i) => residentView(i));
  private impacts = Array.from({ length: 8 }, (_, i) => impactView(i));
  private nextImpact = 0;
  private slash = new THREE.Group();
  private jaws = new THREE.Group();
  private charge = new THREE.Group();
  private spit = new THREE.Group();

  constructor() {
    this.group.name = 'creature-combat';
    this.group.add(...this.guards.flatMap(v => [v.group, v.path]), ...this.residents.map(v => v.group), ...this.impacts.map(v => v.group), this.slash, this.jaws, this.charge, this.spit);
    this.slash.name = 'attack-strike'; this.jaws.name = 'attack-bite'; this.charge.name = 'attack-charge'; this.spit.name = 'attack-spit';
    for (let i = 0; i < 3; i++) {
      const claw = new THREE.Mesh(new THREE.PlaneGeometry(.1, 1.6), material(0xffe0af));
      claw.position.x = (i - 1) * .38; claw.rotation.z = -.6; this.slash.add(claw);
      const chevron = new THREE.Mesh(new THREE.ConeGeometry(.35, .85, 3), material(0xffd69a, .85));
      chevron.rotation.x = Math.PI / 2; chevron.position.set(0, .12, i * 1.3 + 1); this.charge.add(chevron);
    }
    for (let i = 0; i < 2; i++) {
      const arc = new THREE.Mesh(new THREE.RingGeometry(.75, .91, 16, 1, 0, Math.PI), material(0xffdfa4));
      arc.rotation.z = i * Math.PI; this.jaws.add(arc);
    }
    for (let i = 0; i < 4; i++) {
      const drop = new THREE.Mesh(new THREE.IcosahedronGeometry(.26 - i * .035, 1), material(0xb9ed86, 1 - i * .17));
      drop.position.z = -i * .42; this.spit.add(drop);
    }
    this.spit.add(new THREE.Mesh(new THREE.RingGeometry(.32, .4, 16), material(0xe5ffab, .85)));
  }

  update(s: GameState, reducedMotion: boolean) {
    const life = activeCreatureStage(s); this.group.visible = !!life; if (!life) return;
    const reset = this.world !== s.world || s.world.time < this.time;
    if (reset) {
      this.health.clear(); this.impacts.forEach(v => { v.born = -Infinity; v.group.visible = false; });
      this.world = s.world; this.nextImpact = 0;
    }
    this.time = s.world.time;
    this.guards.forEach((v, i) => {
      const g = life.guards[i], c = g && s.world.creatures.find(c => c.id === g.id && c.health > 0);
      v.group.visible = v.path.visible = !!c; if (!g || !c) return;
      const progress = THREE.MathUtils.clamp(1 - g.remaining / NEST_GUARD_TIMING.windup, 0, 1);
      v.group.position.set(g.aim.x, groundHeight(g.aim.x, g.aim.z, 2) + .15, g.aim.z);
      // The full damage boundary stays still; only the interior fills toward the strike.
      v.fill.geometry.setDrawRange(0, Math.max(6, Math.floor(progress * 48) * 6));
      v.boundary.material.color.setHex(progress > .7 ? 0xffd69a : 0xff9472);
      v.pointer.position.y = reducedMotion ? 1.05 : 1.05 + Math.sin(progress * Math.PI) * .25;
      const points = v.path.geometry.getAttribute('position') as THREE.BufferAttribute;
      points.setXYZ(0, c.pos.x, c.pos.y + .8, c.pos.z); points.setXYZ(1, g.aim.x, v.group.position.y + .12, g.aim.z); points.needsUpdate = true;
      v.group.userData.attacker = c.id; v.group.userData.progress = progress;
    });
    let residentIndex = 0;
    for (const nest of life.nests) for (const id of nest.residents) {
      const c = s.world.creatures.find(c => c.id === id && c.health > 0);
      if (!nest.discovered || !c || residentIndex >= this.residents.length) continue;
      const v = this.residents[residentIndex++], member = life.pack.includes(id), friendly = member || nest.relationship >= 60, hostile = !member && nest.relationship <= -40;
      const color = member ? 0x8bdcf5 : friendly ? 0xacecc3 : hostile ? 0xff9472 : 0xe7d5a5;
      v.group.visible = true; v.group.position.set(c.pos.x, groundHeight(c.pos.x, c.pos.z, 2) + .12, c.pos.z);
      v.group.userData.creature = id; v.group.userData.relation = member ? 'pack' : friendly ? 'friend' : hostile ? 'hostile' : 'neutral';
      v.circle.material.color.setHex(color);
      v.circle.scale.setScalar(Math.max(.8, worldSpecies(s.world, c.species).size));
      v.neutral.visible = !friendly && !hostile; v.friend.visible = friendly; v.hostile.visible = hostile;
      v.friend.material.color.setHex(color);
      const y = c.pos.y - v.group.position.y + worldSpecies(s.world, c.species).size * 1.2 + .8;
      v.neutral.position.y = v.friend.position.y = v.hostile.position.y = y;
    }
    this.residents.slice(residentIndex).forEach(v => v.group.visible = false);

    const current = new Map<number, { value: number; pos: Vec3 }>();
    current.set(-1, { value: s.player.health, pos: s.player.pos });
    for (const c of s.world.creatures) current.set(c.id, { value: c.health, pos: c.pos });
    for (const [id, before] of this.health) {
      const after = current.get(id);
      if ((after?.value ?? 0) < before.value - .5) {
        const v = this.impacts[this.nextImpact++ % this.impacts.length], p = after?.pos ?? before.pos;
        v.born = s.world.time; v.group.position.set(p.x, groundHeight(p.x, p.z, 2) + .25, p.z);
        v.group.userData.victim = id;
      }
    }
    this.health = new Map([...current].map(([id, v]) => [id, { value: v.value, pos: { ...v.pos } }]));
    this.impacts.forEach(v => {
      const age = s.world.time - v.born; v.group.visible = age >= 0 && age < .42; if (!v.group.visible) return;
      v.ring.scale.setScalar(reducedMotion ? 1 : 1 + age * 3);
      v.ring.material.opacity = 1 - age / .42; v.sparks.visible = !reducedMotion;
      v.sparks.scale.setScalar(1 + age * 2);
    });

    const cue = life.cue, target = cue && s.world.creatures.find(c => c.id === cue.target);
    this.slash.visible = cue?.action === 'strike' && !!target;
    this.jaws.visible = cue?.action === 'bite' && !!target;
    if (target && cue) {
      const yaw = Math.atan2(target.pos.x - s.player.pos.x, target.pos.z - s.player.pos.z);
      this.slash.position.set(target.pos.x, target.pos.y + .7, target.pos.z); this.slash.rotation.y = yaw;
      this.slash.scale.setScalar(reducedMotion ? 1 : .8 + (.8 - cue.remaining) * 1.3);
      this.jaws.position.copy(target.pos); this.jaws.position.y += .7; this.jaws.rotation.y = yaw;
      this.jaws.children.forEach((node, i) => { node.position.y = (i ? -1 : 1) * (reducedMotion ? .15 : Math.max(0, cue.remaining - .4) * 1.5); });
    }
    this.charge.visible = life.attack?.kind === 'charge';
    this.spit.visible = life.attack?.kind === 'spit';
    if (life.attack) {
      const a = life.attack, yaw = Math.atan2(a.aim.x - s.player.pos.x, a.aim.z - s.player.pos.z);
      this.charge.position.set(s.player.pos.x, groundHeight(s.player.pos.x, s.player.pos.z, 2) + .18, s.player.pos.z); this.charge.rotation.y = yaw;
      this.spit.position.copy(a.pos); this.spit.rotation.y = Math.atan2(a.aim.x - a.pos.x, a.aim.z - a.pos.z);
    }
  }
}

/** Additive poses run after the ordinary anatomy animation, never moving simulation bodies. */
export function animateSpeciesCombat(model: THREE.Group, s: GameState, id: number, reducedMotion: boolean) {
  const life = activeCreatureStage(s); if (!life) return;
  const guard = life.guards.find(g => g.id === id);
  if (guard) {
    const progress = THREE.MathUtils.clamp(1 - guard.remaining / NEST_GUARD_TIMING.windup, 0, 1);
    model.rotation.y = Math.atan2(guard.aim.x - model.position.x, guard.aim.z - model.position.z);
    model.rotation.x = -.12 - progress * .16;
    model.scale.y *= 1 - progress * .1;
    return;
  }
  const attacker = id === -1 ? null : s.world.creatures.find(c => c.id === id);
  if (attacker?.intent === 'hunt' && attacker.cooldown <= NEST_GUARD_TIMING.recover && attacker.cooldown > NEST_GUARD_TIMING.recover - .28) {
    model.rotation.x = reducedMotion ? .13 : .3 * (attacker.cooldown - NEST_GUARD_TIMING.recover + .28) / .28;
    return;
  }
  const cue = life.cue;
  if (id !== -1 || !cue || SOCIAL_ACTIONS.some(a => a === cue.action)) return;
  const target = s.world.creatures.find(c => c.id === cue.target);
  if (target) model.rotation.y = Math.atan2(target.pos.x - s.player.pos.x, target.pos.z - s.player.pos.z);
  const force = reducedMotion ? .35 : Math.sin(Math.min(1, (.8 - cue.remaining) / .5) * Math.PI);
  if (cue.action === 'strike') model.rotation.z = -.3 * force;
  if (cue.action === 'bite') model.rotation.x = .22 * force;
  if (cue.action === 'spit') model.rotation.x = -.18 * force;
  if (cue.action === 'charge') model.rotation.x = .2;
}
