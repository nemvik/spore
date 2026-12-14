import * as THREE from 'three';
import type { AtlasCell } from '../game/planet-geography';
import { fieldGround } from '../game/planet-travel';
import { groundHeight } from '../game/random';

export interface PavedLane {
  x:number; z:number; dx:number; dz:number; length:number; width:number;
}

// Stateless, local to the renderer. No calls to the simulation RNG or to Math.random.
function scatter(i:number) {
  let n=Math.imul(i^(i>>>16),0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
}

/** One tile of broken brush strokes. Mipmaps filter it down to a single base
 * colour in the distance; the field mesh owns the texture until disposal. */
export function loamMaterial(simple:boolean) {
  const mat = new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  if (simple) return mat;
  const n=256, pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x, u=(x+(y>>1))%n, v=((y+Math.floor(4*Math.sin(u*Math.PI/32)))+n)%n;
    const value=159 + scatter(i)*30 + scatter((v>>1)*64+(u>>2))*34 + scatter((u>>4)*32+(v>>3))*32;
    pixels[i*4]=pixels[i*4+1]=pixels[i*4+2]=value;
    pixels[i*4+3]=255;
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(6,6);
  map.minFilter=THREE.LinearMipmapLinearFilter; map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true; map.needsUpdate=true;
  mat.color.setScalar(1.24); mat.map=map;
  mat.addEventListener('dispose',()=>map.dispose());
  return mat;
}

/** A single static batch of low grasses. Occupied lots, the square, survey
 * markers and every paved lane are left clear. Nothing here is selectable. */
export function meadow(cell:AtlasCell,seed:number,center:{x:number;z:number},
  pads:{x:number;z:number;radius:number}[],lanes:PavedLane[],lush:boolean){
  return drifts(seed+cell.id,center,pads,lanes,lush,(x,z)=>fieldGround(seed,cell,x,z),false);
}

/** Draw the inherited lodge's clearing from either command era. All positions
 * are local to the oldest surviving hut, so it remains one disposable batch. */
export function lodgeClearing(seed:number,stage:number,center:{x:number;z:number},
  huts:{pos:{x:number;z:number}}[]) {
  const mesh=drifts(seed,center,huts.map(h=>({...h.pos,radius:h.pos===center?5.8:3.3})),
    [],true,(x,z)=>groundHeight(x,z,stage),true);
  mesh.position.set(-center.x,-groundHeight(center.x,center.z,stage),-center.z);
  mesh.name='lodge-clearing';
  return mesh;
}

function drifts(seed:number,center:{x:number;z:number},pads:{x:number;z:number;radius:number}[],
  lanes:PavedLane[],lush:boolean,ground:(x:number,z:number)=>number,clearing:boolean){
  const xyz:number[]=[], rgb:number[]=[];
  const base=new THREE.Color(lush?0x0a3642:0x493a42);
  const blade=new THREE.Color(lush?0x79c683:0xbda77f),sun=new THREE.Color(0xf6c776);
  const tip=new THREE.Color();
  // Generate extra drifts close to town, not thousands of independent meshes.
  const key=Math.imul(seed,31);
  const count=clearing?340:820;
  for(let i=0;i<count;i++){
    const index=key+37*i, near=clearing||i<430;
    const width=clearing?52:near?62:154;
    const x=(near?center.x:0)+(scatter(index)-.5)*width;
    const z=(near?center.z:0)+(scatter(index+1)-.5)*width;
    const bright=scatter(index+2);
    const h=clearing ? .22+bright*.3 : (lush ? .37 : .2)+bright*(lush ? .46 : .28);
    tip.copy(blade).lerp(sun,bright>.87 ? .82 : .13).multiplyScalar(.47+.46*bright);
    for(let j=0;j<4;j++){
      const left=x+scatter(index+4+2*j)*3.2-1.6, front=z+scatter(index+5+2*j)*2.1-1.05;
      if(Math.abs(left)>77.5||Math.abs(front)>77.5)continue;
      if(pads.some(p=>(left-p.x)**2+(front-p.z)**2 < (p.radius+.36)**2))continue;
      if(lanes.some(l=>{
        const x=left-l.x,z=front-l.z;
        return Math.abs(x*l.dz-z*l.dx)<l.width+.36 && x*l.dx+z*l.dz>=0 && x*l.dx+z*l.dz<=l.length;
      }))continue;
      const floor=ground(left,front)-.035;
      const angle=scatter(index+13+j)*Math.PI;
      for(let k=-1;k<=1;k++){
        const a=angle+k, vx=Math.cos(a),vz=Math.sin(a);
        const size=h*(k===0?1:.73);
        const dx=vx*size*.14,dz=vz*size*.14;
        xyz.push(left-dx,floor,front-dz,left+dx,floor,front+dz,
          left+dx*4+.08,floor+size,front+dz*4);
        rgb.push(base.r,base.g,base.b,base.r,base.g,base.b,tip.r,tip.g,tip.b);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  const result=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  result.name='civic-meadow'; result.raycast=()=>{};
  return result;
}
