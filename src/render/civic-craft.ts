import * as THREE from 'three';
import type { CityBuildingKind } from '../game/city-economy';

// Each handcrafted silhouette is one vertex-coloured batch. Circumferential
// flutes and stripes belong to the geometry, not to screen-space decoration.
const basalt=0x203446, iron=0x3c5965, brass=0xe49947, rim=0xffdb94, jade=0x16877d;
const ivory=0xe9c08f, glass=0x0b485b, night=0x122336, light=0xffba57;
type Course = [radius:number,height:number,color:number,flare?:number];
type Anchor = {x?:number,z?:number,angle?:number,width?:number,lean?:number,flutes?:number};

export class Craft {
  private coords:number[]=[];
  private colors:number[]=[];
  private triangles:number[]=[];
  constructor(private simple:boolean) {}
  turn(rows:Course[], sides:number, at: Anchor = {}) {
    const {x=0,z=0,angle=0,width=1,lean=0,flutes=0}=at;
    const c=Math.cos(angle),s=Math.sin(angle);
    const count=this.simple && sides>=12 ? Math.ceil(sides*.5) : sides;
    for(const [j,[radius,y,tint,flare=0]] of rows.entries()){
      const color=new THREE.Color(tint);
      const start=this.coords.length/3;
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count;
        const flute=flutes ? Math.sin(a*flutes) : 0;
        const dx=Math.sin(a)*radius*width*(1+(flute-Math.sign(flutes))*.034);
        const dz=Math.cos(a)*radius*(1+(flute-Math.sign(flutes))*.034)+lean*(y-rows[0][1]);
        this.coords.push(x+c*dx+s*dz,y+flare*flute,z+c*dz-s*dx);
        const k=(tint===light ? 2.45 : tint===rim ? 1.21 : 1) * (1+.16*flute-.08*(i%2));
        this.colors.push(color.r*k,color.g*k,color.b*k);
        if(!j)continue;
        const p=start+i, q=start+(i+1)%count;
        this.triangles.push(p-count,q-count,p,q-count,q,p);
      }
    }
  }
  finish(name:string) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.coords,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    geometry.setIndex(this.triangles);
    const material=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.72,metalness:.08});
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=true; mesh.receiveShadow=true; mesh.name=name;
    return mesh;
  }
}

/** Small processional lanterns and flowering urns at the street
 * margins. A single batch with no collision or selection surface. */
export function streetFurniture(beds:readonly {x:number;y:number;z:number;lamp:boolean}[]){
  const f=new Craft(false);
  for(const [i,{x,y,z,lamp}] of beds.entries()){
    if(lamp){
      f.turn([[.22,y-.3,basalt],[.18,y+.17,iron],[.09,y+.29,brass],[.068,y+1.48,iron],
        [.26,y+1.55,brass],[.28,y+1.78,light],[.23,y+2,light],[.31,y+2.03,brass],[0,y+2.38,jade]],6,{x,z});
    }else{
      f.turn([[.4,y-.25,basalt],[.47,y+.36,iron],[.49,y+.44,brass],[0,y+.47,night]],8,{x,z});
      for(let j=0;j<4;j++){
        const a=i*2.7+j*1.57,h=.78+.44*Math.sin(j+2*i);
        f.turn([[.15,y+.45,0x114538],[.26,y+.59,0x359673],[0,y+.6+h,0xbce683]],6,
          {x:x+.17*Math.sin(a),z:z+.17*Math.cos(a),angle:a,lean:.51,width:.63});
      }
      f.turn([[.07,y+.6,0x164431],[.07,y+1.19,0x79c77f],[.37,y+1.36,0xee6552,.076],
        [.28,y+1.56,0xffad59,.065],[0,y+1.62,light]],12,{x,z,flutes:4});
    }
  }
  const mesh=f.finish('street-lanterns');
  mesh.raycast=()=>{};return mesh;
}

/** A quay with a clear slip facing the neighbouring route cell. Amber marks
 * the departure and jade the destination, even when the vessel returns. */
