import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { planetAtlas } from '../src/game/planet-geography';
import { parseGame } from '../src/game/persistence';
import { initialVehicle, seaBlueprint } from '../src/game/blueprint';
import { harbour } from '../src/render/civic-craft';
import { TradeWinds } from '../src/render/trade-winds';
import { tradeCountry, ROUTE_CELL_SIZE } from '../src/render/trade-country';
import { createMachine } from '../src/render/machine';
import { biomeFringe } from '../src/render/planet-fringe';
import { disposeObject } from '../src/render/organism';

function check(mesh:THREE.Mesh){
  const pos=mesh.geometry.getAttribute('position');
  expect(pos.count).toBeGreaterThan(0);
  for(const a of Object.values(mesh.geometry.attributes)){
    expect(a.count).toBe(pos.count);
    expect(a.array.every(Number.isFinite)).toBe(true);
  }
  expect(mesh.geometry.index?.array.every(i=>i<pos.count)).not.toBe(false);
  return pos.count;
}

describe('expedition landscapes',()=>{
  const from=new THREE.Vector3(),to=new THREE.Vector3(12,0,-12);
  it.each(['low','medium','high'] as const)('drives the wake with real motion and suppresses swell motion on %s',quality=>{
    const route=new TradeWinds(from,to,quality);
    const boat=new THREE.Group(), {sea}=route;
    try{
      const data=sea.material.uniforms;
      expect(check(sea)).toBeLessThan(quality==='low'?3000:25000);
      boat.rotation.y=Math.PI/2;boat.position.set(1.3,0,-3.9);
      route.update(boat,12,true,false);
      expect(data.heading.value.x).toBeCloseTo(1);
      expect(data.underway.value).toBe(1);expect(data.seconds.value).toBe(12);
      expect(data.hull.value.toArray()).toEqual([1.3,-3.9]);
      expect(sea.position.x).toBe(1);expect(sea.position.z).toBe(-4);
      route.update(boat,14,false,true);
      expect(data.underway.value).toBe(0);expect(data.seconds.value).toBe(0);
      expect(data.shores.value.toArray()).toEqual([0,0,12,-12]);
    }finally{disposeObject(sea);}
  });
  it('keeps an open slip along the first leg, with a matching berth at the far end',()=>{
    for(const [a,b] of [[from,to],[to,from]]){
      const pier=harbour(a,b,a===from);
      try{
        expect(check(pier)).toBeLessThan(1500);
        const forward=pier.getWorldDirection(new THREE.Vector3());
        expect(forward.dot(b.clone().sub(a).normalize())).toBeCloseTo(1);
        const pos=pier.geometry.getAttribute('position');
        expect(pos.array.every((_,j)=>j%3!==0||Math.abs(pos.getX(j/3))>1.2||pos.getZ(j/3)<-2)).toBe(true);
      }finally{disposeObject(pier);}
    }
  });
  it.each([false,true])('batches the atlas country across the longitude seam, air %s',air=>{
    const s=parseGame(readFileSync('tests/fixtures/commerce/native-sea-crossing.save.json','utf8'));
    const atlas=planetAtlas(s.homePlanet!)!;
    const path=[from,new THREE.Vector3(ROUTE_CELL_SIZE,0,0),to];
    const stored=JSON.stringify([path,atlas]);
    const land=tradeCountry(atlas,71,path,air,false);
    const ground=land.getObjectByName('atlas-relief') as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshStandardMaterial>;
    const released=vi.spyOn(ground.material.map!,'dispose');
    try{
      expect(land.children).toHaveLength(2);
      expect(check(ground)).toBeLessThan(76000);
      expect(check(land.children[1] as THREE.Mesh)).toBeLessThan(35000);
      expect(JSON.stringify([path,atlas])).toBe(stored);
    }finally{disposeObject(land);}
    expect(released).toHaveBeenCalledOnce();
  });
  it('builds a different rooted silhouette at each altitude within a single draw',()=>{
    const tops=new Set<number>();
    for(const level of [1,2,3] as const){
      const flower=biomeFringe({id:level,level,pos:{x:1,y:0,z:2}});
      try{
        const count=check(flower);
        // Original flowers in the inner 13 m + at most 46 patches of
        // 18 four-blade tufts sharing their roots across the outer belt.
        expect(count).toBeLessThan(6000+46*18*13);
        const pos=flower.geometry.getAttribute('position');
        let outer=0;
        for(let i=0;i<count;i++)if(Math.hypot(pos.getX(i),pos.getZ(i))>13)outer++;
        expect(outer).toBeGreaterThan(5000);
        expect(count-outer).toBeLessThan(6000);
        flower.geometry.computeBoundingBox();
        tops.add(flower.geometry.boundingBox!.max.y);
        flower.grow(0,1);const healthy=flower.material.color.r;
        flower.grow(8,.67);expect(flower.material.color.r).toBeLessThan(healthy);
      }finally{disposeObject(flower);}
    }
    expect(tops.size).toBe(3);
  });
  it('keeps the window belt attached to the user cabin, swept wings only on airframes',()=>{
    for(const bp of [initialVehicle('air','migration'),seaBlueprint(),initialVehicle('tank','restoration')]){
      const machine=createMachine(bp);
      try{
        const cockpit=machine.getObjectByName('pilot-lantern') as THREE.Mesh;
        expect(cockpit.parent!.userData.kind).toBe('cabin');
        expect(check(cockpit)).toBeLessThan(650);
        const wing=machine.getObjectByName('swept-wing') as THREE.Mesh;
        if(bp.carrier==='air')expect(check(wing)).toBeLessThan(300);
        else expect(wing).toBeUndefined();
      }finally{disposeObject(machine);}
    }
  });
});
