import { expect, it } from 'vitest';
import { creatureStageFixture } from './fixtures/creature-stage';
import { creatureStageControlsMarkup, creatureStageMarkup, creatureTargetMarkup } from '../src/ui/creature-stage';
import { FOOD_LABEL } from '../src/game/content';

it('keeps a cleared target empty even with a nearby resident and marks food as food', () => {
  const s = creatureStageFixture(), n = s.creatureStage!.nests[0];
  const c = s.world.creatures.find(c => c.id === n.residents[0])!;
  c.pos = { ...s.player.pos, x: s.player.pos.x + 2 };
  expect(creatureTargetMarkup(s, true, null)).toContain('Žádný vybraný cíl');
  const food = s.world.resources.find(r => r.amount >= 1)!;
  const html = creatureTargetMarkup(s, false, { stage: 2, kind: 'food', id: food.id });
  expect(html).toContain(FOOD_LABEL[food.kind]);
  expect(html).toContain('mezerník = jíst');
  expect(html).not.toContain('Cíl už není dostupný');
});

it('distinguishes the explicit target, pack member and stale selection', () => {
  const s = creatureStageFixture(), n = s.creatureStage!.nests[0], id = n.residents[0];
  const selection = { stage: 2, kind: 'creature', id } as const;
  n.relationship = 80;
  expect(creatureTargetMarkup(s, true, selection)).toContain('Útok zruší přátelství');
  s.creatureStage!.pack.push(id);
  expect(creatureTargetMarkup(s, true, selection)).toContain('Člen tvé smečky');
  expect(creatureTargetMarkup(s, true, selection)).not.toContain('Útok zruší přátelství');
  s.world.creatures.find(c => c.id === id)!.health = 0;
  expect(creatureTargetMarkup(s, true, selection)).toContain('Cíl už není dostupný');
});

it('uses actual nest, wild and alpha health maxima', () => {
  const s = creatureStageFixture(), nest = s.creatureStage!.nests.find(n => n.species === 'crest')!;
  const c = s.world.creatures.find(c => c.id === nest.residents[0])!;
  const selection = { stage: 2, kind: 'creature', id: c.id } as const;
  expect(creatureTargetMarkup(s, true, selection)).toContain('/ 48 ♥');
  nest.residents = nest.residents.filter(id => id !== c.id); c.health = 55;
  expect(creatureTargetMarkup(s, true, selection)).toContain('55 / 55 ♥');
});

it('collapses dossiers by default and removes contact controls in combat', () => {
  const s = creatureStageFixture();
  const dossier = creatureStageMarkup(s, true, null);
  expect(dossier.match(/name="creature-dossier"/g)).toHaveLength(2);
  expect(dossier).not.toMatch(/<details[^>]*\sopen(?:\s|>)/);
  expect(creatureStageControlsMarkup(s, true, null)).not.toContain('data-action="species-recruit"');
  expect(creatureStageControlsMarkup(s, false, null)).toContain('data-action="species-recruit"');
});

it('guides combat without promising intelligence for random prey', () => {
  const s=creatureStageFixture(), html=creatureStageMarkup(s,true,null);
  expect(html).toContain('Klikni na protivníka');
  expect(html).toContain('ne lovem náhodných tvorů');
});
