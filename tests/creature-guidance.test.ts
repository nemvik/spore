import { describe, expect, it } from 'vitest';
import { creatureGuide, creatureSpeciesProfile } from '../src/game/creature-guidance';
import { rewardSpeciesDiscovery } from '../src/game/creature-discovery';
import { startEncounter } from '../src/game/creature-stage';
import { worldSpecies } from '../src/game/npc-genome';
import { makeCheckpoint } from '../src/game/simulation';
import { parseGame, serializeGame } from '../src/game/persistence';
import { creatureStageFixture } from './fixtures/creature-stage';

describe('contextual creature guidance', () => {
  it('explains a first friendship, its purpose and concrete unlock without writing state', () => {
    const s = creatureStageFixture(), before = structuredClone(s), guide = creatureGuide(s)!;
    expect(guide.now).toContain('První přátelství'); expect(guide.now).toContain('9 m');
    expect(guide.why).toContain('smečky'); expect(guide.unlock).toContain('+12 DNA');
    expect(s).toEqual(before);
  });
  it('guides first recruitment only when a living friend and capacity really exist', () => {
    const s = creatureStageFixture(), life = s.creatureStage!, n = life.nests[0];
    n.relationship = 80; n.outcome = 'friend';
    const c = s.world.creatures.find(c => c.id === n.residents[0])!;
    c.pos = { ...s.player.pos }; s.world.obstacles = [];
    expect(creatureGuide(s, { stage: 2, kind: 'creature', id: c.id })!.now).toContain('stiskni R');
    c.pos.x += 20;
    expect(creatureGuide(s, { stage: 2, kind: 'creature', id: c.id })!.now).toContain('přibliž se na 7 m');
    life.pack.push(c.id);
    expect(creatureGuide(s)!.now).not.toContain('První společník');
    life.pack = []; for (const id of n.residents) s.world.creatures.find(c => c.id === id)!.health = 0;
    expect(creatureGuide(s)!.now).not.toContain('První společník');
  });
  it('puts the live response and immediate danger ahead of long-term milestones', () => {
    const s = creatureStageFixture(), life = s.creatureStage!;
    life.encounter = { species: 'bell', target: life.nests[0].residents[0], requested: 'dance', round: 0, progress: 0, mistakes: 0, remaining: 12 };
    expect(creatureGuide(s)!.now).toContain('Odpověz: Tanec');
    life.guards = [{ id: life.nests[1].residents[0], target: -1, remaining: .5, aim: { ...s.player.pos } }];
    expect(creatureGuide(s)!.now).toContain('Uhni');
  });
  it('does not offer a nonexistent inhabitant or claim discoveries in an old lineage', () => {
    const s = creatureStageFixture(); s.creatureStage!.nests[0].residents = [];
    expect(creatureGuide(s)!.now).toContain('Obnov prázdné hnízdo');
    expect(creatureSpeciesProfile(s, 'bell')!.rewardLabel).toContain('nejsou v této linii aktivní');
  });
  it('uses the real home distance for founding and resumes guidance from saved progress', () => {
    const s = creatureStageFixture(); for (const n of s.creatureStage!.nests.slice(0, 3)) { n.outcome = 'predator'; n.defeats = 2; }
    s.player.pos = { ...s.world.landmarks[0].pos, x: s.world.landmarks[0].pos.x + 20 };
    expect(creatureGuide(s)!.now).toContain('20 m'); expect(creatureGuide(s)!.now).toContain('11 m');
    s.player.pos = { ...s.world.landmarks[0].pos };
    expect(creatureGuide(s)!.now).toContain('stiskni G');
    makeCheckpoint(s);
    expect(creatureGuide(parseGame(serializeGame(s)))).toEqual(creatureGuide(s));
  });
  it.each(['bell', 'gnaw', 'gloom', 'crest'])('describes the actual preference, discovery and companion body of %s', species => {
    const s = creatureStageFixture('biped', 481516, true), life = s.creatureStage!;
    const profile = creatureSpeciesProfile(s, species)!, n = life.nests.find(n => n.species === species)!;
    const c = s.world.creatures.find(c => c.id === n.residents[0])!;
    s.player.pos = { ...c.pos }; s.world.obstacles = [];
    // The discovery fixture omits some organs. This preference must still be a
    // known, concrete social action even if a shared alternative is requested.
    expect(['sing', 'dance', 'charm', 'pose']).toContain(profile.preference);
    expect(startEncounter(s, { stage: 2, kind: 'creature', id: c.id })).toBe(true);
    if (species !== 'crest') expect(life.encounter!.requested).toBe(profile.preference);
    life.discovery!.parts = []; rewardSpeciesDiscovery(s, species, 'friend');
    expect(life.discovery!.parts[0].part).toBe(profile.reward);
    expect(profile.name).toBe(worldSpecies(s.world, species).name);
    expect(profile.companion).toContain(worldSpecies(s.world, species).speed.toFixed(1));
  });
});
