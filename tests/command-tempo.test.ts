import { readFileSync } from 'node:fs';
import { describe,expect,it } from 'vitest';
import { CommandTempo,tempoBlock } from '../src/game/command-tempo';
import { dispatchIdle } from '../src/game/command-plan';
import { parseGame,serializeGame } from '../src/game/persistence';
import { machineDesign,stepMachines } from '../src/game/machines';
import { step } from '../src/game/simulation';
import { EMPTY_INPUT } from '../src/game/types';
import { fiveTribes } from './fixtures/five-tribes';

const saved=(name:string)=>parseGame(readFileSync('tests/fixtures/evolution/'+name+'.save.json','utf8'));

describe('temporary command speed',()=>{
  it.each(['creature-social-tribe-start','earned-civilization-budget'])('runs exactly the same fixed steps in %s with no save flags',name=>{
    const a=saved(name),b=saved(name),tempo=new CommandTempo();
    dispatchIdle(a);dispatchIdle(b);
    expect(tempoBlock(a)).toBeNull();
    tempo.begin(a,'KeyU');
    const before=a.tick;
    for(let i=0;i<60;i++)tempo.advance(a,()=>step(a,EMPTY_INPUT));
    expect(a.tick-before).toBe(240);
    for(let i=0;i<240;i++)step(b,EMPTY_INPUT);
    // Compare the entire save payload, excluding the envelope's wall timestamp.
    expect(parseGame(serializeGame(a))).toEqual(parseGame(serializeGame(b)));
    tempo.stop(1);
    expect(tempo.active).toBe(true);
    tempo.stop('KeyU');
    tempo.advance(a,()=>step(a,EMPTY_INPUT));
    expect(a.tick-before).toBe(241);
  });
  it('stops before the next region order can draw supplies',()=>{
    const s=saved('earned-civilization-budget'),tempo=new CommandTempo();
    if(s.machines?.version!==2)throw Error('expected fleet');
    const m=s.machines,u=m.fleet.find(x=>machineDesign(m,x).carrier==='tank')!;
    const region=m.regions.find(x=>!x.airOnly)!;
    region.owner='neutral';
    u.orders=[
      {unit:u.id,kind:'move',target:{kind:'point',pos:{...u.pos}}},
      {unit:u.id,kind:'socialize',target:{kind:'region',id:region.id}},
    ];
    const before=m.elapsed;
    tempo.begin(s,42);
    expect(tempo.active).toBe(true);
    tempo.advance(s,()=>stepMachines(s,1/60));
    expect(m.elapsed-before).toBeCloseTo(1/60,8);
    expect(tempo.active).toBe(false);
    expect(u.orders[0].target.kind).toBe('region');
    tempo.begin(s,42);
    expect(tempo.active).toBe(false);
  });
  it.each(['injury','hut','danger','hunger','milestone'] as const)('ends a hold on %s and requires a fresh press',event=>{
    const s=fiveTribes(),t=s.tribe,tempo=new CommandTempo();
    const u=t.members[0];
    tempo.begin(s,'KeyU');
    expect(tempo.active).toBe(true);
    let steps=0;
    tempo.advance(s,()=>{
      if(++steps!==2)return;
      if(event==='injury')u.health-=5;
      if(event==='hut')t.huts[0].health-=1;
      if(event==='danger')t.neighbours[1].society!.expedition={phase:'warning',time:4,members:[]};
      if(event==='hunger')u.hunger=78;
      if(event==='milestone')t.completed=true;
    });
    expect(steps).toBe(2);
    expect(tempo.active).toBe(false);
    tempo.advance(s,()=>steps++);
    expect(steps).toBe(3);
  });
  it('never applies to body movement or a newly loaded game',()=>{
    const tempo=new CommandTempo(),s=fiveTribes();
    tempo.begin(saved('spines-reef'),7);
    expect(tempo.active).toBe(false);
    tempo.begin(s,7);
    expect(tempo.active).toBe(true);
    let steps=0;
    tempo.advance(fiveTribes(),()=>steps++);
    expect(steps).toBe(1);
    expect(tempo.active).toBe(false);
  });
});
