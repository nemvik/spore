import { commandTip } from './command-guide';
import { tempoBlock } from '../game/command-tempo';
import { groupControls } from './command-groups';
import { hudPanelStart } from './hud-layout';
import { civilizationReadiness } from '../game/civilization';
import { civilizationProgressMarkup } from './civilization';
import { unresolvedRaid } from '../game/defense';
import type { GameState } from '../game/types';
import type { ActiveMachineState, MachineRegion, MachineUnit } from '../game/era-types';
import { activeMachines, shipmentCost, machineDesign, domesticIncomeMultiplier, effectiveMachineIncome, machineRegionPower, machineEconomyStranded, quoteMachineOrder, quoteMachineRepair, quoteMachineRetirement } from '../game/machines';
import { vehicleStats } from '../game/blueprint';
import { tribeInheritance } from '../game/lineage-history';
import { tribeInheritanceEffect } from './lineage-history';
import { MACHINE_COPY as C } from '../game/machine-copy.cs';
const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const button = (action: string, label: string, disabled = false, reason = '') => `<button class="secondary" data-action="${action}"${disabled ? ' disabled' : ''}${reason ? ` title="${esc(reason)}"` : ''}><span>${label}</span>${reason ? `<small>${esc(reason)}</small>` : ''}</button>`;
const regionOrder = (m: ActiveMachineState) => m.archetype === 'restoration' ? 'build' : m.archetype === 'predator' ? 'attack' : 'socialize';
const routeModule = (m: ActiveMachineState) => m.archetype === 'restoration' ? 'vrt nebo secí modul' : m.archetype === 'predator' ? 'dělo' : 'vysílač';
const progress = (m: ActiveMachineState, r: MachineRegion) => r.owner === 'player' ? 100 : m.archetype === 'restoration' ? (r.soil / 100 + r.settlers) / 3 * 100 : m.archetype === 'migration' ? (r.relation / 100 + r.deliveries) / 4 * 100 : Math.max(0, 1 - r.health / (r.identity === 'terraces' ? 320 : 240)) * 100;
const regionStatus = (m: ActiveMachineState, r: MachineRegion) => r.owner === 'player' ? '✓ Připojený' : m.archetype === 'restoration' ? `Půda ${Math.round(r.soil)} % · osady ${r.settlers}/2` : m.archetype === 'predator' ? `Obrana ${Math.ceil(r.health)}` : `Vztah ${Math.round(r.relation)} % · návštěvy ${r.deliveries}/3`;

