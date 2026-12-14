import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { fiveTribes } from './fixtures/five-tribes';
import { issueTribeOrder, stopTribeUnits } from '../src/game/tribe';
import { issueMachineOrder } from '../src/game/machines';
import { parseGame } from '../src/game/persistence';
import { commandGroup,groupControls } from '../src/ui/command-groups';
import { SettlementPresentation } from '../src/render/settlement';
import { FleetPresentation } from '../src/render/fleet';
import { CITY_BUILDINGS, type CityBuildingKind } from '../src/game/city-economy';
import { civicArchetype } from '../src/render/civic-craft';
import { loamMaterial, meadow } from '../src/render/civic-meadow';
import { activeField } from '../src/game/planet-travel';
import { planetAtlas } from '../src/game/planet-geography';
import { disposeObject } from '../src/render/organism';

it('stores groups outside saves, recalls only living members and does not inherit them in a new run', () => {
  const s=fiveTribes(),[a,b,c]=s.tribe.members;
  const before=JSON.stringify(s);
  commandGroup(s,[a.id,b.id],'1',true);
  expect(commandGroup(s,[c.id],'1',false).selection?.map(u=>u.id)).toEqual([a.id,b.id]);
  expect(commandGroup(s,[a.id,b.id],'1',false).focus).toEqual(a.pos);
  expect(groupControls(s,[a.id,b.id])).toContain('class="bound"');
  expect(JSON.stringify(s)).toEqual(before);
  expect(commandGroup(structuredClone(s),[],'1',false).selection).toBeUndefined();
  b.health=0;
  expect(commandGroup(s,[],'1',false).selection).toEqual([{kind:'member',id:a.id}]);
  commandGroup(s,[c.id],'1',true);
  expect(commandGroup(s,[],'1',false).selection).toEqual([{kind:'member',id:c.id}]);
});

it('cycles free members and shows actual queued movement endpoints until stopped', () => {
  const s=fiveTribes(),[a,b,c]=s.tribe.members;
  const view=new SettlementPresentation(),selected=[{kind:'member' as const,id:a.id}];
  try {
    expect(issueTribeOrder(s,[a.id],'move',{kind:'point',pos:{x:12,y:0,z:30}}).ok).toBe(true);
    expect(issueTribeOrder(s,[a.id],'move',{kind:'point',pos:{x:30,y:0,z:8}},true).ok).toBe(true);
    expect(commandGroup(s,[b.id],'idle',false).selection).toEqual([{kind:'member',id:c.id}]);
    expect(commandGroup(s,[],'idle',true).selection?.map(u=>u.id)).toEqual(s.tribe.members.slice(1).map(u=>u.id));
    view.update(s,selected,1,true);
    const route=view.group.getObjectByName('command-bearing') as THREE.Mesh;
    expect(route.visible).toBe(true);
    expect(route.geometry.drawRange.count).toBeGreaterThanOrEqual(48);
    view.group.updateMatrixWorld(true);
    const vertex=new THREE.Vector3().fromBufferAttribute(route.geometry.getAttribute('position'),0).applyMatrix4(route.matrixWorld);
    expect(vertex.x).toBeCloseTo(12);
    expect(vertex.z).toBeCloseTo(30.92);
    view.update(s,[],2,true);
    expect(route.visible).toBe(false);
    stopTribeUnits(s,[a.id]);
    view.update(s,selected,3,true);
    expect(route.visible).toBe(false);
  } finally { view.dispose(); }
});

it('retains the actual fleet design and omits busy machines from idle selection', () => {
  const s=parseGame(readFileSync('tests/fixtures/vehicles/library-campaign.save.json','utf8'));
  const view=new FleetPresentation();
  try {
    commandGroup(s,[14],'1',true);
    expect(issueMachineOrder(s,[14],'move',{kind:'point',pos:{x:-34,y:0,z:19}}).ok).toBe(true);
    const selected=commandGroup(s,[],'1',false).selection!;
    expect(selected).toEqual([{kind:'machine',id:14}]);
    expect(commandGroup(s,[],'idle',true).selection?.map(u=>u.id)??[]).not.toContain(14);
    view.update(s,selected,1,true);
    expect(view.group.getObjectByName('command-bearing')?.visible).toBe(true);
  } finally { view.dispose(); }
});

it('keeps new civic silhouettes inside the original collision footprints with a single material', () => {
  for(const [name,def] of Object.entries({...CITY_BUILDINGS,hall:{radius:2.5}}))for(const simple of [true,false]){
    const model=civicArchetype(name as CityBuildingKind | 'hall',def.radius,simple);
    const points=model.geometry.getAttribute('position');
    let extent=0;
    for(let i=0;i<points.count;i++)extent=Math.max(extent,Math.hypot(points.getX(i),points.getZ(i)));
    expect(extent,name).toBeLessThanOrEqual(def.radius+.001);
    expect(model.children.length).toBe(0);
    disposeObject(model);
  }
});

it('keeps grass roots away from roads and lots, and frees the only terrain texture on exit', () => {
  const s=parseGame(readFileSync('tests/fixtures/geography/sp-009c-buildings.save.json','utf8'));
  const cell=planetAtlas(s.homePlanet!)!.cells[activeField(s)!.cellId];
  const before=JSON.stringify(s);
  const grass=meadow(cell,s.seed,{x:0,z:0},[{x:0,z:0,radius:5}],
    [{x:-30,z:0,dx:1,dz:0,length:60,width:2}],true);
  const vertices=grass.geometry.getAttribute('position');
  let nearest=Infinity, roadside=Infinity;
  for(let i=0;i<vertices.count;i+=3){
    const x=vertices.getX(i),z=vertices.getZ(i);
    nearest=Math.min(nearest,Math.hypot(x,z));
    if(Math.abs(x)<29)roadside=Math.min(roadside,Math.abs(z));
  }
  expect(Number.isFinite(nearest+roadside)).toBe(true);
  expect(nearest).toBeGreaterThan(5);
  expect(roadside).toBeGreaterThan(2);
  expect(vertices.count/3).toBeLessThan(10000);
  expect(JSON.stringify(s)).toBe(before);
  disposeObject(grass);
  const simple=loamMaterial(true), full=loamMaterial(false);
  expect(simple.map).toBeNull();
  const dispose=vi.spyOn(full.map!,'dispose');
  simple.dispose(); full.dispose();
  expect(dispose).toHaveBeenCalledTimes(1);
});
