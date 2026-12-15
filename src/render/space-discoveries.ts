import * as THREE from 'three';
import type { StarSystem } from '../game/galaxy';
import type { SpaceState } from '../game/space-types';
import type { RelicId } from '../game/space-discoveries-types';
import { RELIC_IDS, RELICS, relicDiscovery, SOCIETY_POSITION, societyProgress, WORMHOLE_INDICES } from '../game/space-discoveries-content';
import { foreignGround } from '../game/space-life';
import { disposeObject } from './organism';
import { archiveBase, starVillage } from './star-garden';
import { crossingGate, risingLight } from './star-light';

/** Original persistent models. Progress only toggles prebuilt geometry. */
export class SpaceDiscoveriesView {
  readonly group = new THREE.Group();
  private surface = new THREE.Group(); private portal = new THREE.Group();
  private signal = new THREE.Group(); private workshop = new THREE.Group(); private service = new THREE.Group();
  private relic: RelicId | undefined;
  private gate?: ReturnType<typeof crossingGate>;
  private sparks?: ReturnType<typeof risingLight>;
  constructor(readonly system: StarSystem, readonly societyPlanetId: string, simple=false) {
    this.relic = RELIC_IDS.find(id => RELICS[id].index === system.index);
    this.group.name = 'space-discoveries'; this.group.add(this.surface, this.portal);
    if (this.relic) {
      const spec = RELICS[this.relic], relic = new THREE.Group(); relic.name = `relic-${this.relic}`;
      relic.position.set(spec.x, foreignGround(system.seed, spec.x, spec.z), spec.z); this.surface.add(relic);
      const crystal = new THREE.MeshStandardMaterial({ color: spec.color, emissive: spec.color, emissiveIntensity: .3, roughness: .3, metalness: .3 });
      relic.add(archiveBase(this.relic==='passage',simple));
      if(this.relic==='memory'){
        const memory=new THREE.Mesh(new THREE.OctahedronGeometry(1.13),crystal);
        memory.position.y=2.35;relic.add(memory);
      }
      this.sparks=risingLight(this.relic==='passage'?0x92fff8:0xffe6a3,2.4,5.7,simple?30:72);
      relic.add(this.sparks);
      this.signal.position.set(0,4.7,0);relic.add(this.signal);
      this.signal.add(new THREE.Mesh(new THREE.TorusGeometry(.61,.07,6,36),crystal));
    }
    if (system.planetId === societyPlanetId) {
      const town = new THREE.Group(); town.name = 'young-society'; town.position.set(SOCIETY_POSITION.x, foreignGround(system.seed, SOCIETY_POSITION.x, SOCIETY_POSITION.z), SOCIETY_POSITION.z); this.surface.add(town);
      const {village,workshop,service}=starVillage(simple);
      town.add(village,this.workshop,this.service);
      this.workshop.add(workshop);this.service.add(service);
    }
    if (WORMHOLE_INDICES.some(index => index === system.index)) {
      // Keep the ring inside the clear canvas between both compact HUD panels.
      this.portal.name = 'wormhole'; this.portal.position.set(-5, 5, 7);
      this.gate=crossingGate(true,simple);
      this.portal.scale.setScalar(4.1);
      this.portal.add(this.gate.wheel,this.gate.horizon);
    }
  }
  sync(p: SpaceState, reducedMotion: boolean) {
    const d = p.discoveries!, progress = societyProgress(d), l = p.location;
    this.surface.visible = l?.scale === 'surface' && (!p.leg || p.leg.elapsed < p.leg.duration * .8);
    this.portal.visible = l?.scale === 'system' && !!relicDiscovery(d, 'passage') && WORMHOLE_INDICES.some(index => index === this.system.index);
    this.signal.rotation.y = reducedMotion ? 0 : p.elapsed * .3;
    this.portal.rotation.z = reducedMotion ? 0 : p.elapsed * .1;
    this.workshop.visible = !!progress.shared; this.service.visible = !!progress.supported;
    if(this.gate)this.gate.horizon.material.uniforms.time.value=reducedMotion?0:p.elapsed;
    if(this.sparks){
      this.sparks.visible=!!this.relic && !!relicDiscovery(d,this.relic);
      this.sparks.material.uniforms.time.value=reducedMotion?0:p.elapsed;
      this.signal.visible=!this.sparks.visible;
    }
    this.group.userData.discovery = { planetId: this.system.planetId, relic: this.relic ?? null, studied: this.relic ? !!relicDiscovery(d, this.relic) : false,
      society: this.system.planetId === d.society.planetId, shared: !!progress.shared, supported: !!progress.supported, wormhole: this.portal.visible };
  }
  dispose() { disposeObject(this.group); this.group.clear(); }
}