function machineGuide(s: GameState, m: ActiveMachineState, units: readonly MachineUnit[]) {
  const result = (now: string, why: string, unlock: string, action?:string) => ({ now, why, unlock, action });
  if (machineEconomyStranded(s)) return result('Obnov výchozí dílnu', 'Bez příjmu a pozemního stroje nelze získat další jantar.', 'Nový pokus od uloženého začátku etapy.', 'machine-recover');
  if (m.completed) {
    const civic = s.civilization ? civilizationReadiness(s) : null;
    if (civic && !civic.ready) return result('Otevři planetu a města · N', civic.reasons[0] ?? 'Dokonči sjednocení měst.', 'Civilizační dědictví a obnova celé planety.', 'atlas');
    if (unresolvedRaid(s)) return result('Vyřeš protiútok v přehledu planety · N', 'Rozpracovaná obrana musí skončit před další etapou.', 'Přechod k obnově planety.', 'atlas');
    return result('Pokračuj k obnově planety · G', 'Regiony i potřebné prameny jsou připojené.', 'Řízení klimatu a obnova ekosystémů.', 'machine-next');
  }
  if (!m.fleet.length) return result('Navrhni pozemní stroj · Tab', `Nosič s modulem ${routeModule(m)} se zaplatí až při výrobě.`, 'Zábor prvního jantarového pramene.', 'machine-editor:tank');
  if (!units.length) return result('Vyber stroj nebo celou flotilu', 'Rozkaz dostanou jen vybrané stroje.', 'Práce v regionu a zábor pramenů.', 'machine-all');
  const captured = m.springs.filter(p => p.owner === 'player').length;
  const tank=m.fleet.find(u=>u.health>0 && machineDesign(m,u).carrier==='tank');
  const spring=m.springs.find(p=>p.owner!=='player' && quoteMachineOrder(s,units.map(u=>u.id),'gather',{kind:'spring',id:p.id}).ok);
  const reachSpring=spring?'machine-capture:'+spring.id:tank?'machine-select:'+tank.id:'machine-editor:tank';
  const cost=shipmentCost(m);
  for(const u of units){
    const target=u.orders[0]?.target;
    if(target?.kind==='spring'){
      const source=m.springs.find(v=>v.id===target.id&&v.owner==='neutral');
      if(!source)continue;
      const progress=source.progress>0?'Zábor pramene · '+Math.floor(100*source.progress)+' %':'Stroj míří k prameni';
      return result(progress+(tempoBlock(s)?'':' · drž U pro 4× čas'),'Na místě začne zábor. Nový povel ho může přerušit.','Stálý příjem jantaru.');
    }
    if(target?.kind==='region'){
      const r=m.regions.find(v=>v.id===target.id&&v.owner==='neutral');
      if(!r)continue;
      const name=C.regionNames[r.identity],status=regionStatus(m,r);
      if(!u.cargo&&cost>m.resource&&!captured)break;
      const state=cost===0?status:u.cargo?status+(tempoBlock(s)?'':' · U pro 4× čas'):
        cost>m.resource?'Na zásoby chybí '+Math.ceil(cost-m.resource)+' jantaru':'Pro zásoby · '+cost+' jantaru';
      const why=cost===0?C.strategy[m.archetype]:(u.cargo?'Náklad už je zaplacený. ':'Stroj naloží zásoby v dílně. ')+
        'Každý nový náklad automaticky odečte '+cost+' jantaru.';
      return result(name+' · '+state,why,m.airUnlocked?'Další krok ke sjednocení regionů.':'První region odemkne letoun.');
    }
  }
  if (captured === 0) return result(units.every(u => machineDesign(m, u).carrier === 'tank') ? 'Otevři Prameny a zaber první zdroj' : tank ? 'Vyber pozemní stroj pro první pramen' : 'Navrhni pozemní stroj pro první pramen', 'Pozemní stroj začne těžit až po příjezdu a záboru.', 'Průběžný jantar pro nové stroje a zásoby.', reachSpring);
  const reachable = m.regions.find(r => r.owner === 'neutral' && quoteMachineOrder(s, units.map(u => u.id), regionOrder(m), { kind: 'region', id: r.id }).ok);
  if (reachable) return result('Připoj '+(reachable.identity==='highlands'?'Vysokou kotlinu':C.regionNames[reachable.identity])+(cost?` · ${cost} jantaru za každý náklad`:''), C.strategy[m.archetype], m.airUnlocked ? 'Další krok ke sjednocení tří regionů.' : 'První region odemkne létající nosič.', 'machine-region:'+reachable.id);
  if (m.regions.some(r => r.owner === 'neutral' && r.airOnly) && !m.fleet.some(u => machineDesign(m, u).carrier === 'air')) return result(m.airUnlocked ? 'Navrhni letoun v dílně' : 'Nejprve připoj nížinný region', 'Vysoká kotlina je obklopená srázem.', 'Letoun přeletí překážky a dokončí kotlinu.',m.airUnlocked?'machine-editor:air':undefined);
  if (m.regions.some(r => r.owner === 'neutral')) return result('Vyber vhodný nosič a modul', `Pro svou cestu potřebuješ ${routeModule(m)}; do kotliny jen letouny.`, 'Dostupný rozkaz ukáže otevřený region.');
  if (captured < 2) return result('Zaber druhý pramen pozemním strojem', `Připojené prameny: ${captured}/2. Letouny je zabrat neumí.`, 'Dokončení domácích regionů.', reachSpring);
  return result('Sleduj dokončení práce', 'Rozkaz pokračuje až do skutečného připojení.', 'Obnova celé planety.');
}

function orderLabel(m: ActiveMachineState, u: MachineUnit): string {
  const order = u.orders[0];
  if (!order) return 'Bez rozkazu';
  if (order.target.kind === 'spring') { const target = order.target; return `Zábor pramene ${m.springs.findIndex(p => p.id === target.id) + 1}`; }
  if (order.target.kind === 'region') {
    const target = order.target, r = m.regions.find(r => r.id === target.id);
    if (u.intent === 'return') return 'Vrací se pro zásoby do dílny';
    if (u.intent === 'rest' && !u.cargo && m.archetype !== 'predator') return `Čeká na zásoby · ${shipmentCost(m)} jantaru za náklad`;
    return r ? `Pracuje: ${C.regionNames[r.identity]}` : 'Dokončuje rozkaz';
  }
  return 'Přesun k označenému místu';
}

