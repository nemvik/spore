import type { GameState, Vec3 } from './types';
import type { UnitOrder } from './unit-order';
import { acquisitionCaretaker } from './tribe-domestication';
import { chiefBusy } from './tribe-chief';
import { musicParticipant } from './tribe-music';
import { memberDiet, quoteTribeOrder, issueTribeOrder, type TribeAction } from './tribe';
import { issueMachineOrder, machineDesign, quoteMachineOrder } from './machines';
import { tribeMemberRadius } from './tribe-motion';
import { clamp, groundHeight, horizontalDistance } from './random';
import { navigation, activeField } from './planet-travel';
import { atSea } from './maritime';
import { inCommerce } from './commerce';

export function roster(s:GameState){
  if(s.deathReason || navigation(s)?.mode==='global' || activeField(s) || atSea(s) || inCommerce(s) || s.space?.location)return;
  const tribe=s.tribe, fleet=s.machines;
  if(s.stage===3 && tribe?.version===2){
    const live=tribe.members.filter(u=>u.health>0);
    const idle=live.filter(u=>!u.orders.length && !u.cargo && u.intent==='rest' &&
      !chiefBusy(tribe,u.id) && !musicParticipant(tribe,u.id) && !acquisitionCaretaker(s,u.id));
    return {key:tribe,kind:'member' as const,live,idle};
  }
  if(s.stage===4 && fleet?.version===2){
    const live=fleet.fleet.filter(u=>u.health>0 && u.id!==s.military?.deployment?.unitId);
    return {key:fleet,kind:'machine' as const,live,idle:live.filter(u=>!u.orders.length && u.intent==='rest')};
  }
}
function targetKey(t:UnitOrder['target']) {
  return t.kind==='point' ? '' : t.kind+'-'+t.id;
}

type Task={order:UnitOrder; distance:number};
function chooseTasks(options:Task[]) {
  // Process specialists first; a unit with a single edible resource gets
  // priority over a generalist. No two jobs claim the same spot.
  const available=new Map<number,number>();
  for(const {order} of options)available.set(order.unit,(available.get(order.unit)??0)+1);
  options.sort((a,b)=>available.get(a.order.unit)!-available.get(b.order.unit)! ||
    a.distance-b.distance || a.order.unit-b.order.unit || targetKey(a.order.target).localeCompare(targetKey(b.order.target)));
  const taken=new Set<string>(),assigned=new Set<number>(),orders:UnitOrder[]=[];
  for(const {order} of options) {
    const key=targetKey(order.target);
    if(taken.has(key)||assigned.has(order.unit))continue;
    taken.add(key);assigned.add(order.unit);orders.push(order);
  }
  return orders;
}

/** One explicit dispatch. Does not keep assigning jobs on later ticks, spend
 * supplies or start combat. Respect targets in the entire existing queue. */
export function idleWork(s:GameState):UnitOrder[]{
  const r=roster(s);
  if(!r?.idle.length)return [];
  const reserved=new Set(r.live.flatMap(u=>u.orders.map(o=>targetKey(o.target))));
  const choices:Task[]=[];
  if(r.kind==='member'){
    const animals=r.key.domestication?.animals??[];
    for(const a of animals)if(a.resource!==null)reserved.add('food-'+a.resource);
    for(const u of r.idle){
      if(animals.some(a=>a.caretaker===u.id))continue;
      const diet=memberDiet(s,u);
      for(const food of s.world.resources){
        if(food.amount<1 || !diet.includes(food.kind) || reserved.has('food-'+food.id))continue;
        const distance=horizontalDistance(food.pos,u.pos);
        if(distance>38)continue;
        choices.push({distance,order:{unit:u.id,kind:'gather',target:{kind:'food',id:food.id}}});
      }
    }
  }else{
    // Occupying a region can repeatedly charge shipments to the treasury.
    // That is always a separate, explicit player decision.
    for(const u of r.idle){
      if(u.cargo)continue;
      for(const spring of r.key.springs){
        const target={kind:'spring' as const,id:spring.id};
        if(reserved.has(targetKey(target))||!quoteMachineOrder(s,[u.id],'gather',target).ok)continue;
        choices.push({distance:horizontalDistance(spring.pos,u.pos),order:{unit:u.id,kind:'gather',target}});
      }
    }
  }
  return chooseTasks(choices);
}

