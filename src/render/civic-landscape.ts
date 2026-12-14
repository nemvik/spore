import * as THREE from 'three';
import { CITY_SQUARE_RADIUS, cityHall, cityLot, fieldDecorations } from '../game/city-spatial';
import { CITY_BUILDINGS } from '../game/city-economy';
import type { City } from '../game/cities';
import { fieldGround, type FieldLocation } from '../game/planet-travel';
import type { AtlasCell } from '../game/planet-geography';
import { biomeStyle } from '../ui/home-planet';
import type { Detail } from './command-style';

/** Color the existing topography once, on entry. Buildings shade only the ground;
 * no per-pixel noise, shadow maps or additional simulation/selection entities. */
export function civicLandscape(scene: THREE.Scene, field: FieldLocation, cell: AtlasCell, seed: number, city: City | null | undefined, quality: Detail) {
  const segments = quality === 'low' ? 64 : quality === 'high' ? 128 : 96;
  const ground = new THREE.PlaneGeometry(156,156,segments,segments);
  ground.rotateX(-Math.PI/2);
  const position = ground.getAttribute('position');
  const colors = new THREE.BufferAttribute(new Float32Array(position.count*3),3);
  const base = new THREE.Color(biomeStyle[cell.biome].color);
  const shade = new THREE.Color(0x17304b), sun = new THREE.Color(0xe4c782);
  const vegetation = cell.biome === 'rainforest' || cell.biome === 'grassland';
  const blue = new THREE.Color(vegetation ? 0x18505a : 0x325574);
  const sample = new THREE.Color();
  const footprints = city ? [cityHall(city.address.position), ...(city.economy?.buildings ?? []).map(b =>
    ({ ...cityLot(city,b.lot)!, radius: CITY_BUILDINGS[b.kind].radius }))] : [];
  for (let i=0;i<position.count;i++) {
    const x = position.getX(i), z = position.getZ(i), y = fieldGround(seed,cell,x,z);
    position.setY(i,y);
    const swale = Math.sin(.095*x+Math.cos(.27*z))*.5 + Math.cos(.17*z-.08*x)*.3 + Math.sin(.6*z+.24*x)*.2;
    const vein = Math.sin(.46*x+.3*z)*Math.cos(.28*z-.19*x);
    sample.copy(base).lerp(blue, .40 - .25*swale).lerp(sun, .06+.055*vein).multiplyScalar(.69 + .12*swale + .05*vein);
    for (const p of footprints) {
      const dx = x-p.x, dz = z-p.z;
      if (Math.abs(dx)>9 || Math.abs(dz)>9) continue;
      const pad = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx,dz),p.radius,p.radius+2.2);
      const shadow = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx-1.6,dz+1.1),p.radius*.7,p.radius+2.3);
      sample.lerp(sun,.45*pad).lerp(shade,.74*shadow);
    }
    colors.setXYZ(i,sample.r,sample.g,sample.b);
  }
  ground.setAttribute('color',colors); ground.computeVertexNormals();
  scene.add(new THREE.Mesh(ground, new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})));

  // Real decoration footprint and height, one batch instead of ~60 isolated calls.
  const sites = fieldDecorations(field,cell);
  if (!sites.length) return null;
  const geo = vegetation ? new THREE.ConeGeometry(1,1,6) : new THREE.DodecahedronGeometry(1);
  const points = geo.getAttribute('position');
  const tint = new THREE.BufferAttribute(new Float32Array(points.count*3),3);
  const low = new THREE.Color(vegetation ? 0x174252 : 0x4e5e71);
  const high = new THREE.Color(vegetation ? 0xa2c971 : 0xe7c991);
  for (let i=0;i<points.count;i++) {
    sample.copy(low).lerp(high,THREE.MathUtils.clamp(.5 + points.getY(i)*(vegetation ? .95 : .53),0,1));
    tint.setXYZ(i,sample.r,sample.g,sample.b);
  }
  geo.setAttribute('color',tint);
  const batch = new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}),sites.length);
  const pose = new THREE.Object3D();
  sites.forEach(({x,z,radius,index},i) => {
    const height = cell.biome === 'rainforest' ? 7 : 1.5;
    pose.position.set(x,fieldGround(seed,cell,x,z) + (vegetation ? height*.5 : .6),z);
    pose.scale.set(radius, vegetation ? height : radius,radius);
    pose.rotation.y = index*2.4; pose.updateMatrix();
    batch.setMatrixAt(i,pose.matrix);
  });
  scene.add(batch);
  return batch;
}

/** Radial paving in the existing traversable area. The last course carries
 * the actual owner colour and follows ground height, even on a slope. */
export function civicPlaza(origin:{x:number;y:number;z:number}, owner:string, seed:number, cell:AtlasCell) {
  const segments = 48;
  const geometry = new THREE.RingGeometry(0,CITY_SQUARE_RADIUS,segments,7);
  geometry.rotateX(-Math.PI/2);
  const vertices = geometry.getAttribute('position');
  const tint = new THREE.BufferAttribute(new Float32Array(vertices.count*3),3);
  const courses = [0xffe6aa,0xe6b678,0x557178,0xe7b579,0xe6c78e,0xf5dfaa,0x284653,owner].map(color=>new THREE.Color(color));
  for (let i=0;i<vertices.count;i++) {
    const row = Math.floor(i/(segments+1)), col = i%(segments+1);
    const streak = col%6===0 && (row===3 || row===4);
    const color = streak ? courses[2] : courses[row];
    tint.setXYZ(i,color.r,color.g,color.b);
    vertices.setY(i,fieldGround(seed,cell,origin.x+vertices.getX(i),origin.z+vertices.getZ(i))-origin.y+.08);
  }
  geometry.setAttribute('color',tint); geometry.computeVertexNormals();
  const pavement = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}));
  pavement.position.set(origin.x,origin.y,origin.z);
  return pavement;
}

/** The hall is the landmark, not a second goal. One draw for all inset windows. */
export function hallWindows() {
  const geometry = new THREE.CylinderGeometry(2.435,2.435,1.3,12,1,true,0,.24);
  const mesh = new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({color:0xffdf91}),12);
  for (let i=0;i<12;i++) mesh.setMatrixAt(i,new THREE.Matrix4().makeRotationY((i+.5)*Math.PI/6-.12));
  return mesh;
}
