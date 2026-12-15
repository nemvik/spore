import * as THREE from 'three';
import type { Settings, Vec3 } from '../game/types';
import { groundHeight } from '../game/random';

export type Detail = Settings['quality'];

/**
 * One draw, even when the whole roster is selected. The wedge points along the
 * unit's real local +Z, inside the rim so it cannot hide the health strip.
 * Unlike a range circle the two dark keylines read on pale ground as well.
 */
export function commandRing(parent: THREE.Group, radius: number, color: number): THREE.Mesh {
  const segments = 48;
  const geometry = new THREE.RingGeometry(radius - .10, radius + .2, segments, 3);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let row = 0; row <= 3; row++) {
    for (let i = 0; i <= segments; i++) {
      const index = row * (segments + 1) + i;
      const front = Math.max(0, 1 - Math.abs(i - 3 * segments / 4) / 2);
      const spoke = i % (segments / 4) === 0;
      const r = radius + [-.10, -.01, .11, .20][row] - front * (row <= 1 ? .42 : .12)
        + (spoke && row >= 2 ? .14 : 0);
      const angle = i * Math.PI * 2 / segments;
      position.setXYZ(index, r * Math.cos(angle), 0, -r * Math.sin(angle));
      const edge = row === 0 || row === 3;
      colors.setXYZ(index, edge ? .008 : 1, edge ? .025 : 1.15, edge ? .065 : 1.13);
    }
  }
  geometry.setAttribute('color', colors);
  const node = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color, vertexColors: true, transparent: true, opacity: .98, depthWrite: false,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2,
    toneMapped: false, forceSinglePass: true,
  }));
  node.name = 'selection-ring'; node.userData.groundOverlay=true; node.raycast = () => {}; parent.add(node);
  return node;
}

/** Terrain height is a pure function of (x, z, stage). Cache stationary overlays;
 * each mesh owns its geometry, so moving a unit cannot disturb another ring. */
export function drapeOverlay(node: THREE.Mesh, origin: Vec3, heading: number, stage: number, offset: number): void {
  const cache = node.userData.drape;
  if (cache && cache.x === origin.x && cache.y === origin.y && cache.z === origin.z &&
    cache.heading === heading && cache.stage === stage && cache.offset === offset &&
    cache.dx === node.position.x && cache.dy === node.position.y && cache.dz === node.position.z) return;
  const pose = cache ?? (node.userData.drape = {});
  pose.x = origin.x; pose.y = origin.y; pose.z = origin.z; pose.heading = heading;
  pose.stage = stage; pose.offset = offset;
  pose.dx = node.position.x; pose.dy = node.position.y; pose.dz = node.position.z;
  const vertices = node.geometry.getAttribute('position'), cos = Math.cos(heading), sin = Math.sin(heading);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) + node.position.x, z = vertices.getZ(i) + node.position.z;
    vertices.setY(i, groundHeight(origin.x + cos*x + sin*z, origin.z - sin*x + cos*z, stage) + offset - origin.y - node.position.y);
  }
  vertices.needsUpdate = true; node.geometry.computeBoundingSphere();
}

/** A split end, stitched hem and a soft fold, anchored to the existing pole.
 * Keep the original material: the hue still follows actual disposition/owner. */
export function wovenFlag(width: number, height: number, fabric: THREE.MeshStandardMaterial) {
  const geometry = new THREE.BoxGeometry(width, height, .055, 7, 4);
  const points = geometry.getAttribute('position');
  const colors = new THREE.BufferAttribute(new Float32Array(points.count * 3), 3);
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / width + .5, v = 2 * points.getY(i) / height;
    points.setX(i, points.getX(i) - .22 * width * Math.pow(u, 5) * (1 - Math.abs(v)));
    const edge = u < .05 || u > .94 || Math.abs(v) > .95;
    colors.setXYZ(i, edge ? .25 : 1, edge ? .39 : 1, edge ? .46 : 1);
  }
  geometry.setAttribute('color', colors);
  const material = fabric.clone();
  material.vertexColors = true; material.roughness = .86;
  material.color = fabric.color; material.emissive = fabric.emissive;
  const flag = new THREE.Mesh(geometry, material);
  flag.castShadow = true; flag.receiveShadow = true;
  // Include maximum fold displacement in culling, even on a completely still first frame.
  geometry.computeBoundingSphere(); geometry.boundingSphere!.radius += .3;
  const original = points.array.slice();
  let lastTime = NaN;
  function update(time: number) {
    material.emissiveIntensity = fabric.emissiveIntensity;
    if (time === lastTime) return;
    lastTime = time;
    for (let i = 0; i < points.count; i++) {
      const u = original[3*i] / width + .5;
      const wave = time * 2.8 - u * 5;
      points.setY(i, original[3*i+1] + u * (.065 * Math.cos(wave) - .09));
      points.setZ(i, original[3*i+2] + u * .21 * Math.sin(wave));
    }
    points.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return { flag, update };
}