export function harbour(point:THREE.Vector3,next:THREE.Vector3,home:boolean){
  const f=new Craft(false);
  const flag=home?0xff8953:0x66e0bd;
  // A pair of narrow pontoons leaves water under the hull when moored.
  f.turn([[1.46,-.58,night],[1.38,.0,iron],[1.32,.08,brass],[1.27,.09,basalt],
    [.86,.09,iron],[.83,.1,flag],[.77,.1,iron],[0,.12,basalt]],32,{z:-3.67,width:1.75,flutes:12});
  for(const x of [-2.08,2.08]){
    f.turn([[2.9,-.39,night],[2.91,.03,iron],[2.89,.12,brass],[2.77,.14,basalt],
      [2.41,.15,iron],[0,.15,basalt]],16,{x,z:-.46,width:.19});
    for(const z of [-2.93,-1.47,1.46,2.4]){
      f.turn([[.17,-.37,night],[.15,.42,iron],[.16,.47,brass],[0,.48,ivory]],7,{x,z});
    }
    const a={x,z:-2.06};
    f.turn([[.5,-.05,basalt],[.44,.32,iron],[.3,.46,brass],[.24,1.76,ivory],
      [.36,1.87,brass],[.32,1.94,night],[.27,2.32,light],[.4,2.37,flag],[.09,2.76,flag],[0,2.99,brass]],9,a);
  }
  // Mooring awning and a beacon on the landward edge.
  f.turn([[.82,-.24,basalt],[.74,.33,iron],[.58,.44,ivory],[.53,1.18,glass],
    [.76,1.23,rim],[.93,1.32,flag,.08],[.63,1.52,flag],[0,1.91,night]],16,{z:-3.67,width:1.26,flutes:4});
  const group=f.finish('coastal-port');group.position.copy(point);
  group.rotation.y=Math.atan2(next.x-point.x,next.z-point.z);
  group.raycast=()=>{};return group;
}

/** Full footprint plinth, split ledges, recessed warm seams. */
function plinth(f: Craft, radius:number) {
  f.turn([[radius*.93,-.62,night],[radius,.04,basalt],[radius,.21,iron],[radius*.90,.29,basalt],
    [radius*.93,.34,brass],[radius*.93,.42,ivory],[radius*.87,.51,iron],[0,.51,basalt]],16);
}
export function civicArchetype(kind: CityBuildingKind | 'hall',radius:number, simple=false) {
  const f=new Craft(simple);
  plinth(f,radius);
  if(kind==='hall'){
    // A tall observatory with a stepped shell behind the original owner's crest.
    f.turn([[2.24,.5,iron],[2,1.3,ivory],[2.12,1.42,brass],[2.12,1.7,rim],
      [2,1.86,night],[2.02,4.18,basalt],[2.46,4.24,brass],[2.49,4.42,rim],
      [2.26,4.6,jade],[1.68,5.1,glass],[1.6,5.16,light],[1.64,5.34,light],
      [2.32,5.64,night],[2.36,5.76,rim],[2.26,5.91,jade],[1.44,6.36,glass],
      [1.32,6.46,brass],[1.29,6.58,light],[1.57,6.66,night],[1.56,6.78,brass],
      [.7,7.36,jade],[.55,7.84,glass],[.45,7.94,rim],[.17,8.52,brass],[0,8.54,brass]],24,{flutes:6});
    for(let i=0;i<12;i++){
      const angle=Math.PI*i/6;
      f.turn([[.35,.49,iron],[.23,1.45,brass],[.18,3.54,ivory],[.24,4.23,brass]],6,
        { angle,x:2.1*Math.sin(angle),z:2.1*Math.cos(angle),width:.73 });
    }
  } else if(kind==='house') {
    f.turn([[1.72,.45,basalt],[1.62,1,ivory],[1.59,1.71,ivory],[1.6,1.79,glass],
      [1.57,2.1,light],[1.56,2.26,light],[1.74,2.38,night],
      [1.96,2.49,brass],[1.97,2.62,rim],[1.65,2.92,jade],[1.34,3.24,glass],
      [1.51,3.34,rim],[1.36,3.53,jade],[.73,3.82,glass],[.42,4,brass],[.15,4.3,rim],[0,4.39,brass]],20,{flutes:5});
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      f.turn([[.26,.51,iron],[.12,2.4,basalt]],5,{x:Math.sin(a)*1.66,z:Math.cos(a)*1.66});
    }
  } else if(kind==='workshop'){
    f.turn([[2.14,.49,night],[2.16,.85,brass],[1.97,1.12,brass],[1.98,1.48,glass],
      [1.92,1.59,light],[1.91,1.77,light],[2,1.91,night],[2.18,2.16,iron],
      [2.22,2.4,brass],[1.88,2.74,iron],[1.47,2.98,glass],[0,2.98,basalt]],10);
    for(const side of [-1,1]){
      const h=side===1 ? 4.12 : 3.64;
      f.turn([[.58,2.82,basalt],[.4,h-.55,iron],[.49,h-.47,brass],[.42,h-.36,light],
        [.42,h-.15,light],[.5,h-.1,night],[.48,h,rim],[.29,h,night],[0,h-.19,basalt]],8,{x:side*.8,z:-.46});
    }
    f.turn([[.71,.5,iron],[.65,1.4,night],[.52,1.91,brass],[.23,2.11,rim],[0,2.14,rim]],8,{z:1.69,width:1.19});
  } else if(kind==='tower'){
    f.turn([[2.14,.49,iron],[1.24,2.04,basalt],[1.26,2.34,rim],[1.15,3.98,glass],
      [2.09,4.51,iron],[2.24,4.69,brass],[1.75,4.85,light],[1.78,5,light],
      [2.16,5.14,iron],[2.16,5.26,jade],[.82,5.52,basalt],[.91,6.13,light],[0,6.85,rim]],12);
    for(let i=0;i<4;i++){
      const a=Math.PI*i/2;
      f.turn([[.29,4.67,iron],[.19,5.89,basalt],[0,6.65,brass]],5,{angle:a,x:Math.sin(a)*1.74,z:Math.cos(a)*1.74,lean:.19});
    }
  } else {
    const park=kind==='park';
    f.turn([[2.16,.49,glass],[2.1,.7,jade],[2.2,.82,rim],[1.77,.91,glass],[0,.91,jade]],16);
    if(park){
      f.turn([[.62,.83,iron],[.25,1.46,brass],[.29,2.38,basalt],[.7,2.71,light],[0,3.8,rim]],8);
      // A branching magnolia, not a second dome or a generic colour swatch.
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7;
        f.turn([[.09,1.22,iron],[.17,2.16,brass],[.54,2.49,0x563677],[.76,2.82,0xaf66b0],
          [.56,3.11,0xf5a4bf],[0,3.34+.3*(i%2),0xffd68c]],7,{angle:a,lean:.72,width:.93});
      }
    } else {
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        f.turn([[.13,.91,glass],[.46,1.44,jade],[.38,1.84,0x94d688],[0,2.06+.34*(i%2),0xd6e99f]],6,
          {angle:a,x:1.25*Math.sin(a),z:1.25*Math.cos(a),lean:.26});
      }
      f.turn([[.64,.91,iron],[.6,2.16,jade],[.36,2.5,rim],[0,3.05,light]],8);
    }
  }
  return f.finish('civic-'+kind);
}

