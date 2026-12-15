import type { GameState } from '../game/types';
import { cityAt,cityProgression,type City } from '../game/cities';
import { CITY_BUILDINGS,cityEconomyPreview,cityOrderQuote, type CityOrder, type CityBuildingKind } from '../game/city-economy';
import { cityCommandRevision,fieldRaid } from '../game/defense';
import { activeField,navigation } from '../game/planet-travel';
import { atSea } from '../game/maritime';
import { inCommerce } from '../game/commerce';

export function planningCity(s:GameState){
  if(!activeField(s)||!s.cities||s.cities.version<2||navigation(s)?.mode!=='local'||s.deathReason||
    !cityProgression(s)||s.space?.location||atSea(s)||inCommerce(s))return;
  const c=cityAt(s);
  if(c?.owner.kind==='lineage'&&c.owner.id===s.homePlanet?.id&&!fieldRaid(s,c)&&s.military?.deployment?.cityId!==c.id)return c;
}

interface Proposal { note:string; label:string; action:string }

/** Guide to the first self-funding cycle. Each shortcut either focuses a
 * section, previews a lot, or requests a quote. Never return a confirmation. */
export function cityPlan(s:GameState,c:City,confirming:boolean,layout?:CityBuildingKind):Proposal {
  const overview=(note:string)=>({note,label:'Rozpočet',action:'city-jump:economy'});
  const quote=(order:CityOrder)=>cityOrderQuote(s,c,order,cityCommandRevision(c));
  const e=c.economy;
  if(confirming)return {note:'Potvrzením se cena odečte hned.',label:'Zobrazit nabídku',action:'city-jump:confirm'};
  if(!e){
    const q=quote({kind:'open'});
    return q.ok?{note:'Převeď do města '+q.cost+' jantaru z domova.',label:'Otevřít hospodářství',action:'city-econ:open'}:
      overview('Doma chybí jantar na otevření hospodářství.');
  }
  if(layout){
    const b=CITY_BUILDINGS[layout];
    return {note:b.name+' · '+b.cost+' z '+e.treasury+' jantaru',label:'Zobrazit cenu',action:'city-econ:build'};
  }
  const shortfall=()=>quote({kind:'fund'}).ok?
    {note:'Chybí peníze v místní pokladně.',label:'Převést 20 z domova',action:'city-econ:fund'}:
    overview('Zkontroluj výdaje a příjem z domácích pramenů.');
  for(const kind of ['house','garden','workshop'] as const){
    const b=CITY_BUILDINGS[kind];
    if(e.buildings.some(v=>v.kind===kind))continue;
    if(e.treasury<b.cost)return shortfall();
    return {note:'Vyber parcelu · '+b.cost+' z '+e.treasury+' jantaru',label:'Navrhnout · '+b.name,action:'city-layout:'+kind};
  }
  if(e.residents.length<4){
    const q=quote({kind:'invite'});
    if(q.ok)return {note:'Pro dva provozy potřebuješ 4 obyvatele.',label:'Pozvat dva · '+q.cost+' ◈',action:'city-econ:invite'};
    if(e.treasury<8)return shortfall();
    return overview('Zkontroluj volná lůžka a místo ve skladu.');
  }
  const p=cityEconomyPreview(c);
  if(!p.funded)return shortfall();
  const net=p.produced-p.consumed-p.discarded;
  const signed=(n:number)=>n>0?'+'+n:String(n);
  return {note:'Příští cyklus · '+signed(p.net)+' jantaru / '+signed(net)+' jídla',label:'Spustit čas',action:'plan'};
}
