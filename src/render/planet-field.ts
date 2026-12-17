import { CityLife } from './city-life';
import type { BuildingAppearance } from '../game/building-design';
import type { CityBuildingKind } from '../game/city-economy';
import { civicArchetype } from './civic-craft';
import { liveTowers, towerTarget, towerOnline, TOWER_RANGE } from '../game/city-defense';
import { fieldRaid } from '../game/defense';
import { MilitaryPresentation } from './military';
import { activeMachines } from '../game/machines';
import { ownerColor } from '../game/states';
import { createBuilding } from './building';
import { cityAt } from '../game/cities';
import { cityHall, cityLot, CITY_SQUARE_RADIUS } from '../game/city-spatial';
import { cityEconomyPreview } from '../game/city-economy';
import * as THREE from 'three';
import type { GameState, Vec3 } from '../game/types';
import { activeField, fieldActorPosition, fieldGround } from '../game/planet-travel';
import { planetAtlas, type AtlasCell } from '../game/planet-geography';
import { createOrganism, animateOrganism, disposeObject } from './organism';
import { civicLandscape, civicPlaza, gardenBeds, hallWindows, type CivicLane } from './civic-landscape';
import type { Detail } from './command-style';

type Plan={point:{x:number;z:number};kind:CityBuildingKind;appearance?:BuildingAppearance};

/** Bend the survey ring to local relief. Reuse its buffers when the player
 * walks a plot. Only the true paid building enters collision and saves. */
export class SurveySquare extends THREE.Group {
  private ring=new THREE.Mesh(
    new THREE.RingGeometry(CITY_SQUARE_RADIUS-.29,CITY_SQUARE_RADIUS,64).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0xabffcb,transparent:true,opacity:.8,depthWrite:false})
  );
  private hall=civicArchetype('hall',cityHall({x:0,y:0,z:0}).radius,true);
  constructor(){
    super();
    Object.assign(this.hall.material,{transparent:true,opacity:.43,depthWrite:false});
    this.hall.material.emissive.setHex(0x21957a);
    this.add(this.ring,this.hall);
  }
  place(point:Vec3,seed:number,cell:AtlasCell){
    const hall=cityHall(point);
    this.hall.position.set(hall.x,fieldGround(seed,cell,hall.x,hall.z),hall.z);
    const {x,y,z}=point;
    this.ring.position.set(x,y,z);
    const v=this.ring.geometry.getAttribute('position');
    for(let i=0;i<v.count;i++){
      v.setY(i,fieldGround(seed,cell,x+v.getX(i),z+v.getZ(i))-y+.08);
    }
    v.needsUpdate=true;
    this.ring.geometry.computeBoundingSphere();
  }
}

