import { commandRay, type ViewportRect } from './command-picking';
import { Satellites } from './satellites';
import { CurrentCourse } from './current-course';
import type { CurrentRun } from '../game/currents';
import { SpaceCoreView } from './space-core';
import { SpaceDiscoveriesView } from './space-discoveries';
import { SpaceCombatView } from './space-combat';
import { activeSpaceBattle } from '../game/space-combat-content';
import { ShipOutfitView } from './space-outfit';
import { SpaceAlliesView } from './space-allies';
import { SpaceEmbassyView } from './space-embassy';
import { empireAt } from '../game/space-empires';
import { SpaceColonyView } from './space-colony';
import { quarantineAt } from '../game/space-events-content';
import { colonyCapacity } from '../game/space-economy';
import { foreignGround } from '../game/space-life';
import * as THREE from 'three';
import type { GameState, Settings } from '../game/types';
import { FlightPose, climateProjector, slipstream } from './space-flow';
import { OrbitalLight, solarDirection } from './space-atmosphere';
import type { SpaceScale } from '../game/space-types';
import { planetAtlas } from '../game/planet-geography';
import { createShip, animateShip } from './ship';
import { disposeObject } from './organism';
import { planetSystem } from '../game/galaxy';
import { activeForeignPlanet, foreignSpecimenTargets } from '../game/space-expedition';
import { createForeignGlobe, ForeignSurfaceView, foreignClimateColors, updateForeignGlobe } from './space-biome';

