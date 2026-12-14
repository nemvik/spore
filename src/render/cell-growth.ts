import * as THREE from 'three';
import { activeCell, cellCanHunt, cellScale, cellTier } from '../game/cell-growth';
import { CellOutflow } from './cell-outflow';
import { CellWake } from './cell-wake';
import { lineBlocked, type InteractionTarget } from '../game/interactions';
import type { GameState, Vec3 } from '../game/types';

const colors={mouth:0xf4db9b,spines:0xffac73,shell:0x9ddfff,hurt:0xeb6b68,toxin:0xc4a0fa,growth:0xbdf5aa};

/** An unopened, ribbed spore rather than a wireframe primitive. The three
 * silhouettes have distinct rib counts. Keep both original landmark draws. */
function discoverySite(index: number) {
  const node = new THREE.Group();
  const geometry = new THREE.SphereGeometry(1, 24, 10);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const pigment: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const relief = (1 - y * y) * (.5 + .5 * Math.cos(uv.getX(i) * 2 * Math.PI * (4 + index) + y * 1.5));
    const radius = .75 + .23 * relief;
    position.setXYZ(i, position.getX(i) * radius, y * 1.1, position.getZ(i) * radius);
    const light = .27 + .65 * relief + .17 * (1 + y);
    pigment.push(light, light, light);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(pigment, 3));
  geometry.computeVertexNormals();
  const shell = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .1 });
  const rim = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.47, 1.60, 40), rim);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -.75;
  node.add(new THREE.Mesh(geometry, shell), ring);
  return { node, shell, rim };
}

/** A bounded set of reusable meshes; read-only presentation never changes saves. */
export class CellPresentation {
  group=new THREE.Group();
  private readonly wake = new CellWake();
  private readonly outflow = new CellOutflow();
  private sites=[0, 1, 2].map(discoverySite);
  private cue=new THREE.Mesh(new THREE.RingGeometry(.955,1,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
  private threat=new THREE.Mesh(new THREE.RingGeometry(1.2,1.35,40),new THREE.MeshBasicMaterial({color:0xee8474,transparent:true,opacity:.8,side:THREE.DoubleSide}));
  constructor(){
    for (const site of this.sites) this.group.add(site.node);
    this.cue.rotation.x=this.threat.rotation.x=-Math.PI/2;
    this.group.add(this.cue,this.threat,this.wake.lights,this.outflow.lens);
  }
  update(s:GameState,reducedMotion:boolean,target:InteractionTarget|null=null,guidedTarget?:Vec3|null){
    const cell=activeCell(s);this.group.visible=!!cell;if(!cell)return;
    const tier = cellTier(s);
    for (let i = 0; i < this.sites.length; i++) {
      const { node, shell, rim } = this.sites[i];
      const site = cell.sites[i];
      node.visible = !site.collected && (guidedTarget === undefined || tier > i);
      if (!node.visible) continue;
      const ready = tier > i;
      node.position.set(site.pos.x, site.pos.y + 1, site.pos.z);
      node.rotation.y = reducedMotion ? 0 : s.world.time * .35;
      node.scale.setScalar(ready ? 1 : .7);
      rim.color.setHex(ready ? 0xffdf83 : 0x7d99b4);
      shell.color.setHex(ready ? 0xf1ad48 : 0x6896c0);
      shell.emissive.setHex(ready ? 0xe68532 : 0x224e71);
      shell.emissiveIntensity = ready ? .5 : .22;
    }
    const age=cell.contact?(s.tick-cell.contact.tick)/60:Infinity;this.cue.visible=age<1.2;
    if(cell.contact&&this.cue.visible){const c=cell.contact;this.cue.position.set(c.pos.x,c.pos.y-.4,c.pos.z);this.cue.material.color.setHex(colors[c.kind]);this.cue.material.opacity=.85*(1-age/1.2);this.cue.scale.setScalar((c.kind==='growth'?3:1.6)*cellScale(s)*(reducedMotion?1:1+age));}
    let nearest: (typeof s.world.creatures)[number] | undefined;
    let closest = 20;
    for (const creature of s.world.creatures) {
      if (creature.species !== 'needle' || creature.health <= 0 || lineBlocked(s, s.player.pos, creature.pos)) continue;
      const distance = Math.hypot(creature.pos.x - s.player.pos.x, creature.pos.z - s.player.pos.z);
      if (distance < closest) {
        closest = distance;
        nearest = creature;
      }
    }
    this.wake.update(s,reducedMotion,target,nearest,guidedTarget);
    this.outflow.update(s,reducedMotion);
    this.threat.visible=!!nearest;if(nearest){this.threat.position.set(nearest.pos.x,nearest.pos.y-.5,nearest.pos.z);this.threat.material.color.setHex(cellCanHunt(s,nearest)?0xbdf5aa:0xee8474);}
  }
}
