import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { parseGame } from '../src/game/persistence';
import { SpaceRenderer } from '../src/render/space';

it('keeps orbital weather cosmetic, freezes drift and releases the shared map once when changing quality', () => {
  const saved = parseGame(readFileSync('tests/fixtures/space/native-d3b-ally-suspended.save.json','utf8'));
  const original = JSON.stringify(saved);
  const view = new SpaceRenderer();
  let scene!: THREE.Scene;
  const renderer = {getSize:(v:THREE.Vector2) => v.set(1440,900), render:(s:THREE.Scene) => { scene = s; }} as unknown as THREE.WebGLRenderer;
  const surface = () => {
    let found: THREE.ShaderMaterial | undefined;
    scene.traverse(o => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial && o.material.uniforms.drift) found = o.material;
    });
    return found;
  };
  try {
    view.render(renderer,saved,0,.55,25,false);
    const mat = surface()!, camera = view.cameraState();
    expect(mat.uniforms.drift.value).toBeGreaterThan(0);
    const map = mat.uniforms.weather.value as THREE.DataTexture;
    let disposals = 0;
    map.addEventListener('dispose',()=>disposals++);
    view.render(renderer,saved,0,.55,25,true);
    expect(surface()).toBe(mat);
    expect(mat.uniforms.drift.value).toEqual(0);
    expect(disposals).toBe(0);
    view.render(renderer,saved,0,.55,25,true,null,'low');
    expect(surface()).toBeUndefined();
    expect(view.cameraState()).toEqual(camera);
    expect(disposals).toBe(1);
    view.dispose();
    expect(disposals).toBe(1);
    expect(JSON.stringify(saved)).toEqual(original);
  } finally { view.dispose(); }
});
