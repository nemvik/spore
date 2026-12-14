import { describe, expect, it } from 'vitest';
import { TidalPortrait } from '../src/render/tidal-portrait';
import type { Settings } from '../src/game/types';
import * as THREE from 'three';

const settings: Settings = {
  quality: 'medium', sensitivity: 1, muted: false, reducedMotion: false,
  master: 1, ambience: 1, effects: 1,
};

describe('title diorama', () => {
  it('shares both geometry batches; the low preset only draws the hero and backdrop', () => {
    const portrait = new TidalPortrait();
    portrait.resize(16 / 9);
    portrait.update(1, settings);
    const meshes: THREE.Mesh[] = [];
    portrait.scene.traverseVisible(node => { if (node instanceof THREE.Mesh) meshes.push(node); });
    expect(meshes).toHaveLength(7);
    expect(new Set(meshes.map(m => m.geometry)).size).toBe(3);
    expect(portrait.camera.aspect).toBe(16 / 9);
    portrait.update(3, { ...settings, quality: 'low' });
    meshes.length = 0;
    portrait.scene.traverseVisible(node => { if (node instanceof THREE.Mesh) meshes.push(node); });
    expect(meshes).toHaveLength(3);
  });

  it('freezes the diorama and parallax when reduced motion is enabled', () => {
    const portrait = new TidalPortrait();
    const snapshot = () => {
      portrait.scene.updateMatrixWorld(true);
      return portrait.scene.children.map(n => n.matrixWorld.toArray());
    };
    const still = { ...settings, reducedMotion: true };
    portrait.update(0, still);
    const first = snapshot();
    portrait.aim(-1, 1);
    portrait.update(17, settings);
    expect(snapshot()).not.toEqual(first);
    portrait.update(38, still);
    expect(snapshot()).toEqual(first);
  });
});
