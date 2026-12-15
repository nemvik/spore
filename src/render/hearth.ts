import * as THREE from 'three';
import { groundHeight, random } from '../game/random';
import type { Vec3 } from '../game/types';

export const HEARTH_OFFSET={x:1.36,z:3.97};

/** One shallow fire bowl and broken courses of paving, draped against the
 * hillside. The mechanical era retains the same hearth as a blue furnace. */
export function villageHearth(center:Vec3,industrial:boolean,seed:number){
  const pos:number[]=[],rgb:number[]=[],motion:number[]=[],indices:number[]=[];
  const rng={rng:seed^0xe7a1}, roll=()=>random(rng);
  const c=new THREE.Color(),hot=industrial?0x63ffe9:0xff9d36,core=industrial?0xe0fffb:0xfff5a1;
  const height=groundHeight(center.x,center.z,2);
  const floor=(x:number,z:number)=>groundHeight(center.x+x,center.z+z,2)-height;
  const {x:x0,z:z0}=HEARTH_OFFSET;
  function vertex(x:number,y:number,z:number,hex:number,light:number,flex=0,phase=0){
    pos.push(x,floor(x,z)+y,z);
    c.setHex(hex).multiplyScalar(light);
    const glow=Math.exp(-.59*((x-x0)**2+(z-z0)**2));
    rgb.push(c.r+glow*(industrial?.008:.37),c.g+glow*(industrial?.23:.12),c.b+glow*(industrial?.21:.013));
    motion.push(flex,phase);
    return pos.length/3-1;
  }
  function stone(x:number,z:number,a:number,length:number,width:number,h:number,tint:number){
    const dx=Math.cos(a),dz=Math.sin(a);
    const top=vertex(x,h,z,tint,.95);
    for(let i=0;i<7;i++){
      const angle=Math.PI*2*i/7,b=Math.sin(angle)*width,d=Math.cos(angle)*length;
      const vx=dx*d-dz*b, vz=dz*d+dx*b;
      const k=vertex(x+vx*.86,h*.85,z+vz*.86,tint,.75+.17*Math.sin(angle+a));
      vertex(x+vx,.023,z+vz,tint,.32);
      const next=i===6?top+1:k+2;
      indices.push(top,k,next,k,k+1,next,next,k+1,next+1);
    }
  }
  for(let ring=0;ring<2;ring++){
    for(let i=0;i<31;i++){
      if(roll()<(ring===0?.14:.47))continue;
      const a=i/31*Math.PI*2+ring*.18, r=3.37+(ring+.24*roll())*.55;
      const x=r*Math.cos(a),z=r*Math.sin(a);
      if(Math.hypot(x-x0,z-z0)<.91)continue;
      stone(x,z,a+Math.PI*.5,.31+.07*roll(),.19+.105*roll(),.10+roll()*.067,
        industrial?i%5===1?0xcb9a5c:0x5e8082:i%3?0xb38755:0xd9b478);
    }
  }
  // Banked coals, ringed with dark weathered stones.
  for(let j=0;j<12;j++){
    const a=j/12*Math.PI*2;
    stone(x0+.74*Math.cos(a),z0+.74*Math.sin(a),a+Math.PI*.5,.23,.17,.31+.16*roll(),industrial?0x255e71:0x5c4240);
    stone(x0+.36*Math.cos(a),z0+.36*Math.sin(a),a,.32,.18,.18,0x743420);
  }
  for(let i=0;i<11;i++){
    const a=2.4*i,r=i<2?0:.39,phase=roll()*6.28, h=i<2?1.48:roll()*.71+.56;
    for(let j=0;j<=4;j++){
      const t=j/4,w=(1-t)*.23*(1+Math.sin(3*t));
      for(let k=0;k<6;k++){
        const angle=k/6*Math.PI*2;
        const x=x0+Math.cos(a)*r*(1-.62*t)+Math.cos(angle)*w;
        const z=z0+Math.sin(a)*r*(1-.62*t)+Math.sin(angle)*w;
        const index=vertex(x,.17+t*h,z,t<.48?core:hot,1.1-.56*t,t,phase);
        if(!j)continue;
        const next=k===5?index-5:index+1;
        indices.push(index-6,index,next-6,next-6,index,next);
      }
    }
  }
  for(let i=0;i<27;i++){
    const x=x0+(roll()-.5)*.8,z=z0+(roll()-.5)*.8,phase=roll(),r=.035+roll()*.03;
    const k=vertex(x-r,.83,z,hot,1,2,phase);
    vertex(x+r,.83,z,hot,1,2,phase);
    vertex(x,.99,z+.05,core,1.33,2,phase);
    indices.push(k,k+1,k+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setAttribute('motion',new THREE.Float32BufferAttribute(motion,2));geo.setIndex(indices);
  const mat=new THREE.ShaderMaterial({
    side:THREE.DoubleSide, vertexColors:true, uniforms:{clock:{value:0}},
    vertexShader:`
      attribute vec2 motion;
      uniform float clock;
      varying vec3 tone;
      void main(){
        vec3 p=position;
        tone=color;
        if(motion.x>1.5){
          float t=fract(clock*.36+motion.y);
          p+=vec3(.86*t+.25*sin(47.*motion.y+t*9.),t*3.1,.24*sin(19.*motion.y+t*2.));
          tone*=1.6-t;
        }else if(motion.x>0.){
          p.x+=motion.x*(.15*sin(clock*4.8+motion.y)+.11);
          p.y+=motion.x*(.13*sin(clock*7.9+motion.y)+.055*cos(clock*11.));
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tone;
      void main(){
        gl_FragColor=vec4(tone,1.);
        #include <colorspace_fragment>
      }`,
  });
  const result=new THREE.Mesh(geo,mat);
  result.name='village-hearth';result.raycast=()=>{};
  return result;
}
