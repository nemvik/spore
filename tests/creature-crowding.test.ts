import { describe, expect, it } from 'vitest';
import { speciesCollisionRadius } from '../src/game/anatomy';
import { CREATURE_SPACE, separateLandCreatures } from '../src/game/creature-crowding';
import { NEST_GUARD_RANGE, NEST_GUARD_TIMING, stepCreatureStage } from '../src/game/creature-stage';
import { stepHunters } from '../src/game/encounter-ai';
import { worldSpecies } from '../src/game/npc-genome';
import { parseGame, serializeGame } from '../src/game/persistence';
import { groundHeight, horizontalDistance } from '../src/game/random';
import { step } from '../src/game/simulation';
import { EMPTY_INPUT, type GameState } from '../src/game/types';
import { createWorld, spawnCreature } from '../src/game/world';
import { creatureStageFixture } from './fixtures/creature-stage';

function minimumClearance(s: Pick<GameState, 'world'>) {
  let clearance = Infinity;
  const creatures = s.world.creatures.filter(c => c.health > 0);
  for (let i = 0; i < creatures.length; i++) for (let j = i + 1; j < creatures.length; j++) {
    const a = creatures[i], b = creatures[j];
    clearance = Math.min(clearance, horizontalDistance(a.pos, b.pos)
      - speciesCollisionRadius(worldSpecies(s.world, a.species)) - speciesCollisionRadius(worldSpecies(s.world, b.species)));
  }
  return clearance;
}

function guardScenario(wild = false) {
  const s = creatureStageFixture('biped', 481516, true), nest = s.creatureStage!.nests[3];
  s.world.obstacles = []; s.world.resources = []; s.journey.hunters = [];
  s.world.creatures = s.world.creatures.filter(c => wild ? c.species === nest.species : nest.residents.includes(c.id));
  nest.pos = { x: 0, y: groundHeight(0, 0, 2), z: 0 }; nest.relationship = -100;
  s.player.pos = { x: 0, y: groundHeight(0, 0, 2) + 1, z: 0 }; s.player.health = 100; s.player.invulnerable = 0;
  for (const patch of s.world.patches) patch.center = { ...nest.pos };
  for (const c of s.world.creatures) {
    c.pos = { ...s.player.pos, z: 2.4 }; c.hunger = 70; c.cooldown = 0; c.target = null;
  }
  return { s, nest };
}

function tickCombat(s: GameState) {
  s.tick++; s.world.time += 1 / 60; s.player.invulnerable = Math.max(0, s.player.invulnerable - 1 / 60);
  stepHunters(s, 1 / 60, () => {}); stepCreatureStage(s, 1 / 60, () => {}); separateLandCreatures(s, 1 / 60);
}