function regionMarkup(s: GameState, m: ActiveMachineState, r: MachineRegion, selected: readonly number[]) {
  const quote = quoteMachineOrder(s, selected, regionOrder(m), { kind: 'region', id: r.id });
  const logistics = m.archetype === 'predator' ? 'Dělo prorazí obranu. Napadený region útok opětuje; poškozené stroje opravíš u dílny.' : m.archetype === 'restoration' ? 'Obnov půdu na 100 % a doprav dvě zásilky. Každý náklad stojí 12 jantaru a stroj jej vyzvedává v dílně.' : 'Vysílač zvyšuje vztah na 100 %. Tři skutečné návštěvy spotřebují po 8 jantaru na zásoby z dílny.';
  return `<details id="machine-region-${r.id}" class="machine-region" name="machine-region" data-preserve-open><summary><strong>${C.regionNames[r.identity]}</strong><span>${regionStatus(m, r)}</span><span class="machine-region-terrain">${r.airOnly ? '✣ Pouze letoun' : '▰ Pozemní i létající nosič'}</span><div class="meter"><i style="width:${progress(m, r)}%"></i></div></summary><div class="machine-popover machine-region-content"><button class="tribe-focus" data-action="machine-focus:region:${r.id}">${C.regionNames[r.identity]} <span>Ukázat ↗</span></button><p class="tiny">${logistics}</p><p class="tiny">${r.airOnly ? C.airRequired : 'První připojený region odemkne nosné rotory.'}</p>${r.owner === 'neutral' ? button(`machine-region:${r.id}`, C.work, !quote.ok, quote.message ?? 'Vyrazí k regionu; práce pokračuje po příjezdu.') : '<p class="machine-resolved">✓ Tento region už patří tvé linii.</p>'}</div></details>`;
}

