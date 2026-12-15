import * as THREE from 'three';
import type { GameState } from '../game/types';
import type { PlanetBiome } from '../game/era-types';
import { groundHeight } from '../game/random';

/** Colour the existing highland barrier once on habitat rebuild. Only vertex
 * colours change: camera fades, raycasts and collision silhouettes stay intact. */
export function finishPlanetBasalt(root: THREE.Group, state: GameState): void {
  if (state.stage !== 5 || state.planet?.version !== 2 || state.machines?.version !== 2) return;
  const ids = new Set(state.machines.barrierIds);
  const deep = new THREE.Color(0x142444), ledge = new THREE.Color(0x698891);
  const mineral = new THREE.Color(0xb7af8e), tint = new THREE.Color();
  for (const node of root.children) {
    const id = node.userData.obstacleId;
    if (!ids.has(id)) continue;
    const rock = state.world.obstacles.find(o => o.id === id && o.kind === 'rock');
    if (!rock) continue;
    for (const child of node.children) {
      if (!(child instanceof THREE.Mesh) || !(child.material instanceof THREE.MeshStandardMaterial)) continue;
      const pos = child.geometry.getAttribute('position');
      const colors = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
      for (let i = 0; i < pos.count; i++) {
        const h = pos.getY(i) / rock.height;
        const strata = Math.sin(id * 1.71 + h * 13 + pos.getX(i) * .63 + pos.getZ(i) * .44);
        tint.copy(deep).lerp(ledge, .12 + h * .65 + .16 * strata)
          .lerp(mineral, Math.max(0, h - .72) * (1.3 + strata));
        colors.setXYZ(i, tint.r, tint.g, tint.b);
      }
      child.geometry.setAttribute('color', colors);
      child.material.vertexColors = true;
      child.material.color.setHex(0xffffff);
    }
  }
}

/** One batched, unpickable fringe per biome. No stateful RNG or texture.
 * Sparse growth hugs its actual soil; nothing is spawned into the simulation. */
