import { describe, expect, it } from 'vitest';
import type { InstancedMesh, Mesh } from 'three';
import { coastalCameraZoom, coastalCamera } from '../src/game/camera';
import { ECHO_BONUS, performSpeciesAction, socialBeat, startEncounter, stepCreatureStage } from '../src/game/creature-stage';
import { creatureMutationInvestment } from '../src/game/creature-body';
import { createOrganism, disposeObject } from '../src/render/organism';
import { syncMantle } from '../src/render/creature-mantle';
import { createHabitat, updateHabitat } from '../src/render/habitat';
import { applyMantleLook, editCreatureSkeleton, undoCreatureEdit, redoCreatureEdit, type CreatureEditState } from '../src/ui/creature-editor';
import { creatureBodyFixture } from './fixtures/creature-bodies';
import { creatureStageFixture } from './fixtures/creature-stage';

describe('the eclipse coast', () => {
  it('rewards matching an echo without penalizing a slower correct reply', () => {
    const s = creatureStageFixture('biped');
    const life = s.creatureStage!;
    const id = life.nests[0].residents[0];
    const c = s.world.creatures.find(other => other.id === id)!;
    s.player.pos = { ...c.pos, z: c.pos.z - 3 };
    expect(startEncounter(s, { kind:'creature', stage:2, id })).toBe(true);
    const e = life.encounter!;
    expect(socialBeat(e)).toBe('quiet');
    expect(performSpeciesAction(s, e.requested, null, () => {})).toBe(true);
    expect(socialBeat(e)).toBe('listen');
    for(let i=0; i<150; i++) stepCreatureStage(s, 1/60, () => {});
    expect(socialBeat(e)).toBe('echo');
    expect(socialBeat({ ...e, mistakes:1 })).toBe('quiet');
    const late = structuredClone(s);
    const other = late.creatureStage!.encounter!;
    other.remaining = 7;
    expect(socialBeat(other)).toBe('quiet');
    expect(performSpeciesAction(late, e.requested, null, () => {})).toBe(true);
    expect(performSpeciesAction(s, e.requested, null, () => {})).toBe(true);
    expect(e.progress - other.progress).toBeCloseTo(ECHO_BONUS);
    expect(other.mistakes).toBe(0);
  });

  it('undoes a skin in one step and never charges for pigment', () => {
    const g = creatureBodyFixture('biped');
    const edit: CreatureEditState = { draft: structuredClone(g), selection:null, undo:[], redo:[], before:null };
    editCreatureSkeleton(edit, next => applyMantleLook(next, 2));
    expect(edit.draft.hue).toBe(252);
    if(edit.draft.version!==2) throw Error('Missing creature spine');
    expect(creatureMutationInvestment(g, edit.draft)).toBe(0);
    undoCreatureEdit(edit);
    expect(edit.draft).toEqual(g);
    redoCreatureEdit(edit);
    expect(edit.draft.hue).toBe(252);
  });

  it('unfolds a single display mesh for a signal and hides it outside the coast', () => {
    const g = creatureBodyFixture('quadruped'), model = createOrganism(g);
    syncMantle(model, g, true, 0, 3);
    const fan = model.userData.mantle, folded = fan.morphTargetInfluences[0];
    syncMantle(model, g, true, 0, 0, 1);
    expect(fan.morphTargetInfluences[0]).toBeGreaterThan(folded);
    expect(model.getObjectsByProperty('name','courtship-fan')).toHaveLength(1);
    syncMantle(model, g, false, 0, 0);
    expect(fan.visible).toBe(false);
    disposeObject(model);
  });

  it('uses the same coastal framing for the diagnostics and the clear orbit', () => {
    const { world } = creatureStageFixture();
    const focus={x:0,y:2,z:0};
    const eye=coastalCamera(focus,0,.55,25,{...world,obstacles:[]});
    expect(coastalCameraZoom(25)).toBeCloseTo(15);
    expect(coastalCameraZoom(13)).toBeCloseTo(8.28);
    expect(coastalCameraZoom(45)).toBeGreaterThan(40);
    expect(Math.hypot(eye.x,eye.y-focus.y,eye.z)).toBeCloseTo(coastalCameraZoom(25));
  });

  it('keeps society maps untouched and trims real ground-cover instances on low', () => {
    const { world } = creatureStageFixture();
    const society = createHabitat(world);
    expect(society.getObjectByName('coastal-nursery')).toBeUndefined();
    disposeObject(society);
    const coast = createHabitat(world, undefined, true);
    expect(coast.getObjectByName('coastal-eclipse')).toBeDefined();
    const tiles = coast.getObjectsByProperty('name','coastal-sedge') as InstancedMesh[];
    const total = () => tiles.reduce((n, tile) => n + tile.count, 0);
    const ground = (coast.getObjectByName('coastal-ground') as Mesh).geometry;
    const full = ground.drawRange.count;
    const budget = total();
    updateHabitat(coast, world, 0, undefined, 'low');
    expect(ground.drawRange).toEqual({start:full, count:full/4});
    expect(ground.drawRange.start + ground.drawRange.count).toBe(ground.getIndex()!.count);
    expect(total()).toBeGreaterThan(0);
    expect(total()).toBeLessThan(budget*.35);
    updateHabitat(coast, world, 1, undefined, 'medium');
    expect(ground.drawRange).toEqual({start:0, count:full});
    expect(total()).toBe(budget);
    disposeObject(coast);
  });
});
