import * as THREE from 'three';
import type { StarSystem } from '../game/galaxy';
import type { SpaceState } from '../game/space-types';
import { coreRoot, coreProgress, CORE_CENTER, CORE_ENCOUNTER_POSITION, CORE_FRONTIER } from '../game/space-core-content';
import { activeSpaceBattle } from '../game/space-combat-content';
import { foreignGround } from '../game/space-life';
import { disposeObject } from './organism';
import type { Genome } from '../game/types';
import { lightTree, lineageImprint, starLotus } from './star-garden';
import { crossingGate, risingLight } from './star-light';

export class SpaceCoreView {
  readonly group = new THREE.Group();
  private gateway = new THREE.Group(); private center = new THREE.Group(); private root = new THREE.Group();
  private crystal = new THREE.Group();
  private imprint?: ReturnType<typeof lineageImprint>;
  private gate?: ReturnType<typeof crossingGate>;
  private pollen?: ReturnType<typeof risingLight>;
  private sparks?: ReturnType<typeof risingLight>;
  private orb?: THREE.Mesh;
  constructor(readonly system: StarSystem, readonly genome?: Genome, simple=false) {
    this.group.name = 'galactic-core'; this.group.add(this.gateway, this.center, this.root);
    const stone = new THREE.MeshStandardMaterial({ color: '#574d6e', roughness: .65, metalness: .4 });
    const glow = new THREE.MeshStandardMaterial({ color: '#e6cf82', emissive: '#b99245', emissiveIntensity: .45, roughness: .4, metalness: .6 });
    const mesh = (parent: THREE.Group, geo: THREE.BufferGeometry, x: number, y: number, z: number, material: THREE.Material = glow) => {
      const item = new THREE.Mesh(geo, material); item.position.set(x, y, z); parent.add(item); return item;
    };
    if (system.index === CORE_FRONTIER) {
      this.gateway.name = 'silent-wall'; this.gateway.position.set(-1.5, 5, 7);
      for (const x of [-2.5, 2.5]) mesh(this.gateway, new THREE.BoxGeometry(.7, 5, .7), x, 0, 0, stone);
      this.gate = crossingGate(false, simple);
      this.gate.horizon.scale.setScalar(2.8);
      this.gate.wheel.scale.setScalar(2.8);
      this.gateway.add(this.gate.horizon, this.gate.wheel);
    }
    if (system.index === CORE_CENTER) {
      const { x, z } = CORE_ENCOUNTER_POSITION;
      this.center.name = 'heart-encounter'; this.center.position.set(x, foreignGround(system.seed, x, z), z);
      this.sparks = risingLight(0xffdf94,3.54,6.6,simple ? 36 : 110);
      this.center.add(starLotus(simple),this.sparks,this.crystal);
      this.crystal.position.y = 3.9;
      this.orb = mesh(this.crystal, new THREE.IcosahedronGeometry(1.13, 1), 0, 0, 0);
      if (genome) {
        this.imprint = lineageImprint(genome);
        this.crystal.add(this.imprint);
      }
      const ring = mesh(this.center, new THREE.TorusGeometry(2.21, .044, 6, 48), 0, 3.13, 0);
      ring.rotation.x = Math.PI / 2;
    }
    if (system.index !== 0) {
      this.root.name = 'climate-root'; this.root.position.set(4, foreignGround(system.seed, 4, -6), -6);
      this.pollen = risingLight(0xc3ffaf,2.4,5.5,simple ? 32 : 82);
      this.root.add(lightTree(simple),this.pollen);
    }
  }
  sync(p: SpaceState, reducedMotion: boolean): void {
    const progress = coreProgress(p.core), onSurface = p.location?.scale === 'surface' && (!p.leg || p.leg.elapsed < p.leg.duration * .8);
    this.gateway.visible = this.system.index === CORE_FRONTIER && p.location?.scale === 'orbit' && !p.leg && !activeSpaceBattle(p);
    this.center.visible = this.system.index === CORE_CENTER && onSurface;
    this.root.visible = onSurface && !!coreRoot(p.core, this.system.planetId);
    const time=reducedMotion?0:p.elapsed;
    if (this.gate) {
      const field=this.gate.horizon.material.uniforms;
      field.through.value=progress.access || p.core?.legacyWorlds.length ? 1 : 0;
      field.time.value=time;
    }
    if (this.pollen) this.pollen.material.uniforms.time.value=time;
    if (this.sparks) this.sparks.material.uniforms.time.value=time;
    this.crystal.rotation.y=1.1 + Math.sin(.33*time)*.54;
    this.crystal.position.y=3.9+.085*Math.sin(1.45*time);
    if (this.imprint) this.imprint.visible=!!progress.encounter;
    if (this.orb) this.orb.visible=!this.imprint?.visible;
    this.group.userData.core = { planetId: this.system.planetId, encountered: !!progress.encounter, anchored: this.root.visible, frontier: this.gateway.visible };
  }
  dispose(): void { disposeObject(this.group); this.group.clear(); }
}
