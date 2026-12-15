import { readFileSync } from 'node:fs';
import { describe,it,expect } from 'vitest';
import { createGame } from '../src/game/simulation';
import { activeField,enablePlanetTravel,enterField,fieldGround,navigation,openAtlas,stepField,surveyField,travelAvailability } from '../src/game/planet-travel';
import { planetAtlas,locationGeography } from '../src/game/planet-geography';
import { conversionQuote,conversionResponse,performConversion,CONVERSION_COST } from '../src/game/conversion';
import { tradeQuote } from '../src/game/trade';
import { cityAt,enterCity,citySite,foundCity,foundingAvailability,selectCity,CITY_COST } from '../src/game/cities';
import { activeMachines } from '../src/game/machines';
import { cityHall } from '../src/game/city-spatial';
import { parseGame,serializeGame } from '../src/game/persistence';
import { EMPTY_INPUT,type GameState } from '../src/game/types';
import { locationAddress } from '../src/game/home-planet';
import { atlasChart,zoomAt,constrainAtlasCamera } from '../src/ui/atlas-chart';
import { atlasMarkup,nearbyLand } from '../src/ui/planet-travel';
import { destinations } from '../src/ui/landmarks';
import { Wayfinder } from '../src/ui/wayfinder';
import { fieldSurface,fieldFringe } from '../src/render/civic-meadow';
import { cityPlan,planningCity } from '../src/ui/city-plan';
import { cityBlueprint,cityEconomyAction,cityEconomyMarkup } from '../src/ui/city-economy';
import { advanceCityEconomy } from '../src/game/city-economy';
import { SurveySquare } from '../src/render/planet-field';
import { disposeObject } from '../src/render/organism';

const load=(name='evolution/earned-civilization-budget')=>parseGame(readFileSync('tests/fixtures/'+name+'.save.json','utf8'));

