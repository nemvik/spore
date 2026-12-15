import * as THREE from 'three';
import { Craft } from './civic-craft';

export function risingLight(color:number,radius:number,height:number,count=88){
  const pos:number[]=[];
  for(let i=0;i<count;i++){
    const a=2.39996*i,r=(.32+.67*((i*29+19)%47)/46)*radius;
    pos.push(Math.cos(a)*r, (i*37%count)/count, Math.sin(a)*r);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,height/2,0),Math.hypot(radius,height/2));
  const material=new THREE.ShaderMaterial({
    uniforms:{time:{value:0},tint:{value:new THREE.Color(color)},height:{value:height}},
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float time,height;
      varying float strength;
      void main(){
        float phase=fract(position.y + time*(.126+.018*position.x));
        float a=time*.19+phase*1.6;
        vec2 xz=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz;
        vec4 mv=modelViewMatrix*vec4(xz.x,phase*height,xz.y,1.);
        gl_Position=projectionMatrix*mv;
        strength=sin(phase*3.141593);
        gl_PointSize=clamp((92.+100.*strength)/max(.001,-mv.z),2.,24.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      varying float strength;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        float falloff=1.-smoothstep(.0,.97,r);
        gl_FragColor=vec4(tint, strength*(falloff*.37+1.-smoothstep(.08,.27,r)));
        #include <colorspace_fragment>
      }`
  });
  const points=new THREE.Points(geometry,material);
  points.name='rising-lights';points.raycast=()=>{};
  return points;
}

export function crossingGate(wormhole:boolean,simple=false){
  const rim=new Craft(simple),metal=0xa06538,gold=0xffdb94,night=0x14182f;
  const dark=wormhole?0x164460:0x433665,lit=wormhole?0x81edff:0xffba57;
  rim.turn([[.88,-.11,night],[1,-.078,dark],[1,0,metal],[.98,.04,gold],
    [.95,.05,night],[.91,.068,metal],[.87,.07,lit],[.81,.02,night],[.8,-.064,dark],[.88,-.11,night]],64);
  for(let i=0;i<32;i++){
    const a=Math.PI*i/16, r=.934, tall=i%4===0;
    rim.turn([[.039,-.1,dark],[tall?.082:.045,.05,metal],[.033,.085,gold],[0,tall?.21:.12,lit]],6,
      {x:Math.sin(a)*r,z:Math.cos(a)*r,angle:a,lean:tall?.73:0});
  }
  const wheel=rim.finish(wormhole?'tidal-arch':'border-arch');
  wheel.rotation.x=Math.PI/2;
  const horizon=new THREE.Mesh(new THREE.CircleGeometry(.84,64),new THREE.ShaderMaterial({
    uniforms:{time:{value:0},through:{value:wormhole?1:0},tint:{value:new THREE.Color(lit)}},
    side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 point;
      void main(){point=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 point;
      uniform float time,through;
      uniform vec3 tint;
      void main(){
        float r=length(point);
        float a=atan(point.y,point.x+.00001);
        float vortex=4.*a+9.*log(r+.04)-time*.86;
        float mist=.5+.5*sin(vortex+sin(a*7.+time*.5)*.8);
        float gleam=pow(mist,4.)*smoothstep(.26,.55,r);
        float front=smoothstep(.57,1.,r);
        float lens=pow(max(0.,1.-abs(r-.41)*7.),4.);
        vec3 flux=vec3(.022,.012,.09)+tint*(gleam*.38+front*.54+lens*.83);
        float seal=.5+.5*cos(24.*a)*cos(16.*r);
        gl_FragColor=vec4(mix(tint*seal*.41,flux,through),mix(.56,.96,through));
        #include <colorspace_fragment>
      }`
  }));
  horizon.name='gate-horizon';
  return {wheel,horizon};
}
