import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGame, serializeGame } from '../src/game/persistence';
import { fiveTribes } from './fixtures/five-tribes';
import { dispatchIdle, formationPoints, idleWork, moveInFormation, roster, trimOrders } from '../src/game/command-plan';
import { MAX_UNIT_ORDERS } from '../src/game/unit-order';
import { buildTribeHut, issueTribeOrder, memberDiet, quoteTribeHut, quoteTribeOrder, TRIBE_COSTS } from '../src/game/tribe';
import { horizontalDistance } from '../src/game/random';
import { machineDesign, stepMachines } from '../src/game/machines';
import { step } from '../src/game/simulation';
import { EMPTY_INPUT } from '../src/game/types';
import { unitSelection } from '../src/ui/command-groups';

const saved=(name:string)=>parseGame(readFileSync('tests/fixtures/'+name+'.save.json','utf8'));
const pos={x:22,z:13,y:0};
describe('plans use ordinary persistent unit orders',()=>{
  it('previews the same placement rules before a hut is paid for and queued',()=>{
    const s=fiveTribes(),t=s.tribe,home=t.huts[0].pos, builders=[t.members[0].id];
    const quote=(pos:typeof home)=>quoteTribeHut(s,'shelter',null,pos,builders);
    const stock=t.food, before=JSON.stringify(s);
    expect(quote(home).ok).toBe(false);
    expect(quote({...home,x:home.x+25}).ok).toBe(false);
    expect(buildTribeHut(s,'shelter',null,home,builders)).toEqual(quote(home));
    const vacant=Array.from({length:16},(_,i)=>({...home,x:home.x+10*Math.cos(i),z:home.z+10*Math.sin(i)}))
      .find(point=>quote(point).ok);
    expect(vacant).toBeDefined();
    expect(JSON.stringify(s)).toEqual(before);
    expect(buildTribeHut(s,'shelter',null,vacant!,builders).ok).toBe(true);
    expect(t.food).toBe(stock-TRIBE_COSTS.shelter);
    expect(t.members[0].orders[0].target).toEqual({kind:'hut',id:t.huts.at(-1)!.id});
    expect(quote(vacant!).ok).toBe(false);
  });
  it('only toggles on a single Shift-click, not while adding a box or replacing selection',()=>{
    const a={kind:'member' as const,id:2}, b={...a,id:3};
    const group=[a,b];
    expect(unitSelection(group,[a],true,true)).toEqual([b]);
    expect(unitSelection(group,[a,b],true)).toEqual(group);
    expect(unitSelection([],group,false)).toEqual(group);
    expect(unitSelection(group,[],true,true)).toEqual(group);
    expect(unitSelection(group,[a],false,true)).toEqual([a]);
    expect(group).toHaveLength(2);
  });
  it('assigns three real members different edible sources, then gathers without further inputs',()=>{
    const s=saved('evolution/creature-social-tribe-start');
    if(s.tribe?.version!==2)throw new Error('Expected tribe');
    const before=JSON.stringify(s);
    const jobs=idleWork(s);
    expect(jobs).toHaveLength(3); expect(JSON.stringify(s)).toEqual(before);
    expect(new Set(jobs.map(o=>JSON.stringify(o.target))).size).toBe(3);
    const ids=dispatchIdle(s).assigned;
    expect(ids).toHaveLength(3); expect(dispatchIdle(s).assigned).toEqual([]);
    const stock=s.tribe.food;
    for(const member of s.tribe.members){
      const o=member.orders[0],t=o.target;
      if(t.kind!=='food')throw new Error('Expected gather order');
      expect(memberDiet(s,member)).toContain(s.world.resources.find(r=>r.id===t.id)!.kind);
    }
    const loaded=roster(parseGame(serializeGame(s)))!;
    expect(loaded.live.map(u=>u.orders)).toEqual(s.tribe.members.map(u=>u.orders));
    for(let i=0;i<60*15 && s.tribe.food<=stock;i++)step(s,EMPTY_INPUT);
    expect(s.tribe.food).toBeGreaterThan(stock);
  });
  it('reserves the entire queue, respects cargo and never spends food',()=>{
    const s=fiveTribes(), [a,b]=s.tribe.members;
    const job=idleWork(s).find(o=>o.unit!==a.id && o.unit!==b.id)!;
    expect(job).toBeDefined();
    expect(issueTribeOrder(s,[a.id],'move',{kind:'point',pos}).ok).toBe(true);
    a.orders.push({...job,unit:a.id});
    b.cargo=1;
    const before=JSON.stringify(a),food=s.tribe.food;
    const jobs=idleWork(s);
    expect(jobs.every(o=>o.unit!==a.id&&o.unit!==b.id)).toBe(true);
    expect(jobs.map(o=>o.target)).not.toContainEqual(job.target);
    dispatchIdle(s);
    expect(s.tribe.food).toBe(food);expect(JSON.stringify(a)).toBe(before);expect(b.orders).toEqual([]);
  });
  it('dispatches only free working tanks to springs, never opens a paid region',()=>{
    const s=saved('evolution/earned-civilization-budget');
    if(s.machines?.version!==2)throw new Error('Expected fleet');
    const m=s.machines;
    expect(idleWork(s)).toEqual([]);
    const target=m.springs[0];target.owner='neutral';target.progress=0;
    for(const region of m.regions)region.owner='neutral';
    const stock=m.resource, tank=m.fleet.find(u=>machineDesign(m,u).carrier==='tank')!;
    expect(dispatchIdle(s).assigned).toEqual([tank.id]);
    expect(m.resource).toBe(stock);
    expect(tank.orders[0].target).toEqual({kind:'spring',id:target.id});
    expect(dispatchIdle(s).assigned).toEqual([]);
    for(let i=0;i<60*60 && m.springs[0].owner==='neutral';i++)stepMachines(s,1/60);
    expect(m.springs[0].owner).toBe('player');
    expect(m.fleet.every(u=>u.orders.length===0)).toBe(true);
  });
  it.each(['group','line','wedge'] as const)('uses the same valid %s preview and actual destinations even near a trunk and a border',shape=>{
    const s=fiveTribes(481516),ids=s.tribe.members.map(u=>u.id);
    for(const at of [pos,s.world.obstacles[0].pos,{x:-75,y:0,z:75}]){
      const before=JSON.stringify(s),spots=formationPoints(s,ids,at,1.3,shape);
      expect(JSON.stringify(s)).toBe(before);expect(spots).toHaveLength(ids.length);
      expect(moveInFormation(s,ids,at,1.3,shape,false).ok).toBe(true);
      for(const spot of spots){
        expect(Math.max(Math.abs(spot.pos.x),Math.abs(spot.pos.z))).toBeLessThanOrEqual(75);
        expect(s.world.obstacles.every(o=>horizontalDistance(o.pos,spot.pos)>=o.radius+spot.radius)).toBe(true);
        expect(spots.every(t=>t===spot||horizontalDistance(t.pos,spot.pos)>=spot.radius+t.radius)).toBe(true);
        expect(s.tribe.members.find(u=>u.id===spot.id)!.orders[0].target).toEqual({kind:'point',pos:spot.pos});
      }
    }
  });
  it('rejects the whole move if a queue is full and trims only pending orders',()=>{
    const s=fiveTribes(),[a,b]=s.tribe.members;
    const ids=[a.id,b.id];
    issueTribeOrder(s,ids,'move',{kind:'point',pos});
    for(let i=1;i<MAX_UNIT_ORDERS;i++)issueTribeOrder(s,[b.id],'move',{kind:'point',pos},true);
    const before=JSON.stringify(s);
    expect(quoteTribeOrder(s,ids,'move',{kind:'point',pos},true).ok).toBe(false);
    expect(moveInFormation(s,ids,pos,.2,'wedge',true).ok).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
    expect(trimOrders(s,ids).ok).toBe(true);
    expect(a.orders).toHaveLength(1);
    expect(b.orders).toHaveLength(MAX_UNIT_ORDERS-1);
  });
  it('does not open a roster in another control model',()=>{
    const s=saved('saves/stable-sandbox');
    expect(roster(s)).toBeUndefined();expect(dispatchIdle(s).assigned).toEqual([]);
    expect(moveInFormation(s,[8],pos,0,'group',false).ok).toBe(false);
  });
});
