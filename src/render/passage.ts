import * as T from 'three';
import type { GameState, Settings, Vec3 } from '../game/types';
import { groundHeight } from '../game/random';
import { disposeObject } from './organism';
import type { SfxCue } from './sfx';
import { angleBetween, orbit, WaterDeparture, type WaterView } from './passage-departure';
import { PassageBlend, spray, waterSurface } from './passage-water';
import { HEARTH_OFFSET } from './hearth';

type Cue = [number,SfxCue];
interface Sequence { title:string; length:number; crossing:number; cues:Cue[] }

export const passages = {
  current:{title:'Útesy a mělčiny',length:4.9,crossing:2.25,cues:[[.42,'swim'],[1.68,'gate'],[2.53,'evolve']]},
  surf:{title:'První kroky na souši',length:6.4,crossing:2.7,cues:[[.56,'swim'],[2.23,'surf'],[2.78,'arrive'],[3.77,'land'],[4.42,'land']]},
  tribe:{title:'První osada',length:4.8,crossing:1.1,cues:[[.45,'evolve'],[1.63,'bond']]},
  machines:{title:'Věk strojů',length:4.6,crossing:1.1,cues:[[.48,'build'],[1.6,'evolve']]},
  planet:{title:'Živá planeta',length:4.6,crossing:1.1,cues:[[.48,'evolve'],[1.94,'discover']]},
  city:{title:'První město',length:4.9,crossing:1.1,cues:[[.6,'build'],[1.6,'build'],[2.8,'success']]},
  launch:{title:'První vzlet',length:5.1,crossing:2.24,cues:[[.68,'boost'],[2.73,'arrive']]}
} satisfies Record<string,Sequence>;
export type PassageKind=keyof typeof passages;
const {smoothstep}=T.MathUtils;

/** Session time only. Neither progress nor skip events belong in a save. */
export class PassageClock {
  seconds=0;
  readonly duration:number;
  constructor(readonly kind:PassageKind,readonly still:boolean){
    this.duration=still ? .38 : passages[kind].length;
  }
  get phase(){return this.seconds-passages[this.kind].crossing;}
  get done(){return this.seconds>=this.duration;}
  advance(dt:number,play:(sound:SfxCue)=>void){
    const was=this.seconds;
    if(!Number.isFinite(dt)||dt<=0||this.done)return;
    this.seconds=Math.min(this.duration,was+dt);
    if(!this.still)for(const [at,sound] of passages[this.kind].cues){
      if(was<at&&at<=this.seconds)play(sound);
    }
  }
  summary(){return {kind:this.kind,seconds:this.seconds,duration:this.duration,reducedMotion:this.still};}
}

/** Walk or swim into the exact spawn pose, easing to rest as control returns.
 * Keep the original terrain clearance, including evolved legs and spines. */
export function arrivalPose(s:GameState,clock:PassageClock) {
  const {kind}=clock;
  if(clock.still||kind!=='current'&&kind!=='surf')return;
  const shore=kind==='surf', length=shore?3.3:2.35;
  const phase=Math.max(clock.phase,shore?-.56:-.86);
  const u=Math.min(phase/length,1), stop=smoothstep(u,0,1);
  const from=s.player.pos, travel=shore?4.3:4.85;
  const pos={...from,z:from.z+travel*(1-u)**2};
  let pitch=0;
  if(shore){
    const lift=1-smoothstep(phase,-.12,.87);
    pos.y+=groundHeight(pos.x,pos.z,2)-groundHeight(from.x,from.z,2)+.21*lift;
    pitch=-.17*lift;
  }else{
    pos.x+=.52*Math.sin(phase*1.86)*(1-stop);
    pos.y+=(-1.6-from.y+.24*Math.sin(phase*2.7))*(1-stop);
  }
  const heading=Math.PI+angleBetween(Math.PI,s.player.heading)*smoothstep(u,.36,1);
  const size=Math.max(1,s.player.genome.length,s.player.genome.width*.87);
  return {pos,heading,pitch,size,speed:travel*2*(1-u)/length,time:s.world.time+clock.seconds-clock.duration,
    landing:shore?phase:undefined};
}

