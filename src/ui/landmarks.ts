import { activeCreatureStage, creatureIntelligence, encounterAvailability, nestForResident } from '../game/creature-stage';
import { SITE_STORIES } from '../game/journey-content';
import { activeSites, journeyAction, journeyRequirements, reefRation, REEF_RATION_COST } from '../game/journey';
import type { EcologySite } from '../game/journey-types';
import { has } from '../game/genome';
import { restorationGoal, type RestorationStep } from './restoration';
import { PLANET_COPY } from '../game/planet-copy.cs';
import { worldSpecies } from '../game/npc-genome';
import { distance, horizontalDistance } from '../game/random';
import { nearNest, statsFor, transitionStatus } from '../game/simulation';
import { machineHome } from '../game/machines';
import { activePlanet, atPlanetBase, planetVehicle } from '../game/planet';
import { activeField, navigation } from '../game/planet-travel';
import { atSea } from '../game/maritime';
import { inCommerce } from '../game/commerce';
import { feedTarget, lineBlocked } from '../game/interactions';
import { hunterThreatening } from '../game/hunter-appetite';
import { fieldGoals } from './field-sites';
import { localSurvey } from './space-survey';
import { lifeName } from '../game/space-life';
import { activeSpaceBattle } from '../game/space-combat-content';
import { coreQuote } from '../game/space-core';
import { discoveryQuote } from '../game/space-discoveries';
import { CORE_CENTER, CORE_ENCOUNTER_POSITION, coreProgress } from '../game/space-core-content';
import { RELIC_IDS, RELICS, relicDiscovery, societyProgress, SOCIETY_NAME, SOCIETY_POSITION } from '../game/space-discoveries-content';
import { planetSystem } from '../game/galaxy';
import { foreignSpecimenTargets, specimenQuote } from '../game/space-expedition';
import type { FeedSelection, GameState, Vec3 } from '../game/types';
import { journeyGuide } from './journey-guide';
import { creatureRecruitment } from './creature-stage';

export interface Destination {
  id: string;
  pos: Vec3;
  /** A vessel approaches above the ground. Keep its reticle on the specimen. */
  anchor?: Vec3;
  radius: number;
  name: string;
  hint: string;
  /** A key appears only when the corresponding action is possible. */
  key?: string;
  kind: 'path'|'food'|'home'|'air'|'nest'|'sample'|'place';
  specimen?: string;
  meal?: number;
  ration?: number;
  restoration?: RestorationStep;
  founding?: 'here'|'proposal';
  civic?: {action:string;label:string};
  dock?: boolean;
  site?: {action:string;label:string};
  visit?: {price?:number;remaining?:number};
  rite?: 'approach'|'response'|'final';
}
export interface Bearings {
  selection?: FeedSelection|null;
  specimen?: string|null;
  biome?: number;
  fighting?: boolean;
}

const home = (s:GameState):Destination => ({
  kind:'home', id:'home', pos:s.world.landmarks.find(l=>l.kind==='nest')!.pos, radius:6,
  name:s.stage===1 ? 'Kolébka' : 'Rodné hnízdo', hint:nearNest(s) ? 'Tab · Upravit tělo' : 'Vrať se domů',
});

function nearestMeal(s:GameState, selection?:FeedSelection|null):Destination|null {
  const diet = statsFor(s.player.genome).diet;
  const eligible = s.world.resources.filter(r=>r.amount>=1 && diet.includes(r.kind));
  const food = (selection?.kind === 'food' && eligible.find(r=>r.id===selection.id)) ||
    eligible.sort((a,b)=>distance(a.pos,s.player.pos)-distance(b.pos,s.player.pos))[0];
  if (!food) return null;
  const target = feedTarget(s,selection);
  const ready = target?.kind==='food' && target.id===food.id && target.ready;
  return {id:'food-'+food.id,kind:'food',pos:food.pos,name:'Potrava',radius:1.55,
    hint:ready ? 'Dej si sousto' : selection && selection.id!==food.id ? 'Nejdřív zruš výběr' : 'Doplň energii',key:ready?'Mezerník':undefined};
}

/** Draw a hunter away from young growth. The lookout lies between the
 * pasture and the nursery, high enough for a clear view of the reef. */
