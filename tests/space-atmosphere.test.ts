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
    let vaultDisposals=0;
    const sky=scene.getObjectByName('orbital-sky')!;
    const dome=sky.children.find(x=>x instanceof THREE.Mesh && x.material.uniforms?.vault) as THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>;
    dome.material.uniforms.vault.value.addEventListener('dispose',()=>vaultDisposals++);
    let disposals = 0;
    map.addEventListener('dispose',()=>disposals++);
    view.render(renderer,saved,0,.55,25,true);
    expect(surface()).toBe(mat);
    expect(mat.uniforms.drift.value).toEqual(0);
    expect(disposals).toBe(0);
    view.render(renderer,saved,0,.55,25,true,null,'low');
    const low = surface()!;
    expect(low.defines.LOW_DETAIL).toBe(1);
    expect(scene.getObjectByName('orbital-sky')!.children).toHaveLength(1);
    let lowDisposals=0;
    low.uniforms.weather.value.addEventListener('dispose',()=>lowDisposals++);
    view.render(renderer,saved,0,.55,25,false,null,'low');
    expect(low.uniforms.drift.value).toBe(0);
    expect(view.cameraState()).toEqual(camera);
    expect(disposals).toBe(1);
    view.dispose();
    expect(disposals).toBe(1);
    expect(vaultDisposals).toBe(1);
    expect(lowDisposals).toBe(1);
    expect(JSON.stringify(saved)).toEqual(original);
  } finally { view.dispose(); }
});

it('holds the engine pose between ticks and suppresses travel streaks with reduced motion', () => {
  const saved = parseGame(readFileSync('tests/fixtures/space/native-d3b-ally-suspended.save.json','utf8'));
  const view = new SpaceRenderer();
  let scene!:THREE.Scene;
  const renderer = {getSize:(v:THREE.Vector2) => v.set(1440,900), render:(s:THREE.Scene) => { scene = s; }} as unknown as THREE.WebGLRenderer;
  const draw = (reduced=false) => view.render(renderer,saved,0,.55,25,reduced);
  try {
    draw();
    let plume!:THREE.Mesh;
    scene.traverse(node=>{ if (node instanceof THREE.Mesh && node.userData.exhaust) plume=node; });
    const still=plume.scale.y, p=saved.space!, l=p.location!;
    p.elapsed+=1/60; l.pos.x+=.1;
    draw();
    const firing=plume.scale.y;
    expect(firing).toBeGreaterThan(still);
    draw();
    expect(plume.scale.y).toBeCloseTo(firing);
    p.elapsed+=1/60;
    draw();
    expect(plume.scale.y).toBeCloseTo(still);
    const streaks=scene.children.find(n=>n instanceof THREE.LineSegments)!;
    expect(streaks.visible).toBe(false);
    p.leg={from:structuredClone(l),to:{...structuredClone(l),scale:'system'},elapsed:1,duration:3,energyPaid:4};
    draw(); expect(streaks.visible).toBe(true);
    draw(true); expect(streaks.visible).toBe(false);
  } finally { view.dispose(); }
});