export function machineHudMarkup(s: GameState, selected: readonly number[]): string {
  const m = activeMachines(s); if (!m) return '';
  const units = m.fleet.filter(u => selected.includes(u.id) && u.health > 0), first = units[0], g = first ? machineDesign(m, first) : null, stats = g ? vehicleStats(g) : null;
  const inheritance = tribeInheritance(s), civic = s.civilization ? civilizationReadiness(s) : null, guide = machineGuide(s, m, units);
  const repair = quoteMachineRepair(s, selected), retire = units.length === 1 ? quoteMachineRetirement(s, first.id) : { ok: false, message: 'Vyber právě jeden stroj.', refund: 0 };
  const minimumHealth = units.length ? Math.min(...units.map(u => u.health / vehicleStats(machineDesign(m, u)).durability * 100)) : 0;
  const captured = m.springs.filter(p => p.owner === 'player').length, joined = m.regions.filter(r => r.owner === 'player').length;
  return `<div class="tribe-status machine-status machine-compact panel"><div><span class="eyebrow">${C.resource}</span><strong>${Math.floor(m.resource)}</strong></div><div><span class="eyebrow">${C.income}${domesticIncomeMultiplier(s) > 1 ? ' ×2' : ''}</span><strong>+${effectiveMachineIncome(s).toFixed(2)}/s</strong></div>${button('machine-home', `${C.home} · H`)}<details id="machine-springs" class="machine-springs-menu" data-preserve-open><summary>◈ Prameny ${captured}/${m.springs.length} ▾</summary><div class="machine-popover"><strong>Jantarové prameny · cíl nejméně 2</strong><p class="tiny">Pramen zabere pouze pozemní nosič. Jeden stroj jej po příjezdu zabere za 16 sekund; více strojů zábor urychlí.</p>${m.springs.map((p, i) => {
    const quote = quoteMachineOrder(s, selected, 'gather', { kind: 'spring', id: p.id });
    return `<section class="machine-spring"><button class="tribe-focus" data-action="machine-focus:spring:${p.id}">◈ Pramen ${i + 1} · +${(p.rate * inheritance.income * domesticIncomeMultiplier(s)).toFixed(2)}/s <span>↗</span></button><div class="meter"><i style="width:${p.owner === 'player' ? 100 : p.progress * 100}%"></i></div>${button(`machine-capture:${p.id}`, p.owner === 'player' ? C.captured : C.capture, p.owner === 'player' || !quote.ok, p.owner === 'player' ? 'Průběžný příjem už běží.' : quote.message ?? 'Pozemní stroj vyrazí ke zdroji.')}</section>`;
  }).join('')}</div></details></div>
  ${hudPanelStart('machine-regions',`Domácí regiony · ${joined}/${m.regions.length}`,'tribe-neighbours machine-regions machine-compact panel',`aria-label="Přehled domácích regionů"`)}<div class="machine-regions-heading"><span class="eyebrow">Domácí regiony · ${joined}/${m.regions.length}</span><span class="tiny">Prameny ${captured}/2</span></div><div class="machine-region-strip">${m.regions.map(r => regionMarkup(s, m, r, selected)).join('')}</div><details id="machine-campaign" class="machine-campaign" data-preserve-open><summary>${m.completed && civic ? 'Města a civilizační postup' : 'Cesta a zděděná strategie'} ▾</summary><div class="machine-popover"><p class="tiny">${C.objective}</p><p class="tiny">${C.strategy[m.archetype]}</p><p class="tiny" data-inheritance>${tribeInheritanceEffect(s)} <button class="inheritance-link" data-action="journal">Původ v deníku · J</button></p>${m.completed && civic ? civilizationProgressMarkup(s) : ''}</div></details></details>
  ${hudPanelStart('machine-selection',units.length?`Výběr ${units.length} · odolnost ${Math.ceil(minimumHealth)} %`:'Vybrané stroje','tribe-selection machine-selection machine-compact panel',`tabindex="-1" aria-label="${C.fleet}"`)}<div class="row spread"><span class="eyebrow">${C.fleet} · ${m.fleet.length}/8 · výběr ${units.length}</span>${button('machine-stop', C.stop, !units.length)}</div><div class="machine-selection-summary"><h3>${g ? units.length === 1 ? esc(g.name) : `${units.length} vybraných strojů` : 'Domácí dílna'}</h3>${first && stats ? `<div class="machine-vitals"><span>${units.length === 1 ? `${C.durability} <b>${Math.ceil(first.health)}/${stats.durability}</b>` : `Nejnižší odolnost <b>${Math.ceil(minimumHealth)} %</b>`}</span><span>Náklad <b>${units.reduce((n, u) => n + u.cargo, 0)}</b></span></div><div class="meter"><i style="width:${minimumHealth}%"></i></div><p class="machine-current-order">${units.length === 1 ? orderLabel(m, first) : `${units.filter(u => u.orders.length).length} plní rozkaz · ${units.filter(u => !u.orders.length).length} čeká`}</p>` : '<p class="tiny">I · volný stroj　 Shift + 1–4 · uložit výběr</p>'}</div>
  <div class="tribe-roster machine-roster" aria-label="Stroje tvé flotily">${m.fleet.map(u => `<button class="tribe-unit${selected.includes(u.id) ? ' selected' : ''}" data-action="machine-select:${u.id}" title="${esc(machineDesign(m, u).name)} · ${Math.ceil(u.health)} / ${vehicleStats(machineDesign(m, u)).durability} odolnosti" aria-pressed="${selected.includes(u.id)}">${machineDesign(m, u).carrier === 'tank' ? '▰' : '✣'} ${u.id}<i style="width:${u.health / vehicleStats(machineDesign(m, u)).durability * 100}%"></i></button>`).join('')}</div>${groupControls(s, selected)}<div class="machine-selection-actions">${button('machine-all', C.select)}<details id="machine-equipment" data-preserve-open><summary>Výkon a výbava ▴</summary><div class="machine-popover">${first && stats ? `<strong>${esc(g!.name)}</strong><p class="tiny">${g!.carrier === 'tank' ? C.tank : C.air} · ${C.speed} ${stats.speed.toFixed(1)} m/s<br>Modul: ${stats.module ? C.parts[stats.module].name : 'žádný'}<br>${C.basePower}: ${stats.power.toFixed(2)}<br>${C.regionalPower}: ${machineRegionPower(s, stats.power).toFixed(2)}<br>${C.delivery}: ${first.cargo}</p><p class="tiny">${C.strategy[m.archetype]}</p>` : '<p class="tiny">Nejprve vyber stroj.</p>'}</div></details></div></details>
  <nav class="tribe-orders machine-orders machine-compact panel" aria-label="Rozkazy flotily">${commandTip('machine',guide)}${machineEconomyStranded(s) ? `<div class="machine-recovery">${button('machine-recover', C.recover)}</div>` : ''}<div class="tribe-building-options">${button('machine-editor:tank', 'Pozemní stroj', m.fleet.length >= 8, m.fleet.length >= 8 ? 'Flotila je plná · vyřaď stroj u dílny' : 'Návrh · Tab')}${button('machine-editor:air', 'Létající stroj', !m.airUnlocked || m.fleet.length >= 8, !m.airUnlocked ? 'Odemkne první připojený region' : m.fleet.length >= 8 ? 'Flotila je plná' : 'Návrh letounu')}${button('machine-repair', 'Opravit výběr', !repair.ok || repair.damaged === 0, repair.message ?? '')}${button('machine-retire', 'Vyřadit stroj', !retire.ok, retire.message ?? `Vrátí ${retire.refund} jantaru včetně zásob`)}${m.completed ? button('machine-next', C.next + ' · G', civic ? !civic.ready : unresolvedRaid(s), civic && !civic.ready ? 'Nejprve dokonči sjednocení měst' : unresolvedRaid(s) ? 'Nejprve vyřeš protiútok nebo okupaci' : 'Domácí cíle splněné') : ''}</div><div class="tribe-command-hint"><span>Levý klik vybírá · pravý klik zadá rozkaz · Shift přidává</span><button data-action="help">Ovládání</button></div></nav><div id="toast" class="toast" hidden></div>`;
}