function lookout(s:GameState,site:EcologySite,plant:{id:number;pos:Vec3}):Destination[] {
  const centre=home(s).pos, p=plant.pos;
  const amount=Math.min(1,21/Math.max(1,horizontalDistance(p,centre)));
  const pos={x:p.x+(centre.x-p.x)*amount,y:10.7,z:p.z+(centre.z-p.z)*amount};
  const gift=reefRation(s,site);
  const choices:Destination[]=[];
  if(gift?.ready) {
    choices.push({id:'ration-'+site.id,kind:'path',pos:gift.hunter.pos,radius:16,name:'Lovec u pastvy',
      hint:'Nabídni sousto za '+REEF_RATION_COST+' energie',key:'B',ration:site.id});
  } else if(gift&&!gift.close&&gift.enough&&!gift.pending&&s.player.health>32){
    choices.push({id:'lure-'+site.id,kind:'path',pos:p,radius:2.5,
      name:'Lovec blokuje pastvu',hint:'Přibliž se pro nabídku sousta'});
  }
  const exposed=s.world.creatures.some(c=>hunterThreatening(s,c)&&distance(c.pos,s.player.pos)<13&&!lineBlocked(s,s.player.pos,c.pos));
  const arrivals=s.world.creatures.filter(c=>c.species==='sail'&&c.intent==='forage'&&c.target===plant.id&&c.health>0);
  const closest=arrivals.length?Math.min(...arrivals.map(c=>distance(c.pos,plant.pos))):null;
  const step=closest===null?'Nech plachtovce najít pastvu':'Plachtovec je '+Math.ceil(closest)+' m od pastvy';
  // Cycling past the offer leads to a free withdrawal. Don't have an
  // existing held K press choose that option on the player's behalf.
  choices.push({id:(choices.length?'escape-':'retreat-')+plant.id,kind:'path',pos,radius:3.2,name:'Vyhlídka nad útesem',
    hint:gift?.pending?'Ustup od nabídnutého sousta':exposed?'Odveď lovce od pastvy':distance(s.player.pos,p)<15?'Uvolni cestu k pastvě':step});
  return choices;
}

