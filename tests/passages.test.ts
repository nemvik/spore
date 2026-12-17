import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { cellCameraZoom, recordCellMeal } from '../src/game/cell-growth';
import { parseGame } from '../src/game/persistence';
import { groundHeight } from '../src/game/random';
import { createGame, step } from '../src/game/simulation';
import { EMPTY_INPUT, type Settings } from '../src/game/types';
import { CellCamera } from '../src/render/cell-camera';
import { arrivalPose, Passage, PassageClock, passages, type PassageKind } from '../src/render/passage';
import { Wayfinder } from '../src/ui/wayfinder';

const reef = () => parseGame(readFileSync('tests/fixtures/evolution/spines-reef.save.json', 'utf8'));

describe('a single plane for the first swim', () => {
  it('keeps north up, projects equal distances at any depth and still picks a meal on the plane', () => {
    const cell = new CellCamera();
    const camera = cell.follow({x:1,y:1.1,z:2},0,12.5,16/9,.02,true);
    camera.updateMatrixWorld(true);
    const pos = new THREE.Vector3(1,1.1,2).project(camera);
    const food = new THREE.Vector3(1,1.1,-4).project(camera);
    const high = new THREE.Vector3(1,6,-4).project(camera);
    expect(food.y).toBeGreaterThan(pos.y);
    expect(pos.x).toBeCloseTo(0);
    expect(food.y).toBeCloseTo(high.y);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(food.x,food.y),camera);
    const point = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-1.1),new THREE.Vector3());
    expect(point?.z).toBeCloseTo(-4);
    expect(point?.x).toBeCloseTo(1);
  });

  it('eases through growth tiers and can frame a load or reduced motion immediately', () => {
    const s = createGame(481516,false,true,true,true,true,true,[],true);
    const cell = new CellCamera();
    const frame = (snap = false) => cell.follow(s.player.pos,0,cellCameraZoom(s,25),1.6,1/60,snap).top;
    const start = frame();
    recordCellMeal(s);
    expect(frame()).toBe(start);
    recordCellMeal(s);
    const first = frame();
    expect(first).toBeGreaterThan(start);
    expect(frame(true)).toBeGreaterThan(first);
    const resized = cell.follow(s.player.pos,0,cellCameraZoom(s,25),.8,0,true);
    expect(resized.right/resized.top).toBeCloseTo(.8);
  });
});

describe('reef depth assistance', () => {
  it('gets to the first elevated culture by WASD alone, leaving harvesting to the player', () => {
    const s = reef(), way = new Wayfinder();
    const initial = way.refresh(s)!;
    expect(initial.pos.y-s.player.pos.y).toBeGreaterThan(8);
    const oxygen = s.player.oxygen;
    for (let i=0;i<720&&!way.goal?.key;i++) {
      const dx=initial.pos.x-s.player.pos.x, dz=initial.pos.z-s.player.pos.z;
      const d=Math.hypot(dx,dz);
      const x=Math.abs(dx)<d*.38?0:Math.sign(dx), z=Math.abs(dz)<d*.38?0:Math.sign(dz);
      const input=way.input(s,{...EMPTY_INPUT,x,z},true,true);
      if(input.x!==x||input.z!==z||input.tend||input.feed||Math.abs(input.vertical)>1)throw Error('Assistance exceeded vertical control');
      step(s,input);
      if(i%9===0)way.refresh(s);
    }
    expect(way.goal).toMatchObject({id:initial.id,key:'T'});
    expect(s.player.pos.y).toBeCloseTo(initial.pos.y,1);
    expect(s.player.oxygen).toBeLessThan(oxygen);
    expect(s.journey.cargo).toBeNull();
  });

  it('respects manual depth, release grace, idle input, a hidden marker, other stages and the opt-out', () => {
    const s=reef(), way=new Wayfinder();
    way.refresh(s);
    const towards={...EMPTY_INPUT,x:-1,z:-1}, manual={...towards,vertical:-1};
    expect(way.input(s,EMPTY_INPUT,true,true)).toBe(EMPTY_INPUT);
    expect(way.input(s,towards,true,false)).toBe(towards);
    expect(way.input(s,towards,false,true)).toBe(towards);
    expect(way.input(s,{...towards,x:1,z:1},true,true).vertical).toBe(0);
    expect(way.input(s,towards,true,true).vertical).toBeGreaterThan(0);
    expect(way.input(s,manual,true,true)).toBe(manual);
    expect(way.input(s,towards,true,true)).toBe(towards);
    s.tick+=60;
    expect(way.input(s,towards,true,true).vertical).toBeGreaterThan(0);
    way.cycle(true);
    expect(way.visible).toBeNull();
    expect(way.input(s,towards,true,true)).toBe(towards);
    way.cycle();
    expect(way.input({...s,stage:2},towards,true,true)).toBe(towards);
  });
});

