import { discoveryState } from '../game/creature-discovery';
import * as THREE from 'three';
import { activeCreatureStage, socialBeat } from '../game/creature-stage';
import { SOCIAL_ACTIONS } from '../game/creature-stage-types';
import type { GameState } from '../game/types';
import { groundHeight } from '../game/random';
import { createOrganism, animateOrganism, disposeObject, organismGroundClearance } from './organism';
import { wovenNest } from './woven-nest';
import { CreatureCombatPresentation } from './creature-combat';

function ring(radius: number, color: number) {
  const geometry = new THREE.RingGeometry(radius, radius + .15, 36); geometry.rotateX(-Math.PI / 2);
  const node=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));
  node.userData.groundOverlay=true;
  return node;
}

const axis = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3();
// A tangent plane keeps moving social cues above ground without rebuilding the rings.
function placeCue(cue: THREE.Mesh, x: number, z: number, lift: number) {
  cue.position.set(x, groundHeight(x, z, 2) + lift, z);
  normal.set(groundHeight(x - .5, z, 2) - groundHeight(x + .5, z, 2), 1,
    groundHeight(x, z - .5, 2) - groundHeight(x, z + .5, 2));
  cue.quaternion.setFromUnitVectors(axis, normal.normalize());
}

/** Fixed small pools: no per-frame geometry or texture allocations. */
export class CreatureStagePresentation {
  readonly group = new THREE.Group();
  private world: unknown = null;
  private nests: THREE.Group[] = [];
  private kin: THREE.Group[] = [];
  get visibleKin(): readonly THREE.Group[] | undefined {
    return this.group.visible ? this.kin : undefined;
  }
  private remains: THREE.Group[] = [];
  private alpha = ring(2.2, 0xffb759);
  private genome = '';
  private combat = new CreatureCombatPresentation();
  private companions = Array.from({ length: 3 }, () => ring(1.3, 0xacecc3));
  // The arc connects the *actual* partners. The light arrives at the player
  // on the same simulation beat as the optional echo bonus. No separate timer.
  private duet = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({color:0xffffff}),24);
  private note = new THREE.Matrix4();
  private reaction = ring(1.7, 0xf4d99c);
  constructor() {
    this.duet.name='social-echo';this.duet.frustumCulled=false;this.duet.visible=false;
    this.duet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.duet.geometry.addEventListener('dispose',()=>this.duet.dispose());
    this.group.add(this.duet,this.combat.group, ...this.companions, this.reaction, this.alpha); }
  update(s: GameState, reducedMotion: boolean, landing?: number) {
    const life = activeCreatureStage(s); this.group.visible = !!life;
    if (!life) return;
    this.combat.update(s, reducedMotion);
    if (this.world !== s.world) {
      for (const n of this.nests) { n.removeFromParent(); disposeObject(n); }
      for (const r of this.remains) { r.removeFromParent(); disposeObject(r); }
      this.remains = [];
      for (const site of discoveryState(s)?.remains ?? []) {
        const bones = new THREE.Group(), material = new THREE.MeshStandardMaterial({ color: 0xf5e3b7, roughness: .85 });
        bones.name = `discovery-remains-${site.id}`; bones.position.copy(site.pos);
        const spine = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, 3.4, 7), material); spine.rotation.x = Math.PI / 2; spine.position.y = .28; bones.add(spine);
        for (let i = 0; i < 5; i++) {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(.6 + Math.sin(i / 4 * Math.PI) * .45, .1, 5, 12, Math.PI), material);
          rib.position.set(0, .3, i * .62 - 1.25); bones.add(rib);
        }
        const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(.48, 0), material); skull.position.set(0, .5, 2); bones.add(skull);
        const glow = ring(2.5, 0xffdf91); glow.position.y = .12; bones.add(glow); bones.userData.glow = glow;
        this.remains.push(bones); this.group.add(bones);
      }
      this.nests = []; this.world = s.world;
      for (const n of life.nests) {
        const group = new THREE.Group();
        group.position.copy(n.pos); group.name = `species-nest-${n.species}`;
        const boundary = ring(3.1, 0xe7d5a5);
        // Keep the relationship cue continuous across sloping terrain.
        const rim = boundary.geometry.getAttribute('position');
        for (let i = 0; i < rim.count; i++) {
          const y = groundHeight(n.pos.x + rim.getX(i), n.pos.z + rim.getZ(i), 2);
          rim.setY(i, y - n.pos.y + .1);
        }
        group.add(wovenNest(n.pos), boundary); group.userData.ring = boundary;
        this.nests.push(group); this.group.add(group);
      }
    }
    this.nests.forEach((group, i) => {
      const n = life.nests[i]; (group.userData.ring.material as THREE.MeshBasicMaterial).color.setHex(n.relationship >= 60 ? 0xacecc3 : n.relationship <= -40 ? 0xee947d : 0xe7d5a5);
    });
    const key = JSON.stringify(s.player.genome);
    if (key !== this.genome) {
      for (const k of this.kin) { k.removeFromParent(); disposeObject(k); }
      this.kin = [createOrganism(s.player.genome), createOrganism(s.player.genome)]; this.genome = key;
      this.kin.forEach((k, i) => { k.scale.setScalar(.65); k.name = `home-kin-${i}`; this.group.add(k); });
    }
    const d = discoveryState(s);
    this.remains.forEach((bones, i) => { const site = d?.remains[i]; bones.visible = !!site; if (site) { bones.userData.glow.visible = !site.collected; bones.scale.setScalar(site.collected ? .85 : 1); } });
    const alpha = s.world.creatures.find(c => c.id === d?.alpha?.id && c.health > 0);
    this.alpha.visible = !!alpha; if (alpha) placeCue(this.alpha, alpha.pos.x, alpha.pos.z, .17);
    const home = d?.migration?.pos ?? s.world.landmarks[0].pos;
    this.kin.forEach((k, i) => {
      // The family follows the player out of the surf. Arrive in the same
      // two places and poses as at rest before handing control back.
      const side = i ? 1 : -1;
      const phase = landing === undefined ? 4 : landing - i * .23;
      const walk = THREE.MathUtils.smoothstep(phase, .42, 3.12);
      const turn = THREE.MathUtils.smoothstep(phase, 2.56, 3.42);
      // Keep the near sibling outside the camera's arc until it can enter
      // from the right without crossing between the lens and the player.
      const x = home.x + side * (3 + (i ? 8.6 : 1.6) * (1 - walk));
      const z = home.z + 3 + (i ? 1.25 : 7.8) * (1 - walk);
      k.position.set(x, groundHeight(x, z, 2) + organismGroundClearance(s.player.genome) * .65, z);
      k.rotation.y = d?.migration?.heading ?? -side * THREE.MathUtils.lerp(i ? 1.72 : 2.94, .5, turn);
      const speed = d?.migration ? .7 : walk===1 ? 0 : 4 * Math.sin(walk * Math.PI);
      animateOrganism(k, reducedMotion ? 0 : s.world.time + i + (landing === undefined ? 0 : landing - 3.7), speed, 0, 2, 0, 0);
    });
    this.companions.forEach((r, i) => { const c = s.world.creatures.find(c => c.id === life.pack[i]); r.visible = !!c; if (c) placeCue(r, c.pos.x, c.pos.z, .13); });
    const e = life.encounter, cue = life.cue, target = s.world.creatures.find(c => c.id === (e?.target ?? cue?.target));
    this.duet.visible=!!(e&&target);
    if(e&&target){
      const from=target.pos,to=s.player.pos,beat=socialBeat(e);
      const note=beat==='echo'?1:Math.min(1,(12-e.remaining)/2.25);
      this.duet.material.color.setHex(beat==='echo'?0xffd362:cue?.success===false?0xff9273:0x9de8d6);
      for(let i=0;i<this.duet.count;i++){
        const t=(i+1)/(this.duet.count+1);
        const size=.026+(beat==='echo'?.046:0)+(reducedMotion?0:.095*Math.max(0,1-Math.abs(t-note)*7));
        const wave=reducedMotion?0:Math.sin(t*21-s.world.time*7)*.09;
        this.note.makeScale(size,size*1.35,size);
        this.note.setPosition(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t+1.24+4*t*(1-t)*(1.15+wave),from.z+(to.z-from.z)*t);
        this.duet.setMatrixAt(i,this.note);
      }
      this.duet.instanceMatrix.needsUpdate=true;
    }
    this.reaction.visible = !!target && (!!e || !!cue && SOCIAL_ACTIONS.some(a => a === cue.action));
    if (target) { placeCue(this.reaction, target.pos.x, target.pos.z, .17); this.reaction.scale.setScalar(reducedMotion || !cue ? 1 : 1 + (1.2 - cue.remaining) * .45); this.reaction.material.color.setHex(cue?.success === false ? 0xee947d : cue?.success ? 0xacecc3 : 0xf4d99c); }
  }
}

/** The opponent answers on screen; reduced motion keeps posture and colour cues. */
export function animateSpeciesResponse(model: THREE.Group, s: GameState, id: number, reducedMotion: boolean) {
  const life = activeCreatureStage(s), cue = life?.cue;
  if (!life || !cue || !SOCIAL_ACTIONS.includes(cue.action as typeof SOCIAL_ACTIONS[number])) return;
  const c = s.world.creatures.find(c => c.id === id), target = s.world.creatures.find(c => c.id === cue.target);
  const helping = life.pack.includes(id) && cue.success && c && target && c.pos && Math.hypot(c.pos.x-target.pos.x,c.pos.z-target.pos.z)<7;
  if (cue.target !== id && !helping) return;
  const phase = reducedMotion ? 0 : Math.sin((1.2 - cue.remaining) * 14) * Math.min(1, cue.remaining * 3);
  if (cue.action === 'dance') model.position.y += Math.abs(phase) * .45;
  if (cue.action === 'pose') model.rotation.z = phase * .13;
  if (cue.action === 'charm') model.rotation.y += phase * .28;
  if (cue.action === 'sing') model.scale.multiplyScalar(1 + phase * .035);
}
