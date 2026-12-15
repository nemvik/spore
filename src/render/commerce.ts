import * as THREE from 'three';
import { TradeWinds } from './trade-winds';
import { cargoShadow, tradeCountry, ROUTE_CELL_SIZE } from './trade-country';
import { harbour } from './civic-craft';
import type { GameState,Settings } from '../game/types';
import { activeDelivery } from '../game/commerce';
import { DEGREES_PER_CELL, planetAtlas, wrapLongitude } from '../game/planet-geography';
import { createMachine, animateMachine } from './machine';
import { disposeObject } from './organism';

/** Actual saved atlas path, compressed for a readable transport camera. */
export class CommerceRenderer {
  private scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(45,1,.1,800);
  private identity='';private vehicle:THREE.Group|null=null;private cargo:THREE.Group|null=null;
  private points:THREE.Vector3[]=[];private size=new THREE.Vector2();private focus=new THREE.Vector3();
  private progress=0;
  private wind?:TradeWinds;
  private shadow?:THREE.Mesh;
  private route?:THREE.Line;
  dispose(){if(!this.identity)return;disposeObject(this.scene);this.scene.clear();this.identity='';this.wind=undefined;this.shadow=undefined;this.route=undefined;this.vehicle=null;this.cargo=null;this.points=[];}
  cameraState(){return {commerce:true,progress:this.progress,position:this.camera.position.toArray(),focus:this.focus.toArray(),vehicle:this.vehicle?.position.toArray()??null,cargo:this.cargo?.visible??false};}
  render(renderer:THREE.WebGLRenderer,s:GameState,yaw:number,pitch:number,zoom:number,reducedMotion=false,quality:Settings['quality']='medium',photo=false):void {
    const a=activeDelivery(s);if(!a){this.dispose();return;}const d=a.delivery,air=d.blueprint.carrier==='air',boat=d.blueprint.carrier==='boat';
    const key=JSON.stringify([quality,s.id,a.contract.id,d.id,d.blueprint,d.route]);
    if(this.identity!==key){
      this.dispose();this.identity=key;this.scene.background=new THREE.Color(boat?'#a8cdd0':'#c1d7c8');this.scene.fog=boat?new THREE.Fog('#a8cdd0',60,195):new THREE.Fog('#c1d7c8',23,68);
      this.scene.add(new THREE.HemisphereLight('#f1ffdd','#304b45',2.7));const sun=new THREE.DirectionalLight('#fff0c9',3);sun.position.set(-20,35,20);this.scene.add(sun);
      const atlas=planetAtlas(s.homePlanet!)!;
      const scale=ROUTE_CELL_SIZE/DEGREES_PER_CELL;
      this.points=d.route.map((id,i)=>{if(!i)return new THREE.Vector3();const p=atlas.cells[d.route[i-1]],n=atlas.cells[id];return new THREE.Vector3(wrapLongitude(n.longitude-p.longitude)*scale,0,(p.latitude-n.latitude)*scale);});
      for(let i=1;i<this.points.length;i++)this.points[i].add(this.points[i-1]);
      if(boat){
        const end=this.points.length-1;
        this.wind=new TradeWinds(this.points[0],this.points[end],quality);
        this.scene.add(this.wind.sea,harbour(this.points[0],this.points[1],true),
          harbour(this.points[end],this.points[end-1],false));
      }else{
        this.shadow=cargoShadow(air);
        this.scene.add(tradeCountry(atlas,d.route[0],this.points,air,quality==='low'),this.shadow);
      }
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(this.points.map(p=>p.clone().setY(.02))),new THREE.LineDashedMaterial({color:'#ffe3a1',dashSize:.8,gapSize:.5}));line.computeLineDistances();this.scene.add(line);this.route=line;
      this.vehicle=createMachine(d.blueprint);this.vehicle.name='paid-commerce-carrier';this.scene.add(this.vehicle);
      // Amber crystals on a visible carrier rack; no replacement vehicle geometry.
      this.cargo=new THREE.Group();const amber=new THREE.MeshStandardMaterial({color:'#ffbe53',emissive:'#a74e08',emissiveIntensity:.3,roughness:.4});
      for(const x of [-.35,.35]){const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.28),amber);crystal.position.set(x,1.65,-.5);this.cargo.add(crystal);}
      this.cargo.position.y=(this.vehicle.userData.bounds as THREE.Box3).max.y-1.35;this.vehicle.add(this.cargo);
    }
    const total=this.points.length-1,p=THREE.MathUtils.clamp(d.progress,0,total),i=Math.min(total-1,Math.floor(p)),from=this.points[i],to=this.points[i+1],back=d.phase==='returning';
    this.vehicle!.position.lerpVectors(from,to,p-i);this.vehicle!.position.y=air?5:boat?.08:Number(this.vehicle!.userData.groundClearance)+.04;
    this.vehicle!.rotation.y=Math.atan2(to.x-from.x,to.z-from.z)+(back?Math.PI:0);
    const moving=back?p>1e-8:p<total-1e-8;animateMachine(this.vehicle!,reducedMotion?0:d.elapsed,moving&&!reducedMotion?3:0,moving&&!reducedMotion);this.cargo!.visible=!d.delivered;
    this.wind?.update(this.vehicle!,d.elapsed,moving,reducedMotion);
    if(this.shadow){
      this.shadow.position.copy(this.vehicle!.position).setY(-.057);
      this.shadow.rotation.y=this.vehicle!.rotation.y;
    }
    this.route!.visible=!photo;
    this.progress=p;this.focus.copy(this.vehicle!.position);this.focus.y+=.7;renderer.getSize(this.size);
    const w=Math.max(1,this.size.x),h=Math.max(1,this.size.y);this.camera.aspect=w/h;this.camera.setViewOffset(w,h,photo?0:-Math.min(350,w*.35)/2,0,w,h);
    const distance=THREE.MathUtils.clamp(Number.isFinite(zoom)?zoom*.6:15,9,36),angle=Number.isFinite(yaw)?yaw:0,elevation=THREE.MathUtils.clamp(Number.isFinite(pitch)?pitch:.65,.22,1.25);
    this.camera.position.set(this.focus.x+Math.sin(angle)*distance*Math.cos(elevation),this.focus.y+distance*Math.sin(elevation),this.focus.z+Math.cos(angle)*distance*Math.cos(elevation));this.camera.lookAt(this.focus);this.camera.updateProjectionMatrix();renderer.render(this.scene,this.camera);
  }
}
