import * as THREE from 'three';
import { groundHeight, random } from '../game/random';
import type { Obstacle, World, Settings } from '../game/types';

/** A radial crown belongs to one obstacle, so the existing camera fade and
 * the final cylinder constraint apply to all its leaves together. */
export function rainCrown(tree:Obstacle, phase:number, coast:boolean) {
  const pos:number[]=[], colors:number[]=[], indices:number[]=[];
  const rng={rng:tree.id^0x51e9},roll=()=>random(rng);
  const c=new THREE.Color(),shadow=new THREE.Color(0x102e33);
  const warm=coast ? tree.id%3===2 : tree.id%5===1;
  const mid=new THREE.Color(warm?0xf54f45:tree.id%3===0?0x0f8b86:0x488b5c);
  const edge=new THREE.Color(warm?0xffbf55:tree.id%3===0?0x81d986:0xd9d955);
  const nectar=new THREE.Color(0xffed92), r=tree.radius,h=tree.height;
  const leaf=(a:number,size:number,height:number,tip:number,breadth:number,light:number,bloom:boolean)=>{
    const curl=(roll()-.5)*.51,twist=(roll()-.5)*.83;
    const steps=bloom?3:6;
    for(let i=0;i<=steps;i++){
      const t=i/steps,arch=Math.sin(Math.PI*t),radial=t*size;
      const w=(.02+Math.pow(arch,.72))*breadth;
      const y=height+tip*(t-.5)+arch*size*.14;
      const dx=Math.cos(a+curl*t),dz=Math.sin(a+curl*t);
      const k=pos.length/3;
      for(const sign of [-1,0,1]){
        pos.push((radial*dx-sign*w*dz-.06)*r,(y+w*(sign===0?.37:sign*twist)*.28)*h,(radial*dz+sign*w*dx+.045)*r);
        const vein=sign===0;
        if(bloom)c.setHex(vein?0xff945d:0xdf502f).lerp(nectar,t);
        else c.copy(shadow).lerp(mid,Math.min(1,.04+.96*t+.15*arch)).lerp(edge,
          Math.min(1,Math.pow(t,3)*.65+(vein?.15:0)+.16*arch));
        c.multiplyScalar(light*(vein?1.18:sign===-1?.79:.54));
        colors.push(c.r,c.g,c.b);
      }
      if(i)indices.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2);
    }
  };
  for(let tier=0;tier<4;tier++){
    const count=[11,16,13,9][tier],height=[.44,.63,.74,.85][tier];
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2+tier*2.39+phase;
      const size=[.67,.96,.93,.58][tier]*(.85+.22*roll());
      leaf(a,size,height+.038*roll(),[-.18,-.16,-.021,.067][tier]-.07*roll(),
        .13+.14*size,(.65+.48*roll())*(.53+.15*tier),false);
    }
  }
  for(let j=0;j<9;j++)leaf(phase+j*2.4,.21+.22*roll(),.914,.114,.10,1.24,true);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);
  return geometry;
}

/** One draw for the herb layer. Positions are baked into the same height
 * function as the actors. The wind moves the tips, the roots stay planted. */
