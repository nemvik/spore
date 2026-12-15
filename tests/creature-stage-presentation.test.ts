import { expect, it } from 'vitest';
import { CreatureStagePresentation, animateSpeciesResponse } from '../src/render/creature-stage';
import { creatureTargetMarkup, creatureRecruitment, creatureStageControlsMarkup, creatureStageMarkup } from '../src/ui/creature-stage';
import { creatureStageFixture } from './fixtures/creature-stage';
import { createGame } from '../src/game/simulation';
import { createSpeciesModel, disposeObject } from '../src/render/organism';
import { speciesById } from '../src/game/content';
import { recruitPack } from '../src/game/creature-stage';

it('draws real nests, inherited home bodies and finite, bounded cues without writing state',()=>{
  const s=creatureStageFixture(),view=new CreatureStagePresentation(),before=JSON.stringify(s);
  view.update(s,false);expect(view.group.visible).toBe(true);
  for(const n of s.creatureStage!.nests)expect(view.group.getObjectByName(`species-nest-${n.species}`)).toBeDefined();
  expect(view.group.getObjectByName('home-kin-0')).toBeDefined();
  const count=()=>{let result=0;view.group.traverse(()=>result++);return result;},initial=count();
  for(let i=0;i<100;i++)view.update(s,i%2===0);
  expect(count()).toBe(initial);view.group.updateMatrixWorld(true);
  view.group.traverse(node=>expect(node.matrixWorld.elements.every(Number.isFinite)).toBe(true));
  expect(JSON.stringify(s)).toBe(before);
  view.update(createGame(99),false);expect(view.group.visible).toBe(false);disposeObject(view.group);
});
it('keeps anatomical availability and requested response visible in action controls',()=>{
  const s=creatureStageFixture('quadruped');
  s.creatureStage!.encounter={species:'bell',target:s.creatureStage!.nests[0].residents[0],requested:'dance',round:0,progress:0,mistakes:0,remaining:12};
  const social=creatureStageControlsMarkup(s,false,null),combat=creatureStageControlsMarkup(s,true,null);
  expect(social).toContain('Odpověz: <b>Tanec</b>');expect(social).toMatch(/species-action:dance"[^>]*class="requested"/);
  expect(combat).toMatch(/species-action:strike" disabled/);expect(combat).toContain('Úder potřebuje ruce.');
  expect(creatureStageMarkup(s,false,null)).toContain('Inteligence');
});
it('shows the remaining rhythm window from the saved turn, without starting a second clock',()=>{
  const s=creatureStageFixture();
  const e={species:'bell' as const,target:s.creatureStage!.nests[0].residents[0],requested:'dance' as const,round:1,progress:1.75,mistakes:0,remaining:11};
  s.creatureStage!.encounter=e;
  const draw=()=>creatureStageControlsMarkup(s,false,null);
  expect(draw()).toContain('Bonus za 1,3 s');
  expect(draw()).toContain('--at:25.00%;--open:56.25%');
  e.remaining=9.75;
  expect(draw()).toContain('Teď v rytmu · +0,75');
  expect(draw()).toContain('1,75/');
  e.remaining=8;
  expect(draw()).not.toContain('echo-timing');
  e.remaining=11;
  e.mistakes=1;
  expect(draw()).not.toContain('echo-timing');
  expect(draw()).toContain('Odpověz: <b>Tanec</b>');
});
it('gives four distinct opponent reactions and honours reduced motion',()=>{
  const s=creatureStageFixture(),id=s.creatureStage!.nests[0].residents[0];
  const signatures=[];
  for(const action of ['sing','dance','charm','pose'] as const){
    const model=createSpeciesModel(speciesById('bell'));s.creatureStage!.cue={action,target:id,remaining:.85,success:true};
    animateSpeciesResponse(model,s,id,false);signatures.push([...model.position,...model.rotation.toArray(),...model.scale]);
    const reduced=createSpeciesModel(speciesById('bell'));animateSpeciesResponse(reduced,s,id,true);
    expect(reduced.position.length()).toBe(0);expect(reduced.rotation.z).toBe(0);expect(reduced.scale.x).toBe(1.1);
    disposeObject(model);disposeObject(reduced);
  }
  expect(new Set(signatures.map(v=>JSON.stringify(v))).size).toBe(4);
});

function recruitmentFixture() {
  const s = creatureStageFixture(), nest = s.creatureStage!.nests[0];
  const target = s.world.creatures.find(c => c.id === nest.residents[0])!;
  s.world.obstacles = [];
  target.pos = { ...s.player.pos, x: s.player.pos.x + 4 };
  nest.relationship = 80; nest.outcome = 'friend';
  const selection = { stage: 2, kind: 'creature', id: target.id } as const;
  return { s, nest, target, selection };
}

it('labels current relationships even when the recorded outcome says the opposite', () => {
  const { s, nest, selection } = recruitmentFixture();
  nest.relationship = -40;
  const html = creatureStageMarkup(s, false, selection);
  const row = html.match(/<button data-action="species-focus:bell"[^]*?<\/button>/)![0];
  expect(row).toContain('relation-hostile');
  expect(row).toContain('⚔ Nepřátelští · -40');
  expect(row).toContain('✓ Zapsáno');
  expect(row).not.toContain('♥');
  nest.relationship = 0; nest.outcome = 'predator';
  expect(creatureStageMarkup(s, false, selection)).toContain('○ Neutrální · 0');
  nest.relationship = 60;
  expect(creatureStageMarkup(s, false, selection)).toContain('♥ Přátelští · 60 · k náboru 2');
  const unknown = s.creatureStage!.nests[1];
  unknown.discovered = false; unknown.relationship = -100;
  const unknownRow = creatureStageMarkup(s, false, selection).match(/<button data-action="species-focus:gnaw"[^]*?<\/button>/)![0];
  expect(unknownRow).toContain('Neznámé hnízdo');
  expect(unknownRow).not.toContain('Nepřátelští');
});

it('offers recruitment only for an eligible real resident and reflects actual R recruitment', () => {
  const { s, target, selection } = recruitmentFixture();
  const before = JSON.stringify(s);
  expect(creatureRecruitment(s, selection)).toMatchObject({ kind: 'resident', ready: true, target: { id: target.id } });
  const html = creatureStageControlsMarkup(s, false, selection);
  expect(html.match(/<button[^>]*data-action="species-recruit"[^>]*>/)![0]).not.toContain('disabled');
  expect(html).toContain('Přítel je v dosahu');
  expect(JSON.stringify(s)).toBe(before);
  expect(recruitPack(s, selection)).toBe(true);
  expect(s.creatureStage!.pack).toContain(target.id);
  expect(creatureRecruitment(s, selection)).toMatchObject({ kind: 'member', ready: false });
  expect(creatureTargetMarkup(s, false, selection)).toContain('Člen tvé smečky');
  expect(creatureStageMarkup(s, false, selection)).toContain(`data-action="species-dismiss:${target.id}"`);
});

it('explains relation, capacity, distance and blocked sight without claiming unavailable recruitment is ready', () => {
  const { s, nest, target, selection } = recruitmentFixture();
  nest.relationship = 59;
  expect(creatureRecruitment(s, selection).reason).toContain('Nejdřív přátelství');
  nest.relationship = -40;
  expect(creatureRecruitment(s, selection).reason).toContain('usmíření');
  expect(creatureStageControlsMarkup(s, true, selection)).toContain('Shift + pohyb');
  nest.relationship = 80;
  s.creatureStage!.pack.push(nest.residents[1]);
  expect(creatureRecruitment(s, selection).reason).toContain('Smečka je plná');
  s.creatureStage!.pack = [];
  target.pos.x = s.player.pos.x + 8;
  expect(creatureRecruitment(s, selection).reason).toContain('Přibliž se na 7 m');
  target.pos.x = s.player.pos.x + 4;
  s.world.obstacles.push({ id: 12345, pos: { ...s.player.pos, x: s.player.pos.x + 2, y: s.player.pos.y - 1 }, radius: 1, height: 5, kind: 'rock' });
  expect(creatureRecruitment(s, selection).reason).toContain('překážka');
  const controls = creatureStageControlsMarkup(s, false, selection);
  expect(controls.match(/<button[^>]*data-action="species-recruit"[^>]*>/)![0]).toContain('disabled');
  expect(controls).toContain('Najdi volný výhled');
});

it('distinguishes wild animals of a friendly species from residents and never claims an existing member can be recruited', () => {
  const { s, nest, target, selection } = recruitmentFixture();
  nest.residents = nest.residents.filter(id => id !== target.id);
  expect(creatureRecruitment(s, selection)).toMatchObject({ kind: 'wild', nest: null, ready: false });
  expect(creatureRecruitment(s, selection).reason).toContain('Volně žijící tvor');
  expect(creatureStageControlsMarkup(s, false, selection).match(/<button[^>]*data-action="communicate"[^>]*>/)![0]).toContain('disabled');
  nest.relationship = 0;
  expect(creatureStageControlsMarkup(s, false, selection).match(/<button[^>]*data-action="communicate"[^>]*>/)![0]).not.toContain('disabled');
  expect(creatureStageControlsMarkup(s, false, selection).match(/<button[^>]*data-action="species-recruit"[^>]*>/)![0]).toContain('disabled');
  target.health = 0;
  expect(creatureRecruitment(s, selection)).toMatchObject({ kind: 'none', target: null, ready: false });
});

it('shows how to avoid an imminent attack even when no enemy is selected', () => {
  const { s, target } = recruitmentFixture();
  s.creatureStage!.guards.push({ id: target.id, target: -1, remaining: .7, aim: { ...s.player.pos } });
  const html = creatureStageControlsMarkup(s, true, null);
  expect(html).toContain('Chystá se úder!');
  expect(html).toContain('Uhni ze zářícího kruhu');
});
