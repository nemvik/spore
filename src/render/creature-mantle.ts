import * as THREE from 'three';
import { attachmentPoint } from '../game/anatomy';
import type { Genome } from '../game/types';

/** A living display fan, not a new adaptation. Each pennant is sewn into the
 * actual authored spine; one shared morph folds the whole train for running. */
function makeMantle(g:Genome) {
  const pos:number[]=[],open:number[]=[],colors:number[]=[],indices:number[]=[];
  const root = new THREE.Color().setHSL(g.hue/360,.8,.064);
  const mid = new THREE.Color().setHSL((g.hue+24)/360,.93,.34);
  const stripe = new THREE.Color().setHSL(((g.version===2?g.body.skin.secondaryHue:g.hue)-9)/360,.76,.62);
  const amber = new THREE.Color(0xff9b37), ivory = new THREE.Color(0xffebaa), shade = new THREE.Color();
  const width = Math.min(1.3,g.width), length = Math.min(1.25,g.length);
  const feathers=6+g.pattern;
  for(const side of [-1,1]) for(let i=0;i<feathers;i++){
    const u=i/(feathers-1);
    const anchor=attachmentPoint(.54-u*1.25,side*(.42+.56*u),g);
    const span=.58+.42*Math.cos(u*2.7);
    const start=pos.length/3;
    for(let k=0;k<=12;k++) for(let m=-3;m<=3;m++) {
      const t=k/12, v=m/3, fold=Math.sin(Math.PI*t);
      const leafWidth=Math.pow(Math.max(0,fold),.73)*(.18+.05*span);
      const flute=leafWidth*(1-v*v)*.4;
      const x=anchor.x+side*width*(t*(.13+.44*span)+flute+leafWidth*v*.55);
      const y=anchor.y+width*(-.052+t*(.15+.45*span)+fold*.18-flute+leafWidth*v*.78);
      const z=anchor.z+length*(-t*(.53+.15*span)+leafWidth*v);
      pos.push(x,y,z);
      open.push(x+side*width*t*(.24+.52*span),y+width*t*(.20+.18*span),z+t*.23*length);
      // A paired amber eyespot resolves even at the chase camera distance.
      const spot=Math.hypot((t-.725)*4.2,v*.92);
      shade.copy(root).lerp(mid,Math.min(1,2.1*t))
           .lerp(stripe,Math.abs(v)===1?.7:.16*Math.cos(t*33+v))
           .lerp(amber,THREE.MathUtils.smoothstep(t,.70,1));
      if(spot<.73)shade.lerp(spot<.35?root:amber,.93);
      if(spot<.15||k===12)shade.copy(ivory);
      if(!m&&k<8)shade.lerp(stripe,.66);
      colors.push(shade.r,shade.g,shade.b);
      const j=start+k*7+m+3;
      if(k<12&&m<3)indices.push(j,j+7,j+1,j+1,j+7,j+8);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.morphAttributes.position=[new THREE.Float32BufferAttribute(open,3)];
  geo.setIndex(indices);geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.5,metalness:.08});
  const plume=new THREE.Mesh(geo,mat);
  plume.name='courtship-fan';
  plume.raycast=()=>{}; // preserve the true editable surface and organ picks
  return plume;
}

export function syncMantle(model: THREE.Group, g:Genome, land:boolean, time:number, speed:number, signal=0) {
  let plume=model.userData.mantle as ReturnType<typeof makeMantle> | undefined;
  if(!land){ if(plume)plume.visible=false; return; }
  if(!plume){
    plume=makeMantle(g);
    model.userData.visual.add(plume);
    model.userData.mantle=plume;
  }
  plume.visible=true;
  const stride=THREE.MathUtils.clamp(speed/4,0,1);
  plume.morphTargetInfluences![0]=THREE.MathUtils.clamp(.18+.06*Math.sin(time*1.9)-stride*.13+stride*.07*Math.cos(time*7)+signal*.84,0,1);
  plume.material.emissive.setHex(0xfdb65a).multiplyScalar(.016+.16*signal);
}
