import * as THREE from 'three';
import { random } from '../game/random';
import type { Settings, Vec3, World } from '../game/types';

const tau = Math.PI * 2;
const colour = new THREE.Color();
type Vertex = (x:number,y:number,z:number,hex:number,alpha:number,light?:number)=>number;
type Ribbon = (a:number,b:number,c:number,d:number)=>void;

/** Young medusae have translucent, scalloped bells, a coloured stomach and
 * eight trailing oral arms. Rings share vertices along the radial canals. */
function medusa(vertex:Vertex, join:Ribbon, pale:boolean) {
  const rim = pale ? 0x92f4ff : 0xe7b8ff, core = pale ? 0x368ada : 0xa262f6;
  const n = 32;
  let last = 0;
  for (let ring=0;ring<=10;ring++) {
    const t=ring/10, r=.87*Math.sin(t*1.94);
    let start=0;
    for (let j=0;j<n;j++) {
      const a=j*tau/n, rib=Math.cos(a*8), ridge=1+.043*rib*t;
      const y=.62*Math.cos(t*1.94)+.067*rib*t*t*t;
      const edge=ring===10 || ring===9, vein=j%4===0;
      const k=vertex(ridge*r*Math.cos(a),y,ridge*r*Math.sin(a),edge||vein||ring<3?rim:core,
        edge?.76:vein?.42:.21,ring===10?1.6:.70+.28*Math.sin(a));
      if(!j)start=k;
      if(ring) join(last+j,last+(j+1)%n,start+j,start+(j+1)%n);
    }
    last=start;
  }
  for(let j=0;j<8;j++){
    const a=j*tau/8, reach=1.18+.31*Math.cos(a*3);
    for(let i=0;i<=15;i++) {
      const t=i/15, r=.31+.23*Math.sin(t*5+a*2)*t, x=Math.cos(a)*r+.19*t, z=Math.sin(a)*r;
      const w=(.079+.029*Math.sin(16*t+j))*(1-t*.91), y=.21-t*reach*1.75;
      const pigment=i<5 ? 0xffad98 : i===15 ? 0xcfffff : rim;
      const k=vertex(x-w,y,z+w*.33,pigment,.73-t*.41);
      vertex(x+w,y,z-w*.33,pigment,.57-t*.45);
      if(i)join(k-2,k-1,k,k+1);
    }
  }
}

/** Fold a continuous wing surface around a raised, teardrop-shaped thorax.
 * The trailing edge sweeps back into the tail. Each wing tip flexes last. */
function ray(vertex:Vertex,join:Ribbon, small:boolean) {
  const ribs=small?4:20, bands=small?4:14;
  for(let i=0;i<=ribs;i++){
    const x=i/ribs*2-1, span=Math.abs(x), chord=Math.sqrt(1-span);
    for(let j=0;j<=bands;j++){
      const t=j/bands, z=.38*span+(t-.37)*1.6*chord-.15*Math.exp(-32*x*x);
      const keel=Math.exp(-22*x*x)*Math.sin(t*Math.PI);
      const y=.28*keel+(.19*span+.13)*Math.sin(t*Math.PI)*chord-.21*span*span;
      const edge=j===0||j===bands, vein=(i%3===0 && j<bands*.75) || j===1;
      const spot=(j===3||j===5)&&i%2===0&&span>.2&&span<.85;
      const hex=small ? (edge ? 0xa6fffd : 0x319ea8) :
        spot?0xffedb6:edge?0x8ff9fb:vein?0x6abddd:span>.48?0x5953bc:0x155f8b;
      const k=vertex(x*(small?1:1.75),y,z,hex,small?.82:.97,spot?2:1-.43*t+.23*keel);
      if(i&&j) join(k-bands-2,k-bands-1,k-1,k);
    }
  }
  if(small)return;
  for(let j=0;j<=10;j++){
    const t=j/10,w=.085*(1-.88*t), z=.66+1.6*t, y=-.05-.24*t;
    const k=vertex(-w,y,z,0x5377ba,.94);vertex(w,y,z,0xaaefff,.87);
    if(j)join(k-2,k-1,k,k+1);
  }
  for(const side of [-1,1]){
    const a=vertex(side*.17,.14,-.38,0xc3e6ee,1);
    vertex(side*.34,.02,-.26,0x48aeaf,1);
    vertex(side*.32,.12,-.83,0x99fef7,1);
    vertex(side*.47,.11,-.88,0xffd69a,1);
    join(a,a+1,a+2,a+3);
  }
}

