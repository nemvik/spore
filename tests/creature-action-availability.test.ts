import { describe, expect, it } from 'vitest';
import { combatTarget, encounterAvailability, encounterTarget, performSpeciesAction, reconcileNest, reconcileNestAvailability, speciesActionAvailability, startEncounter } from '../src/game/creature-stage';
import { jawContacts } from '../src/game/anatomy';
import { mouthWorldPosition } from '../src/game/locomotion';
import { initialGenome } from '../src/game/genome';
import { feedTarget } from '../src/game/interactions';
import { step } from '../src/game/simulation';
import { EMPTY_INPUT, type FeedSelection } from '../src/game/types';
import { creatureStageFixture } from './fixtures/creature-stage';

function scene() {
  const s = creatureStageFixture(), nest = s.creatureStage!.nests[0];
  const target = s.world.creatures.find(c => c.id === nest.residents[0])!;
  s.world.obstacles = [];
  target.pos = { ...s.player.pos, z: s.player.pos.z + 3 };
  s.player.heading = 0;
  const selection: FeedSelection = { stage: 2, kind: 'creature', id: target.id };
  return { s, nest, target, selection };
}
const noKill = () => {};

describe('shared creature action availability', () => {
  it.each(['energy', 'recharge', 'cooldown', 'attack', 'distance', 'blocked', 'dead', 'anatomy'] as const)('reports %s before execution and refuses it without spending or damage', failure => {
    const { s, nest, target, selection } = scene();
    if (failure === 'energy') s.player.energy = 0;
    if (failure === 'recharge') s.creatureStage!.recharge = 2.1;
    if (failure === 'cooldown') s.player.cooldown = .5;
    if (failure === 'attack') s.creatureStage!.attack = { kind: 'charge', target: target.id, remaining: 1, pos: { ...s.player.pos }, aim: { ...target.pos }, damage: 10 };
    if (failure === 'distance') target.pos.z += 30;
    if (failure === 'blocked') s.world.obstacles.push({ id: 999, kind: 'rock', pos: { ...s.player.pos, z: s.player.pos.z + 1.5, y: s.player.pos.y - 3 }, radius: 1, height: 10 });
    if (failure === 'dead') target.health = 0;
    if (failure === 'anatomy') s.player.genome.parts = s.player.genome.parts.filter(p => p.kind !== 'toxin');
    const before = JSON.stringify(s), availability = speciesActionAvailability(s, 'spit', selection);
    expect(JSON.stringify(s)).toBe(before);
    expect(availability.ready).toBe(false);
    expect(availability.reason).toBeTruthy();
    const resources = [s.player.energy, target.health, nest.relationship];
    expect(performSpeciesAction(s, 'spit', selection, noKill)).toBe(false);
    expect(s.messages.at(-1)?.text).toBe(availability.reason);
    expect([s.player.energy, target.health, nest.relationship]).toEqual(resources);
  });

  it.each([1, 2] as const)('uses the actual version %s jaw contact for availability and damage', version => {
    const { s, target, selection } = scene();
    if (version === 1) {
      s.player.genome = initialGenome();
      s.player.genome.parts.push({ id: 'jaw', kind: 'jaw', axial: .9, angle: 0, mirrored: false, scale: 1 });
    }
    const origin = mouthWorldPosition(jawContacts(s.player.genome)[0], s.player.pos, s.player.heading);
    target.pos = { ...origin, z: origin.z + .5 };
    const health = target.health;
    expect(speciesActionAvailability(s, 'bite', selection).ready).toBe(true);
    expect(performSpeciesAction(s, 'bite', selection, noKill)).toBe(true);
    expect(target.health).toBeLessThan(health);
    s.player.cooldown = 0; s.creatureStage!.recharge = 0;
    target.pos = { ...origin, z: origin.z + 20 };
    expect(speciesActionAvailability(s, 'bite', selection)).toMatchObject({ ready: false, reason: 'Přibliž čelist k cíli.' });
  });

  it('pins social replies to the current partner and never starts an out-of-range reply as a side effect', () => {
    const { s, target, selection } = scene();
    target.pos.z = s.player.pos.z + 8;
    expect(encounterAvailability(s, selection).ready).toBe(true);
    expect(speciesActionAvailability(s, 'pose', selection)).toMatchObject({ ready: false, reason: 'Přibliž se na 6 m.' });
    expect(performSpeciesAction(s, 'pose', selection, noKill)).toBe(false);
    expect(s.creatureStage!.encounter).toBeNull();
    target.pos.z = s.player.pos.z + 3;
    expect(startEncounter(s, selection)).toBe(true);
    const other = s.world.creatures.find(c => c.id === s.creatureStage!.nests[1].residents[0])!;
    const action = s.creatureStage!.encounter!.requested;
    expect(speciesActionAvailability(s, action, { stage: 2, kind: 'creature', id: other.id }).target?.id).toBe(target.id);
    expect(performSpeciesAction(s, action, { stage: 2, kind: 'creature', id: other.id }, noKill)).toBe(true);
    expect(s.creatureStage!.cue?.target).toBe(target.id);
  });
});

