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
  node.name = 'selection-ring'; node.raycast = () => {}; parent.add(node);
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
export function canopyGeometry(workshop: boolean): THREE.BufferGeometry {
  const segments = workshop ? 32 : 40;
  const rows = [
    [1, 0, 0x4a2d37], [.99, .075, 0xf5a961], [.86, .21, 0xbb503c],
    [.86, .22, 0x6a3440], [.89, .26, 0xe9874f], [.67, .46, 0xb94f42],
    [.67, .47, 0x583442], [.70, .5, 0xf3b160], [.58, .62, 0xffcd83],
    [.54, .65, 0x163a47], [.56, .68, 0x57b8ae], [.19, .94, 0x1d596c],
    [.18, .97, 0xffbc53], [.001, 1, 0xffdc86],
  ];
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  for (const [j, [radius, height, color]] of rows.entries()) {
    const tint = new THREE.Color(color);
    for (let i=0; i<segments; i++) {
      const a = i * 2 * Math.PI / segments;
      const square = workshop ? Math.SQRT1_2 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : 1;
      const crease = i % (workshop ? 8 : 4) === 0;
      const r = radius * (workshop ? 2.55 : 2.15) * square * (crease ? 1.035 : i % 2 ? .98 : 1);
      positions.push(r * Math.sin(a), (height - .5) * (workshop ? 1.25 : 1.8), r * Math.cos(a) * (workshop ? .83 : 1));
      const k = crease ? 1.24 : i%2 ? .78 : 1;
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

/** One terrain-conforming ground patch. Its fade is in vertex alpha, not a
 * texture or an extra light. No rigid projected disk clipping through slopes. */
export function lodgeShadow(parent: THREE.Group): THREE.Mesh {
  const geo = new THREE.RingGeometry(.01, 3.35, 32, 4);
  geo.rotateX(-Math.PI/2);
  const position = geo.getAttribute('position'), colors = new THREE.BufferAttribute(new Float32Array(position.count*4),4);
  for (let i=0;i<position.count;i++) {
    const distance = Math.hypot(position.getX(i), position.getZ(i));
    colors.setXYZW(i,.012,.02,.055,.62 * (1 - THREE.MathUtils.smoothstep(distance,1.3,3.35)));
  }
  geo.setAttribute('color', colors);
  const shade = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({ vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2 }));
  shade.name = 'lodge-contact'; shade.raycast = () => {}; parent.add(shade);
  return shade;
}
