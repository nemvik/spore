import type { GameState } from '../game/types';
import type { SpaceState } from '../game/space-types';
import { GALAXY_SYSTEMS, systemDistance, type StarSystem } from '../game/galaxy';
import { CORE_CENTER, CORE_FRONTIER, coreProgress } from '../game/space-core-content';
import { relicDiscovery, RELICS, societyProgress, WORMHOLE_INDICES } from '../game/space-discoveries-content';
import { starRoute, type StarRoute } from '../game/star-route';
import { shipCapabilities } from '../game/space-outfit-content';
import { quarantineAt } from '../game/space-events-content';
import { EMPIRE_PROFILES } from '../game/space-empires-content';
import { empireAt } from '../game/space-empires';
import { escapeHtml as esc } from './creature-library';

const plotted = new WeakMap<SpaceState, number>();
export function plotCourse(s: GameState, value: string) {
  const p = s.space;
  if (!p?.location || !p.expedition) return;
  if (value === '') plotted.delete(p);
  else if (/^\d+$/.test(value) && Number(value) < GALAXY_SYSTEMS) plotted.set(p, Number(value));
}

export function plottedCourse(s: GameState) {
  const target = s.space && plotted.get(s.space);
  return target === undefined ? null : starRoute(s, target);
}

// Expand the tight core of the spiral on this schematic only. All range,
// fare and route calculations use the original galactic coordinates.
let angle = 0;
const points = Array.from({ length: GALAXY_SYSTEMS }, (_, index) => {
  const radius = 170 - index * 4.05;
  if (index) angle += Math.max(.278, 28 / radius);
  return [Number((radius * Math.cos(angle)).toFixed(1)), Number((radius * Math.sin(angle)).toFixed(1))];
});

function diagram(s: GameState, systems: StarSystem[], here: StarSystem, route: StarRoute | null) {
  const p = s.space!, range = shipCapabilities(p)!.jumpRange;
  const from = systems.find(star => star.id === p.leg?.to.systemId) ?? here;
  const path = [from.index, ...(route?.stops ?? [])].map((i,n,all) => {
    if (!n || n-1===route?.passage) return 'M' + points[i];
    const prev = all[n - 1], span = Math.abs(i - prev);
    if (span < 2 || span > 3) return 'L' + points[i];
    // Bend two- and three-star jumps away from the skipped stops.
    const [x,y] = points[i].map((v,d) => (v + points[prev][d]) / 2);
    const k = 1 - 32 / Math.hypot(x,y);
    return 'Q' + (x * k).toFixed(1) + ',' + (y * k).toFixed(1) + ' ' + points[i];
  }).join(' ');
  return `<svg viewBox="-150 -125 345 298" aria-label="Schéma soustav. Cíl lze vybrat i v seznamu vedle mapy.">
    <g class="star-orbits"><circle r="91"/><circle r="132"/><circle r="170"/><path d="M-145 0H190M0 -120V165"/></g>
    <path d="M-12 0Q0 -1 0 -12Q1 0 12 0Q0 1 0 12Q-1 0 -12 0" fill="#ffdf94"/>
    <polyline points="${points.join(' ')}" fill="none" stroke="#698a9d" stroke-width="1" stroke-dasharray="2 3"/>
    <path class="star-course" d="${path}" fill="none" stroke="#ffe0a2" stroke-width="2.3"/>
    ${route && route.passage>=0 ? `<path d="M${points[WORMHOLE_INDICES[0]]} Q126 97 ${points[WORMHOLE_INDICES[1]]}" fill="none" stroke="#88f8fa" stroke-width="2.3" stroke-dasharray="5 3"/>` : ''}
    ${systems.map(star => {
      const i = star.index, current = star.id === here.id, owner = empireAt(s, star.planetId);
      const raid = p.wars?.current.raid?.planetId === star.planetId, quarantine = quarantineAt(p.events?.current, star.planetId);
      const selected = i === route?.target, reachable = !current && systemDistance(here, star) <= range;
      const color = current ? '#aef8da' : selected ? '#ffde8e' : '#102333';
      const stroke = raid ? '#ff967d' : reachable ? '#83e7c7' : selected || current || route?.stops.includes(i) ? '#ffde8e' : star.color;
      return `<g transform="translate(${points[i]})" data-action="star-route:${i}" class="star-stop">
        <title>${i} · ${esc(star.name)} · ${systemDistance(here, star).toFixed(1)}${raid ? ' · Útok' : ''}${quarantine ? ' · Karanténa' : ''}</title>
        <circle r="14" fill="transparent"/>
        ${owner ? `<circle r="13" fill="none" stroke="${EMPIRE_PROFILES[owner.id].color}" stroke-width="1.5"/>` : ''}
        ${quarantine ? '<path d="M-14 0L0 -14L14 0L0 14Z" fill="none" stroke="#ffc978"/>' : ''}
        <circle class="star-node" r="${selected || current ? 11 : 9.5}" fill="${color}" stroke="${stroke}" stroke-width="${reachable ? 2.4 : 1.1}"/>
        <text y="3.3" text-anchor="middle" fill="${selected || current ? '#091825' : '#e7f6f7'}">${i || '⌂'}</text>
        ${raid ? '<text x="8" y="-7" fill="#ffbd91">!</text>' : ''}
      </g>`;
    }).join('')}</svg>
    <p class="tiny star-key"><span>● Zde jsi</span><span>◯ V dosahu</span><span>━ Plán</span></p>`;
}