/** One disposable remote scene, shared WebGL renderer. Inactive fields retain data only. */
export class PlanetFieldRenderer {
  cityView = false;
  warView = false;
  previewFocus = false;
  towerView:number|null=null;
  private military=new MilitaryPresentation();
  cameraState(){return {construction:this.preview?{x:this.preview.position.x,z:this.preview.position.z,focused:this.previewFocus}:null,warView:this.warView,cityView:this.cityView,towerView:this.towerView,position:{x:this.camera.position.x,y:this.camera.position.y,z:this.camera.position.z}};}
  private scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(48, 1, .1, 400);
  private identity: unknown = null;
  private cityIdentity: unknown = null;
  private cityLayout = '';
  private lights: {id:number;mesh:THREE.Mesh;crops?:THREE.Mesh}[]=[];
  private towers: {id:number;model:THREE.Group;bar:THREE.Mesh;range:THREE.Mesh;flash:THREE.Mesh}[]=[];
  private life?:CityLife;
  private preview?:THREE.Group;
  private square?:SurveySquare;
  private blueprint='';
  private posts:THREE.Mesh[]=[];
  private terrainDetails: THREE.InstancedMesh | null = null;
  private windows: THREE.InstancedMesh | null = null;
  private actor: THREE.Group | null = null;
  private markers: THREE.Mesh[] = [];
  private last = new THREE.Vector3();
  dispose(): void {
    this.terrainDetails?.dispose(); this.windows?.dispose();
    this.terrainDetails = null; this.windows = null;
    this.military.dispose(); this.life?.dispose();disposeObject(this.scene); this.scene.clear(); this.identity = null; this.cityIdentity = null; this.actor = null; this.markers = [];this.cityLayout='';this.lights=[];this.towers=[];this.life=undefined;
    this.posts=[];this.preview=undefined;this.square=undefined;this.blueprint='';
   }
  render(renderer: THREE.WebGLRenderer, s: GameState, yaw: number, pitch: number, zoom: number, reducedMotion = false, quality: Detail = 'medium', plan:Plan|null=null, photo=false,site?:Vec3,shot?:import('./passage').PassageShot): void {
    const field = activeField(s)!; const cell = planetAtlas(s.homePlanet!)!.cells[field.cellId];
    const current=cityAt(s),layout=JSON.stringify([quality,current?.economy?.buildings.map(b=>[b.id,b.kind,b.lot,b.appearance]),current?.economy?.residents.map(r=>r.id),current?.owner]);
    if (this.identity !== field || this.cityIdentity !== current || this.cityLayout!==layout) {
      if(this.identity!==field){this.cityView=false;this.towerView=null;}
      this.dispose(); this.identity = field; this.cityIdentity = current;this.cityLayout=layout;
      this.scene.background = new THREE.Color(cell.biome === 'tundra' ? '#a3c8d6' : '#efbb85');
      this.scene.fog = new THREE.Fog(cell.biome==='rainforest'?0x6aaca0:cell.biome==='grassland'?0xaab993:this.scene.background, 76, 205);
      this.scene.add(new THREE.HemisphereLight(0xa8ddff, 0x534065, 1.65));
      const light = new THREE.DirectionalLight(0xffcf81, 3.15); light.position.set(-56, 35, 18); this.scene.add(light);
      const streets:CivicLane[]=[];
      this.terrainDetails = civicLandscape(this.scene, field, cell, s.seed, current, quality,streets);
      const city=cityAt(s);
      if(city){
        const p=city.address.position,hall=cityHall(p),floor=fieldGround(s.seed,cell,hall.x,hall.z);
        const mesh=(g:THREE.BufferGeometry,color:string,x:number,y:number,z:number)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.8}));m.position.set(x,y,z);this.scene.add(m);return m;};
        // Terrain-following square is traversable; only the circular hall is solid.
        this.scene.add(civicPlaza(p,ownerColor(s,city),s.seed,cell));
        const landmark=civicArchetype('hall',hall.radius,quality==='low');
        const civicCenter=new THREE.Group();
        civicCenter.name='city-hall';
        civicCenter.position.set(hall.x,floor,hall.z);
        civicCenter.add(landmark);
        this.scene.add(civicCenter);
        if (quality !== 'low') {
          this.windows = hallWindows();
          this.windows.position.set(hall.x,floor+3.1,hall.z);
          this.scene.add(this.windows);
        }
        const mast=mesh(new THREE.CylinderGeometry(.12,.12,4,8),'#eddaa0',hall.x,floor+9,hall.z);
        const emblem = mesh(new THREE.OctahedronGeometry(.8),ownerColor(s,city),hall.x,floor+11,hall.z);
        emblem.material.emissive.copy(emblem.material.color); emblem.material.emissiveIntensity = .42;
        civicCenter.attach(mast);
        civicCenter.attach(emblem);
        for(const b of city.economy?.buildings??[]) {
          const q=cityLot(city,b.lot)!,y=fieldGround(s.seed,cell,q.x,q.z);
          const model=createBuilding(b.kind,b.appearance,(x,z)=>fieldGround(s.seed,cell,q.x+x,q.z+z)-y,quality==='low');model.position.set(q.x,y,q.z);this.scene.add(model);
          if(b.kind==='tower'){
            const bar=mesh(new THREE.BoxGeometry(3,.25,.25),'#9af0c2',q.x,y+8,q.z);
            const range=mesh(new THREE.TorusGeometry(TOWER_RANGE,.07,4,64),ownerColor(s,city),q.x,y+.2,q.z);range.rotation.x=-Math.PI/2;
            const flash=mesh(new THREE.SphereGeometry(.5,8,6),'#ffe4a0',q.x,y+7.2,q.z);
            this.towers.push({id:b.id,model,bar,range,flash});
          }
          const lamp=mesh(new THREE.SphereGeometry(.3,8,6),'#9af0c2',q.x,y+4.9,q.z);
          const crops=b.kind==='garden'&&quality!=='low'?gardenBeds(field,cell,s.seed,p,q,streets):undefined;
          if(crops)this.scene.add(crops);
          this.lights.push({id:b.id,mesh:lamp,crops});
        }
      }
      for (const patch of field.world.patches) {
        const marker = new THREE.Mesh(new THREE.TorusGeometry(2.1, .16, 8, 32), new THREE.MeshStandardMaterial({ color: '#ffe8a1', emissive: '#b58629', emissiveIntensity: .4 }));
        marker.rotation.x = -Math.PI / 2; marker.position.set(patch.center.x, patch.center.y + .3, patch.center.z); this.markers.push(marker); this.scene.add(marker);
        const post = new THREE.Mesh(new THREE.OctahedronGeometry(.8), new THREE.MeshStandardMaterial({ color: '#ffe8a1' })); post.position.set(patch.center.x, patch.center.y + 2, patch.center.z); this.scene.add(post); this.posts.push(post);
      }
      this.actor = createOrganism(s.player.genome);
      if(city?.economy?.residents.length){
        this.life=new CityLife(city,streets,s.seed,cell,this.actor,quality==='low');
        this.scene.add(this.life.bodies,this.life.parcels);
      }
      this.scene.add(this.actor);this.scene.add(this.military.group); const p = fieldActorPosition(s)!; this.last.set(p.x,p.y,p.z);
    }
    this.military.update(s,reducedMotion);
    const p = fieldActorPosition(s)!;
    this.actor!.position.set(p.x, p.y, p.z); this.actor!.rotation.y = field.heading;
    const moved = this.last.distanceTo(this.actor!.position) > .001; this.last.copy(this.actor!.position);
    animateOrganism(this.actor!, reducedMotion ? 0 : field.world.time, moved && !reducedMotion ? 8 : 0, 0, 2, 0, 0, undefined, { position: p, heading: field.heading, groundAt: (x, z) => fieldGround(s.seed, cell, x, z) });
    this.markers.forEach((m, i) => { const mat = m.material as THREE.MeshStandardMaterial; mat.color.set(field.world.patches[i].discovered ? '#88f2bb' : '#ffe8a1'); mat.emissive.set(field.world.patches[i].discovered ? '#2a8460' : '#b58629'); });
    if(current?.economy){
      const preview=cityEconomyPreview(current);
      this.lights.forEach(({id,mesh,crops})=>{
        const b=current.economy!.buildings.find(b=>b.id===id)!;
        const staffed=preview.staffed.includes(id);
        if(crops)crops.visible=staffed;
        (mesh.material as THREE.MeshStandardMaterial).color.set(b.kind==='tower'
          ? !b.defense!.health?'#ad5149':towerOnline(current,b)?'#9af0c2':'#edca7c'
          : !b.enabled?'#777979':!preview.funded?'#e67968':staffed||b.kind==='house'?'#9af0c2':'#edca7c');
      });
      this.towers.forEach(t=>{const b=current.economy!.buildings.find(b=>b.id===t.id)!;t.model.scale.y=b.defense!.health>0?1:.3;t.bar.scale.x=Math.max(.001,b.defense!.health/100);t.range.visible=this.cityView||this.warView||this.towerView===t.id;t.flash.visible=towerOnline(current,b)&&b.defense!.cooldown>1.05;(t.bar.material as THREE.MeshStandardMaterial).color.set(b.defense!.health>30?'#9af0c2':'#e97963');});
      this.life?.update(field.world.time,reducedMotion,preview.staffed);
    }
    for(const node of this.posts)node.visible=!photo;
    for(const node of this.markers)node.visible=!photo;
    if(this.square)this.square.visible=false;
    const plot=site&&!current&&!photo?site:undefined;
    if(plot){
      if(!this.square){this.square=new SurveySquare();this.scene.add(this.square);}
      this.square.visible=true;
      this.square.place(plot,s.seed,cell);
    }
    const blueprint=plan?JSON.stringify(plan):'';
    if(blueprint!==this.blueprint){
      if(this.preview){this.preview.removeFromParent();disposeObject(this.preview);this.preview=undefined;}
      this.blueprint=blueprint;
      this.previewFocus=!!plan;
      if(plan){
        const {x,z}=plan.point,floor=fieldGround(s.seed,cell,x,z);
        const model=createBuilding(plan.kind,plan.appearance,(dx,dz)=>fieldGround(s.seed,cell,x+dx,z+dz)-floor,quality==='low');
        model.name='construction-preview';
        model.position.set(x,floor,z);
        model.traverse(node=>{
          if(!(node instanceof THREE.Mesh))return;
          node.raycast=()=>{};
          for(const mat of Array.isArray(node.material)?node.material:[node.material]){
            mat.transparent=true;mat.opacity=.52;mat.depthWrite=false;
            mat.emissive?.setHex(0x21957a);
          }
        });
        this.preview=model;
        this.scene.add(model);
      }
    }
    this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
    const city=cityAt(s),hall=city&&cityHall(city.address.position);
    const nearCity=city&&(this.cityView||Math.hypot(p.x-city.address.position.x,p.z-city.address.position.z)<24);
    const deployment=s.military?.deployment,unit=deployment&&activeMachines(s)?.fleet.find(u=>u.id===deployment.unitId);
    const selected=deployment?.cityId===city?.id&&deployment?.phase==='field'?unit:null;
    const opponent=city&&fieldRaid(s,city)?.unit;
    const battle=this.warView&&city&&(selected??opponent);
    const tower=battle&&city?liveTowers(city).map(b=>towerTarget(s,city,b).pos).sort((a,b)=>Math.hypot(a.x-battle.pos.x,a.z-battle.pos.z)-Math.hypot(b.x-battle.pos.x,b.z-battle.pos.z))[0]:null;
    const partner=selected&&opponent?opponent.pos:tower;
    const battleFocus=battle&&(partner&&Math.hypot(battle.pos.x-partner.x,battle.pos.z-partner.z)<=32?{x:(battle.pos.x+partner.x)/2,y:(battle.pos.y+partner.y)/2,z:(battle.pos.z+partner.z)/2}:battle.pos);
    const selectedTower=city?.economy?.buildings.find(b=>b.kind==='tower'&&b.id===this.towerView),towerFocus=selectedTower&&city?towerTarget(s,city,selectedTower).pos:null;
    if(moved)this.previewFocus=false;
    const approach=plot?Math.max(0,1-Math.hypot(plot.x-p.x,plot.z-p.z)/12):0;
    const focus=(this.previewFocus?this.preview?.position:null)??towerFocus??(battleFocus?battleFocus:this.cityView&&city?{x:city.address.position.x+7,y:city.address.position.y+2,z:city.address.position.z}:nearCity&&hall?{x:(p.x+hall.x)/2,y:p.y+2,z:(p.z+hall.z)/2}:approach?{x:p.x+6*approach,y:p.y+approach,z:p.z}:p);
    const distance = this.preview&&this.previewFocus?Math.max(28,zoom):towerFocus?Math.max(20,zoom):battle?Math.max(25,zoom*1.5):nearCity&&city?.economy?Math.max(25,Math.min(100,65+(zoom-25)*1.6)):Math.max(nearCity?40:18,Math.min(45,zoom+14*approach));
    this.camera.position.set(focus.x + Math.sin(yaw) * distance * Math.cos(pitch), focus.y + Math.max(12, distance * Math.sin(pitch)), focus.z + Math.cos(yaw) * distance * Math.cos(pitch));
    if (this.windows) this.windows.visible = this.camera.position.distanceToSquared(this.windows.position) < 90*90;
    this.camera.lookAt(focus.x, focus.y, focus.z);
    if(shot){
      // Keep the instanced windows in world space except while the hall rises.
      const center=this.scene.getObjectByName('city-hall');
      if(this.windows)center?.attach(this.windows);
      try { shot.draw(this.scene,this.camera,focus,this.actor!); }
      finally { if(this.windows)this.scene.attach(this.windows); }
    }else renderer.render(this.scene, this.camera);
  }
}
