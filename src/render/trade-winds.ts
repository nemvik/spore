import * as THREE from 'three';
import type { Settings } from '../game/types';

/** Finite swells on the route chart. The mesh follows the ship but phases
 * are evaluated in fixed world coordinates. Crests stay below the route. */
export class TradeWinds {
  readonly sea:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;
  private clock={value:0};
  private heading=new THREE.Vector2();
  private hull=new THREE.Vector2();
  private underway={value:0};

  constructor(from:THREE.Vector3,to:THREE.Vector3,quality:Settings['quality']){
    const n=quality==='low'?52:quality==='medium'?112:156;
    const geometry=new THREE.PlaneGeometry(2,2,n,n).rotateX(-Math.PI*.5);
    // Concentrate vertices near the hull. The outer skirt extends past the fog.
    const attribute=geometry.getAttribute('position');
    const spread=(v:number)=>v*(11+24*v*v+445*v**8);
    for(let i=0;i<attribute.count;i++)attribute.setXYZ(i,spread(attribute.getX(i)),0,spread(attribute.getZ(i)));
    const material=new THREE.ShaderMaterial({
      uniforms:{
        seconds:this.clock,heading:{value:this.heading},hull:{value:this.hull},underway:this.underway,
        shores:{value:new THREE.Vector4(from.x,from.z,to.x,to.z)},
      },
      vertexShader:`
        uniform float seconds;
        varying vec3 seaPoint;
        varying vec2 slope;
        void swell(vec2 wave,float amplitude,float phase,inout float height){
          float a=dot(wave,seaPoint.xz)-sqrt(9.81*length(wave))*seconds+phase;
          height+=amplitude*sin(a);
          slope+=amplitude*wave*cos(a);
        }
        void main(){
          seaPoint=(modelMatrix*vec4(position,1.)).xyz;
          slope=vec2(0.);
          float h=0.;
          swell(vec2(.73,.58),.059,0.,h);
          swell(vec2(-.52,1.49),.031,2.4,h);
          swell(vec2(1.63,.19),.019,.31,h);
          seaPoint.y+=h;
          gl_Position=projectionMatrix*viewMatrix*vec4(seaPoint,1.);
        }`,
      fragmentShader:`
        uniform float seconds,underway;
        uniform vec2 heading,hull;
        uniform vec4 shores;
        varying vec3 seaPoint;
        varying vec2 slope;
        float band(float n,float width){
          return 1.-smoothstep(.0,width,abs(n));
        }
        void main(){
          vec3 view=normalize(cameraPosition-seaPoint);
          vec2 p=seaPoint.xz,q=p-hull;
          float depth=length(cameraPosition-seaPoint);
          float detail=1.-smoothstep(12.,44.,depth);
          float wind=sin(p.x*.62+sin(p.y*.93)+seconds*.35);
          float fine=sin(p.x*3.1-p.y*1.7+wind*3.+seconds*2.);
          float chop=cos(p.y*5.2+p.x*.78-seconds*2.+fine*.56);
          vec2 ripple=slope+vec2(fine,chop)*.054*detail;
          vec3 n=normalize(vec3(-ripple.x,1.,-ripple.y));
          vec3 reflected=reflect(-view,n);
          float sky=pow(1.-clamp(dot(n,view),0.,1.),3.);
          float banks=min(distance(p,shores.xy),distance(p,shores.zw));
          float shallow=1.-smoothstep(2.,11.,banks+.6*wind+chop*.24);
          float sand=.5+.35*sin(.75*p.x+.35*p.y)+.15*wind;
          vec3 water=mix(vec3(.006,.060,.120),vec3(.012,.242,.292),clamp(.38+seaPoint.y*2.+.4*sand+slope.y,0.,1.));
          water=mix(water,vec3(.022,.52,.45),.70*shallow);
          vec3 haze=vec3(.40,.647,.671);
          water=mix(water,haze,.76*sky);
          float sun=max(0.,dot(reflected,normalize(vec3(-.44,.55,-.71))));
          water+=vec3(1.,.76,.46)*(pow(sun,60.)*.31+pow(sun,650.)*2.);
          float along=-dot(q,heading);
          float side=abs(dot(q,vec2(heading.y,-heading.x)));
          float shade=dot(q,q)*.34+side*side;
          water*=1.-.6*exp(-shade);
          float wake=(.5+.5*cos(along*6.2-seconds*5.2+wind))*.27;
          float swell=side-.94-max(0.,along)*.32;
          float trail=band(swell+.1*fine,.31+wake)+.38*band(swell-.55,.33);
          float bow=band(length(vec2(side,along+.67))-.97+wind*.07,.23)*smoothstep(.36,1.14,-along);
          float wash=underway*(trail*smoothstep(-1.1,.3,along)*(1.-smoothstep(.4,10.,along))+bow);
          wash+=.5*band(banks-2.92+.19*chop+.06*wind,.39);
          float foam=clamp(wash*(.8+.35*chop+.24*fine),0.,1.);
          water=mix(water,vec3(.77,.98,.90),foam);
          water+=vec3(.22,.38,.35)*smoothstep(.927,.995,.7*fine+.3*chop)*detail;
          gl_FragColor=vec4(mix(water,haze,smoothstep(42.,181.,depth)),1.);
          #include <colorspace_fragment>
        }`,
    });
    this.sea=new THREE.Mesh(geometry,material);
    this.sea.name='trade-winds';this.sea.raycast=()=>{};
  }

  update(boat:THREE.Group,time:number,underway:boolean,reducedMotion:boolean){
    this.clock.value=reducedMotion?0:time;
    this.hull.set(boat.position.x,boat.position.z);
    this.heading.set(Math.sin(boat.rotation.y),Math.cos(boat.rotation.y));
    this.underway.value=underway?1:0;
    this.sea.position.set(Math.round(boat.position.x),-.145,Math.round(boat.position.z));
  }
}