describe('creature body clearance', () => {
  it('places five identical spawn attempts apart without extra random consumption', () => {
    const world = createWorld(481516, 2); world.creatures = [];
    const randomStart = world.rng;
    let randomEnd = 0;
    for (let i = 0; i < 5; i++) {
      world.rng = randomStart;
      const c = spawnCreature(world, 'crest', 0, true); world.creatures.push(c);
      if (i === 0) randomEnd = world.rng;
      expect(world.rng).toBe(randomEnd);
      expect(world.obstacles.every(o => horizontalDistance(c.pos, o.pos) >= o.radius + speciesCollisionRadius(worldSpecies(world, c.species)))).toBe(true);
    }
    expect(minimumClearance({ world })).toBeGreaterThanOrEqual(CREATURE_SPACE - 1e-8);
  });

  it.each([481516, 20260913, 8675309])('separates authored land populations, residents and alpha at initialization for seed %i', seed => {
    const s = creatureStageFixture('biped', seed, true);
    expect(s.creatureStage!.discovery!.alpha).not.toBeNull();
    expect(minimumClearance(s)).toBeGreaterThanOrEqual(CREATURE_SPACE - 1e-8);
    expect(parseGame(serializeGame(s)).world.creatures).toEqual(s.world.creatures);
  });

  it('untangles five coincident saved creatures deterministically without moving the player or consuming RNG', () => {
    const s = creatureStageFixture(), creatures = s.world.creatures.slice(0, 5);
    s.world.obstacles = []; s.world.creatures = creatures;
    for (const c of creatures) c.pos = { x: 0, y: groundHeight(0, 0, 2) + 1, z: 0 };
    const copy = structuredClone(s), rng = s.world.rng, player = { ...s.player.pos };
    for (let i = 0; i < 120; i++) { separateLandCreatures(s, 1 / 60); separateLandCreatures(copy, 1 / 60); }
    expect(minimumClearance(s)).toBeGreaterThanOrEqual(CREATURE_SPACE - .001);
    expect(s.world.creatures).toEqual(copy.world.creatures); expect(s.world.rng).toBe(rng); expect(s.player.pos).toEqual(player);
  });

  it('keeps a social partner fixed and never separates bodies through a wall', () => {
    const s = creatureStageFixture(), creatures = s.world.creatures.slice(0, 5);
    s.world.creatures = creatures;
    for (const c of creatures) c.pos = { x: -1, y: groundHeight(-1, 0, 2) + 1, z: 0 };
    s.world.obstacles = [{ id: s.world.nextId++, kind: 'rock', pos: { x: 2, y: -5, z: 0 }, radius: 1, height: 20 }];
    s.creatureStage!.encounter = { species: creatures[0].species, target: creatures[0].id, requested: 'sing', remaining: 12, round: 0, progress: 0, mistakes: 0 };
    const origin = { ...creatures[0].pos };
    for (let i = 0; i < 120; i++) separateLandCreatures(s, 1 / 60);
    expect(creatures[0].pos).toEqual(origin);
    for (const c of creatures) expect(horizontalDistance(c.pos, s.world.obstacles[0].pos)).toBeGreaterThanOrEqual(1 + speciesCollisionRadius(worldSpecies(s.world, c.species)) - 1e-6);
    expect(minimumClearance(s)).toBeGreaterThanOrEqual(CREATURE_SPACE - .005);
  });

  it('keeps wild foragers from merging while they approach the same food in real simulation', () => {
    const s = creatureStageFixture();
    s.world.obstacles = []; s.player.pos = { x: 70, y: 2, z: 70 };
    s.world.creatures = s.world.creatures.filter(c => c.species === 'gnaw').slice(0, 5);
    for (const c of s.world.creatures) { c.pos = { x: 0, y: 1, z: 0 }; c.hunger = 90; }
    s.world.resources = [{ id: s.world.nextId++, kind: 'algae', pos: { x: 0, y: 1, z: 0 }, amount: 100, max: 100, patch: 0, regen: 0 }];
    for (let i = 0; i < 300; i++) step(s, EMPTY_INPUT);
    expect(minimumClearance(s)).toBeGreaterThan(.05);
    expect(s.world.creatures.some(c => c.hunger < 70)).toBe(true);
  });
});

