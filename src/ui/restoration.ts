import { vehicleStats } from '../game/blueprint';
import { ecologyTaxon } from '../game/ecology-catalog';
import { activeMachines, machineDesign, machineHome } from '../game/machines';
import { worldSpecies } from '../game/npc-genome';
import { activePlanet, atPlanetBase, biomeLife, planetIntroductionAvailability, planetNurseryAvailability,
  planetSampleAvailability, planetSampleTargets, planetSupport, planetToolAvailability, planetVehicle } from '../game/planet';
import { PLANET_COPY as copy } from '../game/planet-copy.cs';
import { horizontalDistance } from '../game/random';
import type { GameState, Vec3 } from '../game/types';
import type { Destination } from './landmarks';

export type RestorationStep = { focus:number; detail:string; action?:string; label?:string };
export type RestorationGoal=Destination & { restoration: RestorationStep };

/** Prefer compatible discoveries already earned at earlier stages. The
 * nursery guarantees a way to fill gaps in a new or historical catalogue. */
function community(s:GameState,life:ReturnType<typeof biomeLife>,known:Set<string>){
  const pool=Array.from(new Set([...known,'culture:6','culture:7','species:bell','species:gnaw','species:crest']))
    .flatMap(key=>ecologyTaxon(key)??[]);
  const roots=life.roots.map(r=>ecologyTaxon(r.key)!);
  const herbs=life.herbs.map(r=>ecologyTaxon(r.key)!);
  const predators=life.predators.map(r=>ecologyTaxon(r.key)!);
  // Nectar and algae can both sustain the two guaranteed nursery grazers.
  for(const item of pool)if(roots.length<2 && item.role==='producer' && !roots.includes(item)
    && (item.food==='algae'||item.food==='nectar'))roots.push(item);
  for(const item of pool)if(herbs.length<2&&item.role==='herbivore'&&!herbs.includes(item)
    && roots.some(root=>worldSpecies(s.world,item.species!).diet.includes(root.food)))herbs.push(item);
  if(!predators.length)predators.push(pool.find(item=>item.role==='predator')!);
  return {roots,herbs,predators};
}

/** Show one viable food chain. The player can still use the full catalogue,
 * including earlier contacts. A suggestion never edits the simulation. */
