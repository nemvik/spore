import { expect, it } from 'vitest';
import * as THREE from 'three';
import { CreatureCombatPresentation, animateSpeciesCombat } from '../src/render/creature-combat';
import { NEST_GUARD_TIMING } from '../src/game/creature-stage';
import { creatureStageFixture } from './fixtures/creature-stage';
import { disposeObject } from '../src/render/organism';

it('keeps the full attack boundary fixed while the warning fills, including reduced motion', () => {
  const s = creatureStageFixture(), view = new CreatureCombatPresentation(), id = s.creatureStage!.nests[0].residents[0];
  s.creatureStage!.guards = [{ id, target: -1, aim: { ...s.player.pos }, remaining: NEST_GUARD_TIMING.windup }];
  view.update(s, false);
  const warning = view.group.getObjectByName('guard-warning-0') as THREE.Group;
  const boundary = warning.children[0] as THREE.Mesh, fill = warning.children[1] as THREE.Mesh;
  const outer = boundary.scale.clone(), initial = fill.geometry.drawRange.count;
  s.creatureStage!.guards[0].remaining = .1; view.update(s, true);
  expect(boundary.scale.equals(outer)).toBe(true); expect(fill.geometry.drawRange.count).toBeGreaterThan(initial);
  expect(warning.userData.attacker).toBe(id); expect(warning.visible).toBe(true);
  s.creatureStage!.guards = []; view.update(s, false); expect(warning.visible).toBe(false);
  disposeObject(view.group);
});

it('reflects current hostility after a historical friendship and marks actual companions', () => {
  const s = creatureStageFixture(), view = new CreatureCombatPresentation(), nest = s.creatureStage!.nests[0];
  nest.outcome = 'friend'; nest.relationship = -80; view.update(s, false);
  const marker = view.group.getObjectByName('resident-relation-0')!;
  expect(marker.userData.relation).toBe('hostile');
  nest.relationship = 80; s.creatureStage!.pack.push(nest.residents[0]); view.update(s, true);
  expect(marker.userData.relation).toBe('pack');
  disposeObject(view.group);
});

it('shows actual damage once, clears effects on load, and never changes the saved state', () => {
  const s = creatureStageFixture(), view = new CreatureCombatPresentation();
  view.update(s, false); expect(view.group.getObjectByName('creature-impact-0')!.visible).toBe(false);
  s.player.health -= 7; s.world.time += .1;
  const before = JSON.stringify(s); view.update(s, false);
  const effect = view.group.getObjectByName('creature-impact-0')!;
  expect(effect.visible).toBe(true); expect(effect.userData.victim).toBe(-1); expect(JSON.stringify(s)).toBe(before);
  s.world.time += .5; view.update(s, false); expect(effect.visible).toBe(false);
  const loaded = structuredClone(s); view.update(loaded, false); expect(effect.visible).toBe(false);
  for (let i = 0; i < 90; i++) view.update(loaded, i % 2 === 0);
  view.group.updateMatrixWorld(true); view.group.traverse(n => expect(n.matrixWorld.elements.every(Number.isFinite)).toBe(true));
  disposeObject(view.group);
});

it('distinguishes the four physical attacks and shows guard preparation without moving game state', () => {
  const s = creatureStageFixture(), view = new CreatureCombatPresentation(), id = s.creatureStage!.nests[0].residents[0];
  for (const action of ['bite', 'strike', 'charge', 'spit'] as const) {
    s.creatureStage!.cue = { action, target: id, remaining: .55, success: true };
    s.creatureStage!.attack = action === 'charge' || action === 'spit' ? { kind: action, target: id, remaining: .5, pos: { ...s.player.pos }, aim: { ...s.world.creatures.find(c => c.id === id)!.pos }, damage: 10 } : null;
    view.update(s, false); expect(view.group.getObjectByName(`attack-${action}`)!.visible).toBe(true);
    const model = new THREE.Group(); animateSpeciesCombat(model, s, -1, false);
    expect(Math.abs(model.rotation.x) + Math.abs(model.rotation.z)).toBeGreaterThan(0);
  }
  s.creatureStage!.guards = [{ id, target: -1, remaining: .4, aim: { ...s.player.pos } }];
  const model = new THREE.Group(); animateSpeciesCombat(model, s, id, true); expect(model.rotation.x).toBeLessThan(0);
  disposeObject(view.group);
});
