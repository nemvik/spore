import { describe, expect, it } from 'vitest';
import { fiveTribes } from './fixtures/five-tribes';
import { initialVehicle, vehicleCost, vehicleStats } from '../src/game/blueprint';
import type { Carrier } from '../src/game/blueprint';
import type { LegacyAbility } from '../src/game/era-types';
import { buildMachine, createMachines, issueMachineOrder, machineDesign, machineHome, quoteMachineOrder, quoteMachineRepair, quoteMachineRetirement, repairMachines, retireMachine } from '../src/game/machines';
import { CommandTempo } from '../src/game/command-tempo';
import { stepMachines } from '../src/game/machines';
import { machineHudMarkup } from '../src/ui/machines';

function machineGame(route: LegacyAbility = 'restoration') {
  const s = fiveTribes();
  s.tribe.legacyAbility = route;
  s.tribe.completed = true;
  const machines = createMachines(s); s.machines = machines; s.stage = 4;
  machines.resource = 1000; machines.airUnlocked = true;
  return Object.assign(s, { machines });
}
function build(s: ReturnType<typeof machineGame>, carrier: Carrier = 'tank', route = s.machines.archetype) {
  expect(buildMachine(s, initialVehicle(carrier, route)).ok).toBe(true);
  return s.machines.fleet.at(-1)!;
}
const action = (html: string, name: string) => html.match(new RegExp(`<button[^>]*data-action="${name}"[^>]*>[\\s\\S]*?<\\/button>`))?.[0] ?? '';

describe('shared fleet action quotes', () => {
  it('rejects aircraft springs, mixed highland selections, and wrong modules before dispatch', () => {
    const s = machineGame(), tank = build(s), air = build(s, 'air'), wrong = build(s, 'tank', 'migration');
    const spring = { kind: 'spring' as const, id: s.machines.springs[0].id }, highlands = { kind: 'region' as const, id: s.machines.regions[2].id }, garden = { kind: 'region' as const, id: s.machines.regions[0].id };
    for (const [ids, kind, target] of [
      [[air.id], 'gather', spring], [[tank.id, air.id], 'gather', spring], [[tank.id, air.id], 'build', highlands], [[wrong.id], 'build', garden], [[tank.id, 9999], 'build', garden],
    ] as const) {
      const before = structuredClone(s), quote = quoteMachineOrder(s, ids, kind, target);
      expect(quote.ok).toBe(false);
      expect(issueMachineOrder(s, ids, kind, target)).toEqual(quote);
      expect(s).toEqual(before);
      const name = `${target.kind === 'spring' ? 'machine-capture' : 'machine-region'}:${target.id}`;
      expect(action(machineHudMarkup(s, ids), name)).toContain(' disabled');
      expect(action(machineHudMarkup(s, ids), name)).toContain(quote.message);
    }
    expect(quoteMachineOrder(s, [air.id], 'build', highlands).ok).toBe(true);
    expect(issueMachineOrder(s, [air.id], 'build', highlands).ok).toBe(true);
  });

  it('quotes exact repair cost, distance, and healthy no-op without changing existing execution semantics', () => {
    const s = machineGame(), a = build(s), b = build(s), ids = [a.id, b.id];
    a.pos = { ...machineHome(s) }; b.pos = { ...machineHome(s) }; a.health -= 10;
    const before = structuredClone(s), quote = quoteMachineRepair(s, ids);
    expect(quote).toMatchObject({ ok: true, cost: 10, damaged: 1 }); expect(s).toEqual(before);
    s.machines.resource = 9;
    expect(quoteMachineRepair(s, ids)).toMatchObject({ ok: false, cost: 10, damaged: 1 });
    expect(action(machineHudMarkup(s, ids), 'machine-repair')).toContain('Na opravu chybí 1 jantaru');
    s.machines.resource = 10;
    expect(repairMachines(s, ids).ok).toBe(true); expect(s.machines.resource).toBe(0);
    expect(quoteMachineRepair(s, ids)).toMatchObject({ ok: true, cost: 0, damaged: 0 });
    const healthy = action(machineHudMarkup(s, ids), 'machine-repair');
    expect(healthy).toContain(' disabled'); expect(healthy).toContain('Oprava není potřeba');
    expect(repairMachines(s, ids).ok).toBe(true); expect(s.machines.resource).toBe(0);
    b.pos.x += 9.01;
    expect(quoteMachineRepair(s, ids).ok).toBe(false);
    expect(action(machineHudMarkup(s, ids), 'machine-repair')).toContain('do 9 m od dílny');
  });

  it('shows the actual retirement refund including unused cargo and rejects the last live machine', () => {
    const s = machineGame(), a = build(s), b = build(s); a.pos = { ...machineHome(s) }; a.cargo = 1;
    const before = structuredClone(s), refund = Math.floor(vehicleCost(machineDesign(s.machines, a)) * .35) + 12;
    expect(quoteMachineRetirement(s, a.id)).toMatchObject({ ok: true, refund }); expect(s).toEqual(before);
    expect(action(machineHudMarkup(s, [a.id]), 'machine-retire')).toContain(`Vrátí ${refund} jantaru`);
    expect(retireMachine(s, a.id).ok).toBe(true); expect(s.machines.resource).toBe(before.machines.resource + refund);
    b.pos = { ...machineHome(s) };
    expect(quoteMachineRetirement(s, b.id).ok).toBe(false);
    expect(action(machineHudMarkup(s, [b.id]), 'machine-retire')).toContain('Poslední živý stroj');
  });

  it('quotes only the retirement refund that fits under the resource cap', () => {
    const s = machineGame(), a = build(s); build(s); a.pos = { ...machineHome(s) };
    s.machines.resource = 1e9 - 1;
    expect(quoteMachineRetirement(s, a.id)).toMatchObject({ ok: true, refund: 1 });
    expect(action(machineHudMarkup(s, [a.id]), 'machine-retire')).toContain('Vrátí 1 jantaru');
    expect(retireMachine(s, a.id).ok).toBe(true); expect(s.machines.resource).toBe(1e9);
  });
});

