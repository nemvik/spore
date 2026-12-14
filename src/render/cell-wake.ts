import * as THREE from 'three';
import { activeCell, cellCanHunt, cellOpeningReady, cellScale, cellTier } from '../game/cell-growth';
import { hunterCue } from '../game/encounter-ai';
import { lineBlocked, type InteractionTarget } from '../game/interactions';
import type { Creature, GameState, Vec3 } from '../game/types';

/** A living trail follows the actual current interaction, not the closest mesh.
 * Once the first mutation is affordable, show the way to it and back home. */
export function nurseryGuide(s: GameState, target: InteractionTarget | null, guidedTarget?: Vec3 | null) {
  const cell = activeCell(s);
  if (!cell || s.player.health <= 0 || s.deathReason) return null;
  let to: Vec3 | undefined, color = 0xffc460;
  // An active guide owns the single destination. Null means the next step is in the UI.
  if (guidedTarget !== undefined) {
    if (!guidedTarget) return null;
    to = guidedTarget;
  } else if (!target?.deliberate && !cell.parts.some(p => p.usedGeneration !== null)) {
    if (cell.parts.length) {
      to = s.world.landmarks.find(l => l.kind === 'nest')?.pos;
    } else {
      const first = cell.sites.findIndex(site => !site.collected);
      if (first >= 0 && first < cellTier(s)) to = cell.sites[first].pos;
    }
  }
  if (!to && target?.kind === 'food' &&
    (target.ready || target.reason === 'distance' || target.reason === 'cooldown') &&
    (target.deliberate || !cellOpeningReady(s))) {
    color = target.ready ? 0xcaff66 : 0x79fdf0;
    to = target.pos;
  }
  if (!to || Math.hypot(s.player.pos.x - to.x, s.player.pos.z - to.z) > 16 ||
    lineBlocked(s, s.player.pos, to)) return null;
  return { to, color };
}

/** A single bounded vertex upload covers reward halos, the swimming wake,
 * the tasting response and the threat's actual windup. No timers in game state. */
export class CellWake {
  private positions = new THREE.BufferAttribute(new Float32Array(96 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  private shades = new THREE.BufferAttribute(new Float32Array(96 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  private tint = new THREE.Color();
  private used = 0;
  readonly lights: THREE.Points;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.positions);
    geometry.setAttribute('flame', this.shades);
    const material = new THREE.ShaderMaterial({
      depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec4 flame;
        varying vec3 fire;
        void main(){
          vec4 eye = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * eye;
          gl_PointSize = clamp(flame.w * 780. / max(1., -eye.z), 1., 225.);
          fire = flame.xyz * (1. - smoothstep(33., 64., -eye.z));
        }`,
      fragmentShader: `
        varying vec3 fire;
        void main(){
          vec2 uv = gl_PointCoord * 2. - 1.;
          float v = dot(uv, uv);
          float power = pow(max(0., 1. - v), 3.);
          gl_FragColor = vec4(fire, power);
          #include <colorspace_fragment>
        }`,
    });
    this.lights = new THREE.Points(geometry, material);
    this.lights.frustumCulled = false;
    this.lights.raycast = () => {};
    this.lights.name = 'luminous-current';
    this.lights.renderOrder = 1;
  }

  private glow(x: number, y: number, z: number, size: number, color: number, intensity: number) {
    if (this.used >= this.positions.count || intensity <= 0) return;
    this.positions.setXYZ(this.used, x, y, z);
    this.tint.setHex(color).multiplyScalar(intensity * intensity);
    this.shades.setXYZW(this.used++, this.tint.r, this.tint.g, this.tint.b, size);
  }

  update(s: GameState, reduced: boolean, target: InteractionTarget | null, needle?: Creature, guidedTarget?: Vec3 | null) {
    const cell = activeCell(s);
    this.used = 0;
    const p = s.player, start = p.pos, t = reduced ? 0 : s.world.time;
    const scale = cellScale(s), guide = nurseryGuide(s, target, guidedTarget);
    if (guide) {
      const { to, color } = guide;
      const dx = to.x - start.x, dz = to.z - start.z, d = Math.hypot(dx, dz);
      this.glow(to.x, to.y - .22, to.z, 3.65, color, .30);
      if (d > 2.55 * scale) for (let i = 0; i < 13; i++) {
        const f = (i / 13 + t * .46) % 1;
        const arc = Math.sin(f * Math.PI);
        const u = .20 + f * .71, bend = .27 * Math.sin(6.28 * f + t) * arc;
        this.glow(start.x + dx * u + dz / d * bend, start.y + (to.y - start.y) * u + .24 * arc,
          start.z + dz * u - dx / d * bend, .12 + arc * .13, color, .19 + .56 * arc);
      }
    }
    const contact = cell?.contact;
    const lifetime = contact?.kind === 'growth' ? 1.2 : .65;
    const age = contact ? (s.tick - contact.tick) / (60 * lifetime) : 1;
    const heat = 1 - THREE.MathUtils.clamp(age, 0, 1);
    const color = contact?.kind === 'hurt' ? 0xff3820 : contact?.kind === 'growth' ? 0xffbd36 : 0x9cffac;
    this.glow(start.x, start.y - .39 * scale, start.z, 5.2 * scale, 0x0fbffb, .29);
    if (heat > 0) this.glow(start.x, start.y, start.z, 6 * scale, color, .42 * heat);
    if (contact && age >= 0 && age < 1 && !reduced) {
      const growth = contact.kind === 'growth', bite = contact.kind === 'mouth';
      for (let i = 0; i < 32; i++) {
        const a = i * 2.39996, size = .5 + .5 * Math.sin(i * 5.137);
        const d = bite ? .47 * heat : (growth ? 4.7 : 2.8) * (1 - heat ** 3) * scale * (.38 + .62 * size);
        const v = bite ? heat : 1;
        this.glow(start.x + (contact.pos.x - start.x) * v + d * Math.cos(a), start.y + d * .45 * Math.sin(a * .5) + age * .43,
          start.z + (contact.pos.z - start.z) * v + d * Math.sin(a), .12 + size * .24, color, heat * (bite ? .6 : .81));
      }
    }
    if (needle && !cellCanHunt(s, needle)) {
      const warning = hunterCue(s, needle.id);
      if (warning?.targetPlayer && ['windup', 'lunge'].includes(warning.phase)) {
        const dest = warning.aim;
        this.glow(needle.pos.x, needle.pos.y, needle.pos.z, 4.2, 0xff2020, .54);
        this.glow(dest.x, dest.y - .4, dest.z, 3.1, 0xff331c, .50);
      }
    }
    const speed = Math.hypot(p.velocity.x, p.velocity.z);
    if (!reduced && speed > .6) for (let i = 0; i < 24; i++) {
      const f = (i / 24 + t * .92) % 1;
      const offset = (1.2 + 3.15 * f) * scale;
      const curl = .44 * Math.sin(7 * f - t * 5) * scale + (i % 2 ? .29 : -.29);
      this.glow(start.x + (-p.velocity.x * offset + p.velocity.z * curl) / speed, start.y + Math.sin(i) * .19,
        start.z - (p.velocity.z * offset + p.velocity.x * curl) / speed, (.19 + .28 * f) * scale, 0x5debf9, (1 - f) * .48);
    }
    this.lights.geometry.setDrawRange(0, this.used);
    this.positions.needsUpdate = this.shades.needsUpdate = true;
  }
}
