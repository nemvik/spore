import * as THREE from 'three';
import { creatureSurfacePoint } from '../game/creature-anatomy';
import type { ResolvedLimb } from '../game/creature-anatomy';
import type { CreatureGenome, Vec3 } from '../game/types';

/** Same surface and UV convention used for anatomy and editor picking. */
export function createCreatureSurface(g: CreatureGenome): THREE.BufferGeometry {
  const positions:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[];
  const rings=96,sides=48,skin=g.body.skin;
  // The dorsal mantle, paired flank marks and pale ventral surface follow
  // the authored spine. Bake once, without changing the editable skin or UVs.
  const primary=new THREE.Color().setHSL(g.hue/360,.84,.225);
  const secondary=new THREE.Color().setHSL(skin.secondaryHue/360,.77,.63);
  const pearl=new THREE.Color(0xe4f3d9), pigment=new THREE.Color();
  const frequency=(5+g.pattern)*skin.patternScale*Math.PI*2;
  const scales=Math.round(7*skin.patternScale);
  for(let i=0;i<=rings;i++){
    const axial=-Math.cos(i/rings*Math.PI),v=(axial+1)/2;
    const mask=THREE.MathUtils.smoothstep(1-axial*axial,0,.32);
    for(let j=0;j<=sides;j++){
      // Both UV edges and every copy of a pole must close without a seam.
      const u=j/sides,angle=j===sides?0:u*Math.PI*2,point=creatureSurfacePoint(g,axial,angle);
      positions.push(point.x,point.y,point.z);uv.push(u,v);
      const y=Math.cos(angle), back=THREE.MathUtils.smoothstep(y,-.16,.84);
      const phase=v*frequency+2.6*y+.55*Math.cos(4*angle);
      const bead=Math.max(0,Math.cos(phase)*.5+.5)*Math.max(0,Math.cos(angle*6)*.5+.5);
      const stripe=g.pattern===0?THREE.MathUtils.smoothstep(bead,.5,.89)
        :g.pattern===1?THREE.MathUtils.smoothstep(Math.sin(phase),.05,.72)
        :g.pattern===2?THREE.MathUtils.smoothstep(bead,.31,.63)
        :1-THREE.MathUtils.smoothstep(Math.abs(Math.cos(phase+Math.sin(angle*15)*.64)),.05,.5);
      const band=Math.max(0,1-Math.abs(y-.32-.10*Math.sin(phase)) * 5);
      const fleck=Math.max(0,Math.sin(phase+.85))*band;
      const grain=Math.cos(scales*angle)*Math.sin(v*scales*9);
      const relief=skin.finish==='smooth'?0:skin.finish==='pebbled'?
        grain*grain*.25-.08:THREE.MathUtils.smoothstep(Math.abs(grain),0,.22)*.33-.22;
      const pattern=skin.contrast*mask;
      pigment.copy(primary)
        .multiplyScalar(1-.55*back*mask+relief*mask)
        .lerp(secondary,Math.min(1,pattern*(stripe*(.55+back*.8)+fleck)))
        .lerp(pearl,mask*.44*THREE.MathUtils.smoothstep(-y,.1,.86)+pattern*fleck*fleck*.52);
      colors.push(pigment.r,pigment.g,pigment.b);
      if(i<rings&&j<sides){const k=i*(sides+1)+j;indices.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const normals=geometry.getAttribute('normal');
  for(let i=0;i<=rings;i++){
    const first=i*(sides+1),last=first+sides;
    const normal=i===0||i===rings?new THREE.Vector3(0,0,i===0?-1:1):new THREE.Vector3(normals.getX(first)+normals.getX(last),normals.getY(first)+normals.getY(last),normals.getZ(first)+normals.getZ(last)).normalize();
    if(i===0||i===rings)for(let j=first;j<=last;j++)normals.setXYZ(j,normal.x,normal.y,normal.z);
    else {normals.setXYZ(first,normal.x,normal.y,normal.z);normals.setXYZ(last,normal.x,normal.y,normal.z);}
  }
  return geometry;
}

type LimbMaterials={skin:THREE.Material;detail:THREE.Material;sole:THREE.Material};
function ellipsoid(parent:THREE.Object3D,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number):THREE.Mesh{
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),material);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

/** Rounded muscle bellies taper to a tendon rather than a pointed cone.
 * The open ends sit entirely inside the joint caps. */
function limbSegment(root: number, tip: number): THREE.BufferGeometry {
  return new THREE.LatheGeometry([
    new THREE.Vector2(root*.93,-.5), new THREE.Vector2(root,-.31),
    new THREE.Vector2(root*.66+tip*.24,-.05), new THREE.Vector2(tip*.68,.31),
    new THREE.Vector2(tip*.90,.5),
  ], 10);
}

/** All coordinates and end sizes have already been scaled and reflected by anatomy. */
export function createCreatureLimb(limb: ResolvedLimb, materials: LimbMaterials): THREE.Group {
  const group=new THREE.Group();group.name='creature-limb';group.userData.partId=limb.partId;group.userData.side=limb.side;
  const bones:THREE.Mesh[]=[],joints:THREE.Mesh[]=[];
  for(let i=0;i<limb.points.length;i++){
    const radius=limb.radii[Math.max(0,i-1)];
    const joint=ellipsoid(group,i===0?materials.skin:materials.detail,0,0,0,radius,radius,radius);
    joint.name='creature-joint';joint.userData.jointIndex=i;joints.push(joint);
    if(i){
      const bone=new THREE.Mesh(limbSegment(limb.radii[Math.max(0,i-2)],radius),materials.skin);
      bone.name='creature-bone';bone.castShadow=true;bone.receiveShadow=true;group.add(bone);bones.push(bone);
    }
  }
  const end=new THREE.Group();group.add(end);
  if(limb.end.kind!=='none'){
    const size=limb.end.scale;end.userData.style=limb.end.style;end.userData.kind=limb.end.kind;
    if(limb.end.kind==='foot'){
      end.name='creature-foot';end.userData.style=limb.end.style;
      // The sole's lowest vertex is exactly the IK endpoint (Y=0).
      ellipsoid(end,materials.sole,0,.055*size,.07*size,.19*size,.055*size,.25*size);
      ellipsoid(end,materials.skin,0,.10*size,.025*size,.145*size,.07*size,.15*size);
      for(let i=-1;i<=1;i++){
        const claw=limb.end.style==='claw';
        const toe=ellipsoid(end,claw?materials.detail:materials.skin,i*.11*size,.045*size,(claw?.29:.23)*size,.052*size,.045*size,(claw?.18:.095)*size);
        toe.name=claw?'creature-claw':'creature-toe';toe.rotation.y=-i*.20;
      }
    }else if(limb.end.style==='palm'){
      end.name='creature-hand';ellipsoid(end,materials.skin,0,-.07*size,0,.15*size,.18*size,.075*size);
      for(let i=0;i<4;i++){const finger=ellipsoid(end,materials.detail,(i-1.5)*.067*size,-.25*size,.025*size,.035*size,.14*size,.04*size);finger.userData.finger=i-1.5;}
      ellipsoid(end,materials.detail,limb.side*.17*size,-.10*size,.04*size,.065*size,.10*size,.045*size);
    }else{
      end.name='creature-pincer';ellipsoid(end,materials.skin,0,-.05*size,0,.17*size,.13*size,.10*size);
      for(const side of [-1,1]){
        const finger=ellipsoid(end,materials.detail,side*.14*size,-.22*size,0,.085*size,.23*size,.09*size);finger.rotation.z=-side*.35;finger.userData.finger=side;
      }
    }
  }
  group.userData.footRadius=limb.end.kind==='foot'?limb.radii.at(-1):0;
  group.userData.bones=bones;group.userData.joints=joints;group.userData.end=end;
  poseCreatureLimb(group,limb.points);return group;
}
const up=new THREE.Vector3(0,1,0), direction=new THREE.Vector3(), previous=new THREE.Vector3();
export function poseCreatureLimb(group:THREE.Group,points:Vec3[],gesture=0):void{
  const bones=group.userData.bones as THREE.Mesh[],joints=group.userData.joints as THREE.Mesh[];
  points.forEach((p,i)=>{
    joints[i].position.set(p.x,p.y+(i===points.length-1?group.userData.footRadius:0),p.z);
    if(!i)return;
    const a=joints[i-1].position,b=joints[i].position,bone=bones[i-1];
    // Follow the rendered ankle rather than the floor target. Bending the
    // joint compresses the muscle, never the solver's chain or sole position.
    direction.subVectors(b,a);
    bone.position.lerpVectors(a,b,.5);
    const length=direction.length();
    direction.normalize();
    const flex=i>1?Math.max(0,1-previous.dot(direction))*.065:0;
    bone.scale.set(.93+flex,length,.93+flex);
    bone.quaternion.setFromUnitVectors(up,direction);
    previous.copy(direction);
  });
  const end=group.userData.end as THREE.Group,phase=Math.min(1,Math.max(0,gesture));
  if(end.userData.kind==='hand')for(const finger of end.children){const side=finger.userData.finger;if(side===undefined)continue;finger.rotation.z=end.userData.style==='palm'?side*.12*phase:-side*(.35+.22*phase);}
  const p=points.at(-1)!;(group.userData.end as THREE.Group).position.set(p.x,p.y,p.z);group.userData.points=points;
}

/** A conservative framing sphere around anatomy, with room for face and end details. */
export function creaturePresentationBounds(bounds:{min:Vec3;max:Vec3}):{center:THREE.Vector3;radius:number}{
  const box=new THREE.Box3(new THREE.Vector3(bounds.min.x,bounds.min.y,bounds.min.z),new THREE.Vector3(bounds.max.x,bounds.max.y,bounds.max.z));
  return {center:box.getCenter(new THREE.Vector3()),radius:box.getSize(new THREE.Vector3()).length()/2+.4};
}
