import { readFileSync } from 'node:fs';
import { describe,expect,it } from 'vitest';
import * as THREE from 'three';
import { cityAt,enableCities } from '../src/game/cities';
import { applyCityOrder, advanceCityEconomy, cityEconomyPreview,cityOrderForecast,type CityOrder } from '../src/game/city-economy';
import { buildingSite,CITY_LOTS } from '../src/game/city-spatial';
import { cityCommandRevision } from '../src/game/defense';
import { parseGame } from '../src/game/persistence';
import { planetAtlas } from '../src/game/planet-geography';
import { activeField } from '../src/game/planet-travel';
import { cityEconomyAction,cityEconomyMarkup,cityBlueprint } from '../src/ui/city-economy';
import { civicLandscape,type CivicLane } from '../src/render/civic-landscape';
import { CityLife,staffLanes } from '../src/render/city-life';
import { createOrganism,disposeObject } from '../src/render/organism';

const load=(name='sp-009b-economy')=>parseGame(readFileSync('tests/fixtures/geography/'+name+'.save.json','utf8'));

describe('local planning preview',()=>{
  it('simulates a hiring shortfall before payment, and cancellation changes nothing',()=>{
    const s=load(),c=cityAt(s)!,original=structuredClone(s),revision=cityCommandRevision(c);
    const preview=cityOrderForecast(s,c,{kind:'invite'},revision)!;
    expect(preview.before.funded).toBe(true);
    expect(preview.after.funded).toBe(false);expect(preview.after.workers).toBe(0);
    cityEconomyAction(s,'invite');expect(cityEconomyMarkup(s)).toContain('Po akci nezbude');
    cityEconomyAction(s,'cancel');expect(cityEconomyMarkup(s)).not.toContain('city-comparison');
    expect(s).toEqual(original);
    expect(cityOrderForecast(s,c,{kind:'invite'},revision-1)).toBeNull();
    expect(cityOrderForecast(s,c,{kind:'supplies'},revision)).toBeNull();
  });

  it('matches actual single-cycle balances across six decisions',()=>{
    const s=load('sp-009a-city');enableCities(s);const c=cityAt(s)!;
    expect(applyCityOrder(s,c.id,{kind:'open'},cityCommandRevision(c))).toBe(true);
    const e=c.economy!;
    const enact=(order:CityOrder)=>{
      const revision=cityCommandRevision(c),before=structuredClone(s);
      const forecast=cityOrderForecast(s,c,order,revision);
      expect(forecast,order.kind).not.toBeNull();expect(s).toEqual(before);
      expect(applyCityOrder(s,c.id,order,revision)).toBe(true);
      for(let i=0;i<600;i++)advanceCityEconomy(c,1/60);
      expect(forecast!.after).toEqual({
        money:e.treasury,food:e.food,workers:e.last!.workers,happiness:e.last!.happiness,
        hungry:e.last!.hungry,funded:e.last!.funded,net:e.last!.income-e.last!.upkeep,
      });
    };
    for(const building of ['house','garden'] as const){
      const lot=CITY_LOTS.find(l=>!buildingSite(s,c,l.id,building))!.id;
      cityEconomyAction(s,'kind,'+building);cityEconomyAction(s,'lot,'+lot);
      expect(cityBlueprint(s)?.kind).toBe(building);
      enact({kind:'build',building,lot});
      expect(cityBlueprint(s)).toBeNull();
    }
    enact({kind:'invite'});enact({kind:'supplies'});
    const id=e.buildings[1].id;
    enact({kind:'enable',id,enabled:false});
    enact({kind:'demolish',id});
  });

  it('routes workers of the census only to actual staffed sites, without advancing the economy',()=>{
    const s=load(),c=cityAt(s)!,e=c.economy!,f=activeField(s)!,cell=planetAtlas(s.homePlanet!)!.cells[f.cellId];
    const scene=new THREE.Scene(),lanes:CivicLane[]=[],unchanged=structuredClone(e);
    const trees=civicLandscape(scene,f,cell,s.seed,c,'medium',lanes);
    const model=createOrganism(s.player.genome);
    const life=new CityLife(c,lanes,s.seed,cell,model,false);
    scene.add(life.bodies,life.parcels);
    const {workers,staffed}=cityEconomyPreview(c);
    expect(scene.getObjectByName('street-lanterns')).toBeDefined();
    expect(staffLanes(e,lanes,staffed)).toHaveLength(workers);
    life.update(22,true,staffed);
    expect(life.bodies.count).toBe(e.residents.length);
    const start=life.bodies.instanceMatrix.array.slice();
    life.update(44,true,staffed);
    expect(life.bodies.instanceMatrix.array).toEqual(start);
    life.update(45,false,staffed);
    expect(life.bodies.instanceMatrix.array).not.toEqual(start);
    life.update(56,false,[]);expect(life.parcels.count).toBe(0);
    expect(e).toEqual(unchanged);
    trees?.dispose();life.dispose();disposeObject(model);disposeObject(scene);
  });
});