export function restorationGoal(s:GameState):RestorationGoal|null {
  const p=activePlanet(s),m=activeMachines(s),u=planetVehicle(s);
  if(!p||p.completed||s.stage!==5||!m||!u||s.deathReason||s.player.health<=0)return null;
  const home=machineHome(s);
  const target=(id:string,name:string,hint:string,pos:Vec3,radius:number,step:RestorationStep,kind:Destination['kind']='place',key?:string):RestorationGoal=>
    ({id:'restore-'+id,pos,name,hint,kind,radius,key,restoration:step});
  const stationary=(id:string,name:string,hint:string,step:RestorationStep,key?:string)=>
    target(id,name,hint,u.pos,1,step,'home',key);
  const known=new Set(s.journey.ecology?.contacts.map(c=>c.key));
  const support=planetSupport(s);
  const focus=Math.min(3,support+1);
  const biome=p.biomes.find(b=>b.level===focus)!;
  const site=copy.names[focus-1];
  const life=biomeLife(s,biome);
  const chain=community(s,life,known);
  const missing=[...chain.roots,...chain.herbs,...chain.predators].find(t=>!known.has(t.key))?.key;
  if(support===3&&p.tScore===3){
    return p.toolOn ? stationary('off',site,'Nech planetu dýchat',
      {focus,detail:'Vypni nástroj a ověř stabilitu.',action:'planet-tool',label:'Vypnout'},'Mezerník')
      :stationary('stable',site,'Planeta drží klima',{focus,detail:'Bez nástrojů · '+Math.floor(p.stableTime)+' / 30 s'});
  }

  // Flying above the final basalt rim is also the reliable way of reaching
  // both nursery beds and the three planting sites without damaging a root.
  const flyer=m.fleet.filter(v=>v.health>0&&vehicleStats(machineDesign(m,v)).module==='seeder')
    .sort((a,b)=>vehicleStats(machineDesign(m,b)).power-vehicleStats(machineDesign(m,a)).power)[0];
  const seeding=vehicleStats(machineDesign(m,u)).module==='seeder';
  if(!seeding&&flyer)return stationary('fly-'+flyer.id,'Rozsévač','Přesedni do letounu',{
    focus:missing?0:focus,detail:'Přeletíš skály a ochladíš planetu.',
    action:'planet-vehicle:'+flyer.id,label:'Letoun '+flyer.id,
  });
  if(!seeding&&m.airUnlocked){
    const base=atPlanetBase(s), room=m.fleet.length<8;
    return target('hangar','Dílna','Letoun s rozsévačem',home,9,{
      focus:0,detail:!base?'Vrať se k dílně.':room?'V editoru přidej rozsévač.':'U dílny uvolni místo ve flotile.',
      action:base&&room?'planet-editor:air':undefined,label:'Navrhnout',
    },'home');
  }

  if(missing&&support<3){
    const taxon=ecologyTaxon(missing)!;
    const source=planetSampleTargets(s).filter(a=>a.key===missing)
      .sort((a,b)=>horizontalDistance(a.pos,p.nursery.pos)-horizontalDistance(b.pos,p.nursery.pos))[0];
    const creature=taxon.species;
    if(source&&(!creature||horizontalDistance(source.pos,p.nursery.pos)<12)){
      const quote=planetSampleAvailability(s,source.target);
      const automatic=quote.ready?planetSampleAvailability(s).target:null;
      const key=automatic?.id===source.target.id&&automatic.kind===source.target.kind?'T':undefined;
      const label=creature?'Nakrmit':'Odebrat';
      const detail=quote.ready?taxon.name:quote.reason===copy.far?'Dostaň se do 6 m.':quote.reason;
      return target('contact-'+source.target.id,taxon.name,creature?'Nakrm tvora':'Získej kulturu',source.pos,quote.ready?6:1.75,{
        focus:0,detail,action:quote.ready?'planet-sample:'+source.target.kind+':'+source.target.id:undefined,label,
      },'sample',key);
    }
    if(creature){
      const quote=planetNurseryAvailability(s,creature);
      return target('invite-'+creature,'Dílna','Pozvi tvora do školky',home,9,{
        focus:0,detail:quote.ready?taxon.name:quote.reason,action:quote.ready?'planet-nursery:'+creature:undefined,
        label:'Pozvat · '+quote.cost+' ◈',
      },'home');
    }
    return target('regrow','Školka','Původní porost dorůstá',p.nursery.pos,4,{focus:0,detail:taxon.name},'home');
  }
  if(p.tScore<focus&&!p.toolOn&&planetToolAvailability(s).ready){
    return stationary('tool',site,'Uprav klima na T'+focus,{
      focus,detail:seeding?'Rozsévač ochladí a zvlhčí vzduch.':'Vrt doplní vláhu.',
      action:'planet-tool',label:'Zapnout',
    },'Mezerník');
  }
  const go=(hint:string,detail:string,action?:string,label?:string)=>target('site-'+focus,site,hint,biome.pos,4,{focus,detail,action,label});
  if(p.tScore<focus)return go(horizontalDistance(u.pos,biome.pos)<=4?'Udržuj klima':'Přesuň se do oblasti','Klima T'+p.tScore+' → T'+focus);
  const candidate=life.roots.length<2?chain.roots[life.roots.length]
    :life.herbs.length<2?chain.herbs[life.herbs.length]
    :life.predators.length===0?chain.predators[0]:null;
  if(!candidate)return go('Zkontroluj život','Prověř potravu a zdraví v panelu společenství.');
  const q=planetIntroductionAvailability(s,biome.id,candidate.key);
  const verb=candidate.role==='producer'?'Zasadit':'Usídlit';
  if(!q.ready)return go('Obnov společenství',q.reason===copy.far?'Přibliž se do 6 m.':q.reason);
  const instruction=candidate.role==='producer'?'Zasaď kořeny':candidate.role==='predator'?'Přidej lovce':'Přidej býložravce';
  return go(instruction,candidate.name,'planet-introduce:'+biome.id+':'+candidate.key,verb+' · '+q.cost+' ◈');
}
