import * as T from 'three';
import type { Genome, Settings, World } from '../game/types';
import { animateOrganism, disposeObject } from './organism';
import { updateHabitat } from './habitat';
import { syncCellWater } from './cell-optics';
import { syncMantle } from './creature-mantle';
import { CellOutflow } from './cell-outflow';
import { spray, waterSurface } from './passage-water';

export interface WaterView {
  scene:T.Scene;
  habitat:T.Group;
  body:T.Group;
  camera:T.PerspectiveCamera|T.OrthographicCamera;
  world:World;
}

const {sin,cos,PI}=Math;
const {lerp,smoothstep}=T.MathUtils;

export function angleBetween(a:number,b:number){
  return Math.atan2(sin(b-a),cos(b-a));
}

export function orbit(target:T.Vector3,range:number,yaw:number,elevation:number){
  return new T.Vector3(sin(yaw)*cos(elevation),sin(elevation),cos(yaw)*cos(elevation))
    .multiplyScalar(range).add(target);
}

/** Ownership of the outgoing habitat lasts only until the wave has passed.
 * This is the actual mesh the player was controlling, including its parts,
 * scale and pose. No world tick, collision or save data is touched. */
export class WaterDeparture {
  private start:T.Vector3;
  private gate:T.Vector3;
  private angle:number;
  private heading:number;
  private initialEye:T.Vector3;
  private initialFocus:T.Vector3;
  private background:T.Color;
  private height:number;
  private ring?:CellOutflow;
  private water?:ReturnType<typeof waterSurface>;
  private bubbles:ReturnType<typeof spray>;
  private key=new T.PointLight(0x5cffeb,0,9);
  private size=new T.Vector2();

  constructor(private view:WaterView,private settings:Settings){
    const {scene,habitat,world,body,camera}=view;
    this.start=body.position.clone();
    this.heading=body.rotation.y;
    this.gate=new T.Vector3().copy(world.landmarks.find(l=>l.kind==='gate')?.pos??this.start);
    this.angle=this.gate.distanceTo(this.start)<.2 ? Math.PI :
      Math.atan2(this.gate.x-this.start.x,this.gate.z-this.start.z);
    this.initialEye=camera.position.clone();
    this.background=(scene.background as T.Color).clone();
    const length=this.start.distanceTo(camera.position);
    this.initialFocus=camera.getWorldDirection(new T.Vector3()).multiplyScalar(length).add(camera.position);
    this.height=camera instanceof T.OrthographicCamera ? (camera.top-camera.bottom)/camera.zoom : length;
    if(world.stage===0){
      this.ring=new CellOutflow();
      scene.add(this.ring.lens);
    }else{
      const film=habitat.getObjectByName('tidal-surface');
      if(film)film.visible=false;
      this.water=waterSurface(false,settings.quality==='low');
      scene.add(this.water);
    }
    this.bubbles=spray(world.stage===0?'current':'surf',settings.quality==='low');
    scene.add(this.bubbles,this.key);
    scene.traverseVisible(node=>{
      if(node.userData.guide||node.userData.statusBar||node.userData.groundOverlay)node.visible=false;
    });
  }

  draw(renderer:T.WebGLRenderer,genome:Genome,t:number,phase:number){
    const {scene,world,habitat,body,camera}=this.view;
    const {x,y}=renderer.getDrawingBufferSize(this.size), aspect=x/Math.max(1,y);
    const micro=world.stage===0, time=world.time+t, arrive=smoothstep(phase,micro?-2.25:-2.7,.26);
    const frame=smoothstep(phase,micro?-2.2:-2.65,.03);
    const vanish=smoothstep(phase,-.42,.82);
    const pos=body.position.lerpVectors(this.start,this.gate,arrive);
    const forward=this.heading+angleBetween(this.heading,this.angle)*smoothstep(t,0,.8);
    const heading=forward+angleBetween(forward,PI)*smoothstep(phase,-1.28,.08);
    let pitch=0;
    if(micro){
      pos.y=this.start.y-.58*vanish;
      pos.z-=1.5*vanish;
      this.ring!.place(this.gate,time+t,true);
      this.ring!.lens.scale.setScalar(1+frame*.27);
    }else{
      pos.y=lerp(this.start.y,11.45,arrive);
      pos.z+=arrive*1.6-vanish*2.2;
      pitch=-.66*sin(PI*arrive)-.135*arrive;
      this.water!.material.uniforms.clock.value=phase;
      if(scene.background instanceof T.Color && scene.fog)scene.background.copy(this.background).lerp(scene.fog.color,frame);
    }
    const speed=4.8*frame+1.2;
    body.rotation.set(pitch,heading,0,'YXZ');
    animateOrganism(body,time,speed,0,world.stage,false);
    syncMantle(body,genome,false,time,speed,0);
    this.key.intensity=frame*14;
    this.key.position.copy(pos).add(new T.Vector3(1.1,2.4,1.53));
    updateHabitat(habitat,world,time,undefined,this.settings.quality,true,pos);
    if(micro)syncCellWater(habitat,this.settings,time);
    const bubble=this.bubbles.material.uniforms;
    bubble.width.value=x;
    bubble.phase.value=phase;
    bubble.gain.value=smoothstep(phase,-1.72,-.03)*(this.settings.quality==='low'?1:.86);
    this.bubbles.position.copy(micro?this.gate:pos);

    const span=Math.max(1,genome.length,genome.width*.87)*body.scale.x;
    const look=pos.clone();
    if(camera instanceof T.OrthographicCamera){
      const size=lerp(this.height,8.35*span,frame)/2;
      camera.left=-size*aspect;camera.right=-camera.left;
      camera.top=size;camera.bottom=-size;
      camera.up.set(0,1,0);
      look.z-=this.height*.065*(1-frame);
      camera.position.copy(orbit(look,14-frame*5.5,.35*frame,PI/2-.0001-frame*.64));
    }else{
      camera.aspect=aspect;
      const eye=orbit(look,6.6*span,1.15,-.055);
      const offset=pos.clone().sub(this.start);
      camera.position.copy(this.initialEye).add(offset).lerp(eye,frame);
      look.lerp(this.initialFocus.clone().add(offset),1-frame);
    }
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }

  dispose(){
    disposeObject(this.view.scene);
    this.view.scene.clear();
  }
}
