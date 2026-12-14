import { expect, it } from 'vitest';
import { recordCellMeal } from '../src/game/cell-growth';
import { createGame } from '../src/game/simulation';
import { createWorld } from '../src/game/world';
import { cellGuide } from '../src/ui/cell-growth';
import { objectiveNextMarkup } from '../src/ui/objective';

it('gives old coastal saves an actionable choice while keeping their original routes', () => {
  const state = createGame(67, true);
  state.stage = 2;
  state.world = createWorld(67, 2);
  const before = JSON.stringify(state);
  const markup = objectiveNextMarkup(state, null);
  expect(markup).toContain('prameny');
  expect(markup).toContain('žrouty');
  expect(markup).toContain('partnery');
  expect(JSON.stringify(state)).toBe(before);
});

it('keeps the actionable current cell instruction outside the optional conditions', () => {
  const state = createGame(67, false, true, true, true, true, true, [], true, true, true);
  const guide = cellGuide(state)!;
  const before = JSON.stringify(state);
  const markup = objectiveNextMarkup(state, guide);
  expect(markup).toContain(guide.instruction);
  expect(markup).not.toContain(guide.done);
  expect(JSON.stringify(state)).toBe(before);
});

it('keeps shell guidance relative to the camera and reports actual growth', () => {
  const state = createGame(67, false, true, true, true, true, true, [], true, true, true);
  recordCellMeal(state);
  recordCellMeal(state);
  const guide = cellGuide(state)!;
  const target = guide.target!;
  const facing = -Math.atan2(target.x - state.player.pos.x, state.player.pos.z - target.z);
  const front = objectiveNextMarkup(state, guide, facing);
  expect(front).toContain('aria-valuenow="2"');
  expect(front).toContain('rotate(0deg)');
  expect(objectiveNextMarkup(state, guide, facing + Math.PI / 2)).toContain('rotate(90deg)');
});
