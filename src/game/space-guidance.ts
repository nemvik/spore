import type { GameState } from './types';
import { planetSystem } from './galaxy';
import { activeSpaceBattle, RESCUE_SECONDS } from './space-combat-content';
import { currentShipRescue } from './space-combat';
import { coreProgress, coreRoot, CORE_CENTER, CORE_FRONTIER } from './space-core-content';
import { eventColonyOpen } from './space-events-content';
import { empireAt, missionProgress, missionTarget } from './space-empires';
import { EMPIRE_PROFILES } from './space-empires-content';
import { livingExpedition, livingPlanet } from './space-biosphere';
import { bandCondition, stableBandCapacity } from './space-ecology';
import { climaticTier } from './space-climate';
import { colonyStock } from './space-economy';
import { ownerAt } from './space-expansion-content';
import { atPlanetBase } from './planet';
import { launchShipAvailability } from './space';
import type { HabitatBand } from './space-biosphere-types';
import { atWar } from './space-war-content';

export interface SpaceGuide {
  now: string;
  why: string;
  unlock: string;
  priority: 'normal' | 'urgent';
}
const guide = (now: string, why: string, unlock: string, priority: SpaceGuide['priority'] = 'normal'): SpaceGuide => ({ now, why, unlock, priority });

/** Read-only advice follows earned progress and current needs, including historical saves. */
export function spaceGuide(s: GameState, selectedBand: HabitatBand = 1): SpaceGuide | null {
  const p = s.space; if (!p || s.stage !== 5) return null;
  const ship = p.ship, l = p.location;
  if (!ship&&!l&&!atPlanetBase(s))return guide('Ukaž cestu k dílně a drž K pro návrat.', 'Loď se staví do 12 kroků od domácí dílny.', 'Vlastní let k cizím světům.');
  if (!ship) return guide('V knihovně lodí sestav a zaplať vlastní loď.', 'Konstrukce určí energii, dosah a velikost nákladu.', 'Vlastní let k cizím světům; domácí obnova může pokračovat po návratu.');
  if (ship.health <= 0) {
    const rescue = currentShipRescue(s), left = rescue ? Math.max(0, RESCUE_SECONDS - ((p.economy?.elapsed ?? 0) - rescue.startedAt)) : RESCUE_SECONDS;
    return guide(rescue ? `Nouzová oprava běží: zbývá ${Math.ceil(left)} s.` : 'V Obraně lodi spusť nouzovou opravu · 12 s.', 'Kabina i náklad přežily; oprava nepotřebuje peníze.', '25 odolnosti a možnost pokračovat nebo vyhledat servis.', 'urgent');
  }
  if (activeSpaceBattle(p)) return guide('Manévruj WASD; ␣ vystřelí pulz. R nebo V umožní ústup.', 'Nepřítel střílí jen v dosahu. Hlídání energie udrží možnost ústupu.', 'Vítězství nebo bezpečný návrat zachová další cestu.', 'urgent');
  const raid = p.wars?.current.raid;
  if (raid) {
    const target = planetSystem(p.homePlanetId, raid.planetId)!;
    return guide(`Braň kolonii ${target.index} · ${target.name}; zbývá ${Math.max(0, Math.ceil(raid.deadline - (p.economy?.elapsed ?? 0)))} s.`, 'Obranu zahájíš u jejího orbitálního majáku v panelu Válka a obrana.', 'Udržíš kolonii; zmeškání znamená okupaci, stavby a zásoby zůstanou.', 'urgent');
  }
  if (p.leg) return guide(`Probíhá let k ${planetSystem(p.homePlanetId, p.leg.to.planetId)?.name ?? 'cíli'} · ${Math.ceil(Math.max(0, p.leg.duration - p.leg.elapsed))} s.`, 'Navigace dokončí zaplacený přechod; další povel počká na přílet.', 'Po příletu můžeš pokračovat nebo sestoupit k planetě.');
  if (!l) {
    const launch = launchShipAvailability(s);
    return guide(launch.ready ? `Nastup a vzlétni.${p.economy ? ' Pro kolonii si v Obchodu připrav 40 ◈.' : ''}` : launch.reason, p.economy ? 'Lodní pokladna je oddělená od domácího jantaru.' : 'Loď se řídí přímo; Q stoupá, C klesá.', p.economy ? 'Let, průzkum a kolonie po vytvoření stabilního živého pásu.' : 'Povrch, orbita a soustava; návrat domů zachová krajinu.');
  }
  const star = planetSystem(p.homePlanetId, l.planetId)!, home = l.planetId === p.homePlanetId;
  if (home && !p.expedition?.worlds.length) return guide(l.scale === 'surface' ? 'Q vystoupej do výšky 20; pak R na orbitu.' : l.scale === 'orbit' ? `R přejdi do soustavy.${p.expedition ? ' Potom otevři Hvězdnou mapu.' : ''}` : p.expedition ? 'Na Hvězdné mapě vyber dosažitelnou živou planetu.' : 'V se vrať k domovské planetě a jejímu povrchu.', 'Vyšší měřítko otevře další cestu; každý výstup stojí 4 energie.', p.expedition ? 'První cizí život, skenování a převoz exemplářů.' : 'Poznáš jednotlivá měřítka letu a návrat k dílně.');
  const missionOwner = p.empires?.entries.filter(e => e.mission && e.mission.completed === null).sort((a, b) => Number(b.capitalId === l.planetId) - Number(a.capitalId === l.planetId) || Number(missionProgress(b) >= missionTarget(b.mission!.kind)) - Number(missionProgress(a) >= missionTarget(a.mission!.kind)) || a.mission!.accepted - b.mission!.accepted)[0];
  if (missionOwner?.mission) {
    if (atWar(p, missionOwner.id)) return guide('Zakázku blokuje válka. V panelu Válka a příměří vyjednej mír.', 'Válečné embargo přerušilo kontakt a obchod s touto říší.', 'Po příměří můžeš pokračovat v zakázce se zachovaným pokrokem.');
    const mission = missionOwner.mission, done = missionProgress(missionOwner), total = missionTarget(mission.kind);
    const destination = planetSystem(p.homePlanetId, done >= total ? missionOwner.capitalId : mission.targetPlanetId)!;
    return guide(done >= total ? `Odevzdej zakázku: ${EMPIRE_PROFILES[missionOwner.id].name} · soustava ${destination.index}.` : mission.kind === 'survey' ? `Zakázka: sestup na povrch ${destination.index} · ${destination.name}.` : mission.kind === 'trade' ? `Zakázka: prodej dovezenou produkci v soustavě ${destination.index} · ${done}/${total}.` : `Zakázka: nově skenuj živé role v soustavě ${destination.index} · ${done}/${total}.`,
      done >= total ? 'Výsledek odevzdej osobně u povrchového majáku v panelu Říše a zakázky.' : 'Počítají se činnosti po přijetí zakázky; výsledek potom odevzdáš osobně.',
      'Vztah +30, nabídka obchodní dohody a odznak pro placenou výbavu.');
  }
  const quarantine = p.events?.current.colonies.find(eventColonyOpen);
  if (quarantine) return guide(`Obnov kolonii v soustavě ${planetSystem(p.homePlanetId, quarantine.planetId)!.index}.`, 'Karanténa pozastavila výrobu. Události výpravy ukazují konkrétní chybějící podmínku.', 'Po obnově prvního pásu a osobním zprovoznění se vrátí výroba.');
  const core = coreProgress(p.core), access = !!core.access || !!p.core?.legacyWorlds.length;
  if (p.core && !core.encounter && (access || star.index >= CORE_FRONTIER)) return guide(access ? `Pokračuj do Srdce světla · ${CORE_CENTER}; setkání na povrchu 9, −8.` : `Na orbitě ${CORE_FRONTIER} oslov Tichý val. Zvol doporučení nebo hraniční souboj.`,
    access ? 'Přístup už máš. U setkání klesni pod výšku 8 a přibliž se na 6 kroků.' : 'Průchod vyžaduje pomoc mladší společnosti nebo vítězství nad hlídkou.', 'Kořen jasu: trvalá klimatická kotva cizího světa za 30 energie.');
  const local = empireAt(s, l.planetId);
  if (local && local.contact === null) return guide(`Říše a zakázky: kontaktuj ${EMPIRE_PROFILES[local.id].name}.`, 'Sestup k povrchovému majáku: do 12 kroků a pod výšku 8.', 'Konkrétní zakázka, obchodní dohoda a možnost placené výbavy.');
  if (local && !local.mission) return guide('V Říších a zakázkách přijmi místní nabídku.', 'Zakázka započítá nové skutečné činnosti; přečti si cíl před odletem.', 'Vztah +30 a odznak odemykající placený lodní modul.');
  if (local?.mission?.completed && local.treaty === null) return guide('V Říších a zakázkách uzavři nabídnutou dohodu.', 'Odevzdaná zakázka otevřela smluvní ceny.', 'Lepší cena budoucí produkce na tomto trhu.');
  const colony = p.economy?.colonies.find(c => c.planetId === l.planetId);
  if (p.economy?.cargo.length) return guide('V Koloniích a obchodu prodej náklad na jiném obydleném světě nebo doma.', 'Produkce zabírá stejná místa jako živé exempláře; ceny ukazuje mapa.', 'Volný náklad a peníze na servis, výbavu nebo další kolonii.');
  const world = livingPlanet(s), expedition = livingExpedition(s);
  if (world && expedition && expedition.cargo.length && selectedBand > climaticTier(world)) return guide(`Pás ${selectedBand} nepodporuje zdejší T${climaticTier(world)}. Zvol nižší pás nebo uprav klima.`, 'Vysazení je možné, ale v nepodporovaném pásu organismus ztrácí zdraví.', 'Vhodný pás zachová dovezený život pro skutečný potravní řetězec.');
  if (core.encounter && world && !coreRoot(p.core, world.id)) return guide('Kořen jasu: u cizího majáku ukotvi klima za 30 energie.', 'Odměna z jádra trvale srovná obě osy na T3; život stále potřebuje potravu.', 'Tři klimaticky vhodné pásy pro vlastní živé světy.');
  if (world && expedition?.biosphere.version === 2 && p.economy && !colony) {
    if (climaticTier(world) === 0) return guide('V Klimatu posuň obě osy směrem ke středu grafu.', 'T1 otevře první živý pás. Samotné klima nevytvoří organismy.', 'Šest zdravých rolí a 10 s stability umožní kolonii za 40 ◈.');
    if (stableBandCapacity(expedition, world) === 0) {
      const condition = bandCondition(expedition, world, 1), roles = condition.counts.filter(Boolean).length;
      return guide(roles < 6 ? `Život a náklad: doplň první pás · ${roles}/6 živých rolí.` : `První pás: ${condition.reason.toLocaleLowerCase('cs')}.`, 'Potřebuje tři velikosti rostlin, dva býložravce a predátora s potravou.', 'Po 10 s zdravého řetězce lze založit kolonii za 40 ◈.');
    }
    return guide('Kolonie a obchod: u povrchového majáku založ kolonii za 40 ◈.', 'První stabilní živý pás umožňuje skutečnou výrobu.', 'Produkci naložíš a prodáš na jiném obydleném světě nebo doma.');
  }
  if (colony && ownerAt(p, colony.planetId) === 'player') return guide(colonyStock(colony) > 0 ? 'Kolonie a obchod: u majáku nalož vyrobené zásoby.' : 'Kolonie vyrábí; zkontroluj živé pásy nebo vyraz na průzkum.', 'Výroba závisí na stabilním životě a běží i během cest.', 'Prodej mimo místo výroby zaplatí další rozvoj.');
  if (core.encounter) return guide(world && !coreRoot(p.core, world.id) ? 'Kořen jasu: u cizího majáku ukotvi klima za 30 energie.' : 'Vyber další svět, obchod nebo návrat domů na Hvězdné mapě.', 'Galaxie po setkání pokračuje; kolonie, vztahy i náklad zůstávají.', 'Další živé světy a vlastní cíle bez opakování odměny za jádro.');
  return guide(l.scale === 'system' ? 'Otevři Hvězdnou mapu a vyber dosažitelný signál nebo živý svět.' : l.scale === 'orbit' ? 'V sestup k povrchu u majáku; R pokračuj do soustavy.' : 'Život a náklad: skenuj organismus; pro odběr se přibliž na 6 kroků.',
    'Průzkum přináší skutečné exempláře a osobní kontakty.', 'Život pro nové kolonie, obchodní zakázky a cesta ke galaktickému jádru.');
}
