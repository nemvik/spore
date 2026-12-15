import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createGame, step } from '../src/game/simulation';
import { currentTrack, buildTrack, currentRider, CurrentRun } from '../src/game/currents';
import { parseGame, serializeGame } from '../src/game/persistence';
import { EMPTY_INPUT } from '../src/game/types';
import { createWorld } from '../src/game/world';
import { recordCellMeal } from '../src/game/cell-growth';
import { horizontalDistance } from '../src/game/random';
import { currentThrust } from '../src/game/locomotion';

const fresh = (seed = 481516) => createGame(seed,false,true,true,true,true,true,undefined,true,true);
const load = (name:string) => parseGame(readFileSync('tests/fixtures/'+name+'.save.json','utf8'));

describe('optional current courses', () => {
  it('leaves the first two bites and all seeded randomness alone', () => {
    const s = fresh();
    expect(buildTrack(s)).toBeNull();
    recordCellMeal(s);
    expect(buildTrack(s)).toBeNull();
    recordCellMeal(s);
    const before = JSON.stringify(s);
    const track = buildTrack(s);
    expect(track?.kind).toBe('cell');
    expect(buildTrack(s)).toEqual(track);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('finds clear, separated loops in varied habitats', () => {
    const missing: string[] = [];
    for (let seed=0; seed<48; seed++) {
      const s = fresh(seed);
      recordCellMeal(s); recordCellMeal(s);
      for (const stage of [0,1,2] as const) {
        s.stage = stage;
        if (stage) s.world = createWorld(seed,stage);
        const t = buildTrack(s);
        if (!t) { missing.push(stage+'/'+seed); continue; }
        for (const [i,a] of t.gates.entries()) {
          const b = t.gates[(i+1)%t.gates.length];
          expect(horizontalDistance(a,b)).toBeGreaterThan(t.radius);
          expect(Math.max(Math.abs(a.x),Math.abs(a.z))).toBeLessThan(72);
        }
      }
    }
    expect(missing).toEqual([]);
  });
  it('uses the recorded adaptation and never a guessed trait', () => {
    const spines = load('evolution/spines-reef'), antenna = load('evolution/antenna-reef');
    const t = buildTrack(spines)!, a = buildTrack(antenna)!;
    expect(t.boostSeconds).toBeGreaterThan(a.boostSeconds);
    expect(t.heart).toBeLessThan(a.heart);
    delete antenna.lineageHistory;
    expect(buildTrack(antenna)?.heart).toBe(t.heart);
    expect(buildTrack(antenna)?.boostSeconds).toBe(a.boostSeconds);
  });
  it('awards precision at closest approach, chains hits, expires thrust and closes once', () => {
    const s = load('evolution/spines-reef');
    const run = new CurrentRun(s,buildTrack(s)!);
    const dt = 1/60;
    expect(run.advance({...run.target,y:run.target.y+8},dt)).toBeNull();
    expect(run.elapsed).toBe(0);
    expect(run.advance(run.target,dt)).toBe('start');
    expect(run.advance({...run.target,y:run.target.y+2},dt)).toBeNull();
    expect(run.advance(run.target,dt)).toBe('heart');
    expect(run.advance(run.target,dt)).toBe('heart');
    expect(run.streak).toBe(2);
    expect(run.thrust).toBe('heart');
    expect(run.advance({...run.target,x:run.target.x+2.6},dt)).toBeNull();
    expect(run.advance({...run.target,x:run.target.x+3.1},dt)).toBe('outer');
    expect(run.streak).toBe(0);
    expect(run.thrust).toBe('outer');
    for(let i=0;i<60;i++) run.advance({x:70,y:0,z:70},dt);
    expect(run.thrust).toBeUndefined();
    while (run.next < run.track.gates.length) run.advance(run.target,dt);
    expect(run.advance(run.target,dt)).toBe('finish');
    const end = run.elapsed;
    expect(run.advance(run.target,dt)).toBeNull();
    expect(run.elapsed).toBe(end);
    expect(run.result?.hearts).toBe(run.track.gates.length-1);
    expect(run.thrust).toBeUndefined();
    expect(currentThrust('heart')).toBeGreaterThan(currentThrust('outer'));
    expect(currentThrust(undefined)).toBe(1);
  });
  it.each(['space/native-d3a-battle', 'space/native-d5-flight','evolution/creature-social-tribe-start','evolution/earned-civilization-budget'])('does not interrupt transit, battles or command mode in %s', file => {
    expect(currentTrack(load(file))).toBeNull();
  });
  it.each(['evolution/antenna-reef','saves/stable-sandbox','space/native-d3b-ally-suspended','space/native-c3a2-cold-stable'])('can complete %s with regular movement and reload the campaign',file=>{
    const s=load(file), run=new CurrentRun(s,buildTrack(s)!);
    expect(run.matches(s)).toBe(true);
    for(let n=0;n<6000&&!run.result;n++) {
      const pos=currentRider(s), gate=run.target;
      const dx=gate.x-pos.x, dz=gate.z-pos.z, dy=run.track.spatial ? gate.y-pos.y : 0;
      const length=Math.max(1,Math.hypot(dx,dz));
      step(s,{...EMPTY_INPUT,x:dx/length,z:dz/length,vertical:Math.max(-1,Math.min(1,dy/2)),slipstream:run.thrust});
      run.advance(currentRider(s),1/60);
    }
    expect(s.deathReason).toBeNull();
    expect(run.result,JSON.stringify({next:run.next,gate:run.target,pos:currentRider(s)})).toBeTruthy();
    expect(run.matches(parseGame(serializeGame(s)))).toBe(false);
  },30000);
});
