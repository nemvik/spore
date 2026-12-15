import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { starSystems, systemDistance, jumpEnergy } from '../src/game/galaxy';
import { parseGame, serializeGame } from '../src/game/persistence';
import { launchShip } from '../src/game/space';
import { enableSpaceCore } from '../src/game/space-core';
import { CORE_BOUNDARY, CORE_FRONTIER } from '../src/game/space-core-content';
import { jumpQuote, jumpToSystem } from '../src/game/space-expedition';
import { relicDiscovery, WORMHOLE_INDICES, WORMHOLE_PRICE } from '../src/game/space-discoveries-content';
import { enterWormhole } from '../src/game/space-discoveries';
import { shipCapabilities } from '../src/game/space-outfit-content';
import { starRoute } from '../src/game/star-route';
import { spaceMap } from '../src/ui/space-expedition';
import { plotCourse, plottedCourse } from '../src/ui/star-route';

const load = (name:string) => parseGame(readFileSync('tests/fixtures/space/native-'+name+'.save.json','utf8'));
const equipped = () => {
  const s = load('d4-campaign');
  enableSpaceCore(s);
  expect(launchShip(s)).toBe(true);
  return s;
};

describe('Manually confirmed interstellar route',()=>{
  it('finds the least energy itinerary for every accessible star with both engine ranges',()=>{
    for(const s of [load('c3a2-cold-stable'),equipped(),load('d5-root')]){
      const p=s.space!, before=JSON.stringify(s), stars=starSystems(p.homePlanetId);
      const start=stars.find(star=>star.id===p.location!.systemId)!.index;
      const limit=starRoute(s,31)!.restriction ? CORE_BOUNDARY : stars.length;
      const range=shipCapabilities(p)!.jumpRange;
      // Independent repeated relaxation over the actual distances.
      const shortcut=(a:number,b:number)=>!!relicDiscovery(p.discoveries,'passage')&&a!==b&&
        WORMHOLE_INDICES.every(i=>i===a||i===b);
      const cost=stars.map(star=>star.index===start?0:Infinity);
      for(let pass=0;pass<limit;pass++)for(let a=0;a<limit;a++)for(let b=0;b<limit;b++){
        if(shortcut(a,b))cost[b]=Math.min(cost[b],cost[a]+WORMHOLE_PRICE);
        else if(systemDistance(stars[a],stars[b])<=range)cost[b]=Math.min(cost[b],cost[a]+jumpEnergy(stars[a],stars[b]));
      }
      for(const star of stars){
        const route=starRoute(s,star.index)!;
        let price=0,dist=0,at=start;
        for(const i of route.stops){
          const d=systemDistance(stars[at],stars[i]);
          if(shortcut(at,i))expect(route.stops[route.passage]).toBe(i);
          else expect(d).toBeLessThanOrEqual(range);
          expect(i).toBeLessThan(limit);
          price+=shortcut(at,i)?WORMHOLE_PRICE:jumpEnergy(stars[at],stars[i]);dist+=d;at=i;
        }
        expect(at).toBe(star.index<limit?star.index:CORE_FRONTIER);
        expect(route.energy).toBe(cost[at]);
        expect(route.distance).toBeCloseTo(dist);
        expect(price).toBe(cost[at]);
      }
      expect(JSON.stringify(s)).toBe(before);
    }
  });
  it('keeps the requested core star, stops at the frontier and observes real clearance',()=>{
    const s=equipped();
    plotCourse(s,'31');
    const before=plottedCourse(s)!;
    expect(before.restriction).toContain('Tichý val');
    expect(before.stops.at(-1)).toBe(CORE_FRONTIER);
    expect(before.target).toBe(31);
    expect(before.next?.reason).toContain('vystoupej');
    expect(spaceMap(s)).toContain('K hranici');
    const other=load('d5-root');
    expect(plottedCourse(other)).toBeNull();
    plotCourse(other,'31');
    expect(plottedCourse(other)).toMatchObject({restriction:'',stops:[31]});
  });
  it('previews from the arrival point during a flight and never pays, books or saves a second leg',()=>{
    const s=load('d4-passage');
    enableSpaceCore(s);
    const before=serializeGame(s), leg=s.space!.leg!;
    plotCourse(s,'23');
    const course=plottedCourse(s)!;
    expect(course.next?.reason).toContain('probíhající let');
    expect(course.stops).toEqual([23]);
    expect(spaceMap(s)).toContain('class="star-course"');
    expect(s.space!.leg).toBe(leg);
    expect(plottedCourse(parseGame(before))).toBeNull();
    expect(spaceMap(s).match(/data-action="star-route:/g)).toHaveLength(32);
    plotCourse(s,'');
    expect(plottedCourse(s)).toBeNull();
  });
  it('rechecks the actual next jump after energy changes and leaves departure manual',()=>{
    const s=equipped(),p=s.space!;
    p.location!.scale='system';p.location!.pos={x:0,y:0,z:0};
    plotCourse(s,'19');
    const next=plottedCourse(s)!.next!;
    expect(next.reason).toBe('');
    expect(jumpQuote(s,next.id).price).toBe(next.price);
    p.ship!.energy=next.price-1;
    expect(plottedCourse(s)!.next!.reason).toContain('energie');
    expect(jumpToSystem(s,next.id)).toBe(false);
    expect(p.leg).toBeNull();
    p.ship!.energy=next.price;
    expect(jumpToSystem(s,next.id)).toBe(true);
    expect(p.ship!.energy).toBe(0);
    expect(plottedCourse(s)!.next!.id).not.toBe(next.id);
  });
  it('links only the discovered passage, charges the wormhole price and previews the return leg',()=>{
    const s=load('d4-passage'),p=s.space!,d=p.discoveries!;
    // This fixture is already in transit from 5 to 22. Start with its actual arrival point.
    p.location=p.leg!.to;p.leg=null;
    const before=p.ship!.energy,route=starRoute(s,5)!;
    expect(route).toMatchObject({passage:0,energy:WORMHOLE_PRICE,stops:[5],next:{passage:true,reason:''}});
    expect(jumpToSystem(s,route.next!.id)).toBe(false);
    expect(enterWormhole(s,d.nextAction)).toBe(true);
    expect(p.ship!.energy).toBe(before-WORMHOLE_PRICE);
    expect(starRoute(s,22)!.next?.reason).toContain('probíhající let');
    expect(starRoute(load('c3a2-cold-stable'),22)!.passage).toBe(-1);
  });
  it('rejects invalid indices and clears the course without changing the saved world',()=>{
    const s=equipped(), before=JSON.stringify(s);
    for(const bad of ['-1','32','1e1','<svg>','NaN',' '])plotCourse(s,bad);
    expect(plottedCourse(s)).toBeNull();
    plotCourse(s,'0');
    expect(plottedCourse(s)).toMatchObject({target:0,energy:0,stops:[],next:null});
    expect(starRoute(s,1.1)).toBeNull();
    expect(starRoute(s,Infinity)).toBeNull();
    expect(JSON.stringify(s)).toBe(before);
  });
});
