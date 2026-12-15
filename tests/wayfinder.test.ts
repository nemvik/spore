import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { enableHomePlanet } from '../src/game/home-planet';
import { enableSpace } from '../src/game/space';
import { atPlanetBase } from '../src/game/planet';
import { step } from '../src/game/simulation';
import { EMPTY_INPUT, type GameState } from '../src/game/types';
import { journeyAction } from '../src/game/journey';
import { parseGame,serializeGame } from '../src/game/persistence';
import { encounterAvailability, startEncounter } from '../src/game/creature-stage';
import { horizontalDistance } from '../src/game/random';
import { specimenQuote } from '../src/game/space-expedition';
import { destinations } from '../src/ui/landmarks';
import { Wayfinder, observer } from '../src/ui/wayfinder';
import { creatureStageFixture } from './fixtures/creature-stage';

const load=(name='evolution/spines-reef')=>parseGame(readFileSync('tests/fixtures/'+name+'.save.json','utf8'));
function approach(s:GameState, pilot:Wayfinder) {
  pilot.begin(s);
  for(let i=0;i<1800&&pilot.moving;i++){
    if(i%9===0)pilot.refresh(s);
    step(s,pilot.input(s,EMPTY_INPUT));
  }
  pilot.refresh(s);
  expect(pilot.moving,JSON.stringify([pilot.goal,observer(s)])).toBe(false);
  expect(pilot.blocked,JSON.stringify([pilot.goal,observer(s)])).toBe(false);
}

describe('wayfinding from real world state',()=>{
  it.each(['spines','antenna'])('guides the %s lineage to the mother and a refuge without pressing T',part=>{
    const s=load('evolution/'+part+'-reef'), pilot=new Wayfinder();
    const before=JSON.stringify(s);
    expect(pilot.refresh(s)?.kind).toBe('path');
    expect(before===JSON.stringify(s)).toBe(true);
    approach(s,pilot);
    expect(journeyAction(s)?.operation).toBe('observe');
    expect(pilot.goal?.key).toBe('T');
    step(s,{...EMPTY_INPUT,tend:true});
    for(let i=0;i<80;i++)step(s,EMPTY_INPUT);
    expect(journeyAction(s)?.operation).toBe('take');
    expect(pilot.refresh(s)?.key).toBe('T');
    step(s,{...EMPTY_INPUT,tend:true});
    expect(s.journey.cargo?.purpose).toBe('culture');
    pilot.refresh(s);
    approach(s,pilot);
    expect(journeyAction(s)?.operation).toBe('plant');
    expect(journeyAction(s)?.ready,JSON.stringify({d:journeyAction(s)?.detail,pos:observer(s),goal:pilot.goal,cargo:s.journey.cargo})).toBe(true);
    expect(s.journey.cargo?.purpose).toBe('culture');
    expect(parseGame(serializeGame(s)).journey.cargo?.purpose).toBe('culture');
  });
  it('lets manual control win immediately, including after a checkpoint replacement',()=>{
    const s=load(), pilot=new Wayfinder(), manual={...EMPTY_INPUT,z:1};
    pilot.refresh(s); pilot.begin(s);
    expect(pilot.input(s,manual)).toBe(manual);
    expect(pilot.moving).toBe(false);
    pilot.begin(s);
    expect(pilot.input(load(),EMPTY_INPUT)).toBe(EMPTY_INPUT);
    expect(pilot.moving).toBe(false);
  });
  it('prioritises breathing and requires a fresh input for a different route',()=>{
    const s=load(),pilot=new Wayfinder();
    pilot.refresh(s);pilot.begin(s);s.player.oxygen=20;
    expect(pilot.input(s,EMPTY_INPUT)).toBe(EMPTY_INPUT);
    expect(pilot.refresh(s)?.kind).toBe('air');
    expect(pilot.moving).toBe(false);
    s.player.oxygen=33;
    expect(pilot.refresh(s)?.kind).toBe('air');
    s.player.oxygen=98;
    expect(pilot.refresh(s)?.kind).toBe('path');
  });
  it('can approach living neighbours but leaves social choices to the player',()=>{
    const s=creatureStageFixture(), pilot=new Wayfinder();
    expect(pilot.refresh(s)?.kind).toBe('nest');
    approach(s,pilot);
    const offer=encounterAvailability(s);
    expect(offer.ready).toBe(true);
    expect(pilot.visible?.key).toBe('V');
    expect(horizontalDistance(s.player.pos,offer.target!.pos)).toBeLessThan(6);
    expect(s.creatureStage!.encounter).toBeNull();
    expect(s.creatureStage!.pack).toEqual([]);
  });
  it('guides a distant greeting into range of the shortest social reply and releases control',()=>{
    const s=creatureStageFixture(), pilot=new Wayfinder();
    pilot.refresh(s);pilot.begin(s);
    for(let i=0;i<800&&!encounterAvailability(s).ready;i++)step(s,pilot.input(s,EMPTY_INPUT));
    const {target}=encounterAvailability(s);
    expect(horizontalDistance(s.player.pos,target!.pos)).toBeGreaterThan(7);
    expect(pilot.refresh(s)?.key).toBeUndefined();
    expect(startEncounter(s)).toBe(true);
    expect(pilot.refresh(s)?.id).toBe('partner-'+target!.id);
    approach(s,pilot);
    expect(horizontalDistance(s.player.pos,target!.pos)).toBeLessThan(6);
    expect(s.creatureStage!.encounter?.round).toBe(0);
    expect(pilot.visible).toBeNull();
  });
  it('finds different real planetary sites and keeps selection while travelling',()=>{
    const s=load('saves/stable-sandbox'), pilot=new Wayfinder();
    const goal=pilot.refresh(s,{biome:2})!;
    expect(goal.id).toBe('biome-2');
    approach(s,pilot);
    expect(horizontalDistance(observer(s),goal.pos)).toBeLessThan(6);
    expect(pilot.goal?.id).toBe(goal.id);
  });
  it('takes a newly space-ready lineage to the actual workshop without buying a ship',()=>{
    const s=load('saves/stable-sandbox'), pilot=new Wayfinder();
    enableHomePlanet(s);enableSpace(s);
    expect(atPlanetBase(s)).toBe(false);
    expect(pilot.refresh(s)).toMatchObject({id:'shipyard',dock:false});
    pilot.select('biome-1');expect(pilot.refresh(s)?.id).toBe('biome-1');
    pilot.select('shipyard');pilot.refresh(s);
    approach(s,pilot);
    expect(atPlanetBase(s)).toBe(true);
    expect(pilot.refresh(s)).toMatchObject({id:'shipyard',dock:true});
    expect(s.space!.ship).toBeNull();
  });
  it('reaches a foreign specimen without a paid scan and cycles through each role once',()=>{
    const s=load('space/native-c3a2-cold-stable'), pilot=new Wayfinder();
    const goals=destinations(s),seen=new Set<string>();
    for(let i=0;i<goals.length;i++){
      const picked=pilot.refresh(s)!;
      seen.add(picked.id);
      pilot.cycle();
    }
    expect(seen.size).toBe(goals.length);
    expect(pilot.visible).toBeNull();
    pilot.cycle();pilot.refresh(s);
    const sample=goals.find(g=>g.specimen)!;
    pilot.select(sample.id);pilot.refresh(s);
    const before=s.space!.expedition!.scans.length;
    approach(s,pilot);
    expect(specimenQuote(s,'scan',sample.specimen!).distance).toBeLessThan(6);
    expect(s.space!.expedition!.scans).toHaveLength(before);
  });
});
