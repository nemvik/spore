import * as THREE from 'three';
import { replayPosition } from '../game/current-replay';
import type { CurrentRun } from '../game/currents';
import type { Vec3 } from '../game/types';
import { disposeObject } from './organism';

const tau = Math.PI * 2;
const forward = new THREE.Vector3(0,0,1);
const vertex = new THREE.Vector3();
const tint = new THREE.Color();
const echoLength=16;

/** A school of folded fins. The leading edge is gold, the ribs are pearl.
 * Geometry is authored once in gate-local space, then shared by both gates. */
function fins() {
  const pos:number[] = [], colors:number[] = [], index:number[] = [];
  for (let i=0; i<32; i++) {
    const arc = i * tau / 32, accent = i%4 === 0;
    for (let j=0; j<=6; j++) {
      const t = j/6, a = arc+t*.29, r = 1+t*t*(accent?.29:.14);
      const width = Math.pow(Math.sin(Math.PI * t),.6)*.055;
      for(let k=0;k<3;k++) {
        const radius = r + width*(k-1);
        pos.push(Math.cos(a)*radius, Math.sin(a)*radius, -.14*t + (k===1 ? width : 0));
        tint.setHex(k===1 ? accent ? 0xffedb5 : 0x9fffe7 : k===0 ? 0x147f92 : accent ? 0xff9a5d : 0x228789);
        colors.push(tint.r,tint.g,tint.b);
      }
      const n = pos.length/3-6;
      if(j) index.push(n,n+3,n+1,n+1,n+3,n+4,n+1,n+4,n+2,n+2,n+4,n+5);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  return geo;
}

function halo() {
  return new THREE.Mesh(new THREE.PlaneGeometry(3,3), new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true,
    uniforms:{ time:{value:0}, heart:{value:.5}, future:{value:0} },
    vertexShader: /* glsl */`
      varying vec2 p;
      void main(){
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 p;
      uniform float time,heart,future;
      void main() {
        float r = length(p);
        float angle = atan(p.y,p.x + .000001);
        float d = abs(r - 1.);
        float core = abs(r - heart);
        float segment = smoothstep(-.4,.15,cos(6.*angle+time*1.35));
        float a = .89*(1.-smoothstep(.012,.026,d)) + .44*exp(-d*10.);
        a += (.16 + .8*segment)*(1.-smoothstep(.005,.02,core))+.15*exp(-core*9.);
        a += .32*exp(-r*4.) + .3*exp(-abs(r - 1.12)*22.)*pow(.5+.5*cos(angle*8.-time*2.),3.);
        vec3 hue = mix(vec3(1.,.53,.1),vec3(.09,.93,.8),smoothstep(.6,.95,r));
        hue = mix(hue,vec3(1.,.98,.8),.9*exp(-d*40.));
        gl_FragColor = vec4(hue,min(1.,a)*mix(1.,.42,future));
        #include <colorspace_fragment>
      }
    `,
  }));
}

function courseMeshes() {
  const group = new THREE.Group();
  group.name = 'ancestral-current';
  const near = halo(), far = halo();
  far.material.uniforms.future.value = 1;
  const blades = new THREE.Mesh(fins(),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true}));
  near.add(blades);
  // Tiny 3D flecks bend along each upcoming segment. Distant gate has
  // neither a second solid heart nor fins competing for the player's eye.
  const trail = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial(),56+echoLength);
  trail.frustumCulled = false;
  trail.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(near,far,trail);
  return {group, near, far, blades, trail};
}

export class CurrentCourse {
  private objects?: ReturnType<typeof courseMeshes>;
  private transform = new THREE.Object3D();
  private last=new THREE.Vector3();
  private sample=new THREE.Vector3();
  private flight=new THREE.Vector3();

  close() {
    if (!this.objects) return;
    this.objects.group.removeFromParent();
    this.objects.trail.dispose();
    disposeObject(this.objects.group);
    this.objects = undefined;
  }