export function dispatchIdle(s:GameState) {
  const jobs=idleWork(s);
  const issue=s.stage===3?issueTribeOrder:issueMachineOrder;
  const assigned=jobs.filter(o=>issue(s,[o.unit],o.kind,o.target).ok).map(o=>o.unit);
  const message=assigned.length ? 'Rozdělené úkoly · '+assigned.length :
    !roster(s)?.idle.length?'Všichni mají práci.':s.stage===3?'V okolí chybí volná potrava.':'Chybí volný pásový stroj nebo neobsazený pramen.';
  return {ok:assigned.length>0,assigned,message};
}

export type Formation='group'|'line'|'wedge';
export type Spot={id:number;pos:Vec3;radius:number;air:boolean};

/** Screen-relative line or chevron. Preserve left/right ordering, use the
 * actual rotating footprint and keep the preview and final moves identical. */
export function formationPoints(s:GameState,ids:readonly number[],at:Vec3,yaw:number,formation:Formation):Spot[]{
  const r=roster(s);
  if(!r||!Number.isFinite(at.x+at.z+yaw)||Math.max(Math.abs(at.x),Math.abs(at.z))>76)return [];
  const dx=Math.cos(yaw),dz=-Math.sin(yaw);
  const picked=new Set(ids);
  const spots=r.kind==='member' ?
    r.live.filter(u=>picked.has(u.id)).map(u=>({id:u.id,pos:u.pos,radius:tribeMemberRadius(s,u),air:false})) :
    r.live.filter(u=>picked.has(u.id)).map(u=>({id:u.id,pos:u.pos,radius:1.55,air:machineDesign(r.key,u).carrier==='air'}));
  if(!spots.length||spots.length!==picked.size)return [];
  const stride=Math.max(...spots.map(u=>u.radius*2+.67),r.kind==='member'?2.9:4.15);
  spots.sort((a,b)=>(a.pos.x-b.pos.x)*dx+(a.pos.z-b.pos.z)*dz||a.id-b.id);
  const placed:Spot[]=[];
  for(let i=0;i<spots.length;i++){
    const u=spots[i],column=i-(spots.length-1)*.5;
    const across=formation==='group'?(i%3-(Math.min(3,spots.length)-1)*.5)*stride:column*stride;
    const back=formation==='group'?Math.floor(i/3)*stride:formation==='line'?0:Math.abs(column)*stride*.8;
    const x0=at.x+dx*across-dz*back,z0=at.z+dz*across+dx*back;
    let found=false;
    for(let k=0;k<110;k++){
      const a=k*2.39996,d=Math.sqrt(k)*1.24;
      const x=clamp(x0+Math.cos(a)*d,-75,75),z=clamp(z0+Math.sin(a)*d,-75,75);
      if(!u.air && s.world.obstacles.some(o=>horizontalDistance(o.pos,{x,z})<o.radius+u.radius+.16))continue;
      if(placed.some(p=>horizontalDistance(p.pos,{x,z})<p.radius+u.radius+.26))continue;
      placed.push({...u,pos:{x,y:groundHeight(x,z,2)+(u.air?15:.8),z}});
      found=true;break;
    }
    if(!found)return [];
  }
  return placed;
}

export function moveInFormation(s:GameState,ids:readonly number[],at:Vec3,yaw:number,formation:Formation,append:boolean):TribeAction{
  const spots=formationPoints(s,ids,at,yaw,formation);
  const issue=s.stage===3?issueTribeOrder:issueMachineOrder;
  const quote=s.stage===3?quoteTribeOrder:quoteMachineOrder;
  if(!spots.length)return {ok:false,message:'Vyber jednotky a dostatek volného místa pro sestavu.'};
  for(const spot of spots){
    const q=quote(s,[spot.id],'move',{kind:'point',pos:spot.pos},append);
    if(!q.ok)return q;
  }
  for(const spot of spots)issue(s,[spot.id],'move',{kind:'point',pos:spot.pos},append);
  return {ok:true};
}

export function trimOrders(s:GameState,ids:readonly number[]):TribeAction{
  const units=roster(s)?.live.filter(u=>ids.includes(u.id)&&u.orders.length>1)??[];
  for(const u of units)u.orders.pop();
  return {ok:!!units.length,message:units.length?'Odebráno z konce fronty · '+units.length:'Za aktuálním povelem už nic nečeká.'};
}
