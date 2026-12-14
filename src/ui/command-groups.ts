import { acquisitionCaretaker } from '../game/tribe-domestication';
import { chiefBusy } from '../game/tribe-chief';
import { musicParticipant } from '../game/tribe-music';
import type { GameState, Vec3 } from '../game/types';
import type { CommandUnitRef } from '../render/command-picking';

// A squad belongs only to this live roster. Reloading a checkpoint or entering
// the next era cannot revive links to retired units with the same numeric id.
const bindings = new WeakMap<object, Map<number, number[]>>();
const slots = [1, 2, 3, 4];
function roster(s: GameState) {
  const tribe = s.tribe, machines = s.machines;
  if (s.stage === 3 && tribe?.version === 2) {
    const live = tribe.members.filter(u => u.health > 0);
    const idle = live.filter(u => !u.orders.length && !u.cargo && u.intent === 'rest' &&
      !chiefBusy(tribe,u.id) && !musicParticipant(tribe,u.id) && !acquisitionCaretaker(s,u.id));
    return { key: tribe, kind:'member' as const, live, idle };
  }
  if (s.stage === 4 && machines?.version === 2) {
    const live = machines.fleet.filter(u => u.health > 0 && u.id !== s.military?.deployment?.unitId);
    return { key: machines, kind:'machine' as const, live, idle:live.filter(u => !u.orders.length && u.intent === 'rest') };
  }
}
type GroupResult = { selection?: CommandUnitRef[]; focus?: Vec3; message?: string };
export function commandGroup(s: GameState, selected: readonly number[], key: string, shift: boolean): GroupResult {
  const r = roster(s);
  if (!r) return {};
  const ref = (id: number) => ({ kind:r.kind, id });
  if (key === 'idle') {
    if (!r.idle.length) return { message:'Všechny jednotky mají práci.' };
    const previous = selected.length === 1 ? r.idle.findIndex(u => u.id === selected[0]) : -1;
    const next = r.idle[(previous + 1) % r.idle.length];
    return { selection:shift ? r.idle.map(u => ref(u.id)) : [ref(next.id)], focus:next.pos };
  }
  const slot = Number(key);
  if (!slots.includes(slot)) return {};
  const groups = bindings.get(r.key) ?? new Map<number, number[]>();
  const stored = groups.get(slot)?.filter(id => r.live.some(u => u.id === id));
  if (shift || !stored?.length) {
    const ids = r.live.filter(u => selected.includes(u.id)).map(u => u.id);
    if (!ids.length) return { message:'Vyber jednotky a ulož je pomocí Shift + číslo.' };
    groups.set(slot,ids);
    bindings.set(r.key,groups);
    return { message:'Skupina ' + slot + ' uložena · počet jednotek: ' + ids.length };
  }
  // Recalling an already-selected group doubles as a camera shortcut.
  const same = selected.length === stored.length && stored.every(id => selected.includes(id));
  return { selection:stored.map(ref), focus:same ? r.live.find(u => u.id === stored[0])!.pos : undefined };
}

export function groupControls(s: GameState, selected: readonly number[]): string {
  const r = roster(s);
  if (!r) return '';
  const groups = bindings.get(r.key);
  const items = slots.map(slot => {
    const ids = groups?.get(slot)?.filter(id => r.live.some(u => u.id === id)) ?? [];
    const active = ids.length > 0 && ids.length === selected.length && ids.every(id => selected.includes(id));
    const label = ids.length ? 'Vybrat skupinu ' + slot + ' · ' + ids.length + '× · znovu zaměřit · Shift přepíše'
      : 'Uložit výběr do skupiny ' + slot + ' · Shift + ' + slot;
    return `<button data-action="squad:${slot}" aria-label="${label}" title="${label}" aria-pressed="${active}" class="${ids.length ? 'bound' : ''}"${!ids.length && !selected.length ? ' disabled' : ''}>${slot}<small>${ids.length ? '×'+ids.length : '+'}</small></button>`;
  }).join('');
  return `<div class="command-groups" role="group" aria-label="Skupiny pro tuto hru"><button data-action="squad:idle" title="I: zaměřit další volnou jednotku · Shift + I: vybrat všechny volné"${r.idle.length ? '' : ' disabled'}>Volné ${r.idle.length} · I</button>${items}</div><span class="squad-status" role="status"></span>`;
}