export function biomeFringe(biome: PlanetBiome) {
  const pos: number[] = [], rgb: number[] = [], indices: number[] = [];
  const level=biome.level;
  const wind:number[]=[], foot:number[]=[];
  const base = groundHeight(biome.pos.x, biome.pos.z, 2);
  const dark=new THREE.Color(0x102e3d), stem=new THREE.Color(0x388b72), vein=new THREE.Color(0xc4e875);
  const bud=new THREE.Color([0,0xe54d51,0xdc5d12,0x765ad7][level]);
  const lip=new THREE.Color([0,0xffdb94,0xffdc48,0x78fff7][level]);
  const leaf=new THREE.Color([0,0x23afa0,0x839638,0x146b98][level]), col=new THREE.Color();
  // Each blade folds along a central vein. The coast has low spreading
  // flowers, the basin has upright fans and the alpine leaves curl inward.
  function blade(x:number,y:number,z:number,a:number,origin:number,r:number,h:number,breadth:number,flower:boolean){
    for(let i=0;i<=5;i++){
      const t=i/5,arc=Math.sin(Math.PI*t),face=a+.18*Math.sin(a)*t;
      const dx=Math.cos(face),dz=Math.sin(face);
      const reach=r*(t+(flower&&level===3?.3:.06)*arc);
      const bend=flower?-.19:level===1?.37:.16;
      const width=breadth*(.009+Math.pow(arc,.66));
      const k=pos.length/3;
      for(const side of [-1,0,1]){
        const rise=origin+h*t+bend*r*arc+width*(side===0?.34:.12*Math.sin(a)*side);
        pos.push(x+dx*reach-side*dz*width,y+rise,z+dz*reach+side*dx*width);
        foot.push(y);wind.push(Math.max(0,rise));
        if(flower)col.copy(bud).lerp(lip,Math.min(1,t*t+.21*arc));
        else col.copy(dark).lerp(leaf,t*.8+.36*arc).lerp(vein,.48*t**3);
        col.multiplyScalar((side===0?1.12:side>0?.56:.78)*(.92+.15*Math.sin(a)));
        rgb.push(col.r,col.g,col.b);
      }
      if(i)for(const p of [k,k+1])indices.push(p-3,p-2,p, p,p-2,p+1);
    }
  }
  function bloom(x:number,y:number,z:number,a:number,h:number){
    for(let i=0;i<6;i++)blade(x,y,z,a+i*Math.PI/3,-.05,h*(level===1?.76:.43),h*(.57+.26*Math.cos(i*5)),.19*h,false);
    for(let i=0;i<=5;i++){
      const t=i/5, radius=h*(i<3?.043:i===3?.19:i===4?.145:.008);
      const height=h*[-.07,.59,.79,.87,.96,1.08][i];
      col.copy(i===0?dark:i<3?stem:i===3?bud:lip);
      const k=pos.length/3;
      for(let j=0;j<7;j++){
        const angle=a+j*Math.PI*2/7;
        pos.push(x+radius*Math.cos(angle),y+height,z+radius*Math.sin(angle));
        foot.push(y);wind.push(Math.max(0,height));
        const l=.78+.21*Math.cos(angle);rgb.push(col.r*l,col.g*l,col.b*l);
        const p=k+j,q=k+(j+1)%7;
        if(t)indices.push(p-7,q-7,p,p,q-7,q);
      }
    }
    const petals=level===2?9:6;
    for(let i=0;i<petals;i++){
      const u=i*Math.PI*2/petals;
      const angle=level===2?a+1.97*(i/(petals-1)-.5):a+u;
      const lift=level===1?.2:level===2?.29+.42*Math.abs(Math.sin(u/2)):.59;
      blade(x,y,z,angle,h*.79,h*(level===3?.32:.48),h*(lift+.073*Math.cos(i*4)),h*(level===2?.06:.14),true);
    }
  }
  for (let clump = 0; clump < 44; clump++) {
    const a = clump * 2.399963 + biome.id * 1.14;
    // The T3 ridge occupies a circle at r=8 with 2.2-wide collision radii.
    // Put the roots outside the rock, not just outside the r=9 biome ring.
    const distance = (biome.level === 3 ? 11.6 : 9.8) + .55 * Math.cos(37 * a);
    const x = Math.cos(a) * distance, z = Math.sin(a) * distance;
    if (Math.abs(x) < 2.7 && Math.abs(z) > 7) continue; // keep the tier and health markings clear
    const y = groundHeight(biome.pos.x + x, biome.pos.z + z, 2) - base;
    if(clump%3===0) bloom(x,y,z,a,1.1+level*.81+.56*Math.sin(a*7));
    for (let blade = 0; blade < 5; blade++) {
      const t = a + blade * 2.4, dx = Math.cos(t), dz = Math.sin(t);
      const h = .51 + .35 * Math.cos(5 * t) + biome.level * .14;
      const i = pos.length / 3;
      pos.push(x,y-.05,z, x+dx*.32-dz*.13,y+h*.54,z+dz*.32+dx*.13,
        x+dx*.32+dz*.13,y+h*.54,z+dz*.32-dx*.13, x+dx*.69,y+h,z+dz*.69);
      foot.push(y,y,y,y); wind.push(0,h*.54,h*.54,h);
      indices.push(i,i+1,i+2, i+2,i+1,i+3);
      rgb.push(.014,.083,.101, .025,.32,.27, .071,.48,.30);
      if (blade === 2) rgb.push(.98,.72,.24);
      else rgb.push(.43,.88,.54);
    }
  }
  // A recovering food chain leaves a visible belt of reeds below the ridge.
  // Feather the edges in the prevailing wind. The long streaks stay legible
  // from cruising height, with the working circle free for land machines.
  const blades=new THREE.Color(), glint=new THREE.Color();
  const sky=new THREE.Color([0,0x93ee91,0xf6c84c,0x66e9b5][level]);
  const step=2.39996323;
  for(let patch=0;patch<46;patch++){
    const angle=patch*step+biome.id*.43;
    const reach=14.6+Math.pow(.5+.5*Math.sin(13*patch+level),1.3)*15;
    const x0=reach*Math.cos(angle),z0=reach*Math.sin(angle);
    const bend=.3+.65*Math.sin(x0*.18+z0*.31);
    const petals=patch%3===0;
    for(let i=0;i<18;i++){
      const radius=Math.sqrt(i/17), phase=step*i+patch;
      const along=radius*Math.cos(phase)*5.8,across=radius*Math.sin(phase)*2.1;
      const x=x0+along*Math.cos(bend)-across*Math.sin(bend);
      const z=z0+along*Math.sin(bend)+across*Math.cos(bend);
      const worldX=biome.pos.x+x, worldZ=biome.pos.z+z;
      if(Math.hypot(x,z)<13.3||Math.max(Math.abs(worldX),Math.abs(worldZ))>77||worldZ>53)continue;
      const y=groundHeight(worldX,worldZ,2)-base-.08;
      const h=(1.74-.94*radius)*(.83+.29*Math.sin(i+angle));
      blades.copy(leaf).lerp(sky,.33+.27*Math.cos(phase*.3));
      glint.copy(petals&&i%3===0?lip:sky);
      // Share a root and grounded colour across all four blades.
      const root=pos.length/3;
      pos.push(x,y,z);foot.push(y);wind.push(0);rgb.push(dark.r,dark.g,dark.b);
      for(let j=0;j<4;j++){
        const a=phase+j*step,dx=Math.cos(a),dz=Math.sin(a);
        const size=h*(.84+.24*Math.cos(i+3*j)), r=size*.52, span=.21*size;
        const k=pos.length/3;
        pos.push(x+dx*r-dz*span,y+size*.6,z+dz*r+dx*span,
          x+dx*r+dz*span,y+size*.6,z+dz*r-dx*span, x+1.6*dx*r+.42,y+size,z+1.6*dz*r);
        foot.push(y,y,y);wind.push(.66*size,.66*size,size);
        rgb.push(blades.r*.55,blades.g*.55,blades.b*.55,
          blades.r,blades.g,blades.b,glint.r,glint.g,glint.b);
        indices.push(root,k,k+1,k+1,k,k+2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geometry.setAttribute('heightFromRoot',new THREE.Float32BufferAttribute(wind,1));
  geometry.setAttribute('rootY',new THREE.Float32BufferAttribute(foot,1));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const breeze={value:0},vigor={value:1};
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=breeze;shader.uniforms.vigor=vigor;
    shader.vertexShader=`attribute float heightFromRoot;
      attribute float rootY;
      uniform float breeze, vigor;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed = vec3(position);
        vec3 anchor = (modelMatrix*vec4(position.x,rootY,position.z,1.)).xyz;
        float sight = smoothstep(1.7,5.2,distance(cameraPosition,anchor));
        float flutter = sin(.91*anchor.x+.71*anchor.z+breeze*1.4);
        transformed.y = rootY+(position.y-rootY)*vigor*sight;
        transformed.xz += vec2(.041,.024)*heightFromRoot*flutter*sight;
      `);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'biome-fringe';mesh.raycast = () => {};
  return Object.assign(mesh,{grow(time:number,strength:number){
    breeze.value=time;
    vigor.value=.46+.54*THREE.MathUtils.clamp(strength,0,1);
    material.color.setScalar(.54+.46*vigor.value);
  }});
}
