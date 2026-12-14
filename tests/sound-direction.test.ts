import { describe, expect, it, vi } from 'vitest';
import { EMPTY_INPUT, type GameState } from '../src/game/types';
import { buildNpcDesigns } from '../src/game/npc-genome';
import { createGame } from '../src/game/simulation';
import type { Soundscape } from '../src/render/audio';
import { sitePan, SoundDirection } from '../src/render/sound-direction';

function setup() {
  const sound = { play: vi.fn(), stage: vi.fn(), activity: vi.fn() };
  const direction = new SoundDirection(sound as unknown as Soundscape);
  const s = createGame(481516,false,true,true,true,true,true,buildNpcDesigns([],481516),true);
  return { direction, sound, s };
}

describe('sound direction listens without writing simulation or save data', () => {
  it('does not retrigger a stroke or a gate at rest, on held input, or on reload', () => {
    const {direction, sound, s} = setup();
    direction.enter(s);
    const forward = {...EMPTY_INPUT, z:-1};
    direction.body(s, forward);
    expect(sound.play).not.toHaveBeenCalled();
    s.player.velocity.z = -2;
    s.cellGrowth!.nutrition = 7;
    s.cellGrowth!.parts.push({part:'spines',source:'cell',origin:'shell',generation:1,tick:1,usedGeneration:2});
    const before = JSON.stringify(s);
    for (let i=0;i<1800;i++) direction.body(s, forward);
    expect(sound.play.mock.calls).toEqual([['swim'],['gate']]);
    expect(JSON.stringify(s)).toBe(before);
    const loaded = structuredClone(s);
    direction.enter(loaded);direction.enter(loaded);
    direction.body(loaded, EMPTY_INPUT);
    expect(sound.play).toHaveBeenCalledTimes(2);
    expect(sound.stage.mock.calls).toEqual([[0,true],[0,true]]);
    expect(JSON.stringify(loaded)).toBe(before);
  });
  it('pans a recent contact relative to the camera, ignoring stale positions', () => {
    const {s} = setup();
    expect(sitePan(s,0)).toBe(0);
    s.cellGrowth!.contact = {kind:'mouth',tick:s.tick,pos:{...s.player.pos,x:s.player.pos.x+5}};
    expect(sitePan(s,0)).toBe(.72);
    expect(sitePan(s,Math.PI)).toBe(-.72);
    s.tick+=2;
    expect(sitePan(s,0)).toBe(0);
  });
  it('detects a landing and hypoxia, not a held movement or a level change', () => {
    const {s,sound,direction} = setup();
    direction.enter(s);s.stage=1;s.player.oxygen=23;
    direction.enter(s);direction.body(s,EMPTY_INPUT);
    expect(sound.activity).toHaveBeenLastCalledWith(false,true,false);
    s.stage=2;s.player.velocity.y=-3;direction.enter(s);
    s.player.velocity.y=0;direction.body(s,EMPTY_INPUT);direction.body(s,EMPTY_INPUT);
    expect(sound.stage.mock.calls).toEqual([[0,true],[1,false],[2,false]]);
    expect(sound.play.mock.calls).toEqual([['land']]);
  });
  it('only acknowledges actual thrust, respects manual steering and reports arrival once', () => {
    const {s,sound,direction} = setup();
    const pos = {x:3,y:0,z:0};
    s.stage=5; s.space = {location:{scale:'system',pos}} as unknown as GameState['space'];
    direction.enter(s);
    const b = {...EMPTY_INPUT,homeBeacon:true,sprint:true};
    direction.flight(s,b,false,pos,false);
    direction.flight(s,{...b,x:1},false,{...pos,x:2},false);
    expect(sound.play).not.toHaveBeenCalled();
    direction.flight(s,b,false,{...pos,x:4},false);
    const previous = {...pos};pos.x=0;
    direction.flight(s,b,false,previous,false);
    direction.flight(s,b,false,pos,false);
    expect(sound.play.mock.calls).toEqual([['beacon'],['arrive']]);
  });
});
