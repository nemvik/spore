import * as THREE from 'three';
import { Craft } from './civic-craft';

const basalt=0x152637, bronze=0xac6428, gold=0xf5b554, windowBlue=0x104462;

/** A single batch for the pilot's lantern. Glass is painted with a graded
 * horizon rather than transparent, so the hull can't show through it. */
export function pilotLantern(paint:THREE.Color){
  const f=new Craft(false);
  const enamel=paint.getHex();
  f.turn([[.46,-.08,basalt],[.58,.09,basalt],[.63,.13,bronze],[.61,.17,gold],
    [.59,.21,enamel],[.58,.27,basalt],[.574,.29,windowBlue],[.54,.48,0x228497],
    [.52,.54,0x83cecd],[.51,.56,basalt],[.56,.59,basalt],[.59,.63,gold],
    [.59,.655,bronze],[.5,.71,enamel],[.31,.75,enamel],[.26,.75,basalt],
    [.24,.76,gold],[.17,.77,windowBlue],[0,.8,0x66d2cd]],16,{width:.84,lean:-.1});
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, x=Math.sin(a),z=Math.cos(a);
    f.turn([[.037,.19,bronze],[.025,.26,basalt],[.025,.55,basalt],[.045,.59,gold]],
      5,{x:x*.5,z:z*.596-.028,angle:a,lean:-.22});
  }
  return f.finish('pilot-lantern');
}

/** One continuous swept foil with a painted leading edge, sections of
 * coloured enamel and raised tips. Both wings share the same draw. */
export function sweptWing(radius:number,length:number,paint:THREE.Color){
  const points:number[]=[],colors:number[]=[],faces:number[]=[];
  const rib=[[-.5,0],[-.33,.047],[.24,.08],[.5,.015],[.34,-.037],[-.27,-.043]];
  const sections:[number,number,number,number][]=[
    [-.42,.97,0,basalt],[.01,.92,0,bronze],[.06,.9,0,gold],[.09,.88,0,paint.getHex()],
    [.67,.69,.07,paint.getHex()],[.7,.67,.085,basalt],[.81,.61,.12,basalt],
    [.83,.60,.13,gold],[.88,.55,.16,gold],[.9,.52,.18,basalt],[1,.27,.39,0x6bb4ae],[1.01,0,.4,0xffdb94],
  ];
  for(const sign of [-1,1]){
    for(const [j,[reach,chord,rise,tint]] of sections.entries()){
      const start=points.length/3;
      for(const [i,[z,y]] of rib.entries()){
        const col=new THREE.Color(i===3?gold:tint).multiplyScalar(i>3?.45:1);
        colors.push(col.r,col.g,col.b);
        points.push(sign*(radius+reach),-.14+rise+y*chord,-.24*length-reach*.52+z*chord);
        if(!j)continue;
        const p=start+i,q=start+(i+1)%rib.length;
        const tri=[p-rib.length,p,q,q,q-rib.length,p-rib.length];
        faces.push(...(sign>0?tri.reverse():tri));
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.26,roughness:.48}));
  mesh.name='swept-wing';mesh.castShadow=true;mesh.receiveShadow=true;
  return mesh;
}