describe('fair territorial group attacks', () => {
  it('permits one visible guard, then a shared recovery instead of queued instant strikes', () => {
    const { s } = guardScenario(); const strikes: number[] = [];
    let previous = s.player.health;
    for (let frame = 0; frame < 360; frame++) {
      tickCombat(s);
      expect(s.creatureStage!.guards.length).toBeLessThanOrEqual(1);
      if (s.player.health < previous) { strikes.push(frame / 60); previous = s.player.health; }
    }
    expect(strikes.length).toBeGreaterThan(0); expect(strikes[0]).toBeGreaterThanOrEqual(NEST_GUARD_TIMING.windup);
    for (let i = 1; i < strikes.length; i++) expect(strikes[i] - strikes[i - 1]).toBeGreaterThanOrEqual(1.9);
    expect(s.player.health).toBeGreaterThan(50);
  });

  it('coordinates a five-creature pile of wild predators and nest defenders against the player', () => {
    const { s } = guardScenario(true); expect(s.world.creatures).toHaveLength(5);
    const strikes: number[] = []; let health = s.player.health;
    for (let frame = 0; frame < 300; frame++) {
      tickCombat(s);
      const active = s.creatureStage!.guards.filter(g => g.target === -1).length
        + s.journey.hunters.filter(h => (h.phase === 'windup' || h.phase === 'lunge') && s.world.creatures.find(c => c.id === h.id)?.target === -1).length;
      expect(active).toBeLessThanOrEqual(1);
      if (s.player.health < health) { strikes.push(frame / 60); health = s.player.health; }
    }
    expect(strikes.length).toBeGreaterThan(0); expect(s.player.health).toBeGreaterThan(50);
    expect(minimumClearance(s)).toBeGreaterThan(.1);
    for (let i = 1; i < strikes.length; i++) expect(strikes[i] - strikes[i - 1]).toBeGreaterThan(1.8);
  });

  it('cancels the tell and returns home when the victim crosses the territory edge', () => {
    const { s, nest } = guardScenario();
    s.player.pos.x = NEST_GUARD_RANGE.territory - .5;
    for (const c of s.world.creatures) c.pos = { ...s.player.pos, z: 2 };
    tickCombat(s); expect(s.creatureStage!.guards).toHaveLength(1);
    s.player.pos.x += 3; const health = s.player.health;
    for (let i = 0; i < 180; i++) tickCombat(s);
    expect(s.creatureStage!.guards).toHaveLength(0); expect(s.player.health).toBe(health);
    expect(s.world.creatures.every(c => c.target !== -1 && horizontalDistance(c.pos, nest.pos) < 10)).toBe(true);
  });

  it.each(['windup', 'lunge'] as const)('cancels a wild predator %s when the player escapes its local territory', phase => {
    const { s, nest } = guardScenario(true);
    s.world.creatures = s.world.creatures.filter(c => !nest.residents.includes(c.id)).slice(0, 1);
    const hunter = s.world.creatures[0];
    hunter.pos = { ...s.player.pos, x: 18 }; hunter.target = -1; hunter.intent = 'hunt'; hunter.velocity = { x: 8, y: 0, z: 0 };
    s.player.pos.x = 21;
    s.journey.hunters = [{ stage: 2, id: hunter.id, phase, time: .3, aim: { ...s.player.pos } }];
    const health = s.player.health;
    for (let i = 0; i < 120; i++) tickCombat(s);
    expect(s.player.health).toBe(health); expect(hunter.target).not.toBe(-1);
    expect(s.journey.hunters[0].phase).not.toBe('lunge'); expect(hunter.pos.x).toBeLessThan(18);
  });

  it('normalizes simultaneous legacy guard tells and resumes deterministically after save/load', () => {
    const s = creatureStageFixture(), nest = s.creatureStage!.nests[3]; s.world.obstacles = []; nest.relationship = -100;
    const residents = s.world.creatures.filter(c => nest.residents.includes(c.id));
    s.player.pos = { ...residents[0].pos, z: residents[0].pos.z - 2 };
    for (const c of residents) { c.pos = { ...residents[0].pos }; c.target = -1; c.intent = 'hunt'; }
    s.creatureStage!.guards = residents.map(c => ({ id: c.id, target: -1, remaining: .5, aim: { ...s.player.pos } }));
    const copy = parseGame(serializeGame(s));
    for (let i = 0; i < 90; i++) { step(s, EMPTY_INPUT); step(copy, EMPTY_INPUT); expect(s.creatureStage!.guards.length).toBeLessThanOrEqual(1); }
    expect(copy.world).toEqual(s.world); expect(copy.creatureStage).toEqual(s.creatureStage);
    expect(parseGame(serializeGame(s)).creatureStage).toEqual(s.creatureStage);
  });
});