export interface PassageShot {
  pose?:ReturnType<typeof arrivalPose>;
  ignition?:number;
  offset:number;
  draw(scene:T.Scene,camera:T.Camera,focus:Vec3,subject:T.Group):void;
}

/** One temporary film camera. The gameplay camera continues to settle on its
 * normal focus behind it, so the very last frame matches the controls. */
export class Passage implements PassageShot {
  readonly clock:PassageClock;
  pose?:ReturnType<typeof arrivalPose>;
  ignition?:number;
  get offset(){return this.clock.seconds-this.clock.duration;}
  private blend:PassageBlend;
  private outgoing?:WaterDeparture;
  private camera=new T.PerspectiveCamera();
  private effects=new T.Group();
  private fill=new T.PointLight(0xffe6bf,0,9);
  private water?:ReturnType<typeof waterSurface>;
  private drops?:ReturnType<typeof spray>;
  private size=new T.Vector2();

  constructor(kind:PassageKind,private renderer:T.WebGLRenderer,settings:Settings,view?:WaterView){
    const water=kind==='current'||kind==='surf';
    this.clock=new PassageClock(kind,settings.reducedMotion||water&&!view);
    this.blend=new PassageBlend(renderer);
    if(view)this.outgoing=new WaterDeparture(view,settings);
    if(this.clock.still)return;
    this.effects.add(this.fill);
    if(water){
      const low=settings.quality==='low';
      this.drops=spray(kind==='surf'?'beach':'current',low);
      this.effects.add(this.drops);
      if(kind==='surf'){
        this.water=waterSurface(true,low);
        this.effects.add(this.water);
      }
    }
  }

  render(s:GameState,destination:(shot?:PassageShot)=>void){
    const {seconds:t,duration,phase,kind,still}=this.clock;
    if(still){
      destination();
      this.blend.composite('dissolve',smoothstep(t,0,duration));
      return;
    }
    const current=kind==='current';
    const water=current||kind==='surf';
    if(this.outgoing){
      if(!current&&t===0){
        // Build the coast and compile its lighting behind the last reef frame.
        // A cold GPU shouldn't interrupt the wave as it passes the camera.
        this.pose=arrivalPose(s,this.clock);
        destination(this);
        this.blend.composite('dissolve',0);
        return;
      }
      if(phase<(current ? .94 : .56)){
        this.outgoing.draw(this.renderer,s.player.genome,t,phase);
        if(t<.42)this.blend.composite('dissolve',smoothstep(t,0,.42));
        if(phase<(current?-.86:-.56))return;
        this.blend.capture();
      }else{
        this.outgoing.dispose();
        this.outgoing=undefined;
      }
    }
    this.pose=arrivalPose(s,this.clock);
    if(kind==='launch')this.ignition=smoothstep(t,.52,3.8);
    destination(this);
    if(water){
      if(this.outgoing)this.blend.composite(current?'current':'surf',phase);
    }else if(phase<0){
      if(kind==='launch')this.blend.composite('cloud',t/passages.launch.crossing);
      else this.blend.composite('dissolve',smoothstep(t,0,passages[kind].crossing));
    }
  }

