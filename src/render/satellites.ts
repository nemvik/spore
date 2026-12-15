import * as THREE from 'three';
import type { StarSystem } from '../game/galaxy';
import { random } from '../game/random';
import type { Settings } from '../game/types';

/** Rings use a local equatorial frame in planet radii. Intersect the ray
 * towards the actual key light with the unit globe for the eclipse. */
function iceRings(system:StarSystem, sun:THREE.Vector3, angle:THREE.Quaternion, wide:boolean) {
  const localSun=sun.clone().applyQuaternion(angle.clone().invert()).normalize();
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{
      sunlight:{value:localSun},
      farEdge:{value:wide?1.77:1.55},
      phase:{value:system.seed%97},
      ice:{value:new THREE.Color(system.living?0xffdda7:system.temperature<0?0xa9dfff:0xe9aa91)},
    },
    vertexShader:`
      varying vec3 local;
      void main(){
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 local;
      uniform vec3 sunlight,ice;
      uniform float phase,farEdge;
      void main(){
        float r=length(local.xy);
        float t=(r-1.10)/(farEdge-1.10);
        float shadow=dot(local,sunlight);
        float rim=length(local-sunlight*min(shadow,0.));
        float light=mix(.17,1.,smoothstep(.94,1.02,rim));
        float fine=(.5+.5*cos(r*613.+phase))*(1.-smoothstep(.003,.011,fwidth(r)));
        float seams=sin(65.*t+sin(54.*t+phase))+sin(t*121.);
        float belt=smoothstep(.04,.31,t)*(1.-smoothstep(.92,.99,t));
        belt*=1.-.94*(1.-smoothstep(.026,.043,abs(t-.61)));
        belt*=1.-.74*(1.-smoothstep(.005,.014,abs(t-.76)));
        belt*=.48+.12*sin(18.*t)+.19*fine+.083*seams;
        belt+=.43*exp(-abs(t-.968)*215.);
        vec3 hue=mix(ice,vec3(.39,.66,.86),smoothstep(.31,.77,t)*.68);
        gl_FragColor=vec4(hue*light*(.66+.23*fine+.13*seams),clamp(belt,0.,.86));
        #include <colorspace_fragment>
      }`,
  });
  material.forceSinglePass=true;
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.10,wide?1.77:1.55,144),material);
  ring.name='equatorial-ice';ring.raycast=()=>{};return ring;
}

function satellite(seed:number,tint:number,radius:number) {
  const geometry=new THREE.SphereGeometry(radius,40,28);
  const position=geometry.getAttribute('position'),colors:number[]=[];
  const point=new THREE.Vector3(),base=new THREE.Color(tint),c=new THREE.Color();
  const rng={rng:seed},roll=()=>random(rng);
  const craters=Array.from({length:18},()=>{
    const a=roll()*Math.PI*2,y=2*roll()-1,r=Math.sqrt(1-y*y);
    return {center:new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r),radius:.081+.29*roll()};
  });
  for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i).normalize();
    const grain=.52+.17*Math.sin(point.x*16+point.y*12+Math.sin(point.z*21))+.26*roll();
    let height=0;
    for(const crater of craters){
      const d=point.distanceTo(crater.center)/crater.radius;
      if(d<1.3)height+=.049*Math.exp(-((d-1)**2)*28)-.072*(1-THREE.MathUtils.smoothstep(d,.54,1));
    }
    c.copy(base).multiplyScalar(grain+height*4);colors.push(c.r,c.g,c.b);
    point.multiplyScalar(radius*(1+height));position.setXYZ(i,point.x,point.y,point.z);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const moon=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93}));
  moon.raycast=()=>{};moon.name='tidal-moon';return moon;
}

/** All decorations are rendered behind the navigation volume. The home
 * globe can rotate to its geographic anchor independently of this plane. */
export class Satellites {
  readonly group=new THREE.Group();
  private disk=new THREE.Group();
  private moon:THREE.Mesh;
  private companion?:THREE.Mesh;
  private phase:number;
  constructor(system:StarSystem,sun:THREE.Vector3,quality:Settings['quality']) {
    const source={rng:system.seed^0xb3a5}, roll=()=>random(source);
    this.group.name='orbital-family';
    this.disk.rotation.set(-1.72-.26*roll(),0,(roll()-.5)*.8,'ZXY');
    this.group.add(this.disk);
    this.phase=roll()*Math.PI*2;
    if(system.index%4!==2)this.disk.add(iceRings(system,sun,this.disk.quaternion,roll()>.5));
    const tint=system.temperature>0?0xe0b68a:0xb4c9e7;
    this.moon=satellite(system.seed,tint,.085+.078*roll());this.disk.add(this.moon);
    if(quality==='high'||system.index%3===0){
      this.companion=satellite(system.seed^0xe21,0xc0ad9b,.062);this.disk.add(this.companion);
    }
  }
  update(globe:THREE.Group,time:number,still:boolean,visible:boolean) {
    this.group.visible=visible&&globe.visible;
    if(!this.group.visible)return;
    const t=still?0:time;
    this.group.position.copy(globe.position);
    this.group.scale.copy(globe.scale);
    const a=this.phase+.009*t;
    this.moon.position.set(1.92*Math.cos(a),1.92*Math.sin(a),.34*Math.sin(a*1.35));
    this.moon.rotation.y=.035*t;
    if(this.companion){
      const b=-this.phase+.006*t;
      this.companion.position.set(2.15*Math.sin(b),2.15*Math.cos(b),.66*Math.sin(b));
      this.companion.rotation.y=.018*t;
    }
  }
}
