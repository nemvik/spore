import type { ActiveTribeState, TribeNeighbour } from './era-types';

/** A one-time welcome gift. The existing resolved flag records that it was granted. */
export function neighbourAllianceBenefit(n: Pick<TribeNeighbour, 'identity'>): string {
  const benefits = {
    garden: 'Jednorázově 20 jídla pro tvůj tábor.',
    terrace: 'Jednorázově 8 jídla a +20 zdraví každému živému členovi (nejvýše 100).',
    sanctuary: 'Jednorázově 8 jídla a +10 vztahu s ostatními nevyřešenými sousedy (nejvýše 99).',
    reed: 'Jednorázově 8 jídla a −20 hladu každému živému členovi.',
    basalt: 'Jednorázově 8 jídla a oprava stojících dokončených staveb o 25 zdraví (nejvýše 100).',
  };
  return benefits[n.identity];
}

/** Called only by the guarded first transition to allied; never replay on load. */
export function grantNeighbourAllianceBenefit(t: ActiveTribeState, n: TribeNeighbour): void {
  t.food += n.identity === 'garden' ? 20 : 8;
  if (n.identity === 'terrace') for (const u of t.members) if (u.health > 0) u.health = Math.min(100, u.health + 20);
  if (n.identity === 'reed') for (const u of t.members) if (u.health > 0) u.hunger = Math.max(0, u.hunger - 20);
  if (n.identity === 'basalt') for (const h of t.huts) if (h.health > 0 && h.progress === 1) h.health = Math.min(100, h.health + 25);
  if (n.identity === 'sanctuary') for (const other of t.neighbours) if (other.id !== n.id && !other.resolved) other.relation = Math.max(other.relation, Math.min(99, other.relation + 10));
}
