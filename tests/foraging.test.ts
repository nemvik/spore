import { describe, expect, it } from 'vitest';
import { ForagingControls } from '../src/ui/foraging';
import { createGame, step } from '../src/game/simulation';
import { EMPTY_INPUT, type FeedSelection } from '../src/game/types';
import { buildNpcDesigns } from '../src/game/npc-genome';
import { cellGuide } from '../src/ui/cell-growth';
import { recordCellMeal } from '../src/game/cell-growth';

const fresh = () => createGame(481516, false, true, true, true, true, true, buildNpcDesigns([], 481516), true);
function foodIntent() {
  const s = fresh(), controls = new ForagingControls();
  const resource = s.world.resources.find(r => r.kind === 'algae' && r.max < 7)!;
  resource.pos = { ...s.player.pos, z: s.player.pos.z - 6 };
  const feedSelection: FeedSelection = { stage: 0, id: resource.id, kind: 'food' };
  const click = { ...EMPTY_INPUT, feedSelection };
  controls.select(s, feedSelection);
  return { s, controls, resource, click };
}

describe('first swim', () => {
  it('moves through the simulation and triggers one deliberate bite', () => {
    const { s, controls, resource, click } = foodIntent();
    const start = s.player.pos.z;
    let bites = 0;
    for (let frame = 0; frame < 180; ++frame) {
      const command = controls.input(s, click);
      if (command.feed) {
        expect(command.feedSelection?.id).toBe(resource.id);
        ++bites;
      }
      step(s, command);
    }
    expect(bites).toBe(1);
    expect(s.player.pos.z).toBeLessThan(start - 1);
    expect(s.cellGrowth?.nutrition).toBe(1);
    expect(controls.swimming).toBe(false);
  });

  it('never steers to blocked, depleted or stale food and yields to manual control', () => {
    for (const reason of ['movement', 'blocked', 'depleted', 'stale', 'clear', 'expired']) {
      const { s, controls, resource, click } = foodIntent();
      if (reason === 'movement') click.x = -1;
      if (reason === 'blocked') s.world.obstacles.push({ ...s.world.obstacles[0], radius: 1, pos: { ...s.player.pos, z: s.player.pos.z - 3 } });
      if (reason === 'depleted') resource.amount = 0;
      if (reason === 'stale') s.world = fresh().world;
      if (reason === 'clear') controls.clear();
      if (reason === 'expired') s.tick += 241;
      expect(controls.input(s, click)).toBe(click);
      expect(controls.swimming).toBe(false);
    }
  });

  it('points to the correct unlocked shell and remembers T during the bite cooldown', () => {
    const s = fresh(), controls = new ForagingControls();
    for (let n = 0; n < 7; ++n) recordCellMeal(s);
    const shell = s.cellGrowth!.sites[2];
    s.player.pos = { ...shell.pos };
    expect(cellGuide(s)?.target).toEqual(shell.pos);
    s.player.cooldown = .55;
    const dna = s.player.totalDna;
    for (let n = 0; n < 42; ++n) {
      const command = controls.input(s, { ...EMPTY_INPUT, feed: true, tend: n === 0 });
      if (n === 0) expect(controls.waitingForShell).toBe(true);
      step(s, command);
    }
    expect(controls.waitingForShell).toBe(false);
    expect(s.cellGrowth?.parts.map(p => p.part)).toEqual([shell.part]);
    expect(s.player.totalDna).toBe(dna + 8);
  });

  it('does not redirect a buffered T after swimming away', () => {
    const s = fresh(), controls = new ForagingControls();
    for (let n = 0; n < 7; ++n) recordCellMeal(s);
    s.player.pos = { ...s.cellGrowth!.sites[0].pos };
    s.player.cooldown = .35;
    controls.input(s, { ...EMPTY_INPUT, feed: true, tend: true });
    s.player.pos = { ...s.cellGrowth!.sites[1].pos };
    s.player.cooldown = 0;
    expect(controls.input(s, EMPTY_INPUT).tend).toBe(false);
    expect(controls.waitingForShell).toBe(false);
  });
});