function reef(s:GameState,selection?:FeedSelection|null):Destination[] {
  const sites=activeSites(s), guide=journeyGuide(s), cargo=s.journey.cargo, care=journeyAction(s);
  const options:Destination[]=[];
  if (!s.journey.legacy && journeyRequirements(s).every(r=>r.met)) {
    const passage=transitionStatus(s);
    if (!has(s.player.genome,'lungs') || !has(s.player.genome,'legs')) {
      const hint=has(s.player.genome,'lungs')?'Přidej nohy pro souš':has(s.player.genome,'legs')?'Přidej plíce pro souš':'Pro souš přidej plíce a nohy';
      options.push({...home(s),id:'prepare-shore',hint,key:nearNest(s)?'Tab':undefined});
    } else if (passage.gate) options.push({kind:'path',id:'exit',pos:passage.gate.pos,radius:7,name:'Cesta na souš',
      hint:passage.ready?'Vystup na souš':'Doplav k průchodu',key:passage.ready?'G':undefined});
    return options;
  }
  if (cargo?.purpose==='food' || cargo && cargo.vitality<20) {
    options.push({id:'offer',kind:'path',pos:s.player.pos,radius:1,name:'Nesené sousto',hint:'Polož sousto za sebe',
      key:s.player.cooldown<=0?'E':undefined});
  } else if (guide?.target && cargo) {
    const site=sites.find(x=>x.id===cargo.site);
    if(care?.operation==='plant' && site && distance(care.pos,guide.target)<1) {
      // The side cove is usually safer for grazers. Both genuine planting
      // sites stay available with L, including for a player already in reach.
      site.refuges.forEach((pos,i)=>{
        const ready=distance(care.pos,pos)<1&&care.ready;
        const name=site.id===4&&s.journey.canopy?(i?'Chráněná zátoka':'Horní opora')
          :site.id===5?(pos.x<0?'Západní mělčina':'Východní mělčina'):(i?'Severní kruh':'Západní kruh');
        options.push({id:'carry-'+site.id+'-'+i,kind:'path',pos,radius:2.55,name,
          hint:ready?'Zasaď kulturu':'Doprav vzorek ke kořenům',key:ready?'T':undefined});
      });
      options.sort((a,b)=>Number(!!b.key)-Number(!!a.key)||
        (site.id===4&&s.journey.canopy ? a.pos.y-b.pos.y : distance(s.player.pos,a.pos)-distance(s.player.pos,b.pos)));
    } else {
      const awaken=care?.operation==='awaken';
      options.push({id:'mother-'+cargo.site,kind:'path',pos:guide.target,radius:2.55,
        name:'Mateřský porost',hint:awaken?'Probuď místní druh':'Doprav vzorek',key:awaken&&care.ready?'T':undefined});
    }
  }
  if(cargo || options.length)return options;
  const main = guide?.target;
  const sorted = sites.filter(site=>!site.resolved);
  if (main) sorted.sort((a,b)=>distance(a.source,main)-distance(b.source,main));
  for (const site of sorted) {
    const plant = site.plantedId===null ? undefined : s.world.resources.find(r=>r.id===site.plantedId);
    if (plant && (main ? distance(plant.pos,main)<.1 : guide?.title===SITE_STORIES[site.id].title)) {
      options.unshift(...lookout(s,site,plant));
      continue;
    }
    const canopy=s.journey.canopy;
    if(site.id===4 && site.observed && canopy?.releasedAt===null){
      // The algae and the mineral crust share x/z, but only one bite
      // actually opens the roof. Never suggest the algae as a substitute.
      const crust=s.world.resources.find(r=>r.id===canopy.crustId);
      if(crust){
        const bite=feedTarget(s,selection??{kind:'food',id:crust.id,stage:1});
        const other=selection&&(selection.kind!=='food'||selection.id!==crust.id);
        const ready=!other&&bite?.ready&&bite.id===crust.id;
        const edible=statsFor(s.player.genome).diet.includes(crust.kind);
        options.push({id:'crust',kind:'path',pos:crust.pos,radius:1.55,name:'Minerální krusta',
          hint:!edible?'Použij filtr nebo přilákej štítojema':other?'Kliknutím mimo zruš výběr':'Odstraň krustu soustem',
          key:ready?'Mezerník':undefined,meal:ready?crust.id:undefined});
        continue;
      }
    }
    const here = care?.site===site && ['observe','take','awaken'].includes(care.operation);
    const ready=here && care?.ready;
    const hint=!site.observed?'Prozkoumej porost':here && care?.operation==='awaken'?'Probuď místní druh':'Odeber živou kulturu';
    options.push({id:'site-'+site.id,kind:'path',pos:site.source,radius:2.45,
      name:SITE_STORIES[site.id].title,hint,key:ready?'T':undefined});
  }
  return options;
}