export class RainGardens {
  readonly mesh:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
  private clock={value:0};
  private stress={value:0};
  private budget=0;
  constructor(world:World, coast:boolean) {
    const rng={rng:world.seed^0xda580},roll=()=>random(rng);
    const pos:number[]=[], rgb:number[]=[], lift:number[]=[], indices:number[]=[];
    const clusters=[[-7,-6,3.8],[5.8,-7,3.7],[9.2,2,3],[-5,6.8,2],[-14,-16,5.9],[8,-14,5.3]];
    for(const o of world.obstacles)clusters.push([o.pos.x,o.pos.z,o.radius*1.95]);
    for(let j=0;j<175;j++){
      const x=roll()*166-83,z=roll()*132-81;
      if(Math.hypot(x,z)>10)clusters.push([x,z,1.7+roll()*5.4]);
    }
    const c=new THREE.Color(), deep=new THREE.Color(0x11342e), crown=new THREE.Color();
    const vertex=(x:number,y:number,z:number,rise:number,light:number)=>{
      pos.push(x,y+rise,z);lift.push(rise);
      c.copy(deep).lerp(crown,light);
      rgb.push(c.r,c.g,c.b);
    };
    for(const [id,[cx,cz,size]] of clusters.entries()){
      if(id===Math.floor(clusters.length*.27))this.budget=indices.length;
      const shade=roll(), petals=roll()<.47?0xff9358:0xffdd8d;
      const top=coast ? (shade>.7?0xc1cf4f:0x42b997) : (shade>.7?0xb7bd51:0x5ca977);
      const count=coast?20:27;
      for(let j=0;j<count;j++){
        const a=j*2.4,d=size*Math.sqrt(roll());
        const x=cx+d*Math.cos(a),z=cz+d*Math.sin(a)*.74;
        if(z>52 || Math.hypot(x,z)<4.4)continue;
        const y=groundHeight(x,z,2)-.035, h=(.37+roll()*.64)*(coast?1:.8);
        const n=4+Math.floor(roll()*3);
        for(let i=0;i<n;i++){
          const theta=a+i*2.39,dx=Math.cos(theta),dz=Math.sin(theta);
          const height=h*(.42+.51*roll()),reach=h*(.28+roll()*.55),w=h*.108;
          const k=pos.length/3;
          crown.setHex(top).multiplyScalar(.56+.58*roll());
          vertex(x,y,z,0,.03);
          vertex(x+.36*reach*dx-dz*w,y,z+.36*reach*dz+dx*w,.53*height,.18);
          vertex(x+.36*reach*dx+dz*w,y,z+.36*reach*dz-dx*w,.53*height,.57);
          vertex(x+reach*dx,y,z+reach*dz,height,.83);
          indices.push(k,k+1,k+2,k+2,k+1,k+3);
        }
        if(j%6)continue;
        const k=pos.length/3, peak=h*1.35;
        vertex(x-.04,y,z-.033,0,.18);vertex(x+.04,y,z+.033,0,.21);
        vertex(x,y,z,peak,.65);indices.push(k,k+1,k+2);
        crown.setHex(petals);
        for(let i=0;i<5;i++){
          const theta=i*2.4,dx=Math.cos(theta),dz=Math.sin(theta), w=(.16-.015*i)*h;
          const m=pos.length/3;
          vertex(x,y,z,peak*(.53+.089*i),.37);
          vertex(x+w*(dx+dz*.6),y,z+w*(dz-dx*.6),peak*(.66+.084*i),.71);
          vertex(x+w*(dx-dz*.6),y,z+w*(dz+dx*.6),peak*(.66+.084*i),.85);
          vertex(x+dx*w*1.26,y,z+dz*w*1.26,peak*(.75+.079*i),1.2);
          indices.push(m,m+1,m+2,m+2,m+1,m+3);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    geo.setAttribute('rise',new THREE.Float32BufferAttribute(lift,1));geo.setIndex(indices);
    const mat=new THREE.ShaderMaterial({
      vertexColors:true,side:THREE.DoubleSide,
      uniforms:{seconds:this.clock,dry:this.stress,mist:{value:new THREE.Color(coast?0xc5c2a6:0xabc4b1)}},
      vertexShader:`
        uniform float seconds,dry;
        uniform vec3 mist;
        attribute float rise;
        varying vec3 hue;
        void main(){
          vec3 p=position;
          float gust=sin(seconds*1.7+p.x*.47+p.z*.33);
          p.x+=.12*rise*rise*gust;
          p.y-=rise*dry*.24;
          vec4 eye=modelViewMatrix*vec4(p,1.);
          vec3 pigment=mix(color,color*vec3(1.46,.86,.54)+vec3(.085,.021,.009),dry*.86);
          hue=mix(pigment*(.91+.09*gust),mist,smoothstep(28.,94.,-eye.z)*.84);
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`
        varying vec3 hue;
        void main(){
          gl_FragColor=vec4(hue,1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh=new THREE.Mesh(geo,mat);
    this.mesh.name='rain-gardens';
    this.mesh.raycast=()=>{};
  }
  update(time:number,quality:Settings['quality'],drought:number){
    this.clock.value=time;this.stress.value=drought;
    this.mesh.geometry.setDrawRange(0,quality==='low'?this.budget:Infinity);
  }
}