/** One indexed roof. Corrugated overlapping courses, amber binding and inlaid
 * ridge stripes read from a command camera without adding any draw calls. */
export function canopyGeometry(workshop: boolean, industrial = false, simple = false): THREE.BufferGeometry {
  const segments = simple ? 16 : workshop ? 32 : 48;
  const rows = [
    [1, 0, 0x4a2d37], [.99, .075, 0xf5a961], [.86, .21, 0xbb503c],
    [.86, .22, 0x6a3440], [.89, .26, 0xe9874f], [.67, .46, 0xb94f42],
    [.67, .47, 0x583442], [.70, .5, 0xf3b160], [.58, .62, 0xffcd83],
    [.54, .65, 0x163a47], [.56, .68, 0x57b8ae], [.19, .94, 0x1d596c],
    [.18, .97, 0xffbc53], [.001, 1, 0xffdc86],
  ];
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  for (const [j, [radius, height, color]] of rows.entries()) {
    const forged = [0x12202c,0xffca68,0x345868,0x121f2b,0x14867e,0x173144,0x091928,
      0x79c4b1,0x21646c,0x122532,0xffc364,0xa65d2e,0x231e35,0xffb03f];
    const tint = new THREE.Color(industrial ? forged[j] : color);
    for (let i=0; i<segments; i++) {
      const a = i * 2 * Math.PI / segments;
      const square = workshop ? Math.SQRT1_2 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : 1;
      const crease = i % (workshop ? 8 : 4) === 0;
      const r = radius * (workshop ? 2.90 : 2.36) * square * (crease ? 1.035 : i % 2 ? .98 : 1);
      const flute=Math.cos(a*(industrial?4:8));
      const lift=(industrial ? 0 : flute*.13*radius);
      positions.push(r * Math.sin(a), (height - .5) * (workshop ? 1.25 : 1.8)+lift, r * Math.cos(a) * (workshop ? .83 : 1));
      const k = industrial && i%4===0 ? .35 : crease ? 1.42 : i%2 ? .54 : 1;
      colors.push(tint.r*k, tint.g*k, tint.b*k);
      if (j > 0) {
        const p = (j-1)*segments+i, q = (j-1)*segments+(i+1)%segments;
        indices.push(p,q,p+segments,q,q+segments,p+segments);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}

/** Seed-shaped copper inlays mark the existing traversable area around
 * a home without adding more commands, occupants or collision geometry. */
export function lodgeShadow(parent: THREE.Group, industrial = false): THREE.Mesh {
  const rows = [
    [.01,0x192036,.87],[1.68,0x241d24,.95],[2.13,0x18202d,.95],
    [2.26,0x5e4430,.96],[2.43,0xe6984a,.94],[2.54,0x272d3e,.97],
    [2.63,0x202c38,.94],[3.07,0x816248,.76],[3.27,0xd78d48,.70],
    [3.38,0x29443c,.64],[3.96,0x2d5042,.28],[4.62,0x1e4942,.13],[5.16,0x22433c,0],
  ];
  const sides=48;
  const geo = new THREE.RingGeometry(.01, 5.2, sides, rows.length-1);
  geo.rotateX(-Math.PI/2);
  const position=geo.getAttribute('position'), colors=new THREE.BufferAttribute(new Float32Array(position.count*4),4);
  const ink=new THREE.Color();
  for(let i=0;i<position.count;i++){
    const row=Math.floor(i/(sides+1)), col=i%(sides+1), angle=col*2*Math.PI/sides;
    const [base,color,alpha]=rows[row];
    const k=industrial ? 8 : 6, wave=Math.cos(k*angle);
    const r=base+(industrial ? .09 : .21)*wave*Math.min(1,Math.max(0,(row-3)*.33));
    position.setXYZ(i,r*Math.cos(angle),0,-r*Math.sin(angle));
    const joint=(col%4===0 && row>=4 && row<9);
    ink.setHex(joint ? 0x152832 : industrial && row===7 ? 0x298581 : color);
    colors.setXYZW(i,ink.r,ink.g,ink.b,alpha);
  }
  geo.setAttribute('color',colors);
  const shade=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  shade.name='lodge-contact';shade.raycast=()=>{};shade.renderOrder=-2;parent.add(shade);
  return shade;
}
