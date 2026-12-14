import * as THREE from 'three';
import type { SpaceState } from '../game/space-types';

/** Projects only the current tool, from the underside down to the actual ground. */
export function climateProjector() {
  const geo = new THREE.CylinderGeometry(.13, 1.28, 1, 24, 1, true);
  geo.translate(0,.5,0);
  const beam = new THREE.Mesh(geo,new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{tint:{value:new THREE.Color()},phase:{value:0}},
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 coord;
      uniform vec3 tint;
      uniform float phase;
      void main(){
        float wave = fract(coord.y * 3. + phase);
        float thread = max(.0,cos(coord.x*75.398+coord.y*4.));
        float a=.12+.35*thread*thread*thread*thread+.7*(1.-smoothstep(.0,.11,wave));
        gl_FragColor=vec4(tint,.72*a);
        #include <colorspace_fragment>
      }`
  }));
  beam.visible=false;
  return beam;
}

/** One billboard per actual active nozzle; very small footprint, no bloom pass. */
export function engineHalo() {
  return new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        vec4 m=modelViewMatrix*vec4(.0,.0,.0,1.);
        m.xy+=position.xy*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*m;
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        float r=dot(p,p);
        float center=1.-smoothstep(.0,.18,r);
        float haze=max(.0,1.-r);
        gl_FragColor=vec4(vec3(.05,.64,1.)*haze*haze+vec3(.76,.97,1.)*center,haze);
      }`
  }));
}

/** Presentation-only heading interpolation, driven by game time (not RAF).
 * It must never lag actual position, change the controls, or continue in pause. */
export class FlightPose {
  private at = -1;
  private moving = false;
  private yaw = 0;
  private roll = 0;
  private pitch = 0;
  private previous = new THREE.Vector3();

  sync(ship:THREE.Group,p:SpaceState,reduced:boolean) {
    const dt=p.elapsed-this.at, direction=p.location!.heading;
    const reset=this.at<0 || dt<0 || dt>.45;
    // RAF may run several times between two simulation ticks. Keep thrust
    // stable until the next sample instead of alternating idle/boost each RAF.
    if (reset) this.moving = false;
    else if (dt>0) this.moving = this.previous.distanceToSquared(ship.position)>.000001;
    if (reduced || reset || !p.ship!.health) {
      this.yaw=direction; this.roll=0; this.pitch=0;
    } else if (dt>0) {
      const turn=Math.atan2(Math.sin(direction-this.yaw),Math.cos(direction-this.yaw));
      const bank=THREE.MathUtils.clamp(turn*.45,-.43,.43);
      this.yaw+=turn*(1-Math.exp(-11*dt));
      this.roll=THREE.MathUtils.damp(this.roll,bank,9,dt);
      const ascent=p.leg ? 0 : THREE.MathUtils.clamp((ship.position.y-this.previous.y)/dt*.018,-.22,.22);
      this.pitch=THREE.MathUtils.damp(this.pitch,ascent,8,dt);
    }
    ship.rotation.set(this.pitch,this.yaw,this.roll,'YXZ');
    this.at=p.elapsed;
    this.previous.copy(ship.position);
    return this.moving || !!p.leg;
  }
}

/** One 144-segment fan for scale transitions. Fully skipped at rest and
 * for low/reduced motion; the paid leg is the clock for every streak. */
export function slipstream() {
  const vertices:number[]=[];
  for(let i=0;i<144;i++) {
    const angle=i*2.399963;
    for(const end of [0,1]) vertices.push(Math.cos(angle),Math.sin(angle),end);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  const streaks=new THREE.LineSegments(geo,new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{progress:{value:0},aspect:{value:1},jump:{value:0}},
    vertexShader:`
      uniform float progress,aspect,jump;
      varying vec4 tint;
      void main(){
        float phase = fract(dot(position.xy,vec2(12.,39.)) + progress * (2.+jump));
        float boost = 4.*progress*(1.-progress);
        float speed = (.08+.2*jump)*boost*phase;
        float radius = .32 + 1.65*phase*phase + position.z*speed;
        tint=vec4(mix(vec3(.24,.86,1.),vec3(1.,.76,.49),step(.7,fract(position.x*37.))),
          boost*phase*(1.-.91*position.z));
        gl_Position=vec4(position.xy*vec2(1./aspect,1.)*radius,.999,1.);
      }`,
    fragmentShader:`
      varying vec4 tint;
      void main(){gl_FragColor=tint;}`
  }));
  streaks.visible=false;
  streaks.frustumCulled=false;
  return streaks;
}