function directions(route: StarRoute, systems: StarSystem[]) {
  const { stops, next, restriction, energy, distance } = route;
  const first = systems[stops[0]];
  return `<div class="star-plan">
    ${stops.length ? `<p class="tiny">${restriction ? 'K hranici' : 'K cíli'} · ${stops.length} ${stops.length === 1 ? 'skok' : stops.length <= 4 ? 'skoky' : 'skoků'} · ${distance.toFixed(1)} · celkem ${energy} ⚡</p>
      <p class="star-legs">${stops.map((i,n) => (n===route.passage?'◎ ': '')+(i || '⌂')).join(' → ')}${route.passage>=0?' · ◎ Červí díra':''}</p>` : ''}
    ${restriction ? `<p class="tiny star-limit">${esc(restriction)}</p>` : ''}
    ${next ? `<button class="primary" data-action="star-go:${esc(next.id)}" ${next.reason ? 'disabled' : ''}>${next.passage?'Červí díra':'Skok'} · ${esc(first.name)} · ${next.price} ⚡</button>${next.reason ? `<p class="tiny">${esc(next.reason)}</p>` : ''}` : restriction ? '' : '<b>Cíl leží v této soustavě.</b>'}
    </div>`;
}

function suggestedTrip(p:SpaceState, systems:StarSystem[], here:StarSystem){
  const progress=coreProgress(p.core), discoveries=p.discoveries;
  if(!p.core || !discoveries || progress.encounter) return '';
  const society=systems.find(star=>star.planetId===discoveries.society.planetId);
  const target=progress.access || p.core.legacyWorlds.length ? CORE_CENTER
    : societyProgress(discoveries).supported ? CORE_FRONTIER
    : !relicDiscovery(discoveries,'passage') && here.index<=RELICS.passage.index ? RELICS.passage.index
    : !relicDiscovery(discoveries,'memory') ? RELICS.memory.index : society?.index;
  if(target===undefined)return '';
  const purpose=target===CORE_CENTER?'Přijmi Kořen jasu':target===CORE_FRONTIER?'Předlož doporučení'
    :target===RELICS.passage.index?'Objev zkratku k jádru':target===RELICS.memory.index?'Najdi Paměť společných kořenů':'Pomoz mladší společnosti';
  return target===here.index ? `<p class="tiny star-limit">${purpose} · ${target===CORE_FRONTIER?'na orbitě':'na povrchu'}</p>`
    : `<button class="secondary star-tip" data-action="star-suggest:${target}">${purpose} · ${target} →</button>`;
}

export function starPanel(s: GameState, systems: StarSystem[], current: StarSystem, route: StarRoute | null, list: string) {
  const range = shipCapabilities(s.space!)!.jumpRange;
  const target = route ? systems[route.target] : undefined;
  return `<summary><kbd>M</kbd>Hvězdná mapa<span${target ? ' class="star-origin"' : ''}> · ${esc(current.name)}</span>${target ? ' → ' + esc(target.name) : ''}</summary>
    <div class="star-atlas">
      <div class="star-diagram">${diagram(s, systems, current, route)}</div>
      <div class="star-orders">
        <label for="space-target">Cíl trasy <span>Dosah lodi ${range}</span></label>
        <select id="space-target"><option value=""${!target ? ' selected' : ''}>${target ? 'Zrušit trasu' : 'Vyber hvězdu na mapě nebo tady'}</option>
          ${systems.map(star => `<option value="${star.index}"${star === target ? ' selected' : ''}>${star.index || '⌂'} · ${esc(star.name)}</option>`).join('')}
        </select>
        ${route ? directions(route, systems) : `<p class="tiny">Mapa najde nejúspornější známou trasu. Každý skok potvrdíš zvlášť u majáku v měřítku soustavy.</p>${suggestedTrip(s.space!,systems,current)}`}
      </div>
      <div class="space-star-list">${list}</div>
    </div>`;
}
