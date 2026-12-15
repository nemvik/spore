import { commandTip, type CommandTip } from './command-guide';
import { idleWork } from '../game/command-plan';
import { tempoBlock } from '../game/command-tempo';
import { groupControls } from './command-groups';
import { hudPanelStart } from './hud-layout';
import { horizontalDistance } from '../game/random';
import { chiefMarkup } from './tribe-chief';
import { chiefBusy } from '../game/tribe-chief';
import { acquisitionCaretaker } from '../game/tribe-domestication';
import { musicParticipant } from '../game/tribe-music';
import { domesticationMarkup } from './tribe-domestication';
import { musicPlanMarkup, musicHudMarkup } from './tribe-music';
import { neighbourDisposition, SOCIETY } from '../game/tribe-society';
import { inheritanceEffect, tribeInheritanceEffect } from './lineage-history';
import { worldSpecies } from '../game/npc-genome';
import type { GameState } from '../game/types';
import type { ActiveTribeState, ToolId, TribeNeighbour, TribeUnit } from '../game/era-types';
import { activeTribe, tribeHome, memberDiet, tribeCapacity, TRIBE_COSTS, TRIBE_TOOLS } from '../game/tribe';
import { neighbourGift } from '../game/tribe-neighbours';
import { neighbourAllianceBenefit } from '../game/tribe-alliance';
import { TRIBE_COPY as C } from '../game/tribe-copy.cs';
import { FOOD_LABEL } from '../game/content';
import { COPY } from './copy.cs';
import { wornCultureMarkup } from './culture';

export type TribeBuildChoice = { kind: 'shelter' | 'workshop'; tool: ToolId | null };
const escape = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const button = (action: string, label: string, disabled = false, selected = false, reason = '') => `<button class="secondary${selected ? ' active' : ''}" data-action="${action}"${reason ? ` title="${escape(reason)}"` : ''}${disabled ? ' disabled' : ''}>${label}${reason ? `<small class="action-reason">${escape(reason)}</small>` : ''}</button>`;
const toolSymbol: Record<ToolId, string> = { basket: '▥', spear: '↟', drum: '◉', waterskin: '◒', flute: '♪', rattle: '⋮' };
const neighbourShort: Record<TribeNeighbour['identity'], string> = { garden: 'Pramenné sady', terrace: 'Jantarová terasa', sanctuary: 'Severní kruh', reed: 'Rákosové tůně', basalt: 'Čedičová mez' };
const relationSymbol = (n: TribeNeighbour) => neighbourDisposition(n) === 'hostile' ? '⚔' : neighbourDisposition(n) === 'friendly' ? '♥' : '○';

function busyReason(s: GameState, t: ActiveTribeState, members: readonly TribeUnit[], build = false, tool: ToolId | null = null): string {
  if (!members.length) return 'Vyber člena tlupy';
  if (members.some(u => chiefBusy(t, u.id))) return 'Nejprve ukonči sněm';
  if (members.some(u => musicParticipant(t, u.id))) return 'Nejprve ukonči hudební návštěvu';
  if ((build || tool === 'spear') && members.some(u => acquisitionCaretaker(s, u.id))) return 'Nejprve ukonči získávání zvířete';
  return '';
}

function workTip(s:GameState,t:ActiveTribeState,why:string,unlock:string):CommandTip {
  const gathering=t.members.some(u=>u.health>0&&u.orders[0]?.target.kind==='food');
  if(gathering) return {
    now:'Sběrači pracují'+(tempoBlock(s)?'':' · drž U pro 4× čas'),
    why:why+' Plný náklad donesou do chýše.',unlock,
  };
  if(idleWork(s).length) return {
    action:'plan:work',now:'P · otevři plán a L rozděl sběr',
    why:why+' Druhým P spustíš čas. Pošli sběrače pravým klikem na potravu, pokud chceš určit místo.',unlock,
  };
  return {now:'Pošli sběrače pravým klikem na potravu',why,unlock};
}