function neighbours(s:GameState, selected?:FeedSelection|null):Destination[] {
  const life=activeCreatureStage(s);
  if (!life || life.completed || life.attack || life.guards.some(g=>g.target===-1)) return [];
  // Greetings work from 9 m, but a reply can require 6 m and a clear view.
  // Leave the entire social sequence usable even with a little momentum.
  const socialRange=5.45, stopAt=4.75;
  if(life.encounter){
    const partner=s.world.creatures.find(c=>c.id===life.encounter!.target);
    if(!partner || horizontalDistance(s.player.pos,partner.pos)<=socialRange&&!lineBlocked(s,s.player.pos,partner.pos))return [];
    return [{id:'partner-'+partner.id,kind:'nest',pos:partner.pos,radius:stopAt,
      name:worldSpecies(s.world,partner.species).name,hint:'Přibliž se pro odpověď'}];
  }
  if (creatureIntelligence(s)>=3 && !s.campaign.won) {
    const ready=transitionStatus(s).ready;
    return [{...home(s),hint:ready?'Založ kmen':'Vrať se s novou inteligencí',key:ready?'G':undefined}];
  }
  const p=s.player.pos;
  const picked=selected?.kind==='creature'?nestForResident(s,selected.id):undefined;
  const list=life.nests.filter(n=>n===picked || !n.outcome || n.relationship>=60);
  list.sort((a,b)=>Number(b===picked)-Number(a===picked) ||
    Number(!!a.outcome)-Number(!!b.outcome) || Number(a.relationship<=-40)-Number(b.relationship<=-40) ||
    // Near a new nest let the player meet the neighbours they walked up
    // to. From farther away prefer social visits outside hunting grounds.
    Number(horizontalDistance(p,a.pos)>12)-Number(horizontalDistance(p,b.pos)>12) ||
    Number(worldSpecies(s.world,a.species).role==='predator')-Number(worldSpecies(s.world,b.species).role==='predator') ||
    horizontalDistance(p,a.pos)-horizontalDistance(p,b.pos));
  return list.map(n=>{
    const residents=s.world.creatures.filter(c=>n.residents.includes(c.id)&&c.health>0&&!life.pack.includes(c.id));
    const near=(selected && residents.find(c=>c.id===selected.id)) || residents.sort((a,b)=>horizontalDistance(p,a.pos)-horizontalDistance(p,b.pos))[0];
    const friend=n.relationship>=60, hostile=n.relationship<=-40;
    const ready=friend ? creatureRecruitment(s,selected??null) : encounterAvailability(s,selected);
    const contact=!!near && ready.ready && ready.target?.id===near.id && (friend||horizontalDistance(p,near.pos)<=socialRange);
    return {id:'nest-'+n.species,kind:'nest',pos:n.discovered && near ? near.pos : n.pos,radius:hostile?17:stopAt,
      name:n.discovered ? worldSpecies(s.world,n.species).name : 'Stopy hnízda',
      hint:hostile?'Nepřátelé · drž si odstup':contact ? friend?'Přidej přítele do smečky':'Pozdrav souseda'
        : n.discovered ? 'Přibliž se k obyvatelům' : 'Najdi sousedy',
      key:contact ? friend?'R':'V' : undefined};
  });
}

function expedition(s:GameState,selected?:string|null):Destination[] {
  const p=s.space!, l=p.location!;
  if (p.leg || l.scale!=='surface' || !p.ship?.health || activeSpaceBattle(p)) return [];
  const goals:Destination[]=[];
  const place=(id:string,name:string,point:{x:number;z:number},hint:string,site?:Destination['site'])=>{
    // Stop outside the monument. The whole approach sphere still lies
    // within the interaction envelope (horizontal 6, altitude at most 8).
    goals.push({id,kind:'place',pos:{x:point.x,y:3,z:point.z},radius:4.9,name,hint,site});
  };
  const star=planetSystem(p.homePlanetId,l.planetId);
  if (p.discoveries && star) {
    const d=p.discoveries;
    for (const id of RELIC_IDS) if (RELICS[id].index===star.index && !relicDiscovery(d,id)) {
      const offer=discoveryQuote(s,{kind:'relic',relicId:id},d.nextAction);
      place(id,RELICS[id].name,RELICS[id],'Povrchový relikt',
        offer.ok?{action:'space-discovery:relic|'+d.nextAction+'|'+id,label:'Prozkoumat'}:undefined);
    }
    if (d.society.planetId===l.planetId) {
      const stage=societyProgress(d);
      const kind=stage.contact?'share':'contact';
      const offer=discoveryQuote(s,{kind},d.nextAction);
      const hint=stage.supported?'Servisní sídlo':stage.shared?'Společná dílna':stage.contact&&!relicDiscovery(d,'memory')
        ?'Najdi Paměť · soustava '+RELICS.memory.index:'Mladší společnost';
      place('society',SOCIETY_NAME,SOCIETY_POSITION,hint,offer.ok?
        {action:'space-discovery:'+kind+'|'+d.nextAction,label:stage.contact?'Předat poznatky':'Navázat kontakt'}:
        stage.shared&&!stage.supported?{action:'society-panel',label:'Zobrazit pomoc'}:undefined);
    }
  }
  if (star?.index===CORE_CENTER && p.core && !coreProgress(p.core).encounter) {
    const offer=coreQuote(s,'encounter',p.core.nextAction);
    place('core','Srdce světla',CORE_ENCOUNTER_POSITION,'Cíl výpravy',
      offer.ok?{action:'space-core:encounter|'+p.core.nextAction,label:'Přijmout Kořen'}:undefined);
  } else if (p.core && star?.index===CORE_CENTER && horizontalDistance(l.pos,CORE_ENCOUNTER_POSITION)<=6 && l.pos.y<=8) {
    place('imprint',s.player.genome.name+' · generace '+s.player.generation,CORE_ENCOUNTER_POSITION,
      'Otisk tvé linie',{action:'lens',label:'Vyfotit · O'});
  }
  if (p.expedition) {
    const samples=foreignSpecimenTargets(s);
    // Prefer a species still missing from the survey. Then revisit its
    // unscanned siblings or the exact individual chosen by the player.
    const kinds = new Set<string>();
    const survey=localSurvey(samples);
    const ordered=samples.sort((a,b)=>Number(b.life.id===selected)-Number(a.life.id===selected)
      || Number(survey.seen.has(a.life.taxonKey))-Number(survey.seen.has(b.life.taxonKey))
      || Number(a.scanned)-Number(b.scanned));
    for (const item of ordered) {
      const life=item.life;
      if(kinds.has(life.taxonKey))continue;
      kinds.add(life.taxonKey);
      const ready=!item.scanned && specimenQuote(s,'scan',life.id).ok;
      goals.push({id:'specimen-'+life.taxonKey,kind:'sample',pos:{...life.pos,y:3},anchor:{...life.pos,y:life.pos.y+.47},radius:1.7,name:lifeName(p.expedition,life),
        hint:item.scanned?'Prozkoumáno · '+survey.progress:ready?'Sken · 1 energie':'Přibliž se k organismu',key:ready?'E':undefined,specimen:life.id});
    }
  }
  if (goals.length) place('beacon','Planetární maják',{x:0,z:0},'Návrat k majáku');
  return goals;
}

