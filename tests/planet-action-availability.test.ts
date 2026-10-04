import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { initialVehicle } from '../src/game/blueprint';
import type { ActiveMachineState, ActivePlanetState } from '../src/game/era-types';
import { recordEcologyContact } from '../src/game/ecology-catalog';
import { machineDesign, machineHome } from '../src/game/machines';
import { parseGame } from '../src/game/persistence';
import {
  createPlanet, introducePlanetLife, planetIntroductionAvailability, planetNurseryAvailability,
  planetRemovalAvailability, planetRetirementAvailability, planetSampleAvailability,
  planetSampleTargets, planetToolAvailability, planetVehicle, preparePlanetNursery,
  removePlanetLife, retirePlanetVehicle, samplePlanetLife, togglePlanetTool,
} from '../src/game/planet';
import { PLANET_COPY as C } from '../src/game/planet-copy.cs';
import { spawnCreature } from '../src/game/world';
import type { GameState } from '../src/game/types';
import { planetHudMarkup } from '../src/ui/planet';

function fixture() {
  const s = parseGame(readFileSync('tests/fixtures/space/native-c1-campaign.save.json', 'utf8'));
  s.world.obstacles = []; s.world.resources = []; s.world.creatures = []; s.journey.sites = [];
  s.planet = createPlanet(s); s.journey.ecology!.contacts = []; s.machines!.resource = 1000;
  planetVehicle(s)!.pos = { ...machineHome(s) }; return s as GameState & { planet: ActivePlanetState; machines: ActiveMachineState };
}
const button = (html: string, action: string) => {
  const result = html.match(new RegExp(`<button\\b[^>]*data-action="${action}"[^>]*>[\\s\\S]*?</button>`));
  expect(result, action).not.toBeNull(); return result![0];
};
function community() {
  const s = fixture(), biome = s.planet!.biomes[0]; s.planet!.tScore = 3;
  planetVehicle(s)!.pos = { ...biome.pos };
  for (const id of [6, 7, 8]) recordEcologyContact(s, `culture:${id}`, 'culture', 2, (id % 3) as 0 | 1 | 2);
  recordEcologyContact(s, 'species:bell', 'feeding', 2, 0);
  recordEcologyContact(s, 'species:crest', 'feeding', 2, 0); return { s, biome };
}