describe('in-engine passages', () => {
  it.each(Object.keys(passages) as PassageKind[])('times each %s cue once, even across a slow frame', kind => {
    const clock=new PassageClock(kind,false), heard:string[]=[];
    const play=(cue:string)=>heard.push(cue);
    for(const dt of [0,-5,Number.NaN, .05,.7,1.6,.083,10,10])clock.advance(dt,play);
    expect(clock.done).toBe(true);
    expect(clock.seconds).toBe(clock.duration);
    expect(heard).toEqual(passages[kind].cues.map(([,cue])=>cue));
    expect(clock.duration).toBeGreaterThanOrEqual(4);
    expect(clock.duration).toBeLessThanOrEqual(7);
  });

  it('offers a quiet dissolve without choreography, movement or queued cues', () => {
    const film=new PassageClock('surf',true), play=vi.fn();
    film.advance(.18,play);
    expect(arrivalPose(reef(),film)).toBeUndefined();
    film.advance(.22,play);
    expect(film.done).toBe(true);
    expect(play).not.toHaveBeenCalled();
  });

  it.each(['current','surf'] as const)('settles the %s shot on the true spawn, leaving campaign data alone', kind => {
    const s=reef(), clock=new PassageClock(kind,false);
    if(kind==='surf'){
      s.player.pos={x:0,y:groundHeight(0,0,2)+1.2,z:0};
    }
    const before=JSON.stringify(s);
    clock.advance(passages[kind].crossing,()=>{});
    const first=arrivalPose(s,clock)!;
    expect(first.pos.z).toBeGreaterThan(s.player.pos.z+4);
    expect(first.speed).toBeGreaterThan(0);
    clock.advance(10,()=>{});
    const last=arrivalPose(s,clock)!;
    expect(last.pos).toEqual(s.player.pos);
    expect(last.time).toBeCloseTo(s.world.time);
    expect(Math.cos(last.heading)).toBeCloseTo(Math.cos(s.player.heading));
    expect(last.speed).toBe(0);
    expect(JSON.stringify(s)).toEqual(before);
  });

  it.each(['city','launch'] as const)('restores the %s scene and camera even if a film frame fails', kind => {
    const scene=new THREE.Scene(), view=new THREE.PerspectiveCamera();
    const actor=new THREE.Group(), hall=new THREE.Group();
    hall.name='city-hall';
    hall.position.set(6,0,-2);
    actor.position.set(1,3,7);
    actor.rotateY(.37);
    view.position.set(-2,8,17);
    scene.add(actor,hall);
    const pos=actor.position.clone(), rotation=actor.quaternion.clone();
    const renderer={
      getDrawingBufferSize:(size:THREE.Vector2)=>size.set(960,540),
      getContext:()=>({TEXTURE0:0}),
      state:{activeTexture:vi.fn()},
      copyFramebufferToTexture:vi.fn(),
      render:(actual:THREE.Scene,camera:THREE.Camera)=>{
        expect(actual).toBe(scene);
        expect(camera).not.toBe(view);
        if(kind==='city')expect(hall.scale.y).toBeLessThan(1);
        else expect(actor.position.y).toBeLessThan(pos.y);
        throw new Error('lost frame');
      }
    } as unknown as THREE.WebGLRenderer;
    const film=new Passage(kind,renderer,{quality:'low',reducedMotion:false} as Settings);
    film.clock.advance(1.5,()=>{});
    expect(()=>film.render(reef(),shot=>shot!.draw(scene,view,pos,actor))).toThrow('lost frame');
    expect(scene.children).toEqual([actor,hall]);
    expect(hall.scale.y).toBe(1);
    expect(actor.position).toEqual(pos);
    expect(actor.quaternion.toArray()).toEqual(rotation.toArray());
    expect(view.position.toArray()).toEqual([-2,8,17]);
    film.dispose();
  });

  it('uses the saved frame as a fallback and releases both GPU copies across a resize and skip', () => {
    let width=960;
    const images=new Set<THREE.Texture>();
    const disposed=new Set<THREE.Texture>();
    let activeUnit=1;
    const renderer={
      getContext:()=>({TEXTURE0:0}),
      state:{activeTexture:(slot:number)=>{activeUnit=slot;}},
      getDrawingBufferSize:(size:THREE.Vector2)=>size.set(width,540),
      copyFramebufferToTexture:(image:THREE.Texture)=>{
        // A previous composite can leave a different sampler selected.
        expect(activeUnit).toBe(0);
        activeUnit=1;
        images.add(image);
        image.addEventListener('dispose',()=>disposed.add(image));
      },
      render:vi.fn(),
    } as unknown as THREE.WebGLRenderer;
    const film=new Passage('current',renderer,{quality:'low',reducedMotion:false} as Settings);
    expect(film.clock.still).toBe(true);
    const destination=vi.fn();
    film.render(reef(),destination);
    width=700;
    film.render(reef(),destination);
    expect(destination).toHaveBeenCalledTimes(2);
    expect(renderer.render).toHaveBeenCalledTimes(2);
    film.dispose();
    expect(disposed.size).toBe(3);
    expect([...images].every(image=>disposed.has(image))).toBe(true);
  });
});
