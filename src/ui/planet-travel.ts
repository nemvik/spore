import { hudPanelStart } from './hud-layout';
import { resetSeaOffer, seaPanel } from './maritime';
import { syncMarkup } from './sync-markup';
import { atlasChart, bindChart } from './atlas-chart';
import { ownerColor } from '../game/states';
import { statesMarkup } from './states';
import { cityPanel, cityAtlasList, cityAtlasDetail, atlasCity, cityEscape } from './cities';
import { cityAt, CITY_COST } from '../game/cities';
import { wrapLongitude } from '../game/planet-geography';
import { LOCATION_NAMES } from '../game/home-planet';
import type { GameState } from '../game/types';
import { activeField, navigation, travelAvailability, fieldSurvey } from '../game/planet-travel';
import { locationGeography, planetAtlas } from '../game/planet-geography';
import { biomeStyle, campaignHeading } from './home-planet';
const escape = (s: string) => s.replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]!));
const button = (action:string,label:string,hint?:string)=>`<button class="secondary" data-action="${action}"${hint?` aria-label="${hint}" title="${hint}"`:''}>${label}</button>`;
export function travelHud(s: GameState): string {
  const nav = navigation(s)!, field = activeField(s)!;
  return `<header class="topbar field-topbar">${campaignHeading(s)}<div class="toolbar">${button('atlas','N · Planeta')}${button('travel-home','Návrat domů')}${button('save','Uložit')}${button('pause','Pauza')}</div></header>${hudPanelStart('field','Místní výprava','field-panel panel')}<span class="eyebrow">Místní výprava · ${(156 * locationGeography(s)!.anchor.metersPerUnit).toFixed(1)} m široká</span><h2>${cityAt(s)?cityEscape(cityAt(s)!.name):`Lokalita ${field.cellId}`}</h2><div id="field-status">${fieldStatus(s)}</div><p>WASD · chůze<br>Pravé tlačítko · kamera<br>E · měření na stanovišti</p>${cityAt(s)?`${button('city-camera','Zaměřit město')}${button('field-camera','Sledovat tvora')}`:''}${button('survey','Změřit stanoviště · E')}<p class="tiny">Domov a nenasazené jednotky stojí. Nasazený tank má vlastní bojový čas. Měření nepřidává DNA ani jantar. Otevřené město má vlastní pokladnu a výrobu.</p></details>${cityPanel(s)}<div class="field-notice" role="status">${escape(nav.notice)}</div>`;
}
export function fieldStatus(s: GameState): string {
  const field = activeField(s)!, cell = locationGeography(s)!.cell, target = fieldSurvey(s)!;
  return `<p>${biomeStyle[cell.biome].name} · pevnina<br>${cell.elevationMeters} m nad mořem</p><svg class="field-radar" viewBox="-82 -82 164 164" role="img" aria-label="Mapa místních měření, sever nahoře"><rect x="-78" y="-78" width="156" height="156" fill="#183d43"/><text x="0" y="-65" text-anchor="middle" fill="#eef6df" font-size="11">SEVER ↑</text>${field.world.patches.map((p,i)=>`<circle cx="${p.center.x}" cy="${p.center.z}" r="5" fill="${p.discovered?'#88f2bb':'#ffe8a1'}"/><text x="${p.center.x+7}" y="${p.center.z+3}" fill="white" font-size="10">${i+1}</text>`).join('')}${cityAt(s)?`<path d="M${cityAt(s)!.address.position.x} ${cityAt(s)!.address.position.z-5}l5 5-5 5-5-5Z" fill="${ownerColor(s,cityAt(s)!)}"/><text x="${cityAt(s)!.address.position.x+7}" y="${cityAt(s)!.address.position.z+4}" fill="white" font-size="9">M</text>`:''}<circle cx="${field.position.x}" cy="${field.position.z}" r="3" fill="white"/></svg><strong>Průzkum ${field.world.patches.filter(p => p.discovered).length}/3</strong><ol>${field.world.patches.map((p, i) => `<li>${p.discovered ? '✓' : '○'} ${p.name}${p.discovered ? `: ${i === 0 ? cell.elevationMeters + ' m' : i === 1 ? cell.moisture + ' % vláhy' : biomeStyle[cell.biome].name + ', ' + cell.temperatureC + ' °C'}` : ''}</li>`).join('')}</ol><p>Nejbližší: ${field.world.patches[target.index].name}<br>${target.distance.toFixed(1)} místních jednotek · ${target.done ? 'již změřeno' : target.distance <= 3 ? 'E · zaznamenat' : 'přijď do 3 jednotek'}</p>`;
}
export function bindAtlas(root:HTMLElement,s:GameState){
  const map=root.querySelector<SVGElement>('#travel-map')!;
  const inspect=root.querySelector<HTMLElement>('.atlas-inspect')!;
  const atlas=planetAtlas(s.homePlanet!)!;
  const reset=()=>{inspect.textContent='Obvod 36 km';};
  const scale=root.querySelector('.atlas-controls b')!;
  const panel=root.querySelector<HTMLElement>('#sea-panel')!;
  bindChart(map,s,()=>{
    scale.textContent=navigation(s)!.camera.zoom.toFixed(1).replace('.',',')+'×';
    reset();
    if(panel.querySelector('.sea-confirm')){resetSeaOffer();syncMarkup(panel,seaPanel(s));}
  });
  const input=root.querySelector<HTMLInputElement>('#atlas-cell')!;
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(input.reportValidity())input.blur();}
  });
  map.addEventListener('pointerover',event=>{
    const cell=(event.target as Element).closest('[data-cell]')?.getAttribute('data-cell');
    if(!cell){reset();return;}
    const c=atlas.cells[Number(cell)];
    if(c)inspect.textContent=c.id+' · '+biomeStyle[c.biome].name+' · '+c.elevationMeters+' m';
  });
  map.addEventListener('pointerleave',reset);
}

