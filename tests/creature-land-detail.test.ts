import * as THREE from 'three';
import { expect, it } from 'vitest';
import { groundHeight } from '../src/game/random';
import { createCreatureSurface } from '../src/render/creature-body';
import { CreatureStagePresentation } from '../src/render/creature-stage';
import { animateOrganism, createOrganism, disposeObject } from '../src/render/organism';
import { creatureBodyFixture } from './fixtures/creature-bodies';
import { creatureStageFixture } from './fixtures/creature-stage';

it('closes the skin pigment at both poles and UV edges for fractional pattern scales', () => {
  const g = creatureBodyFixture('longneck');
  Object.assign(g.body.skin, { secondaryHue: 42, contrast: 1, patternScale: 1.27 });
  const samples = new Set<number>();
  for (const finish of ['smooth', 'pebbled', 'plated'] as const) {
    g.body.skin.finish = finish;
    const geo = createCreatureSurface(g), uv = geo.getAttribute('uv'), color = geo.getAttribute('color');
    const rgb = (i: number) => [color.getX(i), color.getY(i), color.getZ(i)];
    let first = 0;
    for (let i = 0; i < uv.count; i++) {
      if (uv.getX(i) === 0) first = i;
      if (uv.getX(i) === 1 || uv.getY(i) === 0 || uv.getY(i) === 1) expect(rgb(i)).toEqual(rgb(first));
    }
    expect(color.array.every(v => Number.isFinite(v) && v >= 0 && v <= 1)).toBe(true);
    samples.add(color.getY(Math.floor(uv.count / 2)));
    geo.dispose();
  }
  expect(samples.size).toBe(3);
});

it('centres both ends of a flexing shank in visible joints and keeps soles on solver targets', () => {
  const g = creatureBodyFixture('quadruped'), model = createOrganism(g);
  const widths = new Set<number>(), leg = model.userData.creatureLimbs[0];
  const bone = leg.userData.bones.at(-1) as THREE.Mesh;
  const joints = leg.userData.joints as THREE.Mesh[];
  for (const time of [0, .17, .50, .68]) {
    animateOrganism(model, time, 3, 0, 2, 0);
    bone.updateMatrix();
    widths.add(bone.scale.x);
    for (const [index, y] of [[-2, -.5], [-1, .5]]) {
      const centre = new THREE.Vector3(0, y, 0).applyMatrix4(bone.matrix);
      expect(centre.distanceTo(joints.at(index)!.position)).toBeLessThan(1e-6);
    }
    expect(leg.userData.end.position).toMatchObject(leg.userData.points.at(-1));
  }
  expect(widths.size).toBeGreaterThan(1);
  disposeObject(model);
});

it('keeps each woven species nest and relationship cue on the hillside in two draws', () => {
  const s = creatureStageFixture(), view = new CreatureStagePresentation();
  view.update(s, true);
  for (const nest of s.creatureStage!.nests) {
    const group = view.group.getObjectByName(`species-nest-${nest.species}`)!;
    expect(group.children).toHaveLength(2);
    expect(group.getObjectByName('woven-nest')).toBeDefined();
    const rim = group.userData.ring as THREE.Mesh, pos = rim.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(pos, i).add(group.position);
      expect(p.y - groundHeight(p.x, p.z, 2)).toBeCloseTo(.1, 5);
    }
    nest.relationship = 65;
    view.update(s, true);
    expect(group.userData.ring).toBe(rim);
    expect((rim.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xacecc3);
  }
  disposeObject(view.group);
});
