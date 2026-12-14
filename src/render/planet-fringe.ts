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
  const base = groundHeight(biome.pos.x, biome.pos.z, 2);
  for (let clump = 0; clump < 44; clump++) {
    const a = clump * 2.399963 + biome.id * 1.14;
    // The T3 ridge occupies a circle at r=8 with 2.2-wide collision radii.
    // Put the roots outside the rock, not just outside the r=9 biome ring.
    const distance = (biome.level === 3 ? 11.6 : 9.8) + .55 * Math.cos(37 * a);
    const x = Math.cos(a) * distance, z = Math.sin(a) * distance;
    if (Math.abs(x) < 2.7 && Math.abs(z) > 7) continue; // keep the tier and health markings clear
    const y = groundHeight(biome.pos.x + x, biome.pos.z + z, 2) - base;
    for (let blade = 0; blade < 5; blade++) {
      const t = a + blade * 2.4, dx = Math.cos(t), dz = Math.sin(t);
      const h = .51 + .35 * Math.cos(5 * t) + biome.level * .14;
      const i = pos.length / 3;
      pos.push(x,y-.05,z, x+dx*.32-dz*.13,y+h*.54,z+dz*.32+dx*.13,
        x+dx*.32+dz*.13,y+h*.54,z+dz*.32-dx*.13, x+dx*.69,y+h,z+dz*.69);
      indices.push(i,i+1,i+2, i+2,i+1,i+3);
      rgb.push(.014,.083,.101, .025,.32,.27, .071,.48,.30);
      if (blade === 2) rgb.push(.98,.72,.24);
      else rgb.push(.43,.88,.54);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.name = 'biome-fringe';
  mesh.raycast = () => {};
  return mesh;
}
