import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../src/game/persistence';
import { spaceGuide } from '../src/game/space-guidance';
import { launchShipAvailability, spaceScaleAvailability } from '../src/game/space';
import { spaceDock, spaceStatus } from '../src/ui/space';
import { starSystems } from '../src/game/galaxy';
import { applyEmpireOrder } from '../src/game/space-empires';
import { enableExpedition } from '../src/game/space-expedition';

const load = (name: string) => parseGame(readFileSync(`tests/fixtures/space/${name}.save.json`, 'utf8'));
const button = (html: string, action: string) => html.match(new RegExp(`<button\\b[^>]*data-action="${action}"[^>]*>`))![0];
const plain = (text: string) => text.replace(/<[^>]+>/g, '');

describe('persistent space cockpit and contextual advice', () => {
  it.each(['native-c1-in-flight', 'native-c2-carried-life', 'native-c3a2-campaign', 'native-c3b-carried-production', 'native-d1-before-roots-accept', 'native-d1-survey-branch', 'native-d3b-battle', 'native-d3a-wreck', 'native-d3c-quarantine', 'native-d5-campaign', 'native-d5-flight', 'native-d5-root'])('reads %s without changing history, resources or state', name => {
    const s = load(name), before = JSON.stringify(s);
    const advice = spaceGuide(s)!;
    expect(advice.now.length).toBeGreaterThan(0); expect(advice.why.length).toBeGreaterThan(0); expect(advice.unlock.length).toBeGreaterThan(0);
    const html = s.space!.location ? spaceStatus(s) : spaceDock(s, null);
    expect(html).toContain('Další krok výpravy'); expect(JSON.stringify(s)).toBe(before);
  });
  it('keeps vital stats and scale controls before the separate optional-panel scroll areas', () => {
    const s = load('native-d3b-battle'), html = spaceStatus(s);
    const flight = html.slice(html.indexOf('<section class="space-flight">'), html.indexOf('<div class="space-system-list"'));
    expect(flight).toContain('data-action="space-up"'); expect(flight).toContain('data-action="space-down"'); expect(flight).toContain('data-action="space-pulse"');
    expect(html.indexOf('aria-label="Odolnost lodi"')).toBeLessThan(html.indexOf('class="space-tool-list"'));
    expect(html.indexOf('aria-label="Energie lodi"')).toBeLessThan(html.indexOf('class="space-tool-list"'));
    expect(html.match(/id="space-combat"/g)).toHaveLength(1);
  });
  it('uses the real altitude, energy and beacon checks before scale commands', () => {
    const s = load('native-c1-in-flight'), p = s.space!;
    p.location!.scale = 'surface'; p.location!.pos = { x: 0, y: 19.9, z: 0 }; p.ship!.energy = 10;
    expect(button(spaceStatus(s), 'space-up')).toContain('disabled');
    expect(plain(spaceStatus(s))).toContain(spaceScaleAvailability(s, 'up').reason);
    p.location!.pos.y = 20; p.ship!.energy = 3.9;
    expect(button(spaceStatus(s), 'space-up')).toContain('disabled');
    p.ship!.energy = 4; expect(button(spaceStatus(s), 'space-up')).not.toContain('disabled');
    p.location!.scale = 'orbit'; p.location!.pos.x = 16.1;
    expect(button(spaceStatus(s), 'space-down')).toContain('disabled');
    expect(plain(spaceStatus(s))).toContain(spaceScaleAvailability(s, 'down').reason);
  });
  it('shows the real launch problem while the controlled machine is away from home', () => {
    const s = load('native-d5-campaign');
    if (s.planet?.version !== 2 || s.machines?.version !== 2) throw new Error('active planet needed');
    const u = s.machines.fleet.find(u => u.id === (s.planet as { activeMachine: number }).activeMachine)!;
    u.pos.x += 60;
    const q = launchShipAvailability(s); expect(q.ready).toBe(false);
    const html = spaceDock(s, null); expect(button(html, 'space-launch')).toContain('disabled'); expect(plain(html)).toContain(q.reason);
  });
  it('guides a first flight through its actual scales without inventing old expansion features', () => {
    const s = load('native-c1-in-flight');
    expect(spaceGuide(s)!.now).not.toContain('Hvězdné mapě');
    enableExpedition(s); expect(spaceGuide(s)!.now).toContain('Hvězdné mapě');
    s.space!.location!.scale = 'surface'; expect(spaceGuide(s)!.now).toContain('výšky 20');
    s.space!.location!.scale = 'orbit'; expect(spaceGuide(s)!.now).toContain('R přejdi do soustavy');
  });
  it('follows an accepted survey and then directs earned evidence back to its issuer', () => {
    const s = load('native-d1-before-roots-accept'), registry = s.space!.empires!;
    expect(applyEmpireOrder(s, { kind: 'accept-survey', empireId: 'roots' }, registry.nextAction)).toBe(true);
    const mission = registry.entries.find(e => e.id === 'roots')!.mission!;
    const target = starSystems(s.space!.homePlanetId).find(star => star.planetId === mission.targetPlanetId)!;
    expect(spaceGuide(s)!.now).toContain(`povrch ${target.index}`);
    // A prepared completed-evidence continuation tests advice, not earned play.
    const completed = load('native-d1-survey-branch'), p = completed.space!, owner = p.empires!.entries.find(e => e.id === 'roots')!;
    owner.mission!.completed = null;
    const destination = starSystems(p.homePlanetId).find(star => star.planetId === owner.capitalId)!;
    p.location = { systemId: destination.id, planetId: destination.planetId, scale: 'surface', pos: { x: 0, y: 3, z: 0 }, heading: 0 };
    expect(spaceGuide(completed)!.now).toContain('Odevzdej zakázku');
  });
  it('prioritizes actual danger and transit over economic milestones', () => {
    expect(spaceGuide(load('native-d3a-wreck'))).toMatchObject({ priority: 'urgent', now: expect.stringContaining('nouzovou opravu') });
    expect(spaceGuide(load('native-d3b-battle'))).toMatchObject({ priority: 'urgent', now: expect.stringContaining('␣') });
    expect(spaceGuide(load('native-d5-flight'))!.now).toContain('Probíhá let');
    expect(spaceGuide(load('native-d3c-quarantine'))!.why).toContain('Karanténa');
  });
  it('warns about the actually selected unsupported habitat without forbidding experimental releases', () => {
    const s = load('native-c3a2-campaign'), p = s.space!, e = p.expedition!;
    if (e.version !== 2) throw new Error('living expedition needed');
    const world = e.worlds[0]; world.temperature = .5; world.atmosphere = 0;
    e.cargo = [world.life.pop()!]; p.location = { systemId: world.systemId, planetId: world.id, scale: 'surface', pos: { x: 0, y: 2, z: 0 }, heading: 0 };
    expect(spaceGuide(s, 3)!.now).toContain('Pás 3 nepodporuje'); expect(spaceGuide(s, 3)!.why).toContain('Vysazení je možné');
    expect(spaceGuide(s, 1)!.now).not.toContain('nepodporuje');
  });
});
