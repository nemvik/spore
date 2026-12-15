import { hudPanelStart } from './hud-layout';
import { conversionMarkup } from './conversion';
import { tradeMarkup } from './trade';
import { militaryMarkup } from './military';
import { ownerColor, ownerName } from '../game/states';
import { statesMarkup } from './states';
import type { GameState } from '../game/types';
import { cityAt, foundingAvailability, CITY_COST, type City } from '../game/cities';
import { geographicAddress } from '../game/planet-geography';
import { navigation } from '../game/planet-travel';
import { cityEconomyMarkup } from './city-economy';
export const cityEscape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function cityAddressText(s:GameState,c:City):string {
  const g=geographicAddress(s,c.address)!.point,p=c.address.position;
  return `${g.latitude.toFixed(5)}° šířky · ${g.longitude.toFixed(5)}° délky · ${g.altitudeMeters.toFixed(1)} m<br>Místní X ${p.x.toFixed(1)} · Y ${p.y.toFixed(2)} · Z ${p.z.toFixed(1)}`;
}
export function cityFoundingStatus(s:GameState):string {
  const status=foundingAvailability(s),m=s.machines;
  return `<p>${m?.version===2?`Domovská zásoba: <strong class="city-balance">${m.resource.toFixed(1)} jantaru</strong><br>`:''}Cena: <strong>${CITY_COST} jantaru</strong></p><p class="city-condition">${status.available?'✓':'⊘'} ${cityEscape(status.reason)}</p><button class="primary" data-action="city-found" ${status.available?'':'disabled'}>Založit město · ${CITY_COST} jantaru</button>`;
}
/** Keep name input and action button mounted while the field HUD refreshes. */
export function updateCityFounding(s:GameState,root:HTMLElement):void {
  const status=foundingAvailability(s),button=root.querySelector<HTMLButtonElement>('[data-action="city-found"]'),reason=root.querySelector('.city-condition'),balance=root.querySelector('.city-balance');
  if(button)button.disabled=!status.available;
  if(reason)reason.textContent=`${status.available?'✓':'⊘'} ${status.reason}`;
  if(balance&&s.machines?.version===2)balance.textContent=`${s.machines.resource.toFixed(1)} jantaru`;
}
export function cityPanel(s:GameState):string {
  const c=cityAt(s);
  return `${hudPanelStart('city','Město','city-panel panel')}<span class="eyebrow">${c?'Městská správa':'Založení města'}</span>${c?`<h2>${cityEscape(c.name)}</h2><p class="city-owner">${cityEscape(ownerName(s,c))}${c.owner.kind==='state'?' · návštěvník':''}</p><nav class="city-links" aria-label="Přejít v panelu města"><button data-action="city-jump:rites">Obřady</button><button data-action="city-jump:trade">Obchod</button><button data-action="city-jump:economy">Hospodářství</button><button data-action="city-jump:build">Stavět</button>${s.military&&s.stage===4?'<button data-action="city-jump:military">Obrana</button>':''}</nav><details><summary>Vlastník, založení a adresa</summary><p>${c.founded.source==='player'?'Hráčské založení':'Nové státní osídlení'} · etapa ${c.founded.stage+1} · zaplaceno ${c.founded.paidAmber} jantaru</p><p>${cityAddressText(s,c)}</p><p class="city-identity">${cityEscape(c.id)}<br>Zakladatel: ${cityEscape((c.foundingOwner??c.owner).id)}<br>Současný vlastník: <span class="city-current-owner-id">${cityEscape(c.owner.id)}</span><br>Lokalita: ${cityEscape(c.address.locationId)}</p></details><section id="conversion-panel">${conversionMarkup(s)}</section><section id="trade-panel">${tradeMarkup(s)}</section><section id="military-panel">${militaryMarkup(s)}</section><div id="city-economy">${cityEconomyMarkup(s)}</div><button class="secondary" data-action="atlas">Vybrat v globálním přehledu · N</button>`:`<h2>Nové město</h2><p class="tiny">Strojová etapa · vlastní jantarový pramen · tři místní měření · volná rovná pevnina. Domovské osady zůstávají zachované.</p><label for="city-name">Název města</label><input id="city-name" maxlength="40" autocomplete="off" placeholder="Pojmenuj své město"><div id="city-founding-status">${cityFoundingStatus(s)}</div><p class="tiny">Místo náměstí vybíráš chůzí. Radnice bude 14 jednotek východně; příchod zůstane volný.</p>`}<p class="tiny">${s.mobilization?'Během návštěvy stojí domov a nenasazené jednotky. Tvoje města vyrábějí při návštěvě; soupeřova města pracují i vzdáleně.':'Během návštěvy stojí domov, nenasazené jednotky i ostatní města. Místní hospodářství pracuje jen zde.'} Globální přehled a pauza nic nedohánějí; domov se neléčí ani nevydělává.</p><section id="states-overview">${statesMarkup(s)}</section></details>`;
}
export function atlasCity(s:GameState) {
  const nav=navigation(s)!;
  return s.cities?.entries.find(c=>c.id===s.cities?.selectedId&&nav.fields.some(f=>f.id===c.address.locationId&&f.cellId===nav.selectedCell));
}

export function cityAtlasList(s:GameState):string {
  const cities=s.cities?.entries??[],nav=navigation(s)!,selected=atlasCity(s);
  const items=cities.map((c,i)=>{
    const cell=nav.fields.find(f=>f.id===c.address.locationId)!.cellId;
    const owner=cityEscape(ownerName(s,c)),name=cityEscape(c.name);
    return `<li><button class="secondary" data-action="city-select:${cityEscape(c.id)}" style="--city-color:${ownerColor(s,c)}"
       title="${name} · ${owner} · lokalita ${cell}" aria-pressed="${c.id===selected?.id}">
       <b>${String(i+1).padStart(2,'0')}</b><strong>${name}</strong><small>${owner} · ${cell}</small>
     </button></li>`;
  }).join('');
  return `<section class="city-list"><h2>Města · ${cities.length}</h2>${items?`<ul>${items}</ul>`:
    '<p>Zatím žádné založené město. Ve strojové etapě obsaď jantarový pramen a prozkoumej vzdálenou pevninu.</p>'}
    </section>`;
}

export function cityAtlasDetail(s:GameState,c:City,available:boolean):string {
  const e=c.economy;
  return `<div class="city-selected">
    <span class="eyebrow">${cityEscape(ownerName(s,c))}</span><h2>${cityEscape(c.name)}</h2>
    <p>${e?`${e.residents.length} obyvatel · pokladna ${e.treasury} jantaru · ${e.cycle} cyklů`:'Hospodářství dosud neotevřené'}</p>
    <button class="primary" data-action="city-enter:${cityEscape(c.id)}" ${available?'':'disabled'}>Navštívit město</button>
    <details><summary>Adresa a pravidla návštěvy</summary><p>${cityAddressText(s,c)}</p><p class="city-identity">${cityEscape(c.id)}</p>
    <p class="tiny">${s.mobilization?'V globálním přehledu hospodářství stojí. Soupeřova města vyrábějí během místního hraní i bez návštěvy.':'V globálním přehledu a mimo aktivní město hospodářství stojí.'} Příchod na poslední místní pozici. Etapa a jednotky se nemění.</p></details>
  </div>`;
}