describe('Planetary chart',()=>{
  it('keeps the ground under the pointer and clamps the visible frame at edges',()=>{
    const view={x:360,y:180,zoom:1};
    for(const fx of [-.5,-.28,0,.33,.5])for(const fy of [-.5,-.16,.04,.5]){
      const next=zoomAt(view,3.8,fx,fy);
      expect(next.x+720*fx/next.zoom).toBeCloseTo(view.x+720*fx);
      expect(next.y+360*fy/next.zoom).toBeCloseTo(view.y+360*fy);
      expect(zoomAt(next,.01,fx,fy)).toEqual(view);
    }
    expect(constrainAtlasCamera({x:-2,y:400,zoom:28})).toEqual({x:45,y:337.5,zoom:8});
    expect(constrainAtlasCamera({x:800,y:0,zoom:.1})).toEqual(view);
  });
  it('retains the complete hit grid and finite contour geometry across seeds and early eras',()=>{
    for(const seed of [0,42,481516,20260913,8675309,4294967295]){
      const s=createGame(seed);
      enablePlanetTravel(s);openAtlas(s);
      const before=JSON.stringify(s),chart=atlasChart(s);
      expect(chart).not.toMatch(/NaN|Infinity|undefined/);
      expect(chart.match(/data-cell=/g)).toHaveLength(2592);
      expect(chart).toContain('fill-rule="evenodd"');
      expect(atlasChart(s)).toEqual(chart);
      expect(nearbyLand(s)).toBeUndefined();
      expect(JSON.stringify(s)).toEqual(before);
    }
  });
  it('connects the selected city to its card, escapes names and keeps the view read-only',()=>{
    const s=load(),city=s.cities!.entries[0];
    city.name='<test> & "Záliv"';
    expect(selectCity(s,city.id)).toBe(true);
    const before=JSON.stringify(s),html=atlasMarkup(s);
    expect(html).toContain('class="city-selected"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('&lt;test&gt;');
    expect(html).not.toContain('<test>');
    expect(html.match(/data-action="city-enter:/g)).toHaveLength(1);
    expect(JSON.stringify(s)).toEqual(before);
  });
  it('excludes the current location and all occupied or inaccessible sites',()=>{
    for(const s of [load(),load('geography/sp-009b-economy')]){
      openAtlas(s);
      const nav=navigation(s)!,here=locationGeography(s)!.cell.id,before=JSON.stringify(s);
      const id=nearbyLand(s)!;
      expect(id).not.toEqual(here);
      expect(travelAvailability(s,id).available).toBe(true);
      expect(nav.fields.some(f=>f.cellId===id&&cityAt(s,f.id))).toBe(false);
      expect(JSON.stringify(s)).toEqual(before);
      nav.camera=zoomAt(nav.camera,1.724,-.32,.19);
      expect(navigation(parseGame(serializeGame(s)))!.camera).toEqual(nav.camera);
    }
  });
});

function approach(s:GameState,way:Wayfinder){
  way.begin(s);
  for(let i=0;i<1640&&way.moving;i++){
    if(i%9===0)way.refresh(s);
    stepField(s,way.input(s,EMPTY_INPUT),1/60);
  }
  expect(way.moving).toBe(false);
  return way.refresh(s);
}
function visit(){
  const s=load(),way=new Wayfinder();
  expect(enterField(s,nearbyLand(s)!)).toBe(true);
  for(let i=0;i<3;i++){
    expect(way.refresh(s)!.id).toBe('survey-'+i);
    expect(approach(s,way)?.key).toBe('E');
    expect(surveyField(s)).toBe(true);
  }
  return {s,way};
}
describe('Founding a settlement',()=>{
  it('leads to a checked square and leaves the name and actual charge to the player',()=>{
    const {s,way}=visit(),amount=activeMachines(s)!.resource;
    const goal=way.refresh(s)!;
    expect(goal.founding).toBe('proposal');
    expect(way.count).toBeGreaterThan(1);
    for(const site of destinations(s))expect(citySite(s,locationAddress(s,site.pos)!)).toBeNull();
    way.cycle();expect(way.visible!.id).not.toBe(goal.id);
    expect(approach(s,way)?.founding).toBe('here');
    expect(foundingAvailability(s).available).toBe(true);
    expect(cityAt(s)).toBeNull();
    expect(activeMachines(s)!.resource).toBe(amount);
    expect(foundCity(s,'Novohrad')).toBe(true);
    expect(way.refresh(s)?.id).toBe('city-progress');
    expect(activeMachines(s)!.resource).toBe(amount-CITY_COST);
    expect(cityAt(parseGame(serializeGame(s)))?.name).toBe('Novohrad');
  });
  it('drops proposals as soon as the real budget or prerequisite no longer permits a purchase',()=>{
    const {s}=visit(),m=activeMachines(s)!;
    expect(destinations(s).length).toBeGreaterThan(0);
    m.resource=CITY_COST-.01;
    expect(destinations(s)).toEqual([]);
    m.resource=CITY_COST;
    for(const spring of m.springs)spring.owner='neutral';
    expect(destinations(s)).toEqual([]);
  });
  it('reuses the ring over the sampled field relief and previews the true hall position',()=>{
    const {s}=visit(),field=activeField(s)!,cell=planetAtlas(s.homePlanet!)!.cells[field.cellId];
    const square=new SurveySquare();
    const [ring,hall]=square.children;
    for(const {pos} of destinations(s)){
      square.place(pos,s.seed,cell);
      const actual=cityHall(pos);
      expect(hall.position.toArray()).toEqual([actual.x,fieldGround(s.seed,cell,actual.x,actual.z),actual.z]);
      expect(ring.position.toArray()).toEqual([pos.x,pos.y,pos.z]);
      expect(square.children).toEqual([ring,hall]);
    }
    disposeObject(square);
  });
});

function settle(){
  const {s,way}=visit();
  way.refresh(s);
  approach(s,way);
  expect(foundCity(s,'Radost')).toBe(true);
  return s;
}

describe('Planning a new city',()=>{
  it('only suggests quotes and previews, financing a complete first cycle at actual prices',()=>{
    const s=settle(),city=cityAt(s)!,home=activeMachines(s)!.resource;
    expect(planningCity(s)).toBe(city);
    for(const kind of ['open','house','garden','workshop','invite','invite']){
      const original=JSON.stringify(s);
      const suggestion=cityPlan(s,city,false);
      if(kind!=='open'&&kind!=='invite'){
        expect(suggestion.action).toBe('city-layout:'+kind);
        expect(cityEconomyAction(s,'layout,'+kind)).toBe(false);
        const plan=cityBlueprint(s)!;
        expect(plan.kind).toBe(kind);
        expect(cityPlan(s,city,false,plan.kind).action).toBe('city-econ:build');
        expect(cityEconomyAction(s,'build')).toBe(false);
      }else{
        expect(suggestion.action).toBe('city-econ:'+kind);
        expect(cityEconomyAction(s,kind)).toBe(false);
      }
      expect(cityPlan(s,city,true).action).toBe('city-jump:confirm');
      expect(cityEconomyMarkup(s)).toContain('Potvrdit akci');
      expect(JSON.stringify(s)).toBe(original);
      expect(cityEconomyAction(s,'confirm')).toBe(true);
      expect(cityEconomyAction(s,'confirm')).toBe(false);
    }
    const e=city.economy!;
    expect(activeMachines(s)!.resource).toBe(home-80);
    expect([e.buildings.length,e.residents.length,e.treasury,e.food]).toEqual([3,4,4,8]);
    expect(cityPlan(s,city,false)).toMatchObject({action:'plan',note:expect.stringContaining('+2 jantaru / +2 jídla')});
    for(let i=0;i<600;i++)advanceCityEconomy(city,1/60);
    expect([e.cycle,e.treasury,e.food]).toEqual([1,6,10]);
    expect(cityAt(parseGame(serializeGame(s)))!.economy).toEqual(e);
  });
  it('honours the actual treasury, ownership and local mode',()=>{
    const s=settle(),city=cityAt(s)!;
    activeMachines(s)!.resource=79;
    expect(cityPlan(s,city,false).action).toBe('city-jump:economy');
    activeMachines(s)!.resource=100;
    cityEconomyAction(s,'open');
    expect(cityEconomyAction(s,'confirm')).toBe(true);
    city.economy!.treasury=1;
    expect(cityPlan(s,city,false).action).toBe('city-econ:fund');
    activeMachines(s)!.resource=19;
    expect(cityPlan(s,city,false).action).toBe('city-jump:economy');
    openAtlas(s);
    expect(planningCity(s)).toBeUndefined();
    navigation(s)!.mode='local';
    city.owner={kind:'state',id:'rival'};
    expect(planningCity(s)).toBeUndefined();
  });
  it('does not alter any elevation inside the playable field, including along the border',()=>{
    const s=load(),atlas=planetAtlas(s.homePlanet!)!;
    for(const biome of ['mountain','rainforest','desert','tundra','grassland']){
      const cell=atlas.cells.find(c=>c.biome===biome)!;
      for(let x=-78;x<=78;x+=6)for(let z=-78;z<=78;z+=6){
        expect(fieldSurface(s.seed,cell,x,z)).toBe(fieldGround(s.seed,cell,x,z));
      }
      const low=fieldFringe(cell,s.seed,true),full=fieldFringe(cell,s.seed,false);
      expect(low.geometry.index!.count).toBeLessThan(full.geometry.index!.count);
      expect(full.geometry.index!.count/3).toBeLessThan(48000);
      for(const mesh of [low,full]){
        mesh.geometry.computeBoundingSphere();
        expect(Number.isFinite(mesh.geometry.boundingSphere!.radius)).toBe(true);
        disposeObject(mesh);
      }
    }
  });
});

describe('Decisions on a city visit',()=>{
  it('quotes both prices and walks to the assembly without choosing a response or paying',()=>{
    const s=load(),c=s.cities!.entries[0],way=new Wayfinder();
    expect(enterCity(s,c.id)).toBe(true);
    const q=conversionQuote(s,c),m=activeMachines(s)!,amber=m.resource;
    expect(way.refresh(s)?.visit).toEqual({price:tradeQuote(s,c).offer!.price,remaining:(q.required+1)*CONVERSION_COST});
    way.select('pilgrimage');way.refresh(s);
    expect(approach(s,way)?.rite).toBe('response');
    expect(m.resource).toBe(amber);
    expect(conversionQuote(s,c).progress).toBe(0);
    const reply=conversionResponse(q.token!.situation,q.progress);
    expect(performConversion(s,q.token!,'rite',reply)).toBe(true);
    expect(m.resource).toBe(amber-CONVERSION_COST);
    expect(destinations(s).find(d=>d.id==='visit')!.visit!.remaining).toBe(q.required*CONVERSION_COST);
    expect(performConversion(s,q.token!,'rite',reply)).toBe(false);
    expect(m.resource).toBe(amber-CONVERSION_COST);
  });
  it('offers no unavailable ceremony when the treasury is short',()=>{
    const s=load(),c=s.cities!.entries[0];
    expect(enterCity(s,c.id)).toBe(true);
    activeMachines(s)!.resource=CONVERSION_COST-1;
    const before=JSON.stringify(s);
    expect(destinations(s)[0].id).toBe('visit');
    expect(destinations(s).some(d=>d.rite)).toBe(false);
    expect(JSON.stringify(s)).toEqual(before);
  });
  it('switches from a public assembly to the owner guidance after a paid transfer',()=>{
    const s=load(),c=s.cities!.entries[0],way=new Wayfinder();
    expect(enterCity(s,c.id)).toBe(true);
    expect(way.refresh(s)?.id).toBe('visit');
    for(let i=0;i<7&&c.owner.kind==='state';i++){
      way.select('pilgrimage');way.refresh(s);
      const q=conversionQuote(s,c),last=q.progress===q.required;
      expect(approach(s,way)?.rite).toBe(last?'final':'response');
      expect(performConversion(s,q.token!,last?'complete':'rite',last?null:conversionResponse(q.token!.situation,q.progress))).toBe(true);
    }
    expect(c.owner.kind).toBe('lineage');
    expect(way.refresh(s)?.id).toBe('city-progress');
    expect(destinations(s).some(d=>d.visit||d.rite)).toBe(false);
  });
});
