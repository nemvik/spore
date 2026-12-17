import { bodyCollisionRadius } from '../game/body-shape';
import { steerToward } from '../game/navigation';
import { cityAt } from '../game/cities';
import { CITY_BUILDINGS } from '../game/city-economy';
import { cityHall,cityLot } from '../game/city-spatial';
import { activeField } from '../game/planet-travel';
import { planetVehicle } from '../game/planet';
import { activeMachines, machineDesign } from '../game/machines';
import { lineBlocked } from '../game/interactions';
import { clamp, horizontalDistance } from '../game/random';
import { reefBodyProfile } from '../game/reef-body';
import { environmentalFlow } from '../game/journey';
import { functionalProfile } from '../game/genome';
import { locomotionProfile } from '../game/physiology';
import type { GameState, Input, Vec3 } from '../game/types';
import { destinations, type Bearings, type Destination } from './landmarks';

export function observer(s:GameState) {
  return s.space?.location?.pos ?? activeField(s)?.position ?? (s.stage===5 ? planetVehicle(s)?.pos : null) ?? s.player.pos;
}
export function gap(s:GameState,target:Vec3) {
  const pos=observer(s);
  return Math.hypot(horizontalDistance(pos,target),s.space?.location||s.stage===1 ? pos.y-target.y : 0);
}

function nextLeg(s:GameState, goal:Destination):Vec3 {
  const from=observer(s), to=goal.pos;
  const machine=planetVehicle(s);
  const field=activeField(s);
  if(field){
    const c=cityAt(s);
    if(!c)return to;
    // Keep the live field free of invented obstacles. The navigation view
    // uses exactly the discs checked by cityPositionClear during actual steps.
    const structures=[cityHall(c.address.position),...(c.economy?.buildings??[]).map(b=>
      ({...cityLot(c,b.lot)!,radius:CITY_BUILDINGS[b.kind].radius}))];
    const obstacles=structures.map(({x,z,radius},id)=>({
      id,kind:'rock' as const,height:1,radius:radius+.1,pos:{x,y:0,z}
    }));
    return steerToward({...field.world,obstacles},from,to,bodyCollisionRadius(s.player.genome,2),field.heading);
  }
  if(s.space?.location || machine && machineDesign(activeMachines(s)!,machine).carrier==='air') return to;
  const radius=machine ? 1.1 : bodyCollisionRadius(s.player.genome,s.stage);
  const point=steerToward(s.world,from,to,radius,machine?.heading??s.player.heading);
  // A tightly enclosed goal may not fit the body's full clearance. Aim at
  // its near edge; the simulation still enforces the real collision volume.
  if (horizontalDistance(point,from)<.01 && Math.abs(point.y-from.y)<.01 && goal.radius>1) {
    const d=Math.max(1,horizontalDistance(from,to));
    const near={...to,x:to.x+(from.x-to.x)*goal.radius*.8/d,z:to.z+(from.z-to.z)*goal.radius*.8/d};
    return steerToward(s.world,from,near,radius,machine?.heading??s.player.heading);
  }
  return point;
}

// Counter the local current and lift with the same thrust as a manual swim.
// The simulation still applies breathing, exertion, collision and buoyancy.
function drift(s:GameState) {
  const {genome,pos}=s.player;
  const profile=s.journey.reefEvolution ? reefBodyProfile(genome,s.journey.reefEvolution.pumping):null;
  const current=environmentalFlow(s,pos).y/functionalProfile(genome).currentResistance;
  const motion=profile?.motion??locomotionProfile(genome,1,s.journey.legacy);
  return ((profile?.buoyancy??0)+current)/Math.max(1,motion.verticalThrust);
}

/** One press = one destination. Stick to a moving specimen until release, but
 * never chain to a replacement, ignore manual movement or perform an action. */
export class Wayfinder {
  goal:Destination|null=null;
  private choices:Destination[]=[];
  private scene?:object;
  private stage=-1;
  private selected?:string;
  private travelling=false;
  private hidden=false;
  private chosenSpecimen?:string;
  private restForAir=false;
  private leg?:Vec3;
  private legSteps=0;
  private rise=0;
  private manualUntil=0;
  private dive?:{leg:Vec3; rise:number; refreshAt:number; settleUntil:number};
  private last?:Vec3;
  private stalled=0;
  blocked=false;

  get moving() { return this.travelling; }
  get explicit() { return !!this.selected || this.travelling; }
  get visible() { return this.hidden ? null : this.goal; }
  get waypoint() { return this.travelling && this.leg ? this.leg : this.goal?.pos; }
  get count() { return this.choices.length; }

  release(){
    if(this.travelling&&this.goal?.founding==='proposal')this.selected=undefined;
    this.travelling=false;
    this.dive=undefined;
    this.leg=undefined;
    this.legSteps=0;
    this.stalled=this.rise=0;
    this.last=undefined;
  }
  reset(){
    this.release();
    this.selected=this.chosenSpecimen=undefined;
    this.hidden=this.blocked=this.restForAir=false;
    this.manualUntil=0;
    this.goal=null;
    this.choices=[];
  }
  private sameScene(s:GameState){
    return this.scene===(s.space?.location??s.world) && this.stage===s.stage;
  }
  refresh(s:GameState,opts:Bearings={}){
    if (!this.sameScene(s)) {
      this.reset(); this.stage=s.stage; this.scene=s.space?.location??s.world;
    }
    const last=this.goal;
    const options=destinations(s,{...opts,specimen:this.chosenSpecimen??opts.specimen});
    // Changing the selected specimen also changes the order in the biology
    // panel. Keep the cycling order stable as distances and selections change.
    if(this.selected && options.some(opt=>opt.id===this.selected)) {
      const prior=this.choices.map(g=>g.id);
      options.sort((a,b)=>(prior.indexOf(a.id)+1||100)-(prior.indexOf(b.id)+1||100));
    }
    this.choices=options;
    this.restForAir=s.stage===1 && s.player.oxygen <= (this.restForAir ? 72 : 24);
    const emergency=this.restForAir && this.choices.find(g=>g.kind==='air');
    const target=this.choices.find(g=>g.id===(this.travelling ? last?.id : this.selected));
    if(!target) this.selected=this.chosenSpecimen=undefined;
    if(emergency)this.hidden=false;
    this.goal=emergency || target || this.choices[0] || null;
    if (last?.id!==this.goal?.id || last?.specimen!==this.goal?.specimen) {
      this.release();
      this.blocked=false;
    }
    return this.goal;
  }

