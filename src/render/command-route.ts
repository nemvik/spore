import * as THREE from 'three';
import type { GameState, Vec3 } from '../game/types';
import type { UnitOrder, UnitTarget } from '../game/unit-order';
import { MAX_UNIT_ORDERS } from '../game/unit-order';
import { groundHeight } from '../game/random';

const palette = {
  move: new THREE.Color(0x87ffef), build: new THREE.Color(0xffcc61),
  attack: new THREE.Color(0xff775d), gather: new THREE.Color(0xd0ff85),
  socialize: new THREE.Color(0xe4b8ff),
};
const keyline = new THREE.Color(0x082432);
type Actor = { pos: Vec3; orders: UnitOrder[]; heading: number };
function destination(s: GameState, t: UnitTarget): Vec3 | undefined {
  const tribe = s.tribe?.version === 2 ? s.tribe : null;
  const fleet = s.machines?.version === 2 ? s.machines : null;
  switch (t.kind) {
    case 'point': return t.pos;
    case 'food': return s.world.resources.find(p => p.id === t.id && p.amount >= 1)?.pos;
    case 'creature': return s.world.creatures.find(p => p.id === t.id && p.health > 0)?.pos;
    case 'hut': return tribe?.huts.find(p => p.id === t.id && p.progress < 1)?.pos;
    case 'neighbour': return tribe?.neighbours.find(p => p.id === t.id && !p.resolved)?.pos;
    case 'neighbour-unit':
      for (const n of tribe?.neighbours ?? []) {
        const unit = !n.resolved && n.society?.members.find(p => p.id === t.id && p.health > 0);
        if (unit) return unit.pos;
      }
      return;
    case 'region': return fleet?.regions.find(p => p.id === t.id && p.owner === 'neutral')?.pos;
    case 'spring': return fleet?.springs.find(p => p.id === t.id && p.owner === 'neutral')?.pos;
  }
}

/** Intent, not computed pathfinding: diamonds mark exact issued destinations;
 * bearing ticks at the unit point to the next target, not through obstacles.
 * One lazy buffer/draw per selected actor with orders. No idle scene cost. */
export class CommandRoute {
  private drawn?: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly anchors = new Float64Array(2 * MAX_UNIT_ORDERS);
  private readonly prior: (UnitOrder | undefined)[] = [];
  private priorLength = -1;
  private x = NaN;
  private z = NaN;

  update(parent: THREE.Group, actor: Actor, state: GameState, selected: boolean, radius: number) {
    const orders = actor.orders;
    if (!selected || !orders.length) {
      if (this.drawn) this.drawn.visible = false;
      this.priorLength = -1;
      return;
    }
    const m = this.drawn ??= this.create(parent);
    // Geometry is world-aligned. Cancel its parent's exact transform, including
    // altitude on a hovering machine. Selection rings remain unit-relative.
    const {x,y,z} = actor.pos, cos = Math.cos(actor.heading), sin = Math.sin(actor.heading);
    m.position.set(-x*cos + z*sin,-y,-x*sin - z*cos);
    m.rotation.y = -actor.heading;
    let dirty = this.x !== x || this.z !== z || this.priorLength !== orders.length;
    this.x = x; this.z = z; this.priorLength = orders.length;
    for (let i=0;i<orders.length;i++) {
      const o=orders[i], target=destination(state,o.target);
      const tx=target?.x ?? Infinity, tz=target?.z ?? Infinity;
      if (this.anchors[i*2]!==tx || this.anchors[i*2+1]!==tz || this.prior[i]!==o) dirty = true;
      this.anchors[i*2]=tx; this.anchors[i*2+1]=tz; this.prior[i]=o;
    }
    if (!dirty) return;
    const pos = m.geometry.getAttribute('position'), rgb = m.geometry.getAttribute('color');
    let index = 0;
    function put(x:number,z:number,color:THREE.Color,level:number) {
      pos.setXYZ(index,x,groundHeight(x,z,2)+.118,z);
      rgb.setXYZ(index++,color.r*level,color.g*level,color.b*level);
    }
    function diamond(cx:number,cz:number,r:number,color:THREE.Color,brightness:number) {
      for (let side=0;side<4;side++) {
        const a=side*Math.PI/2, b=a+Math.PI/2;
        const ax=Math.sin(a), az=Math.cos(a), bx=Math.sin(b), bz=Math.cos(b);
        put(cx+ax*r,cz+az*r,keyline,1);
        put(cx+bx*r,cz+bz*r,keyline,1);
        put(cx+ax*r*.57,cz+az*r*.57,color,brightness);
        put(cx+bx*r,cz+bz*r,keyline,1);
        put(cx+bx*r*.57,cz+bz*r*.57,color,brightness);
        put(cx+ax*r*.57,cz+az*r*.57,color,brightness);
      }
    }
    for (let i=0;i<orders.length;i++) {
      const tx=this.anchors[i*2], tz=this.anchors[i*2+1];
      if (!Number.isFinite(tx)) continue;
      const order=orders[i], color=palette[order.kind];
      if (order.target.kind==='point') diamond(tx,tz,i===0 ? .92 : .66,color,i===0 ? 1.5 : .94);
      if (i!==0) continue;
      const d=Math.hypot(tx-x,tz-z);
      if (d<radius+1.6) continue;
      const dx=(tx-x)/d,dz=(tz-z)/d;
      for(let j=0;j<3;j++){
        const along=radius+.9+j*.63;
        if(along>d-.8) break;
        const cx=x+dx*along,cz=z+dz*along;
        put(cx+dz*.41,cz-dx*.41,keyline,1);
        put(cx+dx*.53,cz+dz*.53,color,1.65);
        put(cx-dz*.41,cz+dx*.41,keyline,1);
      }
    }
    m.visible = index > 0;
    m.geometry.setDrawRange(0,index);
    pos.needsUpdate = true; rgb.needsUpdate = true;
  }
  private create(parent:THREE.Group) {
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position','color']) {
      const data = new THREE.BufferAttribute(new Float32Array(3*(MAX_UNIT_ORDERS*24+9)),3);
      geometry.setAttribute(name,data.setUsage(THREE.DynamicDrawUsage));
    }
    const mesh = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
      // Intent markers stay legible even when a roof sits between the camera and a waypoint.
      vertexColors:true,transparent:true,opacity:.92,depthWrite:false,depthTest:false,side:THREE.DoubleSide,
      toneMapped:false,forceSinglePass:true,
    }));
    mesh.renderOrder=3; mesh.name='command-bearing'; mesh.raycast=()=>{}; mesh.frustumCulled=false;
    parent.add(mesh);
    return mesh;
  }
}
