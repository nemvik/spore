import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { expect, it, vi } from 'vitest';
import { parseGame } from '../src/game/persistence';
import { activeField } from '../src/game/planet-travel';
import { PlanetFieldRenderer } from '../src/render/planet-field';
import { SettlementPresentation } from '../src/render/settlement';
import { FleetPresentation } from '../src/render/fleet';

const fixture = (name:string) => parseGame(readFileSync('tests/fixtures/' + name + '.save.json', 'utf8'));

it('shows the same units on low and medium and caches stationary overlays', () => {
  const view = new SettlementPresentation(), state = fixture('saves/alliance-completed');
  const before = JSON.stringify(state), selected = [{ kind:'member' as const,id:2 }];
  try {
    view.update(state,selected,1);
    const picks = view.pickTargets();
    const ring = view.group.getObjectByName('selection-ring') as THREE.Mesh;
    const overlay = ring.geometry.attributes.position as THREE.BufferAttribute;
    const revision = overlay.version;
    expect(ring.visible).toBe(true);
    expect(view.group.getObjectByName('lodge-contact')!.visible).toBe(true);
    view.update(state,selected,3,true,'low');
    expect(view.group.getObjectByName('lodge-contact')!.visible).toBe(false);
    expect(overlay.version).toBe(revision);
    expect(view.pickTargets()).toEqual(picks);
    expect(JSON.stringify(state)).toBe(before);
  } finally { view.dispose(); }
});

it('animates the pennants except on low or with reduced motion', () => {
  const machines = new FleetPresentation(), campaign = fixture('vehicles/library-campaign');
  try {
    machines.update(campaign,[],1);
    const flag = machines.group.getObjectByName('ownership-flag') as THREE.Mesh;
    const position = flag.geometry.getAttribute('position');
    const original = position.array.slice();
    machines.update(campaign,[],2);
    expect(position.array).not.toEqual(original);
    machines.update(campaign,[],3,true);
    const frozen = position.array.slice();
    machines.update(campaign,[],6,true);
    expect(position.array).toEqual(frozen);
    machines.update(campaign,[],8,false,'low');
    expect(position.array).toEqual(frozen);
  } finally { machines.dispose(); }
});

it('retains the saved city and focus, freezes census motion, and releases instance buffers on quality change and exit', () => {
  const game = fixture('geography/sp-009c-buildings'), field = activeField(game)!;
  const before = JSON.stringify(game), view = new PlanetFieldRenderer();
  let scene!: THREE.Scene;
  const renderer = { render(s:THREE.Scene) { scene=s; } } as unknown as THREE.WebGLRenderer;
  const draw = (reducedMotion:boolean,quality:'low'|'medium') => view.render(renderer,game,0,.55,25,reducedMotion,quality);
  vi.stubGlobal('innerWidth',1280); vi.stubGlobal('innerHeight',800);
  try {
    draw(true,'medium'); view.cityView=true; draw(true,'medium');
    const camera = view.cameraState();
    const batches = scene.children.filter((m): m is THREE.InstancedMesh => m instanceof THREE.InstancedMesh);
    const disposed = batches.map(b=>vi.spyOn(b,'dispose'));
    const census = batches.find(m=>m.name==='city-residents')!;
    const city = game.cities!.entries.find(c=>c.address.locationId===field.id)!;
    expect(census.count).toBe(city.economy!.residents.length);
    expect(city.owner.kind).toBe('lineage');
    expect(census.geometry.getAttribute('color').count).toBe(census.geometry.getAttribute('position').count);
    expect(census.geometry).not.toBeInstanceOf(THREE.CapsuleGeometry);
    const parcels=batches.find(m=>m.name==='city-wares')!;
    expect(parcels.count).toBeLessThanOrEqual(census.count);
    const original = census.instanceMatrix.array.slice();
    const carried = parcels.instanceMatrix.array.slice();
    const time = field.world.time;
    field.world.time+=3;
    draw(true,'medium'); expect(census.instanceMatrix.array).toEqual(original);
    expect(parcels.instanceMatrix.array).toEqual(carried);
    draw(false,'medium'); expect(census.instanceMatrix.array).not.toEqual(original);
    field.world.time=time;
    draw(true,'low');
    expect(view.cameraState()).toEqual(camera);
    expect(scene.children.filter(m=>m instanceof THREE.InstancedMesh)).toHaveLength(batches.length-1);
    const remaining = scene.children.filter(m=>m instanceof THREE.InstancedMesh).map(b=>vi.spyOn(b,'dispose'));
    view.dispose(); view.dispose();
    for(const spy of [...disposed,...remaining]) expect(spy).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(game)).toBe(before);
  } finally { view.dispose(); vi.unstubAllGlobals(); }
});

it('grows a single garden batch only while it can produce food and retires it at low detail',()=>{
  const game=fixture('geography/sp-009b-economy'), economy=game.cities!.entries[0].economy!;
  const garden=economy.buildings.find(b=>b.kind==='garden')!;
  const view=new PlanetFieldRenderer();
  let scene!:THREE.Scene;
  const renderer={render(s:THREE.Scene){scene=s;}} as unknown as THREE.WebGLRenderer;
  const draw=(level:'medium'|'low'='medium')=>view.render(renderer,game,0,.55,25,true,level);
  vi.stubGlobal('innerWidth',1280);vi.stubGlobal('innerHeight',720);
  try{
    draw();
    const crop=scene.getObjectByName('city-crops') as THREE.Mesh;
    expect(crop.visible).toBe(true);
    expect(crop.geometry.index!.count/3).toBeLessThan(2600);
    const release=vi.spyOn(crop.geometry,'dispose');
    garden.enabled=false;draw();expect(crop.visible).toBe(false);
    garden.enabled=true;economy.treasury=0;draw();expect(crop.visible).toBe(false);
    economy.treasury=20;draw();expect(crop.visible).toBe(true);
    draw('low');
    expect(scene.getObjectByName('city-crops')).toBeUndefined();
    expect(release).toHaveBeenCalledOnce();
  }finally{view.dispose();vi.unstubAllGlobals();}
});
