import * as THREE from 'three';
import { describe,expect,it } from 'vitest';
import { varyMantle,editCreatureSkeleton,undoCreatureEdit,redoCreatureEdit,type CreatureEditState } from '../src/ui/creature-editor';
import { genomeCost,validateGenome } from '../src/game/genome';
import { creatureBodyFixture } from './fixtures/creature-bodies';
import { createWorld } from '../src/game/world';
import { starSystems } from '../src/game/galaxy';
import { PelagicLife } from '../src/render/pelagic';
import { RainGardens } from '../src/render/rain-gardens';
import { villageHearth } from '../src/render/hearth';
import { distantBody } from '../src/render/distant-model';
import { Satellites } from '../src/render/satellites';

function validMesh(mesh:THREE.Mesh){
  const g=mesh.geometry as THREE.BufferGeometry;
  const n=g.getAttribute('position').count;
  expect(n).toBeGreaterThan(0);
  for(const a of Object.values(g.attributes)){
    expect(a.count).toBe(n);
    expect(a.array.every(Number.isFinite)).toBe(true);
  }
  if(g.index){
    expect(g.index.count%3).toBe(0);
    expect(g.index.array.every(i=>i<n)).toBe(true);
  }
}

describe('skin variations',()=>{
  it('keeps the authored anatomy and investment through a complete hue cycle',()=>{
    const initial=creatureBodyFixture('quadruped'),g=structuredClone(initial);
    const hues=new Set<number>();
    for(let i=0;i<360;i++){
      varyMantle(g);hues.add(g.hue);
      expect(validateGenome(g,2)).toEqual([]);
      expect(genomeCost(g)).toBe(genomeCost(initial));
    }
    expect(hues.size).toBe(360);
    expect(g.body.spine).toEqual(initial.body.spine);expect(g.parts).toEqual(initial.parts);
  });
  it('coalesces each variation into one undoable edit',()=>{
    const draft=creatureBodyFixture('biped'),state:CreatureEditState={draft,selection:null,before:null,undo:[],redo:[]};
    const original=structuredClone(draft);
    editCreatureSkeleton(state,varyMantle);
    const changed=structuredClone(state.draft);
    expect(state.undo).toHaveLength(1);
    undoCreatureEdit(state);expect(state.draft).toEqual(original);
    redoCreatureEdit(state);expect(state.draft).toEqual(changed);
  });
});

describe('habitat artwork',()=>{
  it('scales the number of drawn creatures without reallocating or changing the world',()=>{
    const world=createWorld(22,1),before=structuredClone(world),root=new THREE.Group();
    const water=new PelagicLife(world,root);
    const mesh=root.getObjectByName('pelagic-shoals') as THREE.Mesh;
    const g=mesh.geometry;
    validMesh(mesh);
    water.update(42,'low',{x:0,y:2,z:5});
    expect(g.drawRange.count).toBeLessThan(g.index!.count);
    expect(g.drawRange.count%3).toBe(0);
    water.update(0,'high');
    expect(mesh.geometry).toBe(g);expect(g.drawRange.count).toBe(g.index!.count);
    expect(world).toEqual(before);
  });
  it('builds a reproducible meadow with a lower draw budget and two eras of hearth',()=>{
    const w=createWorld(448,2);
    const meadow=new RainGardens(w,true);
    validMesh(meadow.mesh);
    const draw=meadow.mesh.geometry;
    const second=new RainGardens(w,true);
    expect(draw.getAttribute('position').array.every((x,i)=>x===second.mesh.geometry.getAttribute('position').array[i])).toBe(true);
    meadow.update(7,'low',.5);
    expect(draw.drawRange.count).toBeLessThan(draw.index!.count);
    expect(draw.drawRange.count%3).toBe(0);
    for(const machines of [false,true])validMesh(villageHearth({x:4,y:0,z:-4},machines,448));
  });
  it('uses the saved body in local space, respecting hidden parts and separate colours',()=>{
    const model=new THREE.Group(),arm=new THREE.Group();
    const base=new THREE.BoxGeometry(1,1,1);
    model.position.set(45,0,89);model.rotation.y=1.6;
    arm.position.x=2;model.add(arm);
    for(const colour of [0xffff00,0x0000ff,0xffffff]){
      const part=new THREE.Mesh(base,new THREE.MeshStandardMaterial({color:colour}));
      part.visible=colour!==0xffffff;
      arm.add(part);
    }
    const g=distantBody(model);validMesh(new THREE.Mesh(g));
    g.computeBoundingBox();
    expect(g.boundingBox!.min.x).toBeCloseTo(1.5);
    expect(g.boundingBox!.max.x).toBeCloseTo(2.5);
    expect(g.index!.count).toBe(base.index!.count*2);
    const pigment=g.getAttribute('color');
    expect(pigment.getX(0)).toBe(1);expect(pigment.getZ(0)).toBe(0);
    expect(pigment.getZ(pigment.count-1)).toBe(1);
  });
  it('keeps moons outside the globe and freezes their orbit under reduced motion',()=>{
    const globe=new THREE.Group();globe.position.set(7,8,2);globe.scale.setScalar(19);
    const system=starSystems('native')[0];
    const sky=new Satellites(system,new THREE.Vector3(-3,4,0),'high');
    const moon=sky.group.getObjectByName('tidal-moon') as THREE.Mesh;validMesh(moon);
    sky.update(globe,0,true,true);
    const atRest=moon.position.clone();
    expect(atRest.length()).toBeGreaterThan(1.8);
    expect(sky.group.position).toEqual(globe.position);
    expect(sky.group.scale).toEqual(globe.scale);
    sky.update(globe,20,true,true);expect(moon.position).toEqual(atRest);
    sky.update(globe,20,false,true);expect(moon.position).not.toEqual(atRest);
    sky.update(globe,42,false,false);expect(sky.group.visible).toBe(false);
  });
});
