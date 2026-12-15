import type { GameState } from './types';
import { jumpEnergy, starSystems, systemDistance } from './galaxy';
import { coreEntryProblem, CORE_BOUNDARY, CORE_FRONTIER } from './space-core-content';
import { shipCapabilities } from './space-outfit-content';
import { jumpQuote } from './space-expedition';
import { wormholeQuote } from './space-discoveries';
import { relicDiscovery, WORMHOLE_INDICES, WORMHOLE_PRICE } from './space-discoveries-content';

export interface StarRoute {
  target: number;
  stops: number[];
  energy: number;
  distance: number;
  restriction: string;
  /** Zero-based index of the paid passage within stops, or -1. */
  passage: number;
  next: { id: string; price: number; reason: string; passage: boolean } | null;
}

/** Cheapest flight over known connections. Only the player's own discovery
 * can put a wormhole on the chart. Every leg still needs a fresh order. */
export function starRoute(s: GameState, target: number): StarRoute | null {
  const p = s.space;
  if (!p?.location || !p.expedition || !p.ship || !Number.isInteger(target)) return null;
  const systems = starSystems(p.homePlanetId), destination = systems[target];
  const start = systems.findIndex(star => star.id === (p.leg?.to ?? p.location)!.systemId);
  if (!destination || start < 0) return null;
  const lock = coreEntryProblem(p.core, p.homePlanetId, systems[CORE_BOUNDARY].planetId);
  const restriction = target >= CORE_BOUNDARY ? lock : '';
  const end = restriction ? CORE_FRONTIER : target, range = shipCapabilities(p)!.jumpRange;
  const known = !!relicDiscovery(p.discoveries, 'passage');
  const portal = (a:number,b:number) => known && (
    a === WORMHOLE_INDICES[0] && b === WORMHOLE_INDICES[1] ||
    a === WORMHOLE_INDICES[1] && b === WORMHOLE_INDICES[0]);
  const energy = systems.map(() => Infinity), hops = systems.map(() => Infinity);
  const via = systems.map(() => -1), done = new Set<number>();
  energy[start] = hops[start] = 0;
  while (!done.has(end)) {
    let at = -1;
    for (const { index } of systems) {
      if (done.has(index) || !Number.isFinite(energy[index])) continue;
      if (at < 0 || energy[index] < energy[at] || energy[index] === energy[at] && hops[index] < hops[at]) at = index;
    }
    if (at < 0) return null;
    done.add(at);
    for (const star of systems) {
      const i = star.index;
      if (done.has(i) || lock && i >= CORE_BOUNDARY) continue;
      const shortcut = portal(at, i);
      if (!shortcut && systemDistance(systems[at], star) > range) continue;
      const price = energy[at] + (shortcut ? WORMHOLE_PRICE : jumpEnergy(systems[at], star));
      if (price > energy[i] || price === energy[i] && hops[at] + 1 >= hops[i]) continue;
      energy[i] = price;
      hops[i] = hops[at] + 1;
      via[i] = at;
    }
  }
  const stops: number[] = [];
  let distance = 0;
  for (let i = end; i !== start; i = via[i]) {
    stops.unshift(i);
    distance += systemDistance(systems[via[i]], systems[i]);
  }
  const passage = stops.findIndex(i => portal(via[i], i));
  const first = systems[stops[0]];
  const next = first ? { id: first.id, passage: passage === 0,
    price: passage === 0 ? WORMHOLE_PRICE : jumpEnergy(systems[start], first),
    reason: p.leg ? 'Dokonči probíhající let.' : passage === 0 ?
      wormholeQuote(s, p.discoveries!.nextAction).reason : jumpQuote(s, first.id).reason } : null;
  return { target, stops, energy: energy[end], distance, restriction, passage, next };
}
