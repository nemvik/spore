import type { GameState,Vec3 } from '../game/types';
import { fieldGround, type FieldLocation } from '../game/planet-travel';
import { cityAt,citySite, foundingSurvey, CITY_COST } from '../game/cities';
import { planetAtlas } from '../game/planet-geography';
import { horizontalDistance } from '../game/random';
import { conversionQuote,conversionSite,CONVERSION_COST } from '../game/conversion';
import { civilizationReadiness,productiveOutlook } from '../game/civilization';
import { CITY_CYCLE_SECONDS } from '../game/city-economy';
import { planningCity } from './city-plan';
import { tradeQuote } from '../game/trade';
import type { Destination } from './landmarks';

const surveyed=new WeakMap<FieldLocation,Vec3[]>();

/** This generator has fixed arrival, decorations and terrain. Keep just a
 * few widely separated candidate squares for each surveyed field. No
 * automatic relocation or purchase. The live address is always rechecked. */
export function fieldSites(s:GameState,field:FieldLocation):Destination[] {
  const {address,reason}=foundingSurvey(s);
  if(!address||reason)return [];
  let options=surveyed.get(field);
  if(!options){
    options=[];
    const cell=planetAtlas(s.homePlanet!)!.cells[field.cellId];
    const samples:Vec3[]=[];
    for(let x=-54;x<=54;x+=18)for(let z=-54;z<=54;z+=18){
      if(Math.hypot(x,z)<31)continue;
      samples.push({x,z,y:fieldGround(s.seed,cell,x,z)});
    }
    samples.sort((a,b)=>horizontalDistance(a,field.position)-horizontalDistance(b,field.position));
    for(const position of samples){
      if(options.some(p=>horizontalDistance(p,position)<36))continue;
      if(!citySite(s,{...address,position}))options.push(position);
      if(options.length===3)break;
    }
    surveyed.set(field,options);
  }
  const places:Destination[]=options.map((pos,i)=>({
    kind:'place',id:'square-'+i,pos,radius:.1,founding:'proposal',
    name:'Návrh '+(i+1),hint:'Místo pro náměstí'
  }));
  if(!citySite(s,address)){
    return [{kind:'place',id:'found-here',pos:address.position,radius:1,founding:'here',
      name:'Založení za '+CITY_COST+' jantaru',hint:'Tady můžeš stavět'},
      ...places.filter(p=>horizontalDistance(p.pos,field.position)>.12)];
  }
  return places;
}

/** Visiting a rival is a decision, not a requirement to measure their land.
 * Direct the pilot to the right gathering but leave the reply to the player. */
export function fieldGoals(s:GameState,field:FieldLocation):Destination[] {
  const surveys:Destination[]=field.world.patches.filter(p=>!p.discovered).map(p=>({
    kind:'place',id:'survey-'+p.id,pos:p.center,radius:1.8,name:p.name,hint:'Změř stanoviště',
    key:horizontalDistance(p.center,field.position)<=3?'E':undefined,
  }));
  const c=cityAt(s);
  if(!c)return surveys.length?surveys:fieldSites(s,field);
  if(s.stage!==4||s.cities?.version!==8||s.military?.deployment)return surveys;
  if(c.owner.kind==='lineage'){
    if(!planningCity(s)||!s.civilization||s.civilization.completed||s.machines?.version!==2||!s.machines.completed)return surveys;
    const ready=civilizationReadiness(s),total=s.cities.entries.length;
    const own=s.cities.entries.filter(c=>c.owner.kind==='lineage').length;
    const civic=!ready.governingCity
      ? c.economy&&productiveOutlook(c)
        ? {title:'Výroba za '+Math.ceil(CITY_CYCLE_SECONDS-c.economy.elapsed)+' s',action:'city-jump:economy',label:'Výhled'}
        : {title:'Rozjeď výrobu',action:'plan',label:'P · Plán města'}
      : own<total?{title:'Sjednocení planety',action:'atlas',label:'N · Další město'}
      : {title:'Zpátky do dílny',action:'travel-home',label:'Návrat domů'};
    return [{kind:'place',id:'city-progress',pos:field.position,radius:1,name:'Tvoje města · '+own+'/'+total,
      hint:civic.title,civic},...surveys];
  }
  const q=conversionQuote(s,c),offer=tradeQuote(s,c).offer;
  const visit:Destination={
    kind:'place',id:'visit',pos:c.address.position,radius:4.7,name:c.name,hint:'Náměstí',
    visit:{price:offer?.price,remaining:q.token?(Math.max(0,q.required-q.progress)+1)*CONVERSION_COST:undefined}
  };
  if(!q.available)return [visit,...surveys];
  const final=q.progress>=q.required;
  const pos=conversionSite(s,c,q.progress,final);
  const near=horizontalDistance(field.position,pos)<=(final?6:3);
  const place=final?'Náměstí':field.world.patches[q.progress%3].name;
  const ritual:Destination={
    id:'pilgrimage',kind:'place',pos,radius:final?4.7:1.85,
    name:'Pečeti '+q.progress+'/'+q.required,
    hint:near?final?'Závěrečný obřad':'Vyslechni obyvatele':place,
    rite:near?final?'final':'response':'approach'
  };
  return [visit,...surveys,ritual];
}