function guidance(s:GameState,t: ActiveTribeState, members: readonly TribeUnit[]): CommandTip {
  if (t.completed) return { action:'tribe-next', now: 'Vstup do éry strojů · G', why: 'Všichni sousedé jsou sjednoceni.', unlock: 'Vlastní stroje a průzkum planety.' };
  if (t.music?.active) return { now: 'Sleduj výzvu v hudebním setkání', why: 'Vyber požadovaný nástroj ve správný čas.', unlock: 'Dvě správné odpovědi posílí vztah.' };
  if (t.chief?.active) return { now: 'Doprovoď náčelníka ke sněmu', why: 'Nepřerušovaná řeč uklidní souseda.', unlock: 'Vyšší vztah a dočasné příměří.' };
  if (!members.length) return { action:'tribe-all', now: 'Vyber člena nebo celou tlupu', why: 'Rozkazy dostávají pouze vybraní.', unlock: 'Sběr potravy, stavby a návštěvy sousedů.' };
  // Don't suggest issuing an order again while the group is carrying it out.
  for(const u of members){
    const order=u.orders[0],target=order?.target;
    if(target?.kind==='neighbour'){
      const n=t.neighbours.find(n=>n.id===target.id&&!n.resolved);
      if(!n)continue;
      if(order.kind==='socialize'){
        const gift=neighbourGift(n),paid=n.tribute>=gift;
        if(!paid&&t.food<gift)return workTip(s,t,'Na dar chybí '+Math.ceil(gift-t.food)+' jídla.','Návštěva bude pokračovat po doplnění zásob.');
        return {now:neighbourShort[n.identity]+' · vztah '+Math.floor(n.relation)+' / 100',
          why:paid?'Dar předán. Nech návštěvu u sousedů do uzavření spojenectví.':'Tlupa je na cestě. Při setkání předá dar za '+gift+' jídla.',
          unlock:neighbourAllianceBenefit(n)};
      }
      return {now:neighbourShort[n.identity]+' · obrana '+Math.ceil(n.health),why:'Sleduj zdraví členů a včas je stáhni domů.',unlock:'Sjednocení sousedů.'};
    }
    if(target?.kind==='hut'){
      const hut=t.huts.find(h=>h.id===target.id&&h.health>0&&h.progress<1);
      if(hut)return {now:'Stavba · '+Math.floor(100*hut.progress)+' %'+(tempoBlock(s)?'':' · drž U pro 4× čas'),
        why:'Stavitelé už mají rozkaz. Další členy přidáš pravým klikem na stavbu.',unlock:hut.tool?'Nová výstroj pro členy tlupy.':'Větší kapacita tábora.'};
    }
  }
  if (t.food < TRIBE_COSTS.recruit) return workTip(s,t,'Doplň zásoby v táboře.','Jídlo potřebuje tlupa i sousedé.');
  if (t.members.filter(u => !u.species).length <= 3 && t.members.length < tribeCapacity(t)) return { action:'tribe-recruit', now: 'Přivolej potomka · 12 jídla', why: 'Další ruce sbírají i při tvé návštěvě sousedů.', unlock: 'Větší tlupa pro první spojenectví.' };
  if (t.members.filter(u => !u.species).length <= 3 && t.members.length >= tribeCapacity(t) && t.members.length < 12) {
    return t.food >= TRIBE_COSTS.shelter
      ? { action:'tribe-build:shelter', now: 'Postav a dokonči novou chýši · 18 jídla', why: 'Současná místa pro členy jsou obsazená.', unlock: 'Místo pro nové potomky.' }
      : workTip(s,t,`Na chýši chybí ${Math.ceil(TRIBE_COSTS.shelter - t.food)} jídla.`,'Větší tábor a místo pro potomky.');
  }
  if (!t.neighbours.some(n => n.resolved === 'allied')) {
    if (!t.unlocked.includes('drum')) {
      if (t.huts.some(h => h.tool === 'drum' && h.progress < 1 && h.health > 0)) return { now: 'Pošli stavitele pravým klikem na dílnu bubnů', why: 'Nástroj se odemkne až po dokončení stavby.', unlock: 'Buben pro první spojenectví.' };
      if (t.food < TRIBE_COSTS.workshop) return workTip(s,t,`Na dílnu bubnů chybí ${Math.ceil(TRIBE_COSTS.workshop - t.food)} jídla.`,'Dílna odemkne buben pro první spojenectví.');
      return { action:'tribe-build:drum', now: 'Otevři Stavby a postav dílnu bubnů · 22 jídla', why: 'Buben výrazně urychlí sbližování.', unlock: 'Vybavení bubnu a první spojenectví.' };
    }
    if (!members.some(u => u.tool === 'drum') && t.food < members.length*TRIBE_COSTS.equip)
      return workTip(s,t,'Na bubny pro vybrané členy chybí jídlo.','Pro rychlejší návštěvy stačí jeden bubeník.');
    if (!members.some(u => u.tool === 'drum')) return { action:'tribe-equip:drum', now: 'Otevři Výstroj a vybav buben · 6 za člena', why: 'Bubeník musí být přítomen u souseda.', unlock: 'Rychlejší růst vztahu až ke spojenectví.' };
  }
  const eligible=t.neighbours.filter(n => !n.resolved && (!n.society || n.society.members.some(u => u.health > 0)));
  const cost=(n:TribeNeighbour)=>n.tribute>=neighbourGift(n)?0:neighbourGift(n);
  const n=eligible.sort((a,b)=>Number(cost(a)>t.food)-Number(cost(b)>t.food)||b.relation-a.relation)[0];
  if(n){
    if(cost(n)>t.food)return workTip(s,t,'Na dar chybí '+Math.ceil(cost(n)-t.food)+' jídla.',neighbourAllianceBenefit(n));
    const visit='Otevři přehled sousedů a zvol Spřátelit';
    return {action:'tribe-socialize:'+n.id,now:neighbourShort[n.identity]+' · '+visit,
      why:cost(n)?'Dar stojí '+cost(n)+' jídla. Bubeník zvyšuje vztah rychleji.':'Dar už je zaplacen. Návštěva může pokračovat.',
      unlock:neighbourAllianceBenefit(n)};
  }
  return {now:'Prohlédni zbývající osady',why:'Diplomatická návštěva potřebuje živé obyvatele.',unlock:'Sjednocením všech sousedů otevřeš éru strojů.'};
}

