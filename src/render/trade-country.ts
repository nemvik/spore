import * as THREE from 'three';
import { ATLAS_COLUMNS, ATLAS_ROWS, type PlanetAtlas } from '../game/planet-geography';
import { Craft } from './civic-craft';
import { loamMaterial } from './civic-meadow';

const tints = {
  ocean:0x155571, shelf:0x2a9597, rainforest:0x257254, grassland:0x81994b,
  desert:0xc4915a, tundra:0x95afb3, mountain:0x5c6e7c,
};
export const ROUTE_CELL_SIZE=12;
const smooth=THREE.MathUtils.smoothstep;

/** Globe cells are five degrees wide. Unwrap the saved route once, including
 * steps over the antimeridian, then build the relief around that same path. */
export function tradeCountry(atlas:PlanetAtlas, origin:number, points:THREE.Vector3[], air:boolean, simple:boolean){
  const scene=new THREE.Group(), country=new Craft(simple), cellSize=ROUTE_CELL_SIZE;
  const x0=origin%ATLAS_COLUMNS, z0=Math.floor(origin/ATLAS_COLUMNS);
  const cell=(x:number,z:number)=>{
    const col=(x0+x%ATLAS_COLUMNS+ATLAS_COLUMNS)%ATLAS_COLUMNS;
    return atlas.cells[col+ATLAS_COLUMNS*THREE.MathUtils.clamp(z0+z,0,ATLAS_ROWS-1)];
  };
  const extent=new THREE.Box3().setFromPoints(points).expandByScalar(72);
  const span=extent.getSize(new THREE.Vector3());
  const steps=Math.min(simple?1:1.75,Math.sqrt((simple?14000:74000)/(span.x*span.z)));
  const geo=new THREE.PlaneGeometry(span.x,span.z,Math.ceil(span.x*steps),Math.ceil(span.z*steps)).rotateX(-Math.PI/2);
  geo.translate(extent.min.x+span.x/2,0,extent.min.z+span.z/2);
  const pos=geo.getAttribute('position');
  const rgb=new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
  const paint=new THREE.Color(), other=new THREE.Color(), track=new THREE.Color(0x875c40);
  // Only the two edges meeting this cell can reach its high-detail road bed.
  const path=new Map(points.map((p,i)=>[Math.round(p.x/cellSize)+4096*Math.round(p.z/cellSize),i]));
  function distance(x:number,z:number){
    const i=path.get(Math.round(x/cellSize)+4096*Math.round(z/cellSize));
    if(i===undefined)return 9;
    const a=points[i];
    let d=Math.hypot(x-a.x,z-a.z);
    for(const b of [points[i-1],points[i+1]])if(b){
      const u=(b.x-a.x)/cellSize,v=(b.z-a.z)/cellSize;
      const t=THREE.MathUtils.clamp((x-a.x)*u+(z-a.z)*v,0,cellSize);
      d=Math.min(d,Math.hypot(x-a.x-t*u,z-a.z-t*v));
    }
    return d;
  }
  function soil(x:number,z:number){
    const d=distance(x,z);
    const u=x/cellSize+.06*Math.sin(z*.7),v=z/cellSize+.054*Math.sin(x*.45);
    const col=Math.floor(u),row=Math.floor(v), fx=smooth(u-col,.11,.89), fz=smooth(v-row,.11,.89);
    const a=cell(col,row),b=cell(col+1,row),c=cell(col,row+1),e=cell(col+1,row+1);
    paint.setHex(tints[a.biome]).lerp(other.setHex(tints[b.biome]),fx);
    const topR=paint.r,topG=paint.g,topB=paint.b;
    paint.setHex(tints[c.biome]).lerp(other.setHex(tints[e.biome]),fx);
    paint.lerp(other.setRGB(topR,topG,topB),1-fz);
    const wave=Math.cos(x*.23+Math.sin(z*.5))*.58+Math.sin(z*.26-x*.19)*.36;
    const hill=Math.cos(x*.47+z*.15)*.27+Math.sin(z*1.6+x*.43)*.078;
    const level=(a.elevationMeters*(1-fx)+b.elevationMeters*fx)*(1-fz)+(c.elevationMeters*(1-fx)+e.elevationMeters*fx)*fz;
    const relief=level<0?-.3+hill*.09:Math.min(3.1,level/600+wave+hill);
    paint.multiplyScalar(.77+.21*wave+.15*hill+.08*Math.sin(z*3.1+x*2));
    if(!air) {
      paint.lerp(track,1-smooth(d,1.9,2.85));
      paint.multiplyScalar(.8+.34*smooth(Math.abs(d-.97),.02,.37)+.07*Math.sin(x*5+z*4.8));
    }
    return -.08+relief*smooth(d,2.9,7.2);
  }
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    pos.setY(i,soil(x,z));
    rgb.setXYZ(i,paint.r,paint.g,paint.b);
  }
  geo.setAttribute('color',rgb);geo.computeVertexNormals();
  const mat=loamMaterial(simple);
  mat.map?.repeat.set(span.x/10,span.z/10);
  const ground=new THREE.Mesh(geo,mat);ground.name='atlas-relief';scene.add(ground);
  // A local low-discrepancy scatter keeps trees off the road and off the water.
  for(let j=0;j<(simple?120:320);j++){
    const node=points[Math.floor((j*.619%1)*points.length)];
    const angle=j*2.399963, r=4+(j*.4217%1)**1.6*34;
    const x=node.x+Math.sin(angle)*r,z=node.z+Math.cos(angle)*r;
    const at=cell(Math.round(x/cellSize),Math.round(z/cellSize));
    if(distance(x,z)<4.4||at.surface==='water')continue;
    const y=soil(x,z),h=.73+(j*.3121%1)*2.1;
    // Flattened skirts darken the ground at each cluster of roots.
    country.turn([[h*.29,y-.04,0x35402f],[h*.19,y+.08,0x2d4435],[.09,y+.19,0x1e302e]],6,{x,z});
    const leaf=at.biome==='desert'?0xc36a31:j%4?0x278468:0x99ac49;
    country.turn([[.14,y-.24,0x211e2c],[.11,y+h*.54,0x64493c],[h*.29,y+h*.51,0x123641],
      [h*.31,y+h*.74,leaf],[h*.17,y+h*.88,leaf],[0,y+h*1.15,0xffd294]],6,{x,z,angle:j,lean:.06*Math.sin(j)});
    if(!simple&&j%3===0)country.turn([[h*.27,y+h*.79,0x1a3b3e],[h*.19,y+h*.98,leaf],
      [0,y+h*1.31,0xc0e388]],6,{x,z,angle:j,lean:.12});
  }
  for(const end of [0,points.length-1]){
    const p=points[end],near=points[end?end-1:1], tint=end?0x5bdabd:0xfd9455;
    for(const sign of [-1,1]){
      const x=p.x+(p.z-near.z)*sign*.28,z=p.z+(near.x-p.x)*sign*.28;
      country.turn([[.87,-.71,0x1c2f42],[.72,.24,0x395566],[.51,.34,0xe49947],[.42,1.84,0x285765],
        [.6,1.93,0xe49947],[.44,2.04,0xffba57],[.44,2.63,0xffba57],[.74,2.69,tint],
        [.36,2.98,tint],[0,3.54,0xe49947]],8,{x,z});
    }
  }
  scene.add(country.finish('trade-passes'));
  scene.traverse(o=>{o.raycast=()=>{};});
  return scene;
}

export function cargoShadow(air:boolean){
  const geo=new THREE.RingGeometry(0,1,24,5).rotateX(-Math.PI/2);
  const pos=geo.getAttribute('position');
  const rgba=new THREE.BufferAttribute(new Float32Array(pos.count*4),4);
  for(let i=0;i<pos.count;i++){
    const r=Math.hypot(pos.getX(i),pos.getZ(i));
    rgba.setXYZW(i,.008,.017,.03,(air?.44:.86)*(1-smooth(r,.18,1)));
  }
  geo.setAttribute('color',rgba);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  mesh.scale.set(air?3:2.33,1,2.8);
  mesh.name='carrier-shadow';return mesh;
}
