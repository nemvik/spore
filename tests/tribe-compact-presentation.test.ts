import { describe, expect, it } from 'vitest';
import { fiveTribes } from './fixtures/five-tribes';
import { tribeHudMarkup } from '../src/ui/tribe';
import { issueTribeOrder, equipTribeUnits } from '../src/game/tribe';

const action = (html: string, name: string) => html.match(new RegExp(`<button[^>]*data-action="${name}"[^>]*>[\\s\\S]*?<\\/button>`))?.[0] ?? '';

describe('compact tribe command surface', () => {
  it('keeps all five relationship summaries and selection health outside optional drawers', () => {
    const s = fiveTribes(), ids = s.tribe.members.slice(0, 2).map(u => u.id);
    s.tribe.members[1].health = 42;
    const before = JSON.stringify(s), html = tribeHudMarkup(s, ids, null);
    for (const n of s.tribe.neighbours) {
      expect(html).toContain(`id="tribe-neighbour-${n.id}" class="tribe-neighbour" data-preserve-open name="tribe-neighbour"><summary`);
      expect(html).toContain(`data-action="tribe-focus:${n.id}"`);
    }
    const selection = html.slice(html.indexOf('class="tribe-selection'), html.indexOf('<nav class="tribe-orders'));
    expect(selection.indexOf('Zdraví výběru 42')).toBeLessThan(selection.indexOf('id="tribe-equipment"'));
    expect(selection.indexOf('aria-label="Členové tvého kmene"')).toBeLessThan(selection.indexOf('id="tribe-equipment"'));
    for (const id of ['tribe-camp-menu', 'tribe-map-details', 'tribe-equipment', 'tribe-workshops']) {
      const opening = html.match(new RegExp(`<details id="${id}"[^>]*>`))?.[0];
      expect(opening).toContain('data-preserve-open');
      expect(opening).not.toMatch(/\sopen(?:\s|>)/);
    }
    expect(JSON.stringify(s)).toBe(before);
  });

  it('shows missing food before social orders and keeps explicit attack available', () => {
    const s = fiveTribes(), selected = [s.tribe.members[0].id], n = s.tribe.neighbours[0];
    s.tribe.food = 0;
    const html = tribeHudMarkup(s, selected, null);
    expect(action(html, `tribe-socialize:${n.id}`)).toContain(' disabled');
    expect(action(html, `tribe-socialize:${n.id}`)).toMatch(/Chybí \d+ jídla na dar/);
    expect(action(html, `tribe-attack:${n.id}`)).not.toContain(' disabled');
    n.tribute = 100;
    expect(action(tribeHudMarkup(s, selected, null), `tribe-socialize:${n.id}`)).not.toContain(' disabled');
    n.society!.members.forEach(u => { u.health = 0; });
    expect(action(tribeHudMarkup(s, selected, null), `tribe-socialize:${n.id}`)).toContain('Osada nemá živé obyvatele');
  });

  it('quotes the equipment cost for the actual selection and agrees with the action', () => {
    const s = fiveTribes(), ids = s.tribe.members.slice(0, 3).map(u => u.id);
    s.tribe.unlocked = ['drum'];
    s.tribe.members[0].tool = 'drum';
    s.tribe.food = 10;
    expect(action(tribeHudMarkup(s, ids, null), 'tribe-equip:drum')).toContain('Chybí 2 jídla');
    expect(equipTribeUnits(structuredClone(s), ids, 'drum').ok).toBe(false);
    s.tribe.food = 12;
    const html = tribeHudMarkup(s, ids, null);
    expect(action(html, 'tribe-equip:drum')).not.toContain(' disabled');
    expect(action(html, 'tribe-equip:drum')).toContain('12 jídla za výběr');
    expect(equipTribeUnits(structuredClone(s), ids, 'drum').ok).toBe(true);
    expect(action(html, 'tribe-equip:spear')).toContain('Dokonči dílnu tohoto nástroje');
  });

  it('explains selection, cooldown, housing, and busy members before clicks', () => {
    const s = fiveTribes(), id = s.tribe.members[0].id;
    s.tribe.abilityCooldown = 4.2;
    expect(action(tribeHudMarkup(s, [id], null), 'tribe-ability')).toContain('Obnova 5 s');
    expect(action(tribeHudMarkup(s, [], null), 'tribe-build:shelter')).toContain('Vyber člena tlupy');
    s.tribe.huts = Array.from({ length: 24 }, (_, i) => ({ ...s.tribe.huts[0], id: 100 + i }));
    expect(action(tribeHudMarkup(s, [id], null), 'tribe-build:shelter')).toContain('V osadě už není místo');
    s.tribe.chief = { version: 1, member: id, cooldown: 0, result: null, active: { member: id, neighbour: s.tribe.neighbours[0].id, host: s.tribe.neighbours[0].society!.members[0].id, phase: 'travel', remaining: 60, contactLost: 0, paid: 8, multiplier: 1 } };
    s.tribe.unlocked = ['drum'];
    expect(action(tribeHudMarkup(s, [id], null), 'tribe-equip:drum')).toContain('Nejprve ukonči sněm');
  });

  it('keeps new work separate from a real visit and identifies the next ally',()=>{
    const s=fiveTribes(),t=s.tribe,first=t.neighbours[0];
    const ids=t.members.map(u=>u.id);
    expect(issueTribeOrder(s,ids,'socialize',{kind:'neighbour',id:first.id}).ok).toBe(true);
    const during=tribeHudMarkup(s,ids,null);
    expect(during).toContain('vztah 30 / 100');
    expect(during).not.toContain('data-suggest="tribe-socialize:');
    first.resolved='allied';first.relation=100;
    t.members.push({...structuredClone(t.members[0]),id:900,orders:[]});
    for(const member of t.members)member.orders=[];
    const next=t.neighbours.filter(n=>!n.resolved).sort((a,b)=>b.relation-a.relation)[0];
    expect(tribeHudMarkup(s,ids,null)).toContain('data-suggest="tribe-socialize:'+next.id+'"');
    t.food=1;
    expect(tribeHudMarkup(s,ids,null)).toContain('data-suggest="plan:work"');
  });

  it('guides the first descendant and first alliance with what, why, and unlock', () => {
    const s = fiveTribes(), ids = [s.tribe.members[0].id];
    let html = tribeHudMarkup(s, ids, null);
    expect(html).toContain('<span>Co teď</span>');
    expect(html).toContain('<span>Proč</span>');
    expect(html).toContain('<span>Odemkneš</span>');
    expect(html).toContain('Přivolej potomka');
    s.tribe.members.push({ ...structuredClone(s.tribe.members[0]), id: 900 });
    html = tribeHudMarkup(s, ids, null);
    expect(html).toContain('postav dílnu bubnů');
    s.tribe.unlocked = ['drum'];
    expect(tribeHudMarkup(s, ids, null)).toContain('Otevři Výstroj a vybav buben');
    s.tribe.members[0].tool = 'drum';
    expect(tribeHudMarkup(s, ids, null)).toContain('a zvol Spřátelit');
    s.tribe.food = 1;
    expect(tribeHudMarkup(s, ids, null)).toContain('Pošli sběrače pravým klikem na potravu');
  });
});
