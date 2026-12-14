import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cellCameraZoom, cellContact, initializeCell, inspectCellSite, recordCellMeal } from '../src/game/cell-growth';
import { feedTarget } from '../src/game/interactions';
import { createGame } from '../src/game/simulation';
import { createWorld } from '../src/game/world';
import { planktonFruit } from '../src/render/cell-bloom';
import { CellWake, nurseryGuide } from '../src/render/cell-wake';
import { ReefGardens } from '../src/render/reef-gardens';
import { disposeObject } from '../src/render/organism';

function birth() {
  const s = createGame(481516, false);
  initializeCell(s);
  return s;
}

describe('the luminous current', () => {
  it('guides actual food → earned mutation → cradle without overriding an explicit choice', () => {
    const s = birth(), food = feedTarget(s)!;
    expect(food.kind).toBe('food');
    expect(nurseryGuide(s, food)?.to).toEqual(food.pos);
    const close = cellCameraZoom(s, 25);
    recordCellMeal(s); recordCellMeal(s);
    expect(cellCameraZoom(s, 25)).toBeGreaterThan(close);
    expect(nurseryGuide(s, food)?.to).toEqual(s.cellGrowth!.sites[0].pos);
    expect(nurseryGuide(s, { ...food, deliberate: true })?.to).toEqual(food.pos);
    s.player.pos = { ...s.cellGrowth!.sites[0].pos };
    expect(inspectCellSite(s)).toBe(true);
    expect(nurseryGuide(s, null)?.to).toEqual(s.world.landmarks.find(l => l.kind === 'nest')?.pos);
  });

  it('never draws an invitation through stone or to unavailable food', () => {
    const s = birth(), food = feedTarget(s)!;
    for (const reason of ['depleted', 'diet', 'blocked', 'mouth'] as const) {
      expect(nurseryGuide(s, { ...food, ready: false, reason })).toBeNull();
    }
    s.world.obstacles.push({ id: 999, pos: { x: food.pos.x / 2, y: 0, z: food.pos.z / 2 }, height: 7, radius: .8, kind: 'rock' });
    expect(nurseryGuide(s, food)).toBeNull();
  });

  it('keeps the first fruit selectable through its pearl; decorative glows never consume hits', () => {
    const s = birth(), food = feedTarget(s)!;
    const fruit = planktonFruit(s.world.resources.find(r => r.id === food.id)!);
    const wake = new CellWake();
    try {
      const ray = new THREE.Raycaster(new THREE.Vector3(0, .17, 3), new THREE.Vector3(0, 0, -1));
      fruit.updateMatrixWorld(true);
      expect(ray.intersectObject(fruit).length).toBeGreaterThan(0);
      wake.update(s, false, food);
      expect(ray.intersectObject(wake.lights)).toEqual([]);
    } finally { disposeObject(fruit); disposeObject(wake.lights); }
  });

  it('retains the cue but freezes the current and suppresses pickup bursts in reduced motion', () => {
    const s = birth(), food = feedTarget(s)!;
    const wake = new CellWake();
    try {
      s.player.velocity.z = -4;
      cellContact(s, 'growth', s.player.pos);
      const geo = wake.lights.geometry;
      wake.update(s, false, food);
      const full = geo.drawRange.count;
      wake.update(s, true, food);
      expect(geo.drawRange.count).toBeLessThan(full);
      expect(geo.drawRange.count).toBeGreaterThan(2);
      const copy = () => Array.from(geo.getAttribute('position').array).slice(0, geo.drawRange.count * 3);
      const before = copy();
      s.world.time += 2;
      const snapshot = JSON.stringify(s);
      wake.update(s, true, food);
      expect(copy()).toEqual(before);
      expect(JSON.stringify(s)).toBe(snapshot);
    } finally { disposeObject(wake.lights); }
  });
});

describe('underwater gardens', () => {
  it.each([0, 1] as const)('uses bounded, non-pickable geometry in stage %i; low skips optional detail', stage => {
    const world = createWorld(481516, stage), before = JSON.stringify(world);
    const group = new THREE.Group(), gardens = new ReefGardens(world, group);
    const geo = gardens.plants.geometry;
    try {
      const total = geo.index!.count;
      expect(total / 3).toBeLessThan(42000);
      for (const vertex of geo.index!.array) if (vertex >= geo.getAttribute('position').count) throw new Error('Bad frond index');
      gardens.update(11, 'low');
      expect(gardens.snow.visible).toBe(false);
      expect(geo.drawRange.count).toBeLessThan(total);
      expect(new THREE.Raycaster().intersectObject(group)).toEqual([]);
      gardens.update(0, 'medium');
      expect(gardens.snow.visible).toBe(true);
      expect(geo.drawRange.count).toBeGreaterThanOrEqual(total);
      expect(JSON.stringify(world)).toBe(before);
    } finally { disposeObject(group); }
  });
});