describe('planet action availability and matching controls', () => {
  it('shows an unavailable nearby sample at 6–8 m and enables it exactly at 6 m', () => {
    const s = fixture(), source = s.world.resources[0], target = { kind: 'culture' as const, id: source.id };
    planetVehicle(s)!.pos = { ...source.pos, x: source.pos.x + 6.01 };
    const before = structuredClone(s), quote = planetSampleAvailability(s, target);
    expect(quote).toMatchObject({ ready: false, reason: C.far, target }); expect(s).toEqual(before);
    expect(samplePlanetLife(s, target)).toEqual({ ok: false, message: C.far }); expect(s).toEqual(before);
    const disabled = button(planetHudMarkup(s, false, 0), `planet-sample:culture:${source.id}`);
    expect(disabled).toContain(' disabled'); expect(disabled).toContain(C.far);
    planetVehicle(s)!.pos.x = source.pos.x + 6;
    expect(planetSampleAvailability(s, target).ready).toBe(true);
    expect(button(planetHudMarkup(s, false, 0), `planet-sample:culture:${source.id}`)).not.toContain(' disabled');
    expect(samplePlanetLife(s, target).ok).toBe(true); expect(source.amount).toBe(11);
  });

  it('automatic contact skips a blocked nearest specimen, while explicit contact keeps its identity', () => {
    const s = fixture(), [near, ready] = s.world.resources;
    planetVehicle(s)!.pos = { x: 0, y: 0, z: 0 }; near.pos = { x: 4, y: 0, z: 0 }; ready.pos = { x: 0, y: 0, z: 5 };
    s.world.obstacles.push({ id: s.world.nextId++, kind: 'rock', pos: { x: 2, y: -1, z: 0 }, radius: .5, height: 20 });
    const explicit = { kind: 'culture' as const, id: near.id }, before = structuredClone(s);
    expect(planetSampleAvailability(s, explicit)).toMatchObject({ ready: false, reason: C.blocked, target: explicit });
    expect(samplePlanetLife(s, explicit).ok).toBe(false); expect(s).toEqual(before);
    expect(planetSampleAvailability(s)).toMatchObject({ ready: true, target: { kind: 'culture', id: ready.id } });
    expect(samplePlanetLife(s).ok).toBe(true); expect(near.amount).toBe(12); expect(ready.amount).toBe(11);
    expect(s.journey.ecology!.contacts.map(c => c.key)).toEqual([s.planet!.nursery.sources[1].key]);
  });

  it('never substitutes another specimen for a stale explicit selection', () => {
    const s = fixture(); planetVehicle(s)!.pos = { ...s.world.resources[0].pos };
    const before = structuredClone(s); expect(planetSampleAvailability(s, { kind: 'creature', id: -1 }).ready).toBe(false);
    expect(samplePlanetLife(s, { kind: 'creature', id: -1 }).ok).toBe(false); expect(s).toEqual(before);
  });

  it('quotes the actual feeding portion and consumes only that portion', () => {
    const s = fixture(), c = spawnCreature(s.world, 'crest', 0); c.pos = { ...planetVehicle(s)!.pos }; c.hunger = 80; s.world.creatures.push(c);
    s.world.resources = []; const target = { kind: 'creature' as const, id: c.id }, before = structuredClone(s);
    expect(planetSampleAvailability(s, target)).toMatchObject({ ready: false, reason: C.noFood });
    expect(samplePlanetLife(s, target).ok).toBe(false); expect(s).toEqual(before);
    const meal = { id: s.world.nextId++, kind: 'meat' as const, pos: { ...c.pos }, amount: 1, max: 3, patch: 0, regen: 0 }; s.world.resources.push(meal);
    expect(planetSampleAvailability(s, target)).toMatchObject({ ready: true, foodId: meal.id });
    expect(samplePlanetLife(s, target).ok).toBe(true); expect(meal.amount).toBe(0); expect(c.hunger).toBe(38);
  });

  it('does not offer unsupported library species as catalog specimens or crash the HUD', () => {
    const s = fixture(), c = spawnCreature(s.world, 'bell', 0); c.species = 'library-only'; c.pos = { ...planetVehicle(s)!.pos }; s.world.creatures.push(c);
    expect(planetSampleTargets(s).some(t => t.target.id === c.id)).toBe(false);
    expect(planetSampleAvailability(s, { kind: 'creature', id: c.id }).ready).toBe(false);
    expect(() => planetHudMarkup(s, false, 0)).not.toThrow();
  });

  it('quotes nursery payment, rejects duplicate residents and exposes both reasons before a click', () => {
    const s = fixture(); s.machines!.resource = 7.99;
    expect(planetNurseryAvailability(s, 'bell')).toEqual({ ready: false, reason: C.noAmber, cost: 8 });
    expect(button(planetHudMarkup(s, false, 0), 'planet-nursery:bell')).toContain(C.noAmber);
    const before = structuredClone(s); expect(preparePlanetNursery(s, 'bell').ok).toBe(false); expect(s).toEqual(before);
    s.machines!.resource = 8; expect(preparePlanetNursery(s, 'bell').ok).toBe(true); expect(s.machines!.resource).toBe(0);
    s.machines!.resource = 8; expect(planetNurseryAvailability(s, 'bell').reason).toBe(C.nurseryFull);
    const full = structuredClone(s); expect(preparePlanetNursery(s, 'bell').ok).toBe(false); expect(s).toEqual(full);
    expect(button(planetHudMarkup(s, false, 0), 'planet-nursery:bell')).toContain(C.nurseryFull);
  });

  it.each([['culture:6', 10], ['species:bell', 12], ['species:crest', 18]] as const)('quotes and charges the actual %s introduction price', (key, cost) => {
    const { s, biome } = community(); s.machines!.resource = cost - .01;
    expect(planetIntroductionAvailability(s, biome.id, key)).toEqual({ ready: false, reason: C.noAmber, cost });
    const html = button(planetHudMarkup(s, false, biome.id), `planet-introduce:${biome.id}:${key}`);
    expect(html).toContain(`${cost} ◈`); expect(html).toContain(C.noAmber); expect(html).toContain(' disabled');
    const before = structuredClone(s); expect(introducePlanetLife(s, biome.id, key).ok).toBe(false); expect(s).toEqual(before);
    s.machines!.resource = cost; expect(introducePlanetLife(s, biome.id, key).ok).toBe(true); expect(s.machines!.resource).toBe(0);
  });

  it.each(['distance', 'blocked', 'climate', 'previous', 'duplicate', 'full', 'unknown'] as const)('shares the %s introduction gate with execution', reason => {
    const { s, biome } = community(); let key = 'culture:6', id = biome.id, expected: string = C.far;
    if (reason === 'distance') planetVehicle(s)!.pos.x += 6.01;
    if (reason === 'blocked') { planetVehicle(s)!.pos.x += 4; s.world.obstacles.push({ id: s.world.nextId++, kind: 'rock', pos: { ...biome.pos, x: biome.pos.x + 2, y: biome.pos.y - 1 }, radius: .5, height: 20 }); expected = C.blocked; }
    if (reason === 'climate') { s.planet!.tScore = 0; expected = C.climateLow; }
    if (reason === 'previous') { id = s.planet!.biomes[1].id; planetVehicle(s)!.pos = { ...s.planet!.biomes[1].pos }; expected = C.previous; }
    if (reason === 'duplicate' || reason === 'full') { expect(introducePlanetLife(s, id, key).ok).toBe(true); expected = C.duplicate; }
    if (reason === 'full') { expect(introducePlanetLife(s, id, 'culture:7').ok).toBe(true); key = 'culture:8'; expected = C.full; }
    if (reason === 'unknown') { key = 'species:gnaw'; expected = C.unknown; }
    const before = structuredClone(s), q = planetIntroductionAvailability(s, id, key);
    expect(q).toMatchObject({ ready: false, reason: expected }); expect(s).toEqual(before);
    expect(introducePlanetLife(s, id, key)).toEqual({ ok: false, message: expected }); expect(s).toEqual(before);
  });

  it('disables removal beyond reach and removes the same paid root when back in range', () => {
    const { s, biome } = community(); expect(introducePlanetLife(s, biome.id, 'culture:6').ok).toBe(true);
    const root = s.planet!.stabilizers[0]; planetVehicle(s)!.pos.x += 6.01;
    const before = structuredClone(s); expect(planetRemovalAvailability(s, root.id).reason).toBe(C.far);
    expect(button(planetHudMarkup(s, false, biome.id), `planet-remove:${root.id}`)).toContain(' disabled');
    expect(removePlanetLife(s, root.id).ok).toBe(false); expect(s).toEqual(before);
    planetVehicle(s)!.pos = { ...biome.pos }; expect(removePlanetLife(s, root.id).ok).toBe(true);
    expect(s.world.resources.some(r => r.id === root.site.plantedId)).toBe(false);
  });

  it('applies the same tool module gate to both buttons and the shortcut action', () => {
    const s = fixture(), design = machineDesign(s.machines!, planetVehicle(s)!);
    design.parts = initialVehicle(design.carrier, 'predator').parts;
    expect(planetToolAvailability(s).reason).toBe(C.wrongTool);
    const buttons = planetHudMarkup(s, false, 0).match(/<button\b[^>]*data-action="planet-tool"[^>]*>[\s\S]*?<\/button>/g)!;
    expect(buttons).toHaveLength(2); for (const b of buttons) { expect(b).toContain(' disabled'); expect(b).toContain(C.wrongTool); }
    const before = structuredClone(s); expect(togglePlanetTool(s).ok).toBe(false); expect(s).toEqual(before);
  });

  it('keeps the final live vehicle even if the roster includes a wreck', () => {
    const s = fixture(), u = planetVehicle(s)!; s.machines!.fleet.forEach(v => { if (v.id !== u.id) v.health = 0; });
    const before = structuredClone(s); expect(planetRetirementAvailability(s).ready).toBe(false);
    expect(button(planetHudMarkup(s, false, 0), 'planet-retire')).toContain(' disabled');
    expect(retirePlanetVehicle(s).ok).toBe(false); expect(s).toEqual(before);
  });

  it('quotes and rejects all actions while the player is dead without changing the world', () => {
    const { s, biome } = community(); expect(introducePlanetLife(s, biome.id, 'culture:6').ok).toBe(true); s.player.health = 0;
    const before = structuredClone(s), id = s.planet!.stabilizers[0].id;
    const quotes = [planetToolAvailability(s), planetRetirementAvailability(s), planetSampleAvailability(s), planetNurseryAvailability(s, 'bell'), planetIntroductionAvailability(s, biome.id, 'culture:7'), planetRemovalAvailability(s, id)];
    expect(quotes.every(q => !q.ready && q.reason === C.unavailable)).toBe(true);
    expect([togglePlanetTool(s), retirePlanetVehicle(s), samplePlanetLife(s), preparePlanetNursery(s, 'bell'), introducePlanetLife(s, biome.id, 'culture:7'), removePlanetLife(s, id)].every(q => !q.ok)).toBe(true);
    expect(s).toEqual(before);
  });
});