  cycle(backwards=false){
    this.release();
    this.blocked=false;
    const length=this.choices.length;
    if(!length)return;
    const index=this.hidden ? length : this.choices.findIndex(g=>g.id===this.goal?.id);
    const next=(index+(backwards ? length : 1))%(length+1);
    this.hidden=next===length;
    this.goal=this.choices[next]??this.choices[0];
    this.selected=this.hidden ? undefined : this.goal.id;
    this.chosenSpecimen=this.hidden ? undefined : this.goal.specimen;
  }
  /** Explicit selections made in the existing panels take priority. */
  select(id?:string) {
    this.release();
    this.choices=[];
    this.selected=id;
    this.chosenSpecimen=undefined;
    this.hidden=this.blocked=false;
  }
  begin(s:GameState) {
    if (!this.goal || !this.sameScene(s)) return;
    this.hidden=this.blocked=false;
    this.selected=this.goal.id;
    this.chosenSpecimen=this.goal.specimen;
    this.travelling=true;
    this.last={...observer(s)};
    this.legSteps=this.stalled=0;
  }

  /** While swimming towards the marker, follow the route in depth only.
   * Never steer sideways, choose a new destination or start from rest. */
  private depth(s:GameState, goal:Destination, command:Input): Input {
    const {pos}=s.player;
    const dx=goal.pos.x-pos.x, dz=goal.pos.z-pos.z, distance=Math.hypot(dx,dz);
    const swim=Math.hypot(command.x,command.z);
    const toward=swim>0 && (distance<1 || command.x*dx+command.z*dz>distance*swim*.35);
    // Let a swimmer who stops right above a marker finish the dive. Turning
    // away, changing targets or touching a depth key cancels it immediately.
    if (s.tick<this.manualUntil || (!toward && (swim || !this.dive || s.tick>=this.dive.settleUntil)) ||
        gap(s,goal.pos)<=Math.min(goal.radius,.65)) {
      this.dive=undefined;
      return command;
    }
    if (!this.dive || s.tick>=this.dive.refreshAt) {
      this.dive={leg:nextLeg(s,goal),rise:drift(s),refreshAt:s.tick+10,settleUntil:this.dive?.settleUntil??0};
    }
    if(toward)this.dive.settleUntil=s.tick+(distance<Math.max(goal.radius,2)?180:0);
    const vertical=clamp((this.dive.leg.y-pos.y)/1.65-this.dive.rise,-1,1);
    return {...command,vertical};
  }

  input(s:GameState, command:Input, guided=true, assistDepth=false): Input {
    if (command.vertical && s.stage===1) {
      this.dive=undefined;
      this.manualUntil=s.tick+60;
    }
    const meal=guided||this.explicit?this.visible?.meal:undefined;
    if(command.feed&&!command.feedSelection&&meal!==undefined&&this.sameScene(s)&&
      s.journey.canopy?.crustId===meal&&s.journey.canopy.releasedAt===null){
      this.release();
      return {...command,feedSelection:{kind:'food',id:meal,stage:1}};
    }
    if (!this.travelling || !this.goal) {
      if (assistDepth && s.stage===1 && !command.vertical && this.visible && (guided||this.explicit) &&
          this.sameScene(s) && !s.deathReason && s.player.health>0) return this.depth(s,this.visible,command);
      this.dive=undefined;
      return command;
    }
    const manual=command.x||command.z||command.vertical||command.homeBeacon||command.feed||
      command.tend||command.communicate||command.speciesAction||command.jump||command.offer||command.pulse||command.bond;
    if(manual||!this.sameScene(s)||s.deathReason||s.space?.leg||s.stage===1&&s.player.oxygen<=24&&this.goal.kind!=='air') {
      this.release();
      return command;
    }
    const pos=observer(s), goal=this.goal;
    const nearby=gap(s,goal.pos)<=goal.radius;
    const body=!s.space?.location && !activeField(s) && s.stage<=2;
    if(nearby && (!body || goal.radius>4 || !lineBlocked(s,pos,goal.pos))) {
      this.release();
      return command;
    }
    // Compute visibility at 6 Hz, steering every physics tick. In particular
    // don't run a visibility graph every render frame for idle players.
    if(!this.leg || this.legSteps--<=0) {
      this.leg=nextLeg(s,goal);
      this.legSteps=9;
      if(s.stage===1)this.rise=drift(s);
      if(this.last && Math.hypot(horizontalDistance(this.last,pos),this.last.y-pos.y)<.11)this.stalled++;
      else this.stalled=0;
      this.last={...pos};
      if(this.stalled>9) {
        this.release();
        this.blocked=true;
        return command;
      }
    }
    const dx=this.leg.x-pos.x, dz=this.leg.z-pos.z, dy=this.leg.y-pos.y;
    const norm=Math.max(1.9,Math.hypot(dx,dz));
    const vertical=s.space?.location||s.stage===1 ? clamp(dy/1.65-this.rise,-1,1) : 0;
    return {...command,x:dx/norm,z:dz/norm,vertical};
  }
}