/** Preview a real reachable site. Local measurements and a paid founding
 * remain separate decisions after actually landing on the chosen coast. */
export function nearbyLand(s:GameState){
  const nav=navigation(s),here=locationGeography(s),atlas=s.homePlanet&&planetAtlas(s.homePlanet);
  if(!nav||!here||!atlas||s.stage<2)return;
  const occupied=new Set(s.cities?.entries.map(c=>c.address.locationId));
  const exclude=new Set(nav.fields.filter(f=>occupied.has(f.id)).map(f=>f.cellId));
  exclude.add(here.cell.id);
  const a=here.anchor,cos=Math.cos(a.latitude*Math.PI/180);
  return atlas.cells.filter(c=>c.surface==='land'&&!exclude.has(c.id))
    .map(c=>({id:c.id,d:Math.hypot(wrapLongitude(c.longitude-a.longitude)*cos,c.latitude-a.latitude)}))
    .sort((a,b)=>a.d-b.d||a.id-b.id)
    .find(c=>travelAvailability(s,c.id).available)?.id;
}

export function atlasMarkup(s: GameState): string {
  const nav=navigation(s)!,atlas=planetAtlas(s.homePlanet!)!,selected=atlas.cells[nav.selectedCell];
  const current=locationGeography(s)!,availability=travelAvailability(s,selected.id);
  const city=atlasCity(s),local=cityAt(s),field=nav.fields.find(f=>f.cellId===selected.id);
  const visited=field&&nav.visits.some(v=>v.locationId===field.id);
  const place=local?cityEscape(local.name):current.location.kind==='field'?'Lokalita '+current.cell.id:LOCATION_NAMES[current.location.kind];
  const occupied=field&&s.cities?.entries.find(c=>c.address.locationId===field.id);
  const settlement=!!s.civilization&&s.stage===4&&s.machines?.version===2&&s.machines.completed&&
    !s.cities?.entries.some(c=>c.owner.kind==='lineage');
  const nearby=!city&&(!availability.available||occupied)?nearbyLand(s):undefined;
  const proposal=nearby!==undefined?
    button('atlas-select:'+nearby,settlement?'Vybrat pevninu pro první město':'Ukázat blízkou pevninu'):'';
  const actions=city?cityAtlasDetail(s,city,availability.available):
    `<span class="eyebrow">Vybraný cíl · ${selected.id}</span><h2>${biomeStyle[selected.biome].name}</h2>
      <p>${selected.surface==='land'?'Pevnina':'Voda'} · ${selected.elevationMeters} m · ${selected.temperatureC} °C</p>
      ${occupied?button('city-select:'+cityEscape(occupied.id),'Město · '+cityEscape(occupied.name)):''}`;
  const goal=settlement&&!city&&!occupied?`<p class="atlas-mission"><strong>První město</strong>
    Vstup na pevninu, změř tři stanoviště a najdi místo pro náměstí. Založení stojí ${CITY_COST} jantaru.</p>`:'';
  return `<main class="travel-atlas">
    <header>
      <div><span class="eyebrow">Lumavora · čas stojí</span><h1>Domovská planeta</h1></div>
      <div class="atlas-here"><span>Právě zde</span><b>${place}</b></div>
      <div class="row">${button('atlas-close','N · Zpět k místu')}${button('save','Uložit')}${button('pause','Pauza')}</div>
    </header>
    <div class="atlas-layout">
      <section class="atlas-plate">
        ${cityAtlasList(s)}
        <div class="atlas-chart">${atlasChart(s)}
          <div class="atlas-key"><span>◉ Tady jsi</span><span>□ Cíl</span><span>• Navštíveno</span><span>◆ Město</span></div>
          <div class="atlas-inspect" aria-hidden="true">Obvod 36 km</div>
        </div>
        <div class="atlas-controls">
          <div>${button('atlas-pan:left','←','Posunout na západ')}${button('atlas-pan:up','↑','Posunout na sever')}${button('atlas-pan:down','↓','Posunout na jih')}${button('atlas-pan:right','→','Posunout na východ')}</div>
          ${button('atlas-center','Moje poloha')}
          <div>${button('atlas-zoom:out','−','Oddálit mapu')}<b>${nav.camera.zoom.toFixed(1).replace('.',',')}×</b>${button('atlas-zoom:in','+','Přiblížit mapu')}</div>
        </div>
      </section>
      <aside class="panel">
        <p role="status">${escape(nav.notice)}</p>
        ${actions}
        <p class="travel-availability ${availability.available?'reachable':''}">
          ${availability.available?'✓':'⊘ Nedostupné ·'} ${escape(availability.reason)}
        </p>
        ${!city?`<button class="primary" data-action="travel-enter" ${availability.available?'':'disabled'}>Vstoupit do lokality</button>`:''}
        ${goal}${proposal}
        <div class="atlas-address"><label for="atlas-cell">Lokalita 0–2591</label>
          <input id="atlas-cell" type="number" required min="0" max="2591" value="${selected.id}"></div>
        <p class="tiny">${selected.latitude}° šířky · ${selected.longitude}° délky · ${selected.regionId}<br>
        ${visited?'Navštíveno · průzkum '+field.world.patches.filter(p=>p.discovered).length+'/3':'Bez zaznamenané návštěvy'} · etapa ${s.stage+1}/6</p>
        ${button('travel-home','Návrat domů')}
        <section id="sea-panel">${seaPanel(s)}</section>
        <details class="atlas-help"><summary>Ovládání a kapacita</summary><p>Kolečkem přiblížíš místo pod kurzorem. Tažením nebo šipkami posouváš mapu, + a − mění měřítko. Kliknutím vybíráš místo. Čísla u značek odpovídají seznamu pod mapou.</p>
          <p>Uložená místa · ${nav.fields.length}. K dispozici je 64 výprav a 4 místa pro města soupeřů.</p></details>
      </aside>
    </div>
    <section id="states-overview">${statesMarkup(s)}</section>
  </main>`;
}
