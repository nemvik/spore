import * as THREE from 'three';
import type { SpaceLife } from '../game/space-expedition-types';
import { lifeProfile } from '../game/space-life';
import { random } from '../game/random';

/** Each taxon has a recognisable three-dimensional growth habit even viewed
 * straight down. A specimen keeps the same whorl when carried to a new world. */
export function specimenPlant(life:SpaceLife) {
  const role=lifeProfile(life.taxonKey)!.role;
  const tall=role==='large-plant', middle=role==='medium-plant';
  const seed={rng:Array.from(life.id).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)};
  const roll=()=>random(seed);
  const pos:number[]=[],rgb:number[]=[],faces:number[]=[];
  const base=new THREE.Color(tall?0x123947:middle?0x302454:0x075258);
  const crown=new THREE.Color(tall?0x70dda6:middle?0xce72ab:0x2fe7d2);
  const tip=new THREE.Color(tall?0xffdc7d:middle?0xffc7bf:0xc2ffbf);
  const color=new THREE.Color();
  function point(x:number,y:number,z:number,light:number){
    pos.push(x,y,z);
    color.copy(base).lerp(crown,Math.min(1,light*1.5)).lerp(tip,Math.max(0,light-.6)*2.5);
    rgb.push(color.r,color.g,color.b);return pos.length/3-1;
  }
  function blade(x:number,y:number,z:number,a:number,length:number,rise:number,width:number,curve:number,brightness:number) {
    const dx=Math.cos(a),dz=Math.sin(a);
    for(let i=0;i<=7;i++){
      const t=i/7, arc=Math.sin(t*Math.PI), w=width*(.03+.97*arc), r=t*length;
      const h=y+t*rise+arc*curve, light=(.17+.77*t*t)*brightness;
      const k=point(x+dx*r+dz*w,h,z+dz*r-dx*w,light*.68);
      point(x+dx*r,h+w*.46,z+dz*r,light);
      point(x+dx*r-dz*w,h,z+dz*r+dx*w,light*.86);
      if(i)faces.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2);
    }
  }
  const phase=roll()*Math.PI*2;
  for(let i=0;i<11;i++){
    const t=i/11;
    blade(0,.015,0,phase+2.4*i,(1-.65*t)*(.69+roll()*.24),.12+t*.3,.13,.12,.78);
  }
  if(middle||tall)for(let branch=0;branch<(tall?5:3);branch++){
    const a=phase+branch*2.4,reach=Math.sqrt(branch)*.28;
    const h=(tall?1.95:1.04)*(1-.078*branch)+.04*roll();
    const x=reach*Math.cos(a),z=reach*Math.sin(a);
    for(let i=0;i<=6;i++){
      const t=i/6,r=(tall?.092:.056)*(1.3-.67*t);
      for(let j=0;j<6;j++){
        const angle=j*Math.PI/3;
        const k=point(x*t*t+Math.cos(angle)*r,t*h,z*t*t+Math.sin(angle)*r,.06+.5*t);
        if(i){const next=j===5?k-5:k+1;faces.push(k-6,k,next-6,next-6,k,next);}
      }
    }
    const length=tall?.88:.51;
    for(let j=0;j<11;j++){
      const t=j/11;
      blade(x,h,z,phase+j*2.4+branch,length*(1-.64*t),
        length*(1.1*t-.36),length*.18,.22*length,.72+.5*t);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.setIndex(faces);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.48,metalness:.06}));
  mesh.name=role;
  const plant=new THREE.Group();plant.add(mesh);return plant;
}