  update(scene:THREE.Scene, run:CurrentRun|null, rider:Vec3, clock:number, still:boolean, offset?:Vec3) {
    if (!run || run.result) { this.close(); return; }
    const {group, near, far, blades, trail} = this.objects ??= courseMeshes();
    if (group.parent !== scene) scene.add(group);
    if (offset) group.position.copy(offset);
    const {gates, radius, heart} = run.track, n = run.next, t = still ? 0 : clock;
    const goal = run.target, next = gates[(n+1)%gates.length];
    const place = (node:typeof near, point:Vec3, from:Vec3) => {
      node.position.copy(point);
      const normal = vertex.subVectors(point,from);
      normal.y *= run.track.spatial ? .7 : 0;
      if (run.track.kind === 'cell') node.rotation.set(-Math.PI/2,0,0);
      else if (normal.lengthSq() > .001) node.quaternion.setFromUnitVectors(forward,normal.normalize());
      node.scale.setScalar(radius);
      node.material.uniforms.time.value=t;
      node.material.uniforms.heart.value=heart/radius;
    };
    place(near,goal,n===0 ? {x:0,y:goal.y,z:0} : gates[n-1]);
    // Turn the start towards a player who joins from the side.
    if (!n && Math.hypot(goal.x-rider.x,goal.z-rider.z)>radius) place(near,goal,rider);
    blades.rotation.z = t*.17;
    far.visible = n < gates.length;
    if (far.visible) place(far,next,goal);
    const mesh = this.transform;
    trail.count = far.visible ? 56 : 32;
    for (let i=0; i<trail.count; i++) {
      const lead = i<32;
      const from = lead ? rider : goal, to = lead ? goal : next;
      const u = ((lead ? i/32 : (i-32)/24) + t*.18)%1;
      const a = i*2.4 + t*1.4, width = (.09+.16*Math.sin(u*Math.PI))*radius;
      const r = (lead ? .043 : .028)*radius*Math.sin(Math.PI*u);
      mesh.position.lerpVectors(from,to,u);
      mesh.position.x+=Math.cos(a)*width;
      mesh.position.y+=Math.sin(a)*width;
      mesh.position.z+=Math.sin(a)*width;
      mesh.scale.set(r,r,r*2.4);
      mesh.quaternion.setFromUnitVectors(forward,vertex.subVectors(to,from).normalize());
      mesh.updateMatrix();
      trail.setMatrixAt(i,mesh.matrix);
      trail.setColorAt(i,tint.setHex(lead ? i%3 ? 0xffdd94 : 0xfffce8 : 0x5ddcc8));
    }
    // A lilac comet retraces the personal best. It is composed in the same
    // batch as the current and fades out if it coincides with the rider.
    if(run.opponent&&n&&run.showReplay&&!still){
      const samples=run.opponent;
      for(let i=0;i<echoLength;i++){
        const when=run.elapsed-i*.036;
        if(!replayPosition(samples,when,this.sample))continue;
        if(!i){
          if(!replayPosition(samples,when-.045,this.last))this.last.copy(this.sample);
          this.flight.subVectors(this.sample,this.last).normalize();
        }else this.flight.subVectors(this.last,this.sample).normalize();
        this.last.copy(this.sample);
        const overlap=THREE.MathUtils.smoothstep(this.sample.distanceTo(rider),radius*.24,radius*.98);
        const r=radius*(i===0?.146:.1*(1-i/echoLength))*overlap;
        if(r<.003)continue;
        mesh.position.copy(this.sample);
        mesh.scale.set(r,r,r*(i===0?1.84:2.73));
        mesh.quaternion.setFromUnitVectors(forward,this.flight);
        mesh.updateMatrix();
        trail.setMatrixAt(trail.count,mesh.matrix);
        trail.setColorAt(trail.count++,tint.setHex(i===0?0xffebfc:i%2?0xf9a8ff:0xb980ff));
      }
    }
    trail.instanceMatrix.needsUpdate = true;
    trail.instanceColor!.needsUpdate = true;
  }
}
