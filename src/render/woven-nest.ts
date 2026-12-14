import * as THREE from 'three';
import { groundHeight } from '../game/random';
import type { Vec3 } from '../game/types';

/** One static, terrain-fitted draw per nest. The low woven lip stays clear of
 * residents and the relationship ring, even on the windward side of a hill. */
export function wovenNest(origin: Vec3, home = false): THREE.Mesh {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const tau = 2 * Math.PI, phase = origin.x * .31 + origin.z * .83;
  const dark = new THREE.Color(0x513744), straw = new THREE.Color(0xe4ac62);
  const green = new THREE.Color(0x196068), tip = new THREE.Color(0xb9db8a);
  const color = new THREE.Color();
  function point(angle: number, radius: number, height: number) {
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    const floor = home ? .03 : groundHeight(origin.x + x, origin.z + z, 2) - origin.y;
    positions.push(x, floor + height, z);
    colors.push(color.r, color.g, color.b);
  }
  // Two interlaced strands. Offset the weave by site, not by simulation RNG.
  const steps = 54, sides = 5;
  for (const sign of [-1, 1]) {
    const start = positions.length / 3;
    for (let i = 0; i < steps; i++) {
      const a = i / steps * tau, wave = a * 9 + phase;
      const radius = 2.43 + .12 * Math.cos(wave) * sign + .08 * Math.cos(a * 3);
      const height = .24 + .12 * Math.sin(wave) * sign - .045 * Math.sin(a);
      for (let j = 0; j < sides; j++) {
        const b = j / sides * tau;
        color.copy(dark).lerp(straw, .41 + .22 * Math.sin(b) + .17 * sign);
        point(a, radius + .115 * Math.cos(b), height + .105 * Math.sin(b));
        const first = start + i * sides, next = start + (i + 1) % steps * sides;
        const k = (j + 1) % sides;
        indices.push(first + j, first + k, next + j, first + k, next + k, next + j);
      }
    }
  }
  // Folded blades and alternating tips catch the light; no alpha sorting.
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * tau + phase, start = positions.length / 3;
    const height = .44 + .18 * Math.sin(i * 2.4) - .18 * Math.sin(a) + (home ? Math.max(0,-Math.sin(a))*.53 : 0);
    color.copy(green); point(a, 2.56, .035);
    color.lerp(tip, .21); point(a - .083, 2.76, height * .48);
    color.lerp(tip, .24); point(a, 2.71, height * .67);
    color.copy(green).lerp(tip, .25); point(a + .083, 2.76, height * .48);
    color.lerp(i % 4 === 0 ? straw : tip, .8); point(a + .055, 2.94, height);
    indices.push(start, start + 1, start + 2, start + 1, start + 4, start + 2,
      start, start + 2, start + 3, start + 2, start + 4, start + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .88, side: THREE.DoubleSide,
  }));
  mesh.name = 'woven-nest'; mesh.receiveShadow = true;
  return mesh;
}
