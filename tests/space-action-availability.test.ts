import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../src/game/persistence';
import { changeSpaceScale, launchShip, launchShipAvailability, spaceScaleAvailability } from '../src/game/space';
import { machineHome } from '../src/game/machines';
import { planetVehicle } from '../src/game/planet';
import type { GameState } from '../src/game/types';

// Prepared locations isolate UI/runtime boundary conditions; fixture files are untouched.
function flight() {
  const s = parseGame(readFileSync('tests/fixtures/space/native-c1-in-flight.save.json', 'utf8'));
  s.space!.location!.scale = 'surface'; s.space!.location!.pos = { x: 0, y: 20, z: 0 };
  s.space!.ship!.energy = 4; return s;
}
function dock() {
  const s = parseGame(readFileSync('tests/fixtures/space/native-c1-campaign.save.json', 'utf8'));
  planetVehicle(s)!.pos = { ...machineHome(s) }; return s;
}
function withoutNotice(s: GameState) { const copy = structuredClone(s); if (copy.space) copy.space.notice = ''; return copy; }

describe('space action availability', () => {
  it.each([
    ['surface altitude', 'up', (s: GameState) => { s.space!.location!.pos.y = 19.99; }, '20'],
    ['ascent energy', 'up', (s: GameState) => { s.space!.ship!.energy = 3.99; }, 'dobíjejí'],
    ['system ceiling', 'up', (s: GameState) => { s.space!.location!.scale = 'system'; }, 'soustavě'],
    ['orbit beacon', 'down', (s: GameState) => { s.space!.location!.scale = 'orbit'; s.space!.location!.pos.x = 16.01; }, '16'],
    ['system beacon', 'down', (s: GameState) => { s.space!.location!.scale = 'system'; s.space!.location!.pos.z = 16.01; }, '16'],
    ['home landing height', 'down', (s: GameState) => { s.space!.location!.pos.y = 8.01; }, 'výška do 8'],
    ['home landing distance', 'down', (s: GameState) => { s.space!.location!.pos = { x: 10.01, y: 3, z: 0 }; }, 'vzdálenost do 10'],
    ['foreign landing', 'down', (s: GameState) => { s.space!.location!.planetId = 'foreign'; }, 'cizím'],
    ['wreck', 'up', (s: GameState) => { s.space!.ship!.health = 0; }, 'Vrak'],
    ['dead generation', 'up', (s: GameState) => { s.player.health = 0; }, 'generaci'],
    ['not flying', 'up', (s: GameState) => { s.space!.location = null; }, 'vzlétni'],
  ] as const)('quotes and rejects %s without spending or moving', (_name, direction, mutate, reason) => {
    const s = flight(); mutate(s); const before = structuredClone(s);
    const availability = spaceScaleAvailability(s, direction);
    expect(availability.ready).toBe(false); expect(availability.reason).toContain(reason); expect(s).toEqual(before);
    expect(changeSpaceScale(s, direction)).toBe(false); expect(s.space!.notice).toBe(availability.reason);
    expect(withoutNotice(s)).toEqual(withoutNotice(before));
  });

  it('accepts the exact ascent boundary, pays once, and quotes the running transition', () => {
    const s = flight(); expect(spaceScaleAvailability(s, 'up')).toEqual({ ready: true, reason: '' });
    expect(changeSpaceScale(s, 'up')).toBe(true); expect(s.space!.ship!.energy).toBe(0);
    expect(s.space!.leg).toMatchObject({ to: { scale: 'orbit' }, energyPaid: 4 });
    const before = structuredClone(s), quote = spaceScaleAvailability(s, 'down');
    expect(quote).toEqual({ ready: false, reason: 'Počkej na dokončení letu.' }); expect(s).toEqual(before);
    expect(changeSpaceScale(s, 'down')).toBe(false); expect(withoutNotice(s)).toEqual(withoutNotice(before));
  });

  it.each(['orbit', 'system'] as const)('descends from %s at the beacon boundary with no energy', scale => {
    const s = flight(); s.space!.location!.scale = scale; s.space!.location!.pos.x = 16; s.space!.ship!.energy = 0;
    expect(spaceScaleAvailability(s, 'down').ready).toBe(true); expect(changeSpaceScale(s, 'down')).toBe(true);
    expect(s.space!.ship!.energy).toBe(0); expect(s.space!.leg!.energyPaid).toBe(0);
  });

  it('lands exactly 10 from the home beacon and at height 8 with no energy', () => {
    const s = flight(); s.space!.location!.pos = { x: 6, y: 8, z: 8 }; s.space!.ship!.energy = 0;
    expect(spaceScaleAvailability(s, 'down').ready).toBe(true); expect(changeSpaceScale(s, 'down')).toBe(true);
    expect(s.space!.location).toBeNull(); expect(s.space!.log.at(-1)?.to).toBe('dock');
  });

  it.each([
    ['outside workshop', (s: GameState) => { planetVehicle(s)!.pos.x += 12.01; }, '12'],
    ['missing ship', (s: GameState) => { s.space!.ship = null; }, 'postav'],
    ['wreck', (s: GameState) => { s.space!.ship!.health = 0; }, 'Vrak'],
    ['dead generation', (s: GameState) => { s.player.health = 0; }, 'generaci'],
  ] as const)('launch quote explains %s before activation', (_name, mutate, reason) => {
    const s = dock(); mutate(s); const before = structuredClone(s), quote = launchShipAvailability(s);
    expect(quote.ready).toBe(false); expect(quote.reason).toContain(reason); expect(s).toEqual(before);
    expect(launchShip(s)).toBe(false); expect(s.space!.notice).toBe(quote.reason);
    expect(withoutNotice(s)).toEqual(withoutNotice(before));
  });

  it('launches an available ship without requiring ascent energy', () => {
    const s = dock(); s.space!.ship!.energy = 0;
    expect(launchShipAvailability(s)).toEqual({ ready: true, reason: '' }); expect(launchShip(s)).toBe(true);
    expect(s.space!.location?.scale).toBe('surface'); expect(launchShipAvailability(s).ready).toBe(false);
  });
});
