import { currentButton } from './currents';
import { hudPanelStart } from './hud-layout';
import { spaceCorePanel } from './space-core';
import { spaceDiscoveriesPanel } from './space-discoveries';
import { spaceEventsPanel } from './space-events';
import { spaceWarPanel } from './space-war';
import { spaceCombatPanel } from './space-combat';
import { spaceAlliesPanel } from './space-allies';
import { spaceOutfitPanel } from './space-outfit';
import { spaceEmpiresPanel, spaceInheritanceMarkup } from './space-empires';
import { spaceEconomyPanel } from './space-economy';
import { shipCargoCount } from '../game/space-economy';
import { spaceClimate } from './space-climate';
import type { HabitatBand } from '../game/space-biosphere-types';
import type { GameState } from '../game/types';
import type { ShipCreation } from '../game/ship-library';
import { SCALE_NAMES, shipQuote } from '../game/space';
import { launchShipAvailability, spaceScaleAvailability } from '../game/space';
import { CLIMATE_TOOL_NAMES, climaticTier } from '../game/space-climate';
import { livingPlanet } from '../game/space-biosphere';
import { activeSpaceBattle, enemyProfile, vecDistance, SPACE_PULSE } from '../game/space-combat-content';
import { spaceGuide } from '../game/space-guidance';
import { shipCapabilities } from '../game/space-outfit-content';
import { spacePlaceName } from '../game/space-expedition';
import { atPlanetBase } from '../game/planet';
import { planetSystem } from '../game/galaxy';
import { spaceBiology, spaceMap } from './space-expedition';
import { escapeHtml as esc } from './creature-library';
const button = (action: string, label: string, disabled = false) => `<button class="secondary" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
function guidance(s: GameState, band: HabitatBand = 1): string {
  const g = spaceGuide(s, band); if (!g) return '';
  return `<section class="space-guidance ${g.priority}" aria-label="Další krok výpravy"><p><b>Teď</b> ${esc(g.now)}</p><p><b>Proč</b> ${esc(g.why)}</p><p><b>Odemkne</b> ${esc(g.unlock)}</p></section>`;
}
const navigationButton = (action: string, label: string, q: { ready: boolean; reason: string }) => `<div class="space-flight-action" data-ready="${q.ready && !q.reason}"><button class="secondary" data-action="${action}" ${q.ready ? '' : 'disabled'} title="${esc(q.reason || label)}" aria-describedby="${action}-reason">${esc(label)}</button><small id="${action}-reason" class="space-action-reason">${esc(q.reason || 'Připraveno')}</small></div>`;
export function spaceDock(s: GameState, offer: ShipCreation | null): string {
  if (s.stage !== 5 || !s.space) return '';
  const ship = s.space.ship, q = offer ? shipQuote(s, offer) : null;
  return `<details id="space-dock" data-preserve-open class="space-dock panel"><summary>✧ ${ship ? esc(ship.creation.blueprint.name) + ' · vlastní loď' : 'Vlastní loď · cesta ke hvězdám'}</summary><p>${ship ? `Zaplacená konstrukce · ${ship.purchase.paid} ◈. Loď čeká v domácí dílně.` : 'V domácí dílně sestav loď a vzlétni. Obnova planety může pokračovat po návratu.'}</p>${guidance(s)}<div class="row">${!atPlanetBase(s)?button('ship-return','Ukázat cestu k dílně'):''}${button('ship-open', 'Knihovna / editor lodí')}${ship ? navigationButton('space-launch', 'Nastoupit a vzlétnout', launchShipAvailability(s)) : ''}</div>${offer && q ? `<div class="ship-offer"><b>${esc(offer.blueprint.name)} · revize ${offer.revision}</b><p>Stavba ${q.price} ◈ z domácího jantaru. ${esc(q.reason)}</p>${button('ship-confirm', 'Zaplatit a postavit', !q.ok)}${button('ship-cancel', 'Zrušit výběr')}</div>` : ''}${spaceCombatPanel(s)}${spaceWarPanel(s)}${spaceEventsPanel(s)}${spaceDiscoveriesPanel(s)}${spaceCorePanel(s)}${spaceEconomyPanel(s)}${spaceEmpiresPanel(s)}${spaceOutfitPanel(s)}${spaceAlliesPanel(s)}<p role="status">${esc(s.space.notice)}</p></details>`;
}
/** One contextual strip, only while the pilot has something to act on. */
function flightCue(s: GameState) {
  const p = s.space!, ship = p.ship!, l = p.location!;
  if (ship.health <= 0) return '';
  const row = (title: string, value: string, progress: number, warning = false) =>
    `<div class="space-cue${warning ? ' warn' : ''}"><strong>${esc(title)}</strong><span>${esc(value)}</span><progress aria-label="${esc(title)}" max="1" value="${Math.max(0,Math.min(1,progress))}"></progress></div>`;
  if (p.leg) {
    const dest = planetSystem(p.homePlanetId,p.leg.to.planetId)!;
    return row(SCALE_NAMES[p.leg.to.scale],`${dest.name} · ${Math.ceil(p.leg.duration-p.leg.elapsed)} s`,p.leg.elapsed/p.leg.duration);
  }
  const battle = activeSpaceBattle(p);
  if (battle) {
    const distance = vecDistance(l.pos,battle.enemy.pos), enemy = enemyProfile(battle.kind);
    const cue = distance > SPACE_PULSE.range ? 'Přibliž se' : distance <= enemy.range ? 'Jsi v dostřelu' : 'Mimo dosah protivníka';
    return row(cue,`${distance.toFixed(1)} kroků · cíl ${battle.enemy.health}/${enemy.health}`,battle.enemy.health/enemy.health,distance <= enemy.range);
  }
  const world = livingPlanet(s), tool = p.expedition?.version === 2 ? p.expedition.biosphere.tool : 'off';
  if (world && tool !== 'off') {
    const changing = tool === 'warm' || tool === 'cool' ? world.temperature : world.atmosphere;
    return row(`T${climaticTier(world)} · ${CLIMATE_TOOL_NAMES[tool]}`,
      `Teplota ${world.temperature.toFixed(2)} · tlak ${world.atmosphere.toFixed(2)}`,1-Math.abs(changing),
      changing * (tool === 'warm' || tool === 'thicken' ? 1 : -1) > 0);
  }
  const distance = Math.hypot(l.pos.x,l.pos.z);
  const reach = l.scale === 'surface' ? (l.planetId === p.homePlanetId ? 10 : 12) : 16;
  if (distance > reach || l.scale === 'surface' && l.pos.y > 8)
    return row('Drž B · návrat',`Maják ${distance.toFixed(1)} · výška ${l.pos.y.toFixed(1)}`,
      Math.min(reach/Math.max(1,distance), l.scale === 'surface' ? 8/l.pos.y : 1));
  return '';
}
export function spaceStatus(s: GameState, selected: string | null = null, band: HabitatBand = 1): string {
  const p = s.space!, l = p.location!, ship = p.ship!, stats = shipCapabilities(p)!, home = l.planetId === p.homePlanetId;
  const scale = l.scale === 'surface' ? 'Nad povrchem' : l.scale === 'orbit' ? 'Orbita' : 'Soustava';
  const approach = ship.health <= 0 ? 'Let, motory i solár čekají na nouzovou opravu.' : l.scale === 'surface' ? home ? 'Q stoupá · C klesá. Ve výšce 20 můžeš na orbitu. K přistání se vrať k majáku a klesni pod 8.' : 'Q stoupá · C klesá. Život a náklad otevři vlevo. Pro další odlet vystoupej do 20 a stiskni R.' : 'Pro sestup se přibliž k planetárnímu majáku na 16 kroků. V soustavě můžeš z hvězdné mapy vybrat další cíl.';
  const urgent = ship.health <= 0 || !!activeSpaceBattle(p);
  return `<header class="space-heading panel"><div><div class="eyebrow">LUMAVORA · ${scale}</div><h2>${esc(ship.creation.blueprint.name)}</h2></div><div class="row">${urgent || p.leg ? '' : currentButton}${button('lens', 'Foto · O')}${button('journal', 'Deník · J')}${button('save', 'Uložit')}${button('pause', 'Pauza · Esc')}</div></header>
  ${hudPanelStart('space-instruments',`Loď · ${ship.health.toFixed(0)}/${stats.health} ♥ · ${ship.energy.toFixed(0)} ⚡`,'space-instruments space-compact panel',`aria-label="Loď a další krok"`)}<section class="space-vitals"><div class="space-gauge"><span>ODOLNOST <b>${ship.health.toFixed(0)} / ${stats.health}</b></span><meter min="0" max="${stats.health}" value="${Math.max(0, ship.health)}" aria-label="Odolnost lodi"></meter></div><div class="space-gauge energy"><span>ENERGIE <b>${ship.energy.toFixed(1)} / ${stats.energy}</b></span><meter min="0" max="${stats.energy}" value="${Math.max(0, ship.energy)}" aria-label="Energie lodi"></meter></div><div class="space-telemetry"><span>Výška <b>${l.pos.y.toFixed(1)}</b></span><span>Maják <b>${Math.hypot(l.pos.x, l.pos.z).toFixed(1)}</b></span><span>Náklad <b>${shipCargoCount(s)} / ${stats.cargo}</b></span></div><p class="tiny">${ship.health <= 0 ? 'Motory i solár jsou vypnuté. Spusť nouzovou opravu vpravo.' : `Zastavení dobíjí +${stats.solar.toFixed(1)} energie/s. Shift přidá tah za energii.`}</p></section>${guidance(s, band)}<div class="space-tool-list">${spaceBiology(s, selected, band)}</div></details>
  ${hudPanelStart('space-navigation',spacePlaceName(s)+' · '+scale,'space-navigation space-compact panel',`aria-label="Navigace a systémy"`)}<section class="space-flight"><span class="eyebrow">${scale} · ${home ? 'Domov' : 'Cizí svět'}</span><h3>${esc(spacePlaceName(s))}</h3><div class="space-scale-actions">${l.scale !== 'system' ? navigationButton('space-up', l.scale === 'surface' ? 'Na orbitu · 4 energie · R' : 'Do soustavy · 4 energie · R', spaceScaleAvailability(s, 'up')) : ''}${home || l.scale !== 'surface' ? navigationButton('space-down', l.scale === 'surface' ? 'Přistát v dílně · V' : l.scale === 'orbit' ? 'Nad povrch · V' : 'K planetě · V', spaceScaleAvailability(s, 'down')) : ''}</div>${p.leg ? `<p class="space-flight-progress" role="status">${Math.round(p.leg.elapsed / p.leg.duration * 100)} % · ${esc(planetSystem(p.homePlanetId,p.leg.to.planetId)?.name ?? '')}</p>` : ''}<details id="space-flight-help" data-preserve-open><summary>Jak létat a přistát</summary><p>${approach}${ship.health > 0 ? " Drž B pro návrat k majáku. Nad povrchem tě navede do výšky 4. Ruční řízení má přednost." : ""}</p></details>${urgent ? `<div class="space-urgent">${spaceCombatPanel(s)}</div>` : ''}</section><div class="space-system-list" aria-label="Volitelné systémy výpravy">${spaceEconomyPanel(s)}${spaceClimate(s)}${spaceWarPanel(s)}${spaceEventsPanel(s)}${spaceEmpiresPanel(s)}${spaceCorePanel(s)}${spaceDiscoveriesPanel(s)}${spaceOutfitPanel(s)}${spaceAlliesPanel(s)}${urgent ? '' : spaceCombatPanel(s)}</div></details>
  ${spaceMap(s)}<footer class="space-controls panel">${ship.health <= 0 ? '<span>Vrak · oprava vpravo</span><span>Myš · kamera</span><span>Esc · pauza</span>' : '<span>WASD / šipky · let</span><span>Q / C · výška</span><span>Drž B · k majáku</span>'+(l.scale==='surface'&&!home&&p.expedition?'<span>Klik · vybrat život</span>':'<span>Myš · kamera</span>')+'<span>R / V · měřítko</span>'}</footer><p class="space-notice" role="status">${esc(p.notice)}</p>${flightCue(s)}`;
}
export const spaceHud = (s: GameState, selected: string | null = null, band: HabitatBand = 1) => `<main id="space-hud">${spaceStatus(s, selected, band)}</main>`;

export const SPACE_HELP = 'Průzkum a spolupráci najdeš vpravo i doma. Povrchové relikty v soustavách5 a20 prozkoumej přímo u jejich modelu. Ulita otevře placenou obousměrnou červí díru5↔22. Paměť předáš mladší společnosti, jejíž adresu ukazuje mapa. Vyber placený patronát nebo šest nových místních rolí se stabilním prvním pásem; spolupráce otevře placený servis i bez vlastní kolonie. ' + 'Válka a příměří jsou vpravo i doma v dílně. Válku známé říši vyhlásíš doma či na orbitě; přeruší obchod i její zaplacený doprovod. Vítězná invaze na nepřátelské orbitě získá území. Protiútok oznámí konkrétní kolonii a180s na zahájení obrany na její orbitě. Výhra ji ubrání, ústup/prohra nebo zmeškaný termín ji předají nepříteli. Zásoby a stavby čekají na zpětné dobytí. Po60s sjednej příměří bez platby; vlastnictví zůstane, původní doprovod se vrátí se stejnou baterií. ' + 'Obranu lodi najdeš vpravo. Pirátský signál na cizí orbitě zahájí vědomý souboj: mezerník vystřelí pulz za3 energie, zásah12 do24 kroků. Pirát pálí za8 do18; pohybem můžeš držet odstup. R nebo V umožní skutečný ústup mezi měřítky. Při0 odolnosti spusť12s nouzovou opravu na místě: vrátí25 zdraví a zachová náklad i kampaň. Další40 zdraví u vlastní kolonie stojí5. ' + 'Odznaky a výbavu otevři vpravo nebo v domácí dílně. Odevzdaný obchod, průzkum a živý katalog odemykají nákladní věnec, skokovou cívku a solární listy. Montáž zaplatíš z lodní pokladny doma nebo u vlastní kolonie; původní stavba a cena lodi zůstávají zachované. Říše a zakázky otevři vpravo. Tři vysílající soustavy ukazuje mapa. Osobně navážeš kontakt u jejich povrchového majáku pod výškou 8. Přijmi konkrétní zakázku; započítají se nové činnosti, nikoli staré součty. Odevzdej výsledek a potvrď dohodu pro lepší budoucí prodejní cenu. Kořenový sněm nabízí i průzkum bez živého katalogu. Dědictví v deníku ukáže doložené volby a vztahovou výhodu. Kolonie a obchod otevři vpravo. V domácí dílně převeď 20 jantaru do lodní pokladny; kolonie stojí 40 a vyžaduje první stabilní pás. U cizího majáku pod výškou 8 nalož skutečnou produkci. Zboží sdílí náklad s organismy a prodáš je na jiném obydleném světě nebo doma; ceny ukazuje hvězdná mapa. Výnos může zaplatit rozšíření, opravu, energii nebo další kolonii. Pokles stability pozastaví výrobu a uchová zásoby. Každý živý pás potřebuje tři velikosti rostlin, oba býložravce a predátora. Sleduj zdraví a výživu; potrava je skutečná. Po 10 sekundách zdravého potravního řetězce se pás ustálí. Zdraví rodiče tvoří odnože, proto při odběru ponech živé zdrojové populace. Stabilní ekosystém udrží klima i s nástroji OFF. Klima na cizím povrchu otevři vpravo: zahřívání/ochlazování a zahušťování/ředění spotřebují 2 energie/s. Přiblížení ke středu klimatického grafu odemkne T1–T3; život vysazuj do zvoleného pásu v nákladu. Každý pás potřebuje tři velikosti rostlin, dva býložravce a predátora. Hvězdná mapa ukazuje více soustav i aktuální dosah lodě. Skok stojí energii a začíná u majáku v měřítku soustavy. Nad cizím povrchem otevři Život a náklad: skenuj konkrétní organismy, přenes je do omezeného nákladu a vysaď na jiné planetě. Sken stojí 1, přenos 2 energie; pro přenos klesni do 6 kroků. Neaktivní planety i náklad čekají ve stázi. WASD / šipky řídí vlastní loď podle kamery; Q stoupá, C klesá, Shift přidá tah. Pravé tažení myší otáčí kameru, kolečko přibližuje. R stoupá na orbitu a do soustavy za 4 energie; nad povrchem nejprve vystoupej do výšky 20. V se vrací k planetě a povrchu, když jsi do 16 kroků od majáku. V domácí dílně přistaneš do 10 kroků a pod výškou 8. Zastavené motory umožní solárním ploutvím dobíjení. Esc hru pozastaví; uložení i načtení zachová rozpracovaný let.';
export function spaceJournal(s: GameState): string {
  const p = s.space!, names = { dock: 'Domácí dílna', ...SCALE_NAMES };
  return `${p.empires ? spaceInheritanceMarkup(s) : ''}<h3>Lodní deník</h3><p>${esc(p.ship!.creation.blueprint.name)} · zaplacená revize ${p.ship!.creation.revision} · stavba ${p.ship!.purchase.paid} ◈ z domácího jantaru.</p><p>Domov: Lumavora · nyní ${p.location ? esc(spacePlaceName(s)) : 'v dílně'}. Dosud ${p.nextSerial - 1} přechodů.</p><ol>${p.log.slice(-12).map(r => `<li>${r.fromPlanetId ? esc(planetSystem(p.homePlanetId,r.fromPlanetId)?.name ?? r.fromPlanetId) : names[r.from]} → ${r.fromPlanetId ? esc(planetSystem(p.homePlanetId,r.planetId)?.name ?? r.planetId) : names[r.to]} · ${esc(planetSystem(p.homePlanetId,r.planetId)?.name ?? 'Lumavora')} · ${r.at.toFixed(1)} s letu${r.passage ? ' · červí díra' : ''}</li>`).join('')}</ol>`;
}
