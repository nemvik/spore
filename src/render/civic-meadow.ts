import * as THREE from 'three';
import type { AtlasCell } from '../game/planet-geography';
import { fieldGround } from '../game/planet-travel';
import { groundHeight } from '../game/random';
import { Craft } from './civic-craft';

export interface PavedLane {
  x:number; z:number; dx:number; dz:number; length:number; width:number;
}

// Stateless, local to the renderer. No calls to the simulation RNG or to Math.random.
function scatter(i:number) {
  let n=Math.imul(i^(i>>>16),0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
}

/** A non-playable apron, tangent to the physical field at its boundary. */
export function fieldSurface(seed:number,cell:AtlasCell,x:number,z:number){
  const outside=Math.min(20,Math.max(0,Math.abs(x)-78,Math.abs(z)-78));
  const relief=.38+.14*Math.sin(.19*x+.12*z)+.13*Math.cos(.18*z-.06*x);
  return fieldGround(seed,cell,x,z)+outside*outside*.036*relief;
}

/** Tree stands, isolated crags and low scrub beyond the last accessible lots. */
export function fieldFringe(cell:AtlasCell,seed:number,simple:boolean) {
  const craft=new Craft(simple);
  const forest=cell.biome==='rainforest',prairie=cell.biome==='grassland';
  const sand=cell.biome==='desert',snow=cell.biome==='tundra';
  const count=simple?58:138;
  for(let side=0;side<4;side++)for(let i=0;i<count;i++){
    const id=seed+cell.id*431+side*167+i;
    const b=-86+172*(i+scatter(id+941))/count;
    const crest=.5+.33*Math.sin(b*.23+side*9+cell.id)+.17*Math.sin(b*.42);
    const a=79.6+scatter(id+499)*9.1+3.1*(1-crest);
    const x=side%2?b:side===0?a:-a,z=side%2?side===1?a:-a:b;
    const y=fieldSurface(seed,cell,x,z);
    const k=scatter(id+723),r=.52+1.35*scatter(id+1638);
    const tree=forest&&crest>.27&&k>.12||prairie&&crest>.58&&k>.53;
    const at={x,z,angle:b*4,width:.63+.46*k,lean:.18*Math.sin(b)};
    if(tree){
      const h=(forest?1.15:.66)+2.4*k+4*crest;
      const green=k>.52?0x2d846d:0x356d65;
      craft.turn([[r*.26,y-1.6,0x102f34],[r*.19,y+h*.22,0x214035],
        [r*1.15,y+h*.21,0x103e49],[r*.62,y+h*.55,green],
        [r*.96,y+h*.46,0x124846],[r*.48,y+h*.75,green],
        [r*.6,y+h*.69,0x457850],[0,y+h,k<.4?0x9aaa66:0x78b274]],6,at);
    }else if(forest||prairie){
      const h=.55+crest*k*2.9;
      craft.turn([[r,y-1,0x193b38],[r*.94,y+h*.38,0x245654],[r*.59,y+h,0x458268],
        [0,y+h*1.09,k>.79?0xa9a055:0x72a06b]],5,at);
    }else{
      const h=(snow?2.3:sand?1.8:3.3)*(.34+k)+crest*1.6;
      craft.turn([[r*1.42,y-1.5,sand?0x693c32:0x173b4b],[r*1.3,y+h*.43,sand?0xb7714d:0x466165],
        [r*.72,y+h*.89,snow?0xa9d2dc:sand?0xd4a868:0x6e857f],[0,y+h,snow?0xe6f8fa:sand?0xe4c488:0x799181]],5,at);
    }
  }
  return craft.finish('field-fringe');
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
  const gold=new THREE.Color(lush?0xfc9b5b:0xec7449),cool=new THREE.Color(lush?0x29b292:0xbd756f);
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
    const wave=.5+.5*Math.cos(.16*z-.28*x+Math.sin(z*.39)*1.6);
    const h=clearing ? .22+bright*.3 : (lush ? .74 : .52)*(.71+bright*.59+wave*.88);
    if(clearing)tip.copy(blade).lerp(sun,bright>.87 ? .82 : .13).multiplyScalar(.47+.46*bright);
    else tip.copy(cool).lerp(blade,1-wave).lerp(bright>.93?gold:sun,bright>.83?.96:.17)
      .multiplyScalar(.62+.52*bright);
    for(let j=0;j<4;j++){
      const left=x+scatter(index+4+2*j)*3.2-1.6, front=z+scatter(index+5+2*j)*2.1-1.05;
      if(Math.abs(left)>77.5||Math.abs(front)>77.5)continue;
      if(pads.some(p=>(left-p.x)**2+(front-p.z)**2 < (p.radius+.36)**2))continue;
      if(lanes.some(l=>{
        const x=left-l.x,z=front-l.z;
        return Math.abs(x*l.dz-z*l.dx)<l.width+.36 && x*l.dx+z*l.dz>=0 && x*l.dx+z*l.dz<=l.length;
      }))continue;
      const floor=ground(left,front)-.035;
      const angle=clearing?scatter(index+13+j)*Math.PI:wave*.47+scatter(index+13+j)*1.3;
      for(let k=-1;k<=1;k++){
        const a=angle+k, vx=Math.cos(a),vz=Math.sin(a);
        const size=h*(k===0?1:.73);
        const r=size*(clearing?.14:.24), dx=vx*r,dz=vz*r;
        const lean=clearing?4:2.4;
        xyz.push(left-dx,floor,front-dz,left+dx,floor,front+dz,
          left+dx*lean+.08,floor+size,front+dz*lean);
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