describe('compact machine presentation', () => {
  it('keeps all three region summaries and selected health/roster outside the equipment drawer', () => {
    const s = machineGame(), a = build(s), b = build(s, 'air'); a.health *= .4;
    const before = JSON.stringify(s), html = machineHudMarkup(s, [a.id, b.id]);
    for (const r of s.machines.regions) expect(html).toContain(`id="machine-region-${r.id}" class="machine-region" name="machine-region" data-preserve-open><summary>`);
    const selection = html.slice(html.indexOf('class="tribe-selection'), html.indexOf('<nav class="tribe-orders'));
    expect(selection).toContain('Nejnižší odolnost <b>40 %');
    expect(selection.indexOf('Nejnižší odolnost')).toBeLessThan(selection.indexOf('id="machine-equipment"'));
    expect(selection.indexOf('aria-label="Stroje tvé flotily"')).toBeLessThan(selection.indexOf('id="machine-equipment"'));
    for (const id of ['machine-springs', 'machine-campaign', 'machine-equipment']) expect(html.match(new RegExp(`<details id="${id}"[^>]*>`))?.[0]).toContain('data-preserve-open');
    expect(JSON.stringify(s)).toBe(before);
  });

  it('shows per-target blockers and enables only compatible selected machines', () => {
    const s = machineGame(), tank = build(s), air = build(s, 'air'), spring = s.machines.springs[0], highlands = s.machines.regions[2];
    const aircraft = machineHudMarkup(s, [air.id]);
    expect(action(aircraft, `machine-capture:${spring.id}`)).toContain(' disabled');
    expect(action(aircraft, `machine-capture:${spring.id}`)).toContain('pouze pozemní stroj');
    expect(action(aircraft, `machine-region:${highlands.id}`)).not.toContain(' disabled');
    const mixed = machineHudMarkup(s, [air.id, tank.id]);
    expect(action(mixed, `machine-region:${highlands.id}`)).toContain('Potřebuje letoun');
  });

  it('guides first construction, initial income, and the first region with concrete benefits', () => {
    const s = machineGame(); s.machines.airUnlocked = false;
    expect(machineHudMarkup(s, [])).toContain('Navrhni pozemní stroj · Tab');
    const tank = build(s), ids = [tank.id];
    expect(machineHudMarkup(s, ids)).toContain('Otevři Prameny a zaber první zdroj');
    s.machines.springs[0].owner = 'player'; s.machines.springs[0].progress = 1;
    const html = machineHudMarkup(s, ids);
    expect(html).toContain('Připoj Pramenné zahrady'); expect(html).toContain('První region odemkne létající nosič');
    expect(html).toContain('<span>Co teď</span>'); expect(html).toContain('<span>Proč</span>'); expect(html).toContain('<span>Odemkneš</span>');
    expect(vehicleStats(machineDesign(s.machines, tank)).module).toBe('drill');
  });

  it.each(['restoration','migration'] as const)('reports work in progress and stops acceleration before another %s shipment',route=>{
    const s=machineGame(route),m=s.machines,tank=build(s),ids=[tank.id],spring=m.springs[0];
    expect(issueMachineOrder(s,ids,'gather',{kind:'spring',id:spring.id}).ok).toBe(true);
    spring.progress=.45;
    expect(machineHudMarkup(s,ids)).toContain('Zábor pramene · 45 %');
    spring.progress=1;spring.owner='player';
    const region=m.regions[0],cost=route==='restoration'?12:8;
    expect(machineHudMarkup(s,ids)).toContain(cost+' jantaru za každý náklad');
    expect(issueMachineOrder(s,ids,route==='restoration'?'build':'socialize',{kind:'region',id:region.id}).ok).toBe(true);
    const clock=new CommandTempo();
    clock.begin(s,'KeyU');
    expect(clock.active).toBe(false);
    for(let i=0;i<60*20&&!tank.cargo;i++)stepMachines(s,1/60);
    expect(tank.cargo).toBe(1);
    const current=machineHudMarkup(s,ids);
    expect(current).toContain('Náklad už je zaplacený');
    expect(current).not.toContain('data-suggest="machine-region:');
    clock.begin(s,'KeyU');
    expect(clock.active).toBe(true);
    for(let i=0;i<60*45&&clock.active;i++)clock.advance(s,()=>stepMachines(s,1/60));
    expect(clock.active).toBe(false);
    expect(tank.cargo).toBe(0);
    expect(region.settlers+region.deliveries).toBe(1);
    expect(region.owner).toBe('neutral');
  });

  it('guides an aircraft-only fleet to build the missing ground carrier', () => {
    const s = machineGame(), air = build(s, 'air');
    expect(machineHudMarkup(s, [air.id])).toContain('Navrhni pozemní stroj pro první pramen');
    const tank = build(s);
    expect(machineHudMarkup(s, [air.id])).toContain('Vyber pozemní stroj pro první pramen');
    expect(machineHudMarkup(s, [tank.id])).toContain('Otevři Prameny a zaber první zdroj');
  });
});