function neighbourMarkup(s: GameState, n: TribeNeighbour, index: number, members: readonly TribeUnit[], selected: readonly number[]): string {
  const t = activeTribe(s)!, home = tribeHome(t);
  const directions = ['sever', 'severovýchod', 'východ', 'jihovýchod', 'jih', 'jihozápad', 'západ', 'severozápad'];
  const octant = (Math.round(Math.atan2(n.pos.x - home.x, home.z - n.pos.z) / (Math.PI / 4)) + 8) % 8;
  const empty = !!n.society && !n.society.members.some(u => u.health > 0);
  const socialReason = !members.length ? 'Vyber člena tlupy' : empty ? 'Osada nemá živé obyvatele' : n.tribute < neighbourGift(n) && t.food < neighbourGift(n) ? `Chybí ${Math.ceil(neighbourGift(n) - t.food)} jídla na dar` : '';
  const status = n.resolved ? n.resolved === 'allied' ? C.allied : C.conquered : C.dispositions[neighbourDisposition(n)];
  return `<details id="tribe-neighbour-${n.id}" class="tribe-neighbour" data-preserve-open name="tribe-neighbour"><summary title="${C.neighbours[n.identity].name}"><span class="neighbour-summary-name">${index + 1}. ${neighbourShort[n.identity]}</span><span class="tribe-relation relation-${neighbourDisposition(n)}">${relationSymbol(n)} ${status} · ${Math.round(n.relation)}</span>${n.society?.expedition ? '<span class="neighbour-summary-alert">Výprava!</span>' : ''}</summary><div class="tribe-neighbour-content tribe-popover">
    <button class="tribe-focus" data-action="tribe-focus:${n.id}">${C.neighbours[n.identity].name}<span>↗</span></button><div class="tiny">${Math.round(horizontalDistance(home, n.pos))} m od tábora · ${directions[octant]}</div>
    <p class="tiny neighbour-identity">${C.neighbours[n.identity].hint}</p><div class="tribe-relation relation-${neighbourDisposition(n)}">${relationSymbol(n)} ${C.dispositions[neighbourDisposition(n)]} · ${C.relation} ${Math.round(n.relation)}</div>
    <p class="tiny neighbour-benefit"><b>${n.resolved === 'allied' ? 'Uvítací dar nových spojenectví' : 'Spojenectví odemkne'}:</b> ${neighbourAllianceBenefit(n)}</p>
    <div class="tiny">${n.resolved ? status : n.tribute >= neighbourGift(n) ? 'Dar je zaplacený' : `Dar ke spřátelení: ${C.costFood(neighbourGift(n))}`}</div>
    <div class="meter"><i style="width:${n.resolved ? 100 : Math.max(0, n.relation)}%"></i></div>
    ${!n.resolved ? `<div class="row">${button(`tribe-socialize:${n.id}`, C.socialize, !!socialReason, false, socialReason || 'Vyrazí k sousedovi')}${button(`tribe-attack:${n.id}`, C.attack, !members.length, false, !members.length ? 'Vyber člena tlupy' : 'Vydá rozkaz k boji')}</div>${empty ? '<p class="tiny">Osada bez obyvatel. Hudba ani sněm nejsou možné; lze ji obsadit útokem.</p>' : musicPlanMarkup(s, n, selected)}` : ''}
    ${n.society ? `<details id="tribe-economy-${n.id}" data-preserve-open class="tribe-economy"><summary>Život osady a zásoby</summary><div class="tiny neighbour-economy">${n.society.members.filter(u => u.health > 0).length} / ${SOCIETY.capacity} členů · ${Math.floor(n.society.food)} / ${SOCIETY.stock} jídla<br>Sbírá ${n.society.members.filter(u => u.task === 'forage').length} · brání ${n.society.members.filter(u => u.task === 'defend').length} · nese ${Math.round(n.society.members.reduce((v, u) => v + u.cargo, 0) * 4)} jídla${n.society.truce > 0 ? ` · Příměří ${Math.ceil(n.society.truce)} s` : ''}</div></details>${n.society.expedition ? `<div class="neighbour-warning" role="status">${n.society.expedition.phase === 'warning' ? `Chystá výpravu za ${Math.max(0, Math.ceil(SOCIETY.warning - n.society.expedition.time))} s` : n.society.expedition.phase === 'outbound' ? 'Výprava míří k tvým zásobám' : 'Výprava ustupuje domů'} · členů: ${n.society.expedition.members.length}</div><div class="row">${button(`tribe-expedition-focus:${n.id}`, 'Ukázat výpravu')}${!n.resolved ? button(`tribe-intercept:${n.id}`, 'Zastavit bojem', !members.length, false, !members.length ? 'Vyber člena tlupy' : '') + button(`tribe-parley:${n.id}`, 'Nabídnout smír', !!socialReason, false, socialReason) : ''}</div>` : ''}` : ''}
  </div></details>`;
}

