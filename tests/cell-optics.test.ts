import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { initialGenome } from '../src/game/genome';
import { createGame } from '../src/game/simulation';
import { initializeCell, recordCellMeal } from '../src/game/cell-growth';
import type { Settings } from '../src/game/types';
import { createWorld } from '../src/game/world';
import { CellPresentation } from '../src/render/cell-growth';
import { setCellMembrane, syncCellWater } from '../src/render/cell-optics';
import { createHabitat } from '../src/render/habitat';
import { createOrganism, disposeObject } from '../src/render/organism';
import { applyLivingFinish } from '../src/render/world-style';

const settings: Settings = {
  master: 0, effects: 0, ambience: 0, muted: true, sensitivity: 1,
  quality: 'medium', reducedMotion: false,
};

describe('cell optics', () => {
  it('updates the same flow uniform, freezes in reduced motion and drops fine detail on low', () => {
    const world = createWorld(481516, 0), snapshot = JSON.stringify(world);
    const habitat = createHabitat(world);
    const flow = habitat.userData.cellFlow as THREE.Vector2;
    try {
      syncCellWater(habitat, settings, 12);
      expect(flow.toArray()).toEqual([12, 1]);
      syncCellWater(habitat, { ...settings, quality: 'high', reducedMotion: true }, 13);
      expect(flow.toArray()).toEqual([0, 1]);
      syncCellWater(habitat, { ...settings, quality: 'low' }, 14);
      expect(flow.toArray()).toEqual([0, 0]);
      expect(habitat.userData.cellFlow).toBe(flow);
      expect(JSON.stringify(world)).toBe(snapshot);
    } finally { disposeObject(habitat); }
  });

  it('restores a cached body when entering the reef without changing picking or chaining shaders twice', () => {
    const player = createOrganism(initialGenome());
    applyLivingFinish(player, 'player');
    const body = player.userData.attachmentSurface as THREE.Mesh;
    const material = body.material as THREE.MeshStandardMaterial;
    const original = material.onBeforeCompile, key = material.customProgramCacheKey();
    try {
      setCellMembrane(player, true);
      expect(material.customProgramCacheKey()).not.toBe(key);
      const version = material.version;
      setCellMembrane(player, true);
      expect(material.version).toBe(version);
      setCellMembrane(player, false);
      expect(material.onBeforeCompile).toBe(original);
      expect(material.customProgramCacheKey()).toBe(key);
      expect(player.userData.attachmentSurface).toBe(body);
      expect(body.material).toBe(material);
    } finally { disposeObject(player); }
  });

  it('opens only earned shells and keeps collected ones hidden when motion is reduced', () => {
    const state = createGame(481516);
    initializeCell(state);
    const presentation = new CellPresentation();
    const [first, second] = presentation.group.children;
    try {
      state.world.time = 7;
      presentation.update(state, false);
      expect(first.rotation.y).not.toBe(0);
      recordCellMeal(state);
      recordCellMeal(state);
      const before = JSON.stringify(state);
      presentation.update(state, true);
      expect(first.rotation.y).toBe(0);
      expect(first.scale.x).toBeGreaterThan(second.scale.x);
      expect(JSON.stringify(state)).toBe(before);
      state.cellGrowth!.sites[0].collected = true;
      presentation.update(state, true);
      expect(first.visible).toBe(false);
      expect(second.visible).toBe(true);
    } finally { disposeObject(presentation.group); }
  });
});