/** A short list of real destinations only. Never starts an action or a
 * mission, discovers a site, or changes the underlying selection. */
export function destinations(s:GameState, opts:Bearings={}):Destination[] {
  if(s.deathReason||s.player.health<=0||navigation(s)?.mode==='global'||atSea(s)||inCommerce(s))return [];
  if(s.space?.location)return expedition(s,opts.specimen);
  const field=activeField(s);
  if(field)return fieldGoals(s,field);
  const planet=activePlanet(s);
  if(s.stage===5&&planet&&planetVehicle(s)) {
    const sites:Destination[]=[{id:'biome-0',kind:'home',pos:planet.nursery.pos,name:'Školka',hint:'Živá školka',radius:4}];
    for(const b of planet.biomes)sites.push({id:'biome-'+b.id,kind:'place',pos:b.pos,radius:4,name:PLANET_COPY.names[b.id-1],hint:'Oblast T'+b.level});
    sites.sort((a,b)=>Number(b.id==='biome-'+opts.biome)-Number(a.id==='biome-'+opts.biome));
    if(s.space){
      const inReach=atPlanetBase(s);
      const hangar:Destination={id:'shipyard',kind:'home',pos:machineHome(s),radius:9,name:'Domácí dílna',
        hint:inReach?'Loď a vybavení':'Vrať se k dílně',dock:inReach};
      if(planet.completed&&!s.space.ship)sites.unshift(hangar);
      else sites.push(hangar);
    }
    const guide=restorationGoal(s);
    if(guide)sites.unshift(guide);
    return sites;
  }
  if (s.stage!==1 && s.stage!==2 || s.journey.legacy || opts.fighting) return [];
  const list = s.stage===1 ? reef(s,opts.selection) : neighbours(s,opts.selection);
  if (s.stage===2 && !list.length) return [];
  const meal = nearestMeal(s,opts.selection);
  if(meal) {
    if(opts.selection?.kind==='food'||s.player.energy<18)list.unshift(meal);
    else list.push(meal);
  }
  if(!list.some(row=>row.kind==='home')) list.push(home(s));
  if (s.stage===1 && s.player.oxygen<90) list.push({id:'air',kind:'air',name:'Hladina',
    pos:{...s.player.pos,y:11.5},radius:.6,hint:s.player.pos.y>10.5?'Počkej na doplnění dechu':'Vystoupej pro vzduch'});
  return list;
}