const normal = (longitude: number, latitude: number) => { const a = longitude * Math.PI / 180, b = latitude * Math.PI / 180; return new THREE.Vector3(Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)); };
const views: Record<SpaceScale, { radius: number; center: THREE.Vector3; offset: THREE.Vector3; distance: number }> = {
  surface: { radius: 34, center: new THREE.Vector3(0, -34, 0), offset: new THREE.Vector3(), distance: 19 },
  // Keep the entire planet beyond the free-flight volume at every scale
  // except the approach to a physical surface. Offset for a parallax horizon.
  orbit: { radius: 100, center: new THREE.Vector3(-68, -166, -159), offset: new THREE.Vector3(0, 2, 0), distance: 23 },
  system: { radius: 25.6, center: new THREE.Vector3(-32, -86, -117), offset: new THREE.Vector3(0, 3, 14), distance: 29 },
};
/** A single active scene in the existing WebGL context. The globe uses the real home atlas. */
export class SpaceRenderer {
  private course = new CurrentCourse();
  private family:Satellites|null=null;
  race: CurrentRun | null = null;
  private scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(48, 1, .1, 1600);
  private ship: THREE.Group | null = null; private globe: THREE.Group | null = null; private star: THREE.Group | null = null; private beacon: THREE.Mesh | null = null;
  private surface: ForeignSurfaceView | null = null; private beam: THREE.Line | null = null; private homeAtlas = false;
  private colony: SpaceColonyView | null = null;
  private embassy: SpaceEmbassyView | null = null;
  private outfit: ShipOutfitView | null = null;
  private allies: SpaceAlliesView | null = null;
  private combat: SpaceCombatView | null = null;
  private discoveries: SpaceDiscoveriesView | null = null;
  private core: SpaceCoreView | null = null;
  private orbit: OrbitalLight | null = null;
  private stream: ReturnType<typeof slipstream> | null = null;
  private projector: ReturnType<typeof climateProjector> | null = null;
  private haze = new THREE.Fog('#789eb0', 24, 76);
  private key = ''; private focus = new THREE.Vector3(); private pose = new FlightPose(); private size = new THREE.Vector2();
  dispose() { this.course.close(); this.stream = null; this.projector = null; this.orbit?.dispose(); this.orbit = null; this.family=null; disposeObject(this.scene); this.scene.clear(); this.ship = null; this.globe = null; this.star = null; this.beacon = null; this.surface = null; this.beam = null; this.colony = null; this.embassy = null; this.outfit = null; this.allies = null; this.combat = null; this.discoveries = null; this.core = null; this.homeAtlas = false; this.key = ''; }
  pickSpecimen(s: GameState, x: number, y: number, viewport: ViewportRect) {
    if (!this.surface || s.space?.leg || !s.space || activeSpaceBattle(s.space) ||
      this.surface.world !== activeForeignPlanet(s)) return null;
    const ray = commandRay(this.camera, x, y, viewport);
    return ray ? this.surface.pick(ray, [this.ship, this.colony?.group, this.embassy?.group,
      this.discoveries?.group, this.core?.group]) : null;
  }
  cameraState() { return { position: this.camera.position.toArray(), focus: this.focus.toArray(), ship: this.ship?.position.toArray() ?? null, globe: this.globe?.position.toArray() ?? null, renderedHomeAtlas: this.homeAtlas, foreignSurface: this.surface?.world.id ?? null }; }
  private build(s: GameState, quality: Settings['quality'], key: string) {
    const p = s.space!; this.dispose(); this.key = key;
    this.scene.background = new THREE.Color('#070f21');
    this.scene.add(new THREE.HemisphereLight('#bcdcf8', '#2d536a', 1.65));
    const sun = new THREE.DirectionalLight('#ffe3b5', 3.8); sun.position.copy(solarDirection); this.scene.add(sun);
    const bounce = new THREE.DirectionalLight('#8ad9ff', 1.45); bounce.position.set(1, .2, .65); this.scene.add(bounce);
    const system = planetSystem(p.homePlanetId, p.location!.planetId)!;
    this.homeAtlas = system.index === 0;
    if (!this.homeAtlas) { this.globe = createForeignGlobe(system); this.scene.add(this.globe); }
    else {
    this.globe = new THREE.Group(); this.scene.add(this.globe);
    const ocean = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshStandardMaterial({ color: '#206482', roughness: .6, metalness: .25 })); this.globe.add(ocean);
    const atlas = planetAtlas(s.homePlanet!), colors: Record<string, string> = { ocean: '#286588', shelf: '#479498', rainforest: '#387c66', grassland: '#8eaa72', desert: '#c4ab7a', tundra: '#d9dfcf', mountain: '#888d83' };
    if (atlas) {
      const points: number[] = [], shades: number[] = [];
      for (const cell of atlas.cells) {
        const color = new THREE.Color(colors[cell.biome]), r = 1.002 + Math.max(0, cell.elevationMeters) / 80000;
        const corners = [[-2.5, -2.5], [2.5, -2.5], [2.5, 2.5], [-2.5, 2.5]].map(([x, y]) => normal(cell.longitude + x, cell.latitude + y).multiplyScalar(r));
        for (const index of [0, 1, 2, 0, 2, 3]) { points.push(...corners[index].toArray()); shades.push(color.r, color.g, color.b); }
      }
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3)); geometry.computeVertexNormals();
      this.globe.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })));
      this.globe.quaternion.setFromUnitVectors(normal(atlas.anchors[2].longitude, atlas.anchors[2].latitude), new THREE.Vector3(0, 1, 0));
    }
    this.globe.add(new THREE.Mesh(new THREE.SphereGeometry(1.025, 48, 24), new THREE.MeshBasicMaterial({ color: '#6fbac8', transparent: true, opacity: .08, depthWrite: false })));
    }
    this.orbit = new OrbitalLight(this.globe, system, quality); this.scene.add(this.orbit.sky);
    if(quality!=='low'){
      this.family=new Satellites(system,solarDirection,quality);this.scene.add(this.family.group);
    }
    this.star = new THREE.Group(); this.star.add(new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffce80' }))); this.star.position.set(-65, 8, -50); this.scene.add(this.star);
    this.beacon = new THREE.Mesh(new THREE.TorusGeometry(3.2, .042, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffe9a2', transparent: true, opacity: .73, depthWrite: false })); this.beacon.rotation.x = -Math.PI / 2; this.scene.add(this.beacon);
    this.pose = new FlightPose();
    if (quality !== 'low') {
      this.projector = climateProjector();
      this.stream = slipstream();
      this.scene.add(this.projector,this.stream);
    }
    this.ship = createShip(p.ship!.creation.blueprint); this.ship.scale.setScalar(.8); this.orbit.finishShip(this.ship); this.scene.add(this.ship);
    this.outfit = new ShipOutfitView(); this.ship.add(this.outfit.group);
    this.allies = new SpaceAlliesView(); this.scene.add(this.allies.group);
    this.combat = new SpaceCombatView(); this.scene.add(this.combat.group);
    if (p.discoveries) { this.discoveries = new SpaceDiscoveriesView(system, p.discoveries.society.planetId, quality === 'low'); this.scene.add(this.discoveries.group); }
    if (p.core) { this.core = new SpaceCoreView(system, s.player.genome, quality === 'low'); this.scene.add(this.core.group); }
    this.beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:'#97eddc',transparent:true,opacity:.8}));this.beam.visible=false;this.scene.add(this.beam);
  }
  render(renderer: THREE.WebGLRenderer, s: GameState, yaw: number, pitch: number, zoom: number, reducedMotion: boolean, selected: string | null = null, quality: Settings['quality'] = 'medium', photo=false, shot?:import('./passage').PassageShot) {
    const p = s.space, l = p?.location; if (!p?.ship || !l) return;
    const key = JSON.stringify([p.homePlanetId, l.planetId, p.ship.creation, !!p.discoveries, !!p.core, quality]); if (this.key !== key || this.core && this.core.genome !== s.player.genome) this.build(s, quality, key);
    this.outfit!.sync(p, p.elapsed, reducedMotion);
    const world = activeForeignPlanet(s), system = planetSystem(p.homePlanetId, l.planetId)!;
    if (world && (!this.surface || this.surface.world !== world)) { if (this.surface) { this.scene.remove(this.surface.group); this.surface.dispose(); } this.surface = new ForeignSurfaceView(world,system,this.orbit!.terrainMap); this.scene.add(this.surface.group); }
    if (!world && this.surface) { this.scene.remove(this.surface.group); this.surface.dispose(); this.surface = null; }
    if (this.surface && p.expedition) { const targets=foreignSpecimenTargets(s); this.surface.sync(p.expedition,photo?null:targets.find(t=>t.life.id===selected)?.life.id ?? targets[0]?.life.id ?? null,world!.elapsed,reducedMotion,l.pos,quality); }
    const settlement = world ? p.economy?.colonies.find(item => item.planetId === world.id) : null;
    if (this.colony && this.colony.id !== settlement?.id) { this.scene.remove(this.colony.group); this.colony.dispose(); this.colony = null; }
    if (settlement && !this.colony) { this.colony = new SpaceColonyView(settlement.id, settlement, foreignGround(world!.seed, -7, -5)); this.scene.add(this.colony.group); }
    if (this.colony && settlement) { this.colony.sync(settlement, colonyCapacity(s, settlement), p.economy!.elapsed, reducedMotion, !!quarantineAt(p.events?.current, settlement.planetId)); this.colony.group.visible = !p.leg || p.leg.elapsed < p.leg.duration * .8; }
    const society = world ? empireAt(s, world.id) : null;
    if (this.embassy && this.embassy.id !== society?.id) { this.scene.remove(this.embassy.group); this.embassy.dispose(); this.embassy = null; }
    if (society && !this.embassy) { this.embassy = new SpaceEmbassyView(society.id, society, foreignGround(world!.seed, 7, -5)); this.scene.add(this.embassy.group); }
    if (this.embassy && society) { this.embassy.sync(society, p.elapsed, reducedMotion); this.embassy.group.visible = !p.leg || p.leg.elapsed < p.leg.duration * .8; }
    (this.scene.background as THREE.Color).set(world ? system.living ? '#315861' : system.temperature>0 ? '#76534c' : '#4b657d' : '#070f21');
    const climate = p.expedition?.version === 2 ? p.expedition.worlds.find(planet => planet.id === l.planetId) : undefined;
    if (p.expedition?.version === 2) {
      if (climate && !this.homeAtlas) updateForeignGlobe(this.globe!, system, climate);
      if (world) (this.scene.background as THREE.Color).copy(foreignClimateColors(world).sky);
    }
    const from = views[l.scale], to = p.leg ? views[p.leg.to.scale] : from;
    let t = p.leg ? p.leg.elapsed / p.leg.duration : 0; t = t * t * (3 - 2 * t);
    const offset = from.offset.clone().lerp(to.offset, t);
    const source = new THREE.Vector3(l.pos.x, l.pos.y, l.pos.z), destination = p.leg ? new THREE.Vector3(p.leg.to.pos.x, p.leg.to.pos.y, p.leg.to.pos.z) : source;
    this.ship!.position.copy(source.lerp(destination, t).add(offset));
    const moving = this.pose.sync(this.ship!, p, reducedMotion || quality === 'low');
    const ignition=shot?.ignition;
    animateShip(this.ship!, ignition===undefined?p.elapsed:ignition*3,
      moving||ignition!==undefined&&ignition>.02&&ignition<.96, reducedMotion, p.ship.health > 0);
    this.orbit!.update(p.elapsed, reducedMotion, system, climate);
    this.allies!.sync(p, offset, this.ship!.position, reducedMotion);
    this.combat!.sync(p, offset, this.ship!.position, reducedMotion);
    this.discoveries?.sync(p, reducedMotion);
    this.core?.sync(p, reducedMotion);
    this.globe!.position.copy(from.center).lerp(to.center, t); this.globe!.scale.setScalar(THREE.MathUtils.lerp(from.radius, to.radius, t));
    if (p.leg && p.leg.from.systemId !== p.leg.to.systemId) this.globe!.scale.multiplyScalar(1 - .85 * Math.sin(Math.PI * t));
    this.globe!.visible = !world;
    if (this.surface) { this.surface.group.visible = !p.leg || p.leg.elapsed < p.leg.duration * .8; this.globe!.visible = !this.surface.group.visible; }
    this.family?.update(this.globe!,p.elapsed,reducedMotion,l.scale!=='surface' && p.leg?.to.scale!=='surface');
    const last = p.expedition?.actions.at(-1), effect = world && last && last.planetId === world.id && p.elapsed - last.at < .65;
    this.beam!.visible = !!effect;
    if (effect) {
      const item = world.life.find(item=>item.id===last.lifeId) ?? p.expedition!.cargo.find(item=>item.id===last.lifeId);
      if (item) { const pos=this.beam!.geometry.getAttribute('position');pos.setXYZ(0,this.ship!.position.x,this.ship!.position.y,this.ship!.position.z);pos.setXYZ(1,item.pos.x,item.pos.y+.5,item.pos.z);pos.needsUpdate=true;this.beam!.geometry.computeBoundingSphere(); }
      else this.beam!.visible=false;
    }
    const climateTool = p.expedition?.version === 2 ? p.expedition.biosphere.tool : 'off';
    if (this.projector) this.projector.visible = false;
    if (world && !p.leg && climateTool !== 'off') {
      this.beam!.visible = true;
      const position = this.beam!.geometry.getAttribute('position');
      position.setXYZ(0, this.ship!.position.x, this.ship!.position.y, this.ship!.position.z);
      const ground = foreignGround(world.seed, this.ship!.position.x, this.ship!.position.z);
      position.setXYZ(1, this.ship!.position.x, ground + .02, this.ship!.position.z);
      position.needsUpdate = true; this.beam!.geometry.computeBoundingSphere();
      (this.beam!.material as THREE.LineBasicMaterial).color.set(climateTool === 'warm' ? '#ffc275' : climateTool === 'cool' ? '#9aceff' : '#b9ecd3');
      if (this.projector) {
        this.projector.visible = true;
        this.projector.position.copy(this.ship!.position);
        this.projector.position.y = ground;
        this.projector.scale.y = this.ship!.position.y - ground;
        this.projector.material.uniforms.phase.value = reducedMotion ? 0 : p.elapsed * 1.2 % 1;
        this.projector.material.uniforms.tint.value.copy((this.beam!.material as THREE.LineBasicMaterial).color);
      }
    } else (this.beam!.material as THREE.LineBasicMaterial).color.set('#97eddc');
    // Project the actual flight position and active climate tool onto the ground.
    // No fabricated effects on another planet, in transit, or while the tool is off.
    if (this.surface) {
      this.surface.setLighting(this.ship!.position, !!settlement, !p.leg && climateTool !== 'off'
        ? (this.beam!.material as THREE.LineBasicMaterial).color : null, reducedMotion ? 0 : p.elapsed);
    }
    this.scene.fog = this.surface?.group.visible && quality !== 'low' ? this.haze : null;
    if (this.scene.fog) this.haze.color.copy(this.scene.background as THREE.Color);
    this.star!.visible = quality === 'low' && (l.scale === 'system' || p.leg?.to.scale === 'system');
    // The amber landing ellipse is a destination, not a second hull ring.
    this.beacon!.visible = !photo && !p.leg && (l.scale === 'surface' || Math.hypot(l.pos.x,l.pos.z) > 4);
    this.beacon!.position.copy(offset); this.beacon!.position.y -= l.scale === 'surface' ? 0 : 1;
    // The local relief can occlude half the landing ring at baseline y=0.
    if (world) this.beacon!.position.y += foreignGround(world.seed, 0, 0) + .16;
    this.focus.copy(this.ship!.position); const battle = activeSpaceBattle(p);
    if (battle) this.focus.lerp(this.combat!.enemy.position, .5);
    // Ease away during scale changes only. Both endpoints and player input
    // retain the original framing; no idle drift, battle wobble or camera roll.
    const pullback = p.leg && !reducedMotion && quality !== 'low' && !battle ? 8 * t * (1 - t) : 0;
    let distance = pullback + THREE.MathUtils.lerp(from.distance, to.distance, t) * THREE.MathUtils.clamp(zoom / 25, .7, 2) + (battle ? 20 : 0);
    renderer.getSize(this.size);
    this.camera.aspect = this.size.x / Math.max(1,this.size.y);
    // Pull back when the pilot disengages. The old fixed midpoint would
    // eventually leave both combatants behind the side panels/offscreen.
    if (battle) {
      const separation = this.ship!.position.distanceTo(this.combat!.enemy.position);
      const panel = this.size.x > 1100 ? 298 : this.size.x > 760 ? 269 : 224;
      const lane = THREE.MathUtils.clamp((this.size.x-2*panel)/Math.max(1,this.size.y),.46,.86);
      const frame = Math.max(0,separation-22)/(2*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))*lane);
      distance += frame;
    }
    const elevation = THREE.MathUtils.clamp(pitch, .12, 1.2);
    this.camera.position.set(this.focus.x + Math.sin(yaw) * distance * Math.cos(elevation), this.focus.y + Math.sin(elevation) * distance, this.focus.z + Math.cos(yaw) * distance * Math.cos(elevation)); this.camera.lookAt(this.focus);
    if(this.surface?.group.visible)this.surface.clearSight(this.camera.position,this.ship!.position);
    this.orbit!.sky.visible = this.globe!.visible;
    this.orbit!.sky.position.copy(this.camera.position);
    this.camera.updateProjectionMatrix();
    if (this.stream) {
      this.stream.visible = (!!p.leg||ignition!==undefined&&ignition>0&&ignition<1) && !reducedMotion;
      const uniforms = this.stream.material.uniforms;
      uniforms.progress.value = ignition??t;
      uniforms.aspect.value = this.camera.aspect;
      uniforms.jump.value = p.leg && p.leg.from.systemId !== p.leg.to.systemId ? 1 : 0;
    }
    this.course.update(this.scene,this.race,l.pos,p.elapsed,reducedMotion,offset);
    if(shot)shot.draw(this.scene,this.camera,this.focus,this.ship!);
    else renderer.render(this.scene, this.camera);
  }
}