/** Fanned knotwork at the entrance and roof ridges. Tribal shelters carry
 * tall warm seed petals; a converted home gains a faceted brass vent crown. */
export function lodgeCarving(workshop:boolean, industrial:boolean, simple:boolean) {
  const f=new Craft(simple);
  if (!workshop) {
    f.turn([[1.86,-.25,night],[1.96,.14,iron],[1.99,.26,brass],[1.85,.37,rim],[1.82,.38,basalt]],16);
    f.turn([[.56,.26,iron],[.55,1.07,night],[.43,1.4,light],[0,1.62,rim]],7,{z:1.71,width:1.19});
  }
  const arms = workshop ? 4 : 8;
  const h=workshop ? 3.17 : 2.97;
  for(let i=0;i<arms;i++) {
    const a=2*Math.PI*(i+(workshop?.5:0))/arms;
    const len=workshop ? 1.48 : 1.73;
    const base={angle:a,x:Math.sin(a)*len,z:Math.cos(a)*len, width:.71};
    f.turn([[.15,.18,iron],[.085,1.7,brass],[.19,2.04,glass],[0,industrial ? 2.34 : 2.51,rim]],5,{...base,lean:.18});
    if(!simple) f.turn([[.12,h-.41,night],[.21,h-.14,brass],[0,h+.16,rim]],5,
      { angle:a,x:Math.sin(a)*.56,z:Math.cos(a)*.56,lean:.43,width:.79 });
  }
  if(!workshop){
    if(industrial) f.turn([[.7,h-.61,glass],[.72,h,iron],[.66,h+.13,light],[.65,h+.27,light],
      [.83,h+.42,brass],[.75,h+.6,iron],[.46,h+.6,night],[0,h+.29,night]],8);
    else {
      f.turn([[.37,h-.34,iron],[.36,h+.05,light],[.16,h+.51,brass],[0,h+1.23,rim]],8);
      for(let i=0;i<6;i++)f.turn([[.15,h-.27,basalt],[.28,h+.14,jade],[.21,h+.37,0x63d5bf],[0,h+.74,rim]],6,
        {angle:i*Math.PI/3,lean:.72,width:.65});
    }
  }
  return f.finish('lodge-carving');
}
