import { expect, it } from 'vitest';
import { meetNeighbour, resolveNeighbourAlliance } from '../src/game/tribe-neighbours';
import { neighbourAllianceBenefit } from '../src/game/tribe-alliance';
import { parseGame, serializeGame } from '../src/game/persistence';
import { makeCheckpoint } from '../src/game/simulation';
import { FIVE_NEIGHBOURS } from '../src/game/tribe-roster';
import { fiveTribes } from './fixtures/five-tribes';

it.each(FIVE_NEIGHBOURS)('grants the distinct %s welcome once and preserves it across saves', identity => {
  const s = fiveTribes(), t = s.tribe, n = t.neighbours.find(n => n.identity === identity)!;
  for (const u of t.members) { u.health = 65; u.hunger = 45; }
  t.huts[0].health = 60; n.relation = 100;
  const food = t.food, others = t.neighbours.filter(other => other !== n).map(other => ({ id: other.id, relation: other.relation }));
  expect(resolveNeighbourAlliance(t, n)).toContain(neighbourAllianceBenefit(n));
  expect(t.food).toBe(food + (identity === 'garden' ? 20 : 8));
  expect(t.members[0].health).toBe(identity === 'terrace' ? 85 : 65);
  expect(t.members[0].hunger).toBe(identity === 'reed' ? 25 : 45);
  expect(t.huts[0].health).toBe(identity === 'basalt' ? 85 : 60);
  for (const other of others) expect(t.neighbours.find(v => v.id === other.id)!.relation).toBe(other.relation + (identity === 'sanctuary' ? 10 : 0));
  const after = structuredClone(t);
  expect(resolveNeighbourAlliance(t, n)).toBeNull(); expect(t).toEqual(after);
  makeCheckpoint(s); const loaded = parseGame(serializeGame(s));
  expect(loaded.tribe).toEqual(t);
  const savedTribe = loaded.tribe!; if (savedTribe.version !== 2) throw new Error('active tribe required');
  expect(resolveNeighbourAlliance(savedTribe, savedTribe.neighbours.find(v => v.id === n.id)!)).toBeNull();
  expect(savedTribe).toEqual(after);
});

it('does not resurrect members or huts, finish construction, or exceed stat bounds', () => {
  const s = fiveTribes(), t = s.tribe;
  t.members[0].health = 0; t.members[1].health = 95; t.members[1].hunger = 3;
  t.huts.push({ ...t.huts[0], id: t.nextId++, health: 0 }, { ...t.huts[0], id: t.nextId++, progress: .5, health: 50 });
  t.huts[0].health = 95;
  for (const identity of ['terrace', 'reed', 'basalt']) { const n = t.neighbours.find(n => n.identity === identity)!; n.relation = 100; resolveNeighbourAlliance(t, n); }
  expect(t.members[0].health).toBe(0); expect(t.members[1].health).toBe(100); expect(t.members[1].hunger).toBe(0);
  expect(t.huts.map(h => h.health)).toEqual([100, 0, 50]); expect(t.huts[2].progress).toBe(.5);
});

it('does not resolve other neighbours, lower their existing relation or change completed relationships', () => {
  const s = fiveTribes(), t = s.tribe, n = t.neighbours.find(n => n.identity === 'sanctuary')!;
  n.relation = 100;
  const others = t.neighbours.filter(other => other !== n);
  others[0].relation = 95; others[1].relation = 100; others[2].resolved = 'conquered'; others[2].relation = -100;
  resolveNeighbourAlliance(t, n);
  expect(others[0].relation).toBe(99); expect(others[0].resolved).toBeNull();
  expect(others[1].relation).toBe(100); expect(others[1].resolved).toBeNull();
  expect(others[2].relation).toBe(-100); expect(others[2].resolved).toBe('conquered');
});

it('keeps conquest rewards separate and cannot grant an alliance gift before an alliance', () => {
  const s = fiveTribes(), t = s.tribe, n = t.neighbours[0], food = t.food;
  expect(resolveNeighbourAlliance(t, n)).toBeNull(); expect(t.food).toBe(food);
  n.health = 1; meetNeighbour(t, t.members[0], n, 'attack', 1);
  expect(n.resolved).toBe('conquered'); expect(t.food).toBe(food + 12);
  n.relation = 100; expect(resolveNeighbourAlliance(t, n)).toBeNull(); expect(t.food).toBe(food + 12);
});