function shoals(world:World) {
  const rng={rng:world.seed^0xabc81},roll=()=>random(rng);
  const pos:number[]=[], colors:number[]=[], shoal:number[]=[], trait:number[]=[], indices:number[]=[];
  const join:Ribbon=(a,b,c,d)=>indices.push(a,c,b,b,c,d);
  const reef=world.stage===1;
  function animal(x:number,y:number,z:number,size:number,phase:number,kind:number) {
    const v:Vertex=(u,h,w,hex,alpha,light=1)=>{
      colour.setHex(hex).multiplyScalar(light);
      colors.push(colour.r,colour.g,colour.b,alpha);
      shoal.push(x,y,z,phase);trait.push(size,kind);
      pos.push(u,h,w);
      return pos.length/3-1;
    };
    if(kind===0)medusa(v,join,roll()<.54);else ray(v,join,kind===2);
  }
  // The nursery is deliberately open straight ahead. Beyond it shoals patrol
  // patch boundaries so the silhouettes are recognisable from either side.
  const beds=[[-8,1,-9],[8,1.8,-13],[-4,3,-23],[5,1,11],
    ...world.patches.flatMap(p=>[0,2.1,4.2].map(a=>[p.center.x+Math.cos(a)*16,1+roll()*5,p.center.z+Math.sin(a)*16]))];
  let nurseryEnd=0;
  beds.forEach(([x,y,z],i)=>{
    const phase=i<2?i*Math.PI:roll()*tau;
    if(reef){
      animal(x,y-1.6,z,1.13+roll()*.5,phase,1);
      for(let j=0;j<14;j++){
        animal(x+(roll()-.5)*5,y+roll()*1.5-2.7,z+(roll()-.5)*3.2,.12+.17*roll(),phase+.48*roll(),2);
      }
    }else{
      animal(x,y+.28,z,1.09+roll()*.36,phase,0);
      for(let j=0;j<3;j++)animal(x+2*Math.cos(j*2.4),y+roll()*1.9,z-2.8+1.3*Math.sin(j*2.4),.35+.48*roll(),phase+j*1.4,0);
    }
    if(i===3)nurseryEnd=indices.length;
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('pigment',new THREE.Float32BufferAttribute(colors,4));
  geo.setAttribute('shoal',new THREE.Float32BufferAttribute(shoal,4));
  geo.setAttribute('trait',new THREE.Float32BufferAttribute(trait,2));
  geo.setIndex(indices);
  geo.userData.nurseryEnd=nurseryEnd;
  return geo;
}

/** One click-through batch. The shoals turn away from the living player
 * without changing the saved food chain or competing with edible targets. */
export class PelagicLife {
  private clock = { value:0 };
  private diver = { value:new THREE.Vector3() };
  private mesh:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
  constructor(world:World,root:THREE.Group) {
    const material=new THREE.ShaderMaterial({
      depthWrite:false,transparent:true,side:THREE.DoubleSide,
      uniforms:{ seconds:this.clock, diver:this.diver },
      vertexShader:`
        uniform float seconds;
        uniform vec3 diver;
        attribute vec4 shoal, pigment;
        attribute vec2 trait;
        varying vec4 tint;
        void main(){
          float t=seconds, phase=shoal.w;
          vec3 center=shoal.xyz, p=position;
          float beat=sin(t*1.73+phase+center.x*.54);
          if(trait.y<.5) {
            center+=vec3(.76*sin(phase+.39*t),.59*sin(phase+.55*t),.55*cos(phase+.37*t));
            p.xz*=1.+.11*beat;
            p.y*=1.-.13*beat;
            p.x+=.145*max(0.,-p.y)*sin(phase+p.y*3.+t*1.67);
          } else {
            float a=phase+t*.21;
            center+=vec3(sin(a)*4.5,.51*sin(a*2.),cos(a)*3.2);
            p.y+=pow(abs(p.x),1.45)*.34*sin(t*1.87-abs(p.x)*1.42+phase-p.z*.7);
            p.x+=sin(t*3.-p.z*2.+phase)*max(0.,p.z-.6)*.18;
            vec2 forward=normalize(vec2(cos(a)*4.5,-sin(a)*3.2));
            p.xz=vec2(-forward.y,forward.x)*p.x-forward*p.z;
          }
          vec3 away=center-diver;
          float dist=length(away);
          center+=away/max(dist,.1)*2.9*(1.-smoothstep(1.,6.,dist));
          vec4 eye=modelViewMatrix*vec4(p*trait.x+center,1.);
          gl_Position=projectionMatrix*eye;
          float edge=length(gl_Position.xy/max(.01,gl_Position.w));
          float visible=smoothstep(3.,9.,-eye.z)*(1.-smoothstep(24.,53.,-eye.z));
          visible*=mix(.07,1.,smoothstep(.17,.48,edge));
          tint=vec4(pigment.rgb*(.85+.11*beat),visible*pigment.a);
        }`,
      fragmentShader:`
        varying vec4 tint;
        void main(){
          gl_FragColor=tint;
          #include <colorspace_fragment>
        }`,
    });
    material.forceSinglePass=true;
    this.mesh=new THREE.Mesh(shoals(world),material);
    this.mesh.frustumCulled=false;
    this.mesh.name='pelagic-shoals';
    this.mesh.raycast=()=>{};
    root.add(this.mesh);
  }
  update(time:number,quality:Settings['quality'],diver?:Vec3){
    this.clock.value=time;
    if(diver)this.diver.value.copy(diver);
    const g=this.mesh.geometry;
    g.setDrawRange(0,quality==='low'?g.userData.nurseryEnd:g.index!.count);
  }
}
