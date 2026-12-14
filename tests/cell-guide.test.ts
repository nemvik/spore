import { describe, expect, it } from 'vitest';
import { inspectCellSite, recordCellMeal } from '../src/game/cell-growth';
import { cloneGenome } from '../src/game/genome';
import { feedTarget, tendTarget } from '../src/game/interactions';
import { buildNpcDesigns } from '../src/game/npc-genome';
import { parseGame, serializeGame } from '../src/game/persistence';
import { createGame, evolve, step, transitionStatus, tryTransition } from '../src/game/simulation';
import { EMPTY_INPUT, type FeedSelection, type GameState } from '../src/game/types';
import { cellGuide } from '../src/ui/cell-growth';
import { cellPrompt, cellPromptMarkup, swimKeys } from '../src/ui/cell-guide';
import { ForagingControls } from '../src/ui/foraging';
import { HudLayout } from '../src/ui/hud-layout';
import { nurseryGuide } from '../src/render/cell-wake';

const fresh = (seed = 481516) => createGame(seed, false, true, true, true, true, true, buildNpcDesigns([], seed), true, true, true);
const prompt = (s: GameState, selection: FeedSelection | null = null) => cellPrompt(s, cellGuide(s)!, 0, selection);

describe('The first swim', () => {
  it('points to the actual starter meal and rotates the keys with the camera without moving anything', () => {
    const s = fresh(), original = JSON.stringify(s);
    const food = feedTarget(s)!;
    expect(prompt(s)).toMatchObject({ target: food.pos, keys: ['W'], hint: expect.stringContaining('Drž W') });
    expect(cellPromptMarkup(prompt(s))).not.toContain('data-action="feed"');
    expect(swimKeys(s.player.pos, food.pos, Math.PI / 2)).toEqual(['D']);
    expect(swimKeys(s.player.pos, food.pos, Math.PI)).toEqual(['S']);
    expect(swimKeys(s.player.pos, food.pos, -Math.PI / 4)).toEqual(['W', 'A']);
    expect(cellPrompt(s, cellGuide(s)!, -Math.PI / 4, null).hint).toContain('Drž W + A');
    expect(JSON.stringify(s)).toBe(original);
  });

  it('never promotes a depleted, stale or oversized selection as a meal', () => {
    const s = fresh(), food = s.world.resources.find(r => r.id === feedTarget(s)!.id)!;
    const selection = { kind: 'food', stage: 0, id: food.id } as const;
    food.max = 8;
    expect(prompt(s, selection)).toMatchObject({ action: 'clear-target', target: null });
    food.amount = 0;
    expect(prompt(s, selection).action).toBe('clear-target');
    expect(prompt(s, { ...selection, id: -1 }).action).toBe('clear-target');
    expect(prompt(s).target).not.toEqual(food.pos);
  });

  it('lets a click finish one bite without telling the player to interrupt the swim', () => {
    const s = fresh(), controls = new ForagingControls();
    const selection = { kind: 'food', stage: 0, id: Number(feedTarget(s)!.id) } as const;
    controls.select(s, selection);
    const cue = () => cellPrompt(s, cellGuide(s)!, 0, selection, controls);
    expect(cue()).toMatchObject({ target: feedTarget(s)!.pos, keys: [], title: 'Plavu k potravě' });
    expect(cellPromptMarkup(cue())).not.toContain('suggested');
    controls.input(s, { ...EMPTY_INPUT, feedSelection: selection, z: -1 });
    expect(cue().keys).toEqual(['W']);
  });

  it('accepts T during a bite and draws the luminous trail to the same shell until it opens', () => {
    const s = fresh(), controls = new ForagingControls();
    for (let i = 0; i < 4; i++) recordCellMeal(s);
    const shell = s.cellGrowth!.sites[1];
    s.player.pos = { ...shell.pos, x: shell.pos.x + 2 };
    s.player.cooldown = .45;
    const cue = () => cellPrompt(s, cellGuide(s)!, 0, null, controls);
    expect(cue()).toMatchObject({ action: 'tend', waiting: false, target: shell.pos });
    expect(nurseryGuide(s, null, cue().target)?.to).toEqual(shell.pos);
    expect(nurseryGuide(s, null, null)).toBeNull();
    step(s, controls.input(s, { ...EMPTY_INPUT, tend: true }));
    expect(cue()).toMatchObject({ waiting: true, title: 'Otevírám schránku' });
    for (let i = 0; i < 35; i++) step(s, controls.input(s, EMPTY_INPUT));
    expect(s.cellGrowth!.parts[0]?.part).toBe(shell.part);
    expect(cue().marker).toBe('Kolébka');
  });

  it('finds edible food outside mouth range without suggesting the larger nearby food', () => {
    const s = fresh(), food = s.world.resources.find(r => r.id === feedTarget(s)!.id)!;
    const distant = { ...food, id: -1, pos: { ...food.pos, z: -16 } };
    food.max = 8;
    s.world.resources = [food, distant];
    expect(feedTarget(s)?.reason).toBe('diet');
    expect(prompt(s)).toMatchObject({ target: distant.pos, marker: 'Potrava' });
    distant.amount = 0;
    expect(prompt(s)).toMatchObject({ target: null, keys: [] });
  });

  it('uses the real cooldown and resumes at the second bite after a save', () => {
    const s = fresh();
    for (let i = 0; i < 40; i++) step(s, { ...EMPTY_INPUT, z: -1 });
    expect(prompt(s)).toMatchObject({ action: 'feed', waiting: false });
    step(s, { ...EMPTY_INPUT, feed: true });
    const loaded = parseGame(serializeGame(s));
    expect(loaded.cellGrowth!.nutrition).toBe(1);
    expect(prompt(loaded)).toMatchObject({ action: 'feed', waiting: true });
    expect(cellPromptMarkup(prompt(loaded))).toContain('disabled');
    for (let i = 0; i < 70; i++) step(loaded, EMPTY_INPUT);
    expect(prompt(loaded)).toMatchObject({ action: 'feed', waiting: false });
  });

  it('guides a cell without a mouth back to the editor instead of pointing to an impossible meal', () => {
    const s = fresh(), original = cloneGenome(s.player.genome);
    const body = cloneGenome(original);
    body.parts = body.parts.filter(p => p.kind !== 'filter');
    expect(evolve(s, body).ok).toBe(true);
    expect(feedTarget(s)?.reason).toBe('mouth');
    expect(prompt(s)).toMatchObject({ action: 'editor', hint: expect.stringContaining('filtrační věnec') });
    s.player.pos.x = 14;
    expect(prompt(s)).toMatchObject({ marker: 'Kolébka', target: s.world.landmarks[0].pos });
    s.player.pos.x = 0;
    s.player.energy = 20;
    expect(prompt(s).action).toBe('pause');
    s.player.energy = 50;
    expect(evolve(s, original).ok).toBe(true);
    expect(prompt(s).marker).toBe('Potrava');
  });

  it('respects the chosen shell, distance, obstruction and the energy cost of the editor', () => {
    const s = fresh();
    for (let i = 0; i < 4; i++) recordCellMeal(s);
    const second = s.cellGrowth!.sites[1];
    s.player.pos = { ...second.pos, x: second.pos.x + 4 };
    expect(prompt(s)).toMatchObject({ action: 'tend', target: second.pos, waiting: false });
    s.world.obstacles.push({ id: -1, pos: { ...second.pos, x: second.pos.x + 2 }, radius: 1, height: 5, kind: 'rock' });
    expect(tendTarget(s)?.reason).toBe('blocked');
    expect(prompt(s).action).toBeUndefined();
    s.world.obstacles.pop();
    expect(inspectCellSite(s)).toBe(true);
    expect(prompt(s)).toMatchObject({ marker: 'Kolébka', target: s.world.landmarks[0].pos });
    s.player.pos = { ...s.world.landmarks[0].pos };
    s.player.energy = 20;
    expect(prompt(s).action).not.toBe('editor');
    s.player.energy = 25;
    expect(prompt(s)).toMatchObject({ action: 'editor', keys: ['Tab'] });
  });

  it('keeps interface choice local to the device and leaves older starts alone', () => {
    const storage = new Map<string, string>();
    const device = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) };
    const layout = new HudLayout(device);
    expect(layout.cellGuideEnabled).toBe(true);
    layout.toggleCellGuide();
    layout.setTextScale(1.3);
    expect(new HudLayout(device).cellGuideEnabled).toBe(false);
    expect(cellGuide(createGame(1, false))).toBeNull();
    expect(cellGuide(createGame(1))).toBeNull();
  });

  it.each([481516, 8675309, 0])('can follow only the suggested controls from birth to the reef on seed %i', seed => {
    const s = fresh(seed);
    for (let i = 0; i < 240 && s.stage === 0; i++) {
      const { action, keys, waiting } = prompt(s);
      if (action === 'editor') {
        const draft = cloneGenome(s.player.genome);
        draft.parts.push({ id: 'first', kind: s.cellGrowth!.parts[0].part, axial: 0, angle: 1.57, scale: 1, mirrored: false });
        expect(evolve(s, draft).ok).toBe(true);
      } else if (action === 'gate') {
        expect(transitionStatus(s).ready).toBe(true);
        expect(tryTransition(s)).toBe(true);
      } else {
        const x = Number(keys.includes('D')) - Number(keys.includes('A'));
        const z = Number(keys.includes('S')) - Number(keys.includes('W'));
        for (let frame = 0; frame < 10; frame++) {
          step(s, { ...EMPTY_INPUT, x, z, feed: action === 'feed' && !waiting, tend: action === 'tend' && !waiting && !frame });
        }
      }
    }
    expect(s.stage).toBe(1);
    expect(s.player.generation).toBe(2);
    expect(cellGuide(s)).toBeNull();
  });
});
