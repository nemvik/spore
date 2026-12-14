import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/game/world';
import { createHabitat, updateHabitat } from '../src/render/habitat';
import { disposeObject } from '../src/render/organism';

describe('reef light belongs to presentation only', () => {
  it('switches quality and freezes the existing animation clock without mutating the world', () => {
    const world = createWorld(8675309, 1);
    const before = JSON.stringify(world);
    const group = createHabitat(world);
    const light = group.getObjectByName('reef-scattered-light') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    let materials = 0, geometries = 0;
    light.material.addEventListener('dispose', () => materials++);
    light.geometry.addEventListener('dispose', () => geometries++);
    try {
      expect(light.material.depthWrite).toBe(false);
      expect(light.material.depthTest).toBe(true);
      expect(light.material.forceSinglePass).toBe(true);
      expect(light.geometry.index!.count / 3).toBeLessThanOrEqual(256);
      const clock = light.material.uniforms.reefClock;
      updateHabitat(group, world, 4, undefined, 'medium');
      expect(clock.value).toBe(4);
      updateHabitat(group, world, 5, undefined, 'low');
      expect(light.visible).toBe(false);
      updateHabitat(group, world, 0, undefined, 'high');
      expect(light.visible).toBe(true);
      expect(clock.value).toBe(0);
      expect(group.getObjectByName(light.name)).toBe(light);
      expect(JSON.stringify(world)).toBe(before);
    } finally { disposeObject(group); }
    expect({ materials, geometries }).toEqual({ materials: 1, geometries: 1 });
  });

  it.each([0, 2] as const)('leaves other habitats without reef shafts (stage %i)', stage => {
    const group = createHabitat(createWorld(8675309, stage));
    try { expect(group.getObjectByName('reef-scattered-light')).toBeUndefined(); }
    finally { disposeObject(group); }
  });

  it('keeps new fan silhouettes and their colours inside the original coral solids', () => {
    const world = createWorld(8675309, 1);
    const group = createHabitat(world);
    try {
      const corals = world.obstacles.filter(item => item.kind === 'coral');
      expect(corals.length).toBeGreaterThan(0);
      for (const coral of corals) {
        const node = group.getObjectByName('obstacle-coral-' + coral.id)!;
        for (const part of node.children) {
          const geometry = (part as THREE.Mesh).geometry;
          const p = geometry.getAttribute('position'), c = geometry.getAttribute('color');
          expect(c.count).toBe(p.count);
          let inside = true;
          for (let i = 0; i < p.count; i++) {
            inside &&= Math.hypot(p.getX(i), p.getZ(i)) <= coral.radius + 1e-5 &&
              p.getY(i) >= 0 && p.getY(i) <= coral.height + 1e-5 &&
              Number.isFinite(c.getX(i) + c.getY(i) + c.getZ(i));
          }
          expect(inside).toBe(true);
        }
      }
    } finally { disposeObject(group); }
  });
});