export function tribeHudMarkup(s: GameState, selected: readonly number[], building: TribeBuildChoice | null, animalsOpen = false, chiefOpen = false): string {
  const t = activeTribe(s); if (!t) return '';
  const members = t.members.filter(u => selected.includes(u.id) && u.health > 0), first = members[0];
  const threats = t.neighbours.filter(n => n.society?.expedition && n.society.expedition.phase !== 'return');
  const home = tribeHome(t), resolved = t.neighbours.filter(n => n.resolved).length;
  const friendly = t.neighbours.filter(n => neighbourDisposition(n) === 'friendly').length;
  const hostile = t.neighbours.filter(n => neighbourDisposition(n) === 'hostile').length;
  const recruitBlocked = t.members.length >= tribeCapacity(t) || t.food < TRIBE_COSTS.recruit;
  const recruitReason = t.members.length >= tribeCapacity(t)
    ? t.members.length >= 12 ? 'Kmen má nejvýše 12 členů.' : 'Pro dalšího potomka dokonči novou chýši.'
    : t.food < TRIBE_COSTS.recruit ? `Pro potomka chybí ${Math.ceil(TRIBE_COSTS.recruit - t.food)} jídla.`
    : `${TRIBE_COSTS.recruit} jídla · volné místo`;
  const buildBusy = busyReason(s, t, members, true);
  const buildReason = (cost: number) => buildBusy || (t.huts.length >= 24 ? 'V osadě už není místo' : t.food < cost ? `Chybí ${Math.ceil(cost - t.food)} jídla` : '');
  const abilityReason = !members.length ? 'Vyber člena tlupy' : t.abilityCooldown > 0 ? `Obnova ${Math.ceil(t.abilityCooldown)} s` : t.food < TRIBE_COSTS.ability ? `Chybí ${Math.ceil(TRIBE_COSTS.ability - t.food)} jídla` : '';
  const resourceKinds = first ? memberDiet(s, first).map(k => FOOD_LABEL[k as keyof typeof FOOD_LABEL]).join(' · ') : '';
  const hint = building ? {now:'Kliknutím vyber volné místo pro stavbu',why:'Stavbu umísti do 24 m od tábora. Esc zruší umístění.',unlock:'Stavitelé se pustí do práce až po zadání povelu.'} : guidance(s,t, members);
  const lowestHealth = members.length ? Math.min(...members.map(u => u.health)) : 0;
  const tools = TRIBE_TOOLS.map(tool => {
    const cost = members.filter(u => u.tool !== tool).length * TRIBE_COSTS.equip;
    const reason = !t.unlocked.includes(tool) ? 'Dokonči dílnu tohoto nástroje' : busyReason(s, t, members, false, tool) || (t.food < cost ? `Chybí ${Math.ceil(cost - t.food)} jídla` : '');
    return button(`tribe-equip:${tool}`, `${toolSymbol[tool]} ${C.tools[tool].name}`, !!reason, !!members.length && members.every(u => u.tool === tool), reason || `${C.costFood(cost)} za výběr`) + `<span class="tribe-tool-description">${C.tools[tool].hint}</span>`;
  }).join('');
  return `<div class="tribe-status tribe-compact panel"><div><span class="eyebrow">${C.food}</span><strong>${Math.floor(t.food)}</strong></div><div><span class="eyebrow">Tvůj kmen</span><strong>${C.capacity(t.members.length, tribeCapacity(t))}</strong></div>${button('tribe-home', `${C.home} · H`)}<details id="tribe-camp-menu" class="tribe-camp-menu" data-preserve-open><summary>Tábor ▾</summary><div class="tribe-popover">${button('tribe-culture', 'Kulturní výstroj')}${button('tribe-animals', 'Zvířata', !!t.music?.active, false, t.music?.active ? 'Nejprve dokonči hudbu' : '')}${button('tribe-chief', `♛ Náčelník ${t.chief?.member ?? '—'}${t.chief?.active ? ' · sněm' : ''}`)}</div></details></div>
  <div class="tribe-alert tribe-compact panel" role="status"${threats.length ? '' : ' hidden'}><strong>Výpravy: ${threats.length}</strong>${threats.map(n => `<button data-action="tribe-expedition-alert:${n.id}">${neighbourShort[n.identity]}: ${n.society!.expedition!.phase === 'warning' ? `za ${Math.max(0, Math.ceil(SOCIETY.warning - n.society!.expedition!.time))} s` : 'na cestě'} · Ukázat ↗</button>`).join('')}</div>
  ${hudPanelStart('tribe-neighbours','Sousedé · '+t.neighbours.map((n,i)=>`${i+1}. ${Math.round(n.relation)}${neighbourDisposition(n)==='friendly'?' ♥':neighbourDisposition(n)==='hostile'?' ⚔':' ○'}`).join(' · '),'tribe-neighbours tribe-compact panel',`aria-label="Vztahy se sousedními kmeny"`)}<div class="tribe-neighbours-heading"><span class="eyebrow">${C.neighboursTitle} · ${resolved} / ${t.neighbours.length}</span><details id="tribe-map-details" class="tribe-map-details" data-preserve-open><summary>Mapa a dědictví ▾</summary><div class="tribe-popover"><nav class="neighbour-map" aria-label="Mapa sousedů"><span class="map-north">Sever ↑</span><span class="map-home" style="left:${(home.x + 78) / 156 * 100}%;top:${(home.z + 78) / 156 * 100}%">⌂</span>${t.neighbours.map((n, i) => `<button data-action="tribe-map:${n.id}" style="left:${(n.pos.x + 78) / 156 * 100}%;top:${(n.pos.z + 78) / 156 * 100}%" aria-label="Ukázat ${C.neighbours[n.identity].name}" title="${C.neighbours[n.identity].name}">${i + 1}${n.resolved ? ' ✓' : ''}</button>`).join('')}</nav><p class="tiny">${C.objective(t.neighbours.length)}</p><p class="tiny">Spojenectví platí mezi kmeny. Sousední členové se do tvé tlupy nenabírají.</p><p class="tiny" data-inheritance>${inheritanceEffect(s)}</p><p class="tiny">${tribeInheritanceEffect(s)} <button class="inheritance-link" data-action="journal">Původ v deníku · J</button></p></div></details></div><p class="tiny tribe-relations-summary">♥ Přátelští ${friendly} · ○ Neutrální ${t.neighbours.length - friendly - hostile} · ⚔ Nepřátelští ${hostile}</p><div class="tribe-neighbour-strip">${t.neighbours.map((n, index) => neighbourMarkup(s, n, index, members, selected)).join('')}</div></details>
  ${hudPanelStart('tribe-selection',members.length?`Výběr ${members.length} · zdraví ${Math.round(lowestHealth)}`:'Vybraní členové','tribe-selection tribe-compact panel',`tabindex="-1" aria-label="${C.equip}"`)}<div class="row spread"><span class="eyebrow">Tvoji vybraní členové · ${members.length}</span>${button('tribe-stop', C.stop, !members.length)}</div><div class="tribe-selection-summary"><h3>${first ? members.length > 1 ? `${members.length} členů tlupy` : escape(first.species ? worldSpecies(s.world, first.species).name : s.player.genome.name) : 'Domácí tábor'}</h3>${first ? `<div class="tribe-member-stats"><span>${C.health} <b>${Math.round(lowestHealth)}${members.length > 1 ? ' min.' : ''}</b></span><span>${C.hunger} <b>${Math.round(Math.max(...members.map(u => u.hunger)))}</b></span><span>${C.cargo} <b>${members.reduce((sum, u) => sum + u.cargo, 0)}</b></span></div><div class="meter tribe-selection-health" aria-label="Zdraví výběru ${Math.round(lowestHealth)} ze 100"><i style="width:${lowestHealth}%"></i></div>` : '<p class="tiny">I · volný člen　 Shift + 1–4 · uložit výběr</p>'}</div>
    <div class="tribe-roster" aria-label="Členové tvého kmene">${t.members.map(u => `<button class="tribe-unit${selected.includes(u.id) ? ' selected' : ''}" data-action="tribe-select:${u.id}" title="${escape(u.species ? worldSpecies(s.world, u.species).name : C.lineage)} · ${C.health} ${Math.round(u.health)} · ${C.hunger} ${Math.round(u.hunger)}" aria-pressed="${selected.includes(u.id)}"><span>${t.chief?.member === u.id ? '♛' : u.species ? '∞' : '◌'} ${u.id}</span><small>${u.tool ? toolSymbol[u.tool] : '—'}</small><i style="width:${u.health}%"></i></button>`).join('')}</div>
    ${groupControls(s, selected)}<div class="tribe-selection-actions">${button('tribe-all', C.selectAll)}<details id="tribe-equipment" class="tribe-equipment" data-preserve-open><summary>Výstroj ▴</summary><div class="tribe-popover"><strong>Výstroj · ${members.length} vybraných</strong>${first ? `<p class="tiny">${resourceKinds}</p>${wornCultureMarkup(first)}` : '<p class="tiny">Nejprve vyber člena tlupy.</p>'}<div class="tribe-tools">${tools}${button('tribe-equip:none', C.none, !!busyReason(s, t, members), false, busyReason(s, t, members) || 'Zdarma')}</div></div></details></div></details>
  <nav class="tribe-orders tribe-compact panel" aria-label="Rozkazy kmene">${commandTip('tribe',hint)}<div class="tribe-building-options">${button('tribe-recruit', C.recruit, recruitBlocked, false, recruitReason)}${button('tribe-build:shelter', C.shelter, !!buildReason(TRIBE_COSTS.shelter), building?.kind === 'shelter', buildReason(TRIBE_COSTS.shelter) || C.costFood(TRIBE_COSTS.shelter))}<details id="tribe-workshops" class="tribe-workshops" data-preserve-open><summary>Stavby ▴<small>Dílny a nástroje</small></summary><div class="tribe-popover"><strong>Dílny odemknou výstroj</strong><div class="tribe-workshop-grid">${TRIBE_TOOLS.map(tool => button(`tribe-build:${tool}`, `${toolSymbol[tool]} ${C.tools[tool].name}`, !!buildReason(TRIBE_COSTS.workshop), building?.tool === tool, buildReason(TRIBE_COSTS.workshop) || `${C.workshop} · ${C.costFood(TRIBE_COSTS.workshop)}`)).join('')}</div><p class="tiny">Po dokončení vyber člena a otevři Výstroj. Nástroj stojí 6 jídla za člena.</p></div></details>${button('tribe-ability', C.abilities[t.legacyAbility].name, !!abilityReason, false, abilityReason || `T · ${C.costFood(TRIBE_COSTS.ability)}`)}${button('tribe-retreat', 'Ústup domů', !members.length, false, !members.length ? 'Vyber člena tlupy' : 'Návrat k zásobám')}${t.completed ? button('tribe-next', `${C.next} · G`) : ''}</div><div class="tribe-command-hint">${building ? C.placeBuilding : C.gatherHelp} <button data-action="help">${COPY.controls}</button></div></nav>
  ${chiefOpen ? chiefMarkup(s, selected) : musicHudMarkup(s)}
  ${animalsOpen && !chiefOpen && !t.music?.active ? domesticationMarkup(s, selected) : ''}
  <div id="toast" class="toast" hidden></div>`;
}