describe('deliberate combat identity', () => {
  it.each([-80, 0, 80])('never turns an automatic social suggestion (relationship %s) into an attack', relationship => {
    const { s, nest, target } = scene(); nest.relationship = relationship;
    expect(encounterTarget(s)?.id).toBe(target.id);
    expect(combatTarget(s)).toBeNull();
    const before = [target.health, s.player.energy, nest.relationship];
    for (const action of ['bite', 'charge', 'strike', 'spit'] as const) {
      expect(speciesActionAvailability(s, action).ready).toBe(false);
      expect(performSpeciesAction(s, action, null, noKill)).toBe(false);
    }
    expect([target.health, s.player.energy, nest.relationship]).toEqual(before);
    expect(s.creatureStage!.attack).toBeNull();
  });

  it.each(['food', 'stale', 'wrong-stage', 'pack'] as const)('does not fall back to a bystander for %s selection', kind => {
    const { s, target, selection } = scene();
    if (kind === 'food') selection.kind = 'food';
    if (kind === 'stale') selection.id = -123;
    if (kind === 'wrong-stage') selection.stage = 1;
    if (kind === 'pack') s.creatureStage!.pack.push(target.id);
    const health = target.health;
    expect(speciesActionAvailability(s, 'strike', selection).ready).toBe(false);
    expect(performSpeciesAction(s, 'strike', selection, noKill)).toBe(false);
    expect(target.health).toBe(health);
  });

  it('preserves an explicitly selected friendship-breaking attack', () => {
    const { s, nest, target, selection } = scene(); nest.relationship = 80;
    const health = target.health;
    expect(speciesActionAvailability(s, 'strike', selection).ready).toBe(true);
    expect(performSpeciesAction(s, 'strike', selection, noKill)).toBe(true);
    expect(target.health).toBeLessThan(health); expect(nest.relationship).toBe(40);
  });

  it.each([1, 2] as const)('makes Space safe without a selected creature for version %s, while keeping automatic food', version => {
    const { s, target, selection } = scene();
    if (version === 1) {
      s.player.genome = initialGenome();
      s.player.genome.parts.push({ id: 'jaw', kind: 'jaw', axial: .9, angle: 0, mirrored: false, scale: 1 });
    }
    const origin = mouthWorldPosition(jawContacts(s.player.genome)[0], s.player.pos, s.player.heading);
    target.pos = { ...origin, z: origin.z + .3 };
    s.world.resources = [];
    const health = target.health;
    expect(feedTarget(s)).toBeNull();
    step(s, { ...EMPTY_INPUT, feed: true });
    expect(target.health).toBe(health);
    s.player.cooldown = 0;
    expect(feedTarget(s, selection)?.ready).toBe(true);
    const food = { id: s.world.nextId++, kind: 'meat' as const, pos: { ...origin }, amount: 4, max: 4, regen: 0, patch: 0 };
    s.world.resources.push(food);
    expect(feedTarget(s)).toMatchObject({ kind: 'food', id: food.id, ready: true });
    step(s, { ...EMPTY_INPUT, feed: true });
    expect(target.health).toBe(health);
    expect(s.player.meals).toBe(1);
  });
});

it('previews nest reconciliation costs and range with the same execution checks', () => {
  const { s, nest } = scene(); nest.relationship = -80; s.player.pos = { ...nest.pos }; s.player.energy = 20;
  const before = JSON.stringify(s), availability = reconcileNestAvailability(s, nest.species);
  expect(JSON.stringify(s)).toBe(before); expect(availability.ready).toBe(false);
  expect(availability.reason).toContain('25 energie'); expect(reconcileNest(s, nest.species)).toBe(false);
  expect(s.player.energy).toBe(20); expect(nest.relationship).toBe(-80);
  s.player.energy = 30;
  expect(reconcileNestAvailability(s, nest.species).ready).toBe(true);
  expect(reconcileNest(s, nest.species)).toBe(true);
  expect(s.player.energy).toBe(5); expect(nest.relationship).toBe(0);
});
