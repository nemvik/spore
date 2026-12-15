import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { continueToPlanetEra, step } from '../src/game/simulation';
import { EMPTY_INPUT, type GameState } from '../src/game/types';
import { parseGame,serializeGame } from '../src/game/persistence';
import { recordEcologyContact,ecologyTaxon } from '../src/game/ecology-catalog';
import { activePlanet, planetSupport, planetSampleAvailability, introducePlanetLife, planetVehicle,
  selectPlanetVehicle, togglePlanetTool, samplePlanetLife, preparePlanetNursery } from '../src/game/planet';
import { restorationGoal } from '../src/ui/restoration';
import { gap, Wayfinder } from '../src/ui/wayfinder';

function start() {
  const s=parseGame(readFileSync('tests/fixtures/civilization/native-conversion-before-space.save.json','utf8'));
  expect(continueToPlanetEra(s)).toBe(true);
  return s;
}

function confirm(s:GameState,action:string){
  const [name,id,...part]=action.split(':');
  switch(name){
    case 'planet-vehicle':return selectPlanetVehicle(s,Number(id));
    case 'planet-sample':return samplePlanetLife(s,{kind:id==='culture'?'culture':'creature',id:Number(part[0])});
    case 'planet-tool':return togglePlanetTool(s);
    case 'planet-nursery':return preparePlanetNursery(s,id);
    case 'planet-introduce':return introducePlanetLife(s,Number(id),part.join(':'));
    default:throw new Error('Unsupported offer '+action);
  }
}

describe('restoration advice',()=>{
  it('can reach self-sufficiency from the played unification checkpoint with real movement and explicit purchases',()=>{
    const s=start(),p=activePlanet(s)!,pilot=new Wayfinder();
    const accepted:string[]=[];
    for(let i=0;i<100&&!p.completed;i++){
      const g=pilot.refresh(s)!;
      const action=g.restoration?.action;
      if(action){
        if(g.key==='T')expect(action).toBe('planet-sample:'+planetSampleAvailability(s).target!.kind+':'+planetSampleAvailability(s).target!.id);
        const price=Number(g.restoration!.label?.match(/(\d+) ◈/)?.[1]??0);
        const treasury=s.machines!.resource;
        const result=confirm(s,action);
        expect(result.ok,action+' '+result.message).toBe(true);
        expect(s.machines!.resource).toBeCloseTo(treasury-price,6);
        accepted.push(action);
      }else if(gap(s,g.pos)>g.radius){
        const known=s.journey.ecology!.contacts.length;
        pilot.begin(s);
        for(let j=0;j<1800&&pilot.moving;j++){
          if(j%8===0)pilot.refresh(s);
          step(s,pilot.input(s,EMPTY_INPUT));
        }
        expect(pilot.moving||pilot.blocked,g.id).toBe(false);
        expect(s.journey.ecology!.contacts.length).toBe(known);
      }else{
        for(let j=0;j<180&&!p.completed;j++)step(s,EMPTY_INPUT);
      }
    }
    expect(accepted.filter(a=>a.startsWith('planet-introduce:'))).toHaveLength(15);
    expect(planetSupport(s)).toBe(3);expect(p.stableTime).toBe(30);expect(p.completed).toBe(true);
    expect(restorationGoal(s)).toBeNull();
    expect(activePlanet(parseGame(serializeGame(s)))!.completed).toBe(true);
  },20000);

  it('uses inherited contacts instead of paying to invite a compatible animal twice',()=>{
    const s=start(),p=activePlanet(s)!;
    for(const key of ['culture:0','culture:4','species:bell','species:gnaw','species:crest']){
      const t=ecologyTaxon(key)!;
      recordEcologyContact(s,key,t.role==='producer'?'culture':'feeding',t.stage,t.site===null?null:t.site%3 as 0|1|2);
    }
    expect(confirm(s,restorationGoal(s)!.restoration.action!).ok).toBe(true);
    expect(restorationGoal(s)?.restoration.action).toBe('planet-tool');
    // Isolate ranking at a reachable, habitable bed.
    p.tScore=1;p.temperature=.65;p.atmosphere=-.5;
    planetVehicle(s)!.pos={...p.biomes[0].pos};
    const before=JSON.stringify(s);
    expect(restorationGoal(s)?.restoration.action).toBe('planet-introduce:1:culture:0');
    expect(JSON.stringify(s)).toBe(before);
  });

  it('respects manual site selection and releases it after a world replacement',()=>{
    const s=start(),pilot=new Wayfinder();
    expect(pilot.refresh(s)?.restoration).toBeDefined();
    pilot.select('biome-3');
    expect(pilot.refresh(s)?.id).toBe('biome-3');
    expect(pilot.refresh(parseGame(serializeGame(s)))?.restoration).toBeDefined();
    s.deathReason='Konec';expect(restorationGoal(s)).toBeNull();
  });
});