  draw(scene:T.Scene,view:T.Camera,focus:Vec3,subject:T.Group){
    if(!(view instanceof T.PerspectiveCamera)){this.renderer.render(scene,view);return;}
    const {seconds:t,duration,phase,kind}=this.clock;
    const lens=this.camera.copy(view);
    const target=new T.Vector3().copy(focus);
    const end=smoothstep(t,duration*.60,duration);
    let eye:T.Vector3;
    let hall:T.Object3D|undefined;
    const initialPosition=subject.position.clone();
    const initialRotation=subject.quaternion.clone();
    if(this.pose){
      const shore=kind==='surf', reveal=smoothstep(phase,-.06,duration-passages[kind].crossing);
      const {size}=this.pose;
      target.copy(this.pose.pos);
      target.y+=.13+reveal*.52;
      if(shore){
        const water=this.water!.material.uniforms;
        water.clock.value=phase;
        water.opacity.value=1-smoothstep(phase,1.7,3.3);
        eye=orbit(target,(6.6+7.7*reveal)*size,1.15*(1-reveal),.065+.085*reveal);
        this.fill.intensity=6*(1-end);
      }else{
        target.z-=.78*reveal;
        eye=orbit(target,(8.7+7.4*reveal)*size,.35-.3*reveal,.93+.28*reveal);
        this.fill.color.setHex(0x43fada);
        this.fill.intensity=14*(1-end);
        this.drops!.position.copy(this.pose.pos);
      }
      const drops=this.drops!.material.uniforms;
      drops.width.value=this.renderer.getDrawingBufferSize(this.size).x;
      drops.phase.value=phase;
      drops.gain.value=1-smoothstep(phase,.12,1.52);
    }else{
      const reveal=smoothstep(t,.12,duration*.91);
      if(kind==='city'){
        hall=scene.getObjectByName('city-hall');
        if(hall){
          hall.scale.y=.015+.985*smoothstep(t,.57,2.77);
          target.copy(hall.position);
          target.y+=1+hall.scale.y*3.1;
        }
        eye=orbit(target,19+11*reveal,-.82+1.18*reveal,.36+.27*reveal);
      }else if(kind==='launch'){
        const lift=this.ignition!, thrust=Math.sin(lift*Math.PI);
        subject.position.y-=1.86*(1-lift);
        subject.position.z+=5.2*(1-lift);
        subject.rotateX(.3*thrust);
        subject.rotateZ(-.17*thrust);
        target.copy(subject.position);
        eye=orbit(target,8.4+6*reveal,1.27*(1-reveal),.13+.2*reveal);
        this.fill.color.setHex(0x69edff);
        this.fill.intensity=16*thrust;
      }else{
        if(kind==='planet'){
          target.y+=.5;
          eye=orbit(target,10+17*reveal,-1.23+1.46*reveal,.34+.53*reveal);
        }else{
          // Start on the family hearth. The same place becomes a furnace
          // when the industrial settlement replaces the original lodge.
          const camp=kind==='tribe';
          target.x+=HEARTH_OFFSET.x*(1-reveal);
          target.z+=HEARTH_OFFSET.z*(1-reveal);
          target.y+=.48+.85*reveal;
          eye=camp?orbit(target,8+19*reveal,-.86+1.21*reveal,.29+.29*reveal)
            // Stay west of the first amber spring and its tall beacon.
            :orbit(target,11+24*reveal,-.37-.49*reveal,.38+.38*reveal);
          this.fill.color.setHex(camp?0xffab5d:0x65efef);
        }
        this.fill.intensity=(12+Math.sin(7*t))*(1-end);
      }
    }
    this.fill.position.copy(target).add(new T.Vector3(1.1,kind==='launch'?-1.35:2.4,1.53));
    lens.position.copy(eye).lerp(view.position,end);
    lens.lookAt(target.lerp(focus,end));
    scene.add(this.effects);
    try{this.renderer.render(scene,lens);}
    finally{
      this.effects.removeFromParent();
      if(hall)hall.scale.y=1;
      if(kind==='launch'){
        subject.position.copy(initialPosition);
        subject.quaternion.copy(initialRotation);
      }
    }
  }

  dispose(){
    this.outgoing?.dispose();
    this.outgoing=undefined;
    this.blend.dispose();
    this.effects.removeFromParent();
    disposeObject(this.effects);
    this.effects.clear();
  }
}
