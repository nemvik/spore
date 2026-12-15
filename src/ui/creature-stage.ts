import { FOOD_LABEL } from '../game/content';
import { escapeHtml } from './creature-library';
import { worldSpecies } from '../game/npc-genome';
import { discoveryMarkup } from './creature-discovery';
import { isAlpha, socialGoal } from '../game/creature-discovery';
import { ECHO_BONUS, SOCIAL_TIMING, socialBeat, activeCreatureStage, creatureIntelligence, encounterTarget, nestForResident, packCapacity, speciesAbilities, speciesNest, SPECIES_ACTION_LABELS, speciesActionAvailability, encounterAvailability, reconcileNestAvailability } from '../game/creature-stage';
import { creatureGuide, creatureSpeciesProfile } from '../game/creature-guidance';
import { COMBAT_ACTIONS, SOCIAL_ACTIONS } from '../game/creature-stage-types';
import { distance, horizontalDistance } from '../game/random';
import { lineBlocked } from '../game/interactions';
import type { Creature, FeedSelection, GameState } from '../game/types';
import type { CreatureStageState, SpeciesNest } from '../game/creature-stage-types';

export const creatureRelation = (relationship: number) => relationship >= 60
  ? { kind: 'friendly', label: 'Přátelští', symbol: '♥' }
  : relationship <= -40 ? { kind: 'hostile', label: 'Nepřátelští', symbol: '⚔' }
  : { kind: 'neutral', label: 'Neutrální', symbol: '○' };

export interface CreatureRecruitment {
  target: Creature | null;
  nest: SpeciesNest | null;
  kind: 'none' | 'wild' | 'member' | 'resident';
  ready: boolean;
  reason: string;
}

/** Mirror the real R action, including residents rather than merely matching species. */
export function creatureRecruitment(s: GameState, selection: FeedSelection | null): CreatureRecruitment {
  const life = activeCreatureStage(s);
  const selected = selection?.stage === 2 && selection.kind === 'creature'
    ? s.world.creatures.find(c => c.id === selection.id && c.health > 0) : null;
  const target = life ? selected ?? encounterTarget(s, selection) : null;
  const nest = target ? nestForResident(s, target.id) ?? null : null;
  const result = (kind: CreatureRecruitment['kind'], reason: string, ready = false) => ({ target, nest, kind, ready, reason });
  if (!life || !target) return result('none', 'Vyber obyvatele hnízda. V naváže přátelství, R nabere přítele.');
  if (life.pack.includes(target.id)) return result('member', 'Už je ve tvé smečce. Propustit ho můžeš v přehledu smečky.');
  if (!nest) return result('wild', 'Volně žijící tvor. Do smečky lze nabrat jen obyvatele přátelského hnízda.');
  if (nest.relationship <= -40) return result('resident', 'Nepřátelský druh. Ustup a nabídni usmíření u hnízda za 25 energie.');
  if (nest.relationship < 60) return result('resident', 'Nejdřív přátelství: V zahájí setkání, 1–4 odpovídá.');
  if (life.pack.length >= packCapacity(s)) return result('resident', packCapacity(s) >= 3
    ? 'Smečka je plná (nejvýše 3). Propusť člena v přehledu smečky.'
    : 'Smečka je plná. Propusť člena nebo vyřeš další hnízdo pro větší kapacitu.');
  if (distance(s.player.pos, target.pos) > 7) return result('resident', 'Přítel je daleko. Přibliž se na 7 m pro nábor.');
  if (lineBlocked(s, s.player.pos, target.pos)) return result('resident', 'Cestu k příteli zakrývá překážka. Najdi volný výhled.');
  return result('resident', 'Přítel je v dosahu. R ho přidá do smečky.', true);
}

/** A selected target stays separate from the optional nest dossier. */
export function creatureTargetMarkup(s: GameState, combat: boolean, selection: FeedSelection | null, notice = '') {
  const life = activeCreatureStage(s); if (!life) return '';
  if (selection?.kind === 'food' && selection.stage === 2) {
    const food=s.world.resources.find(r=>r.id===selection.id&&r.amount>=1);
    return `<div class="species-target panel target-empty"><strong>${food?escapeHtml(FOOD_LABEL[food.kind]):'Potrava už není dostupná'}</strong><small>${food?`${Math.floor(food.amount)} porcí · ${Math.round(horizontalDistance(s.player.pos,food.pos))} m · mezerník = jíst`:'Vyber další potravu nebo tvora.'}</small><button data-action="species-clear" aria-label="Zrušit výběr cíle">Zrušit výběr · Esc</button></div>`;
  }
  const id = selection?.kind === 'creature' && selection.stage === 2 ? selection.id : life.encounter?.target;
  const target = s.world.creatures.find(c => c.id === id && c.health > 0);
  if (!target) return `<div class="species-target panel target-empty" ${!notice&&!selection&&!combat?'data-unselected':''}><strong>${selection ? 'Cíl už není dostupný' : 'Žádný vybraný cíl'}</strong><small>${escapeHtml(notice || 'Klikni na tvora. Útok vyžaduje vlastní výběr.')}</small></div>`;
  const nest = speciesNest(s, target.species), species = worldSpecies(s.world, target.species);
  const member = life.pack.includes(target.id), relation = creatureRelation(nest?.relationship ?? 0);
  const max = isAlpha(s,target.id)?96:species.maxHealth??(nestForResident(s,target.id)?target.species==='crest'?48:36:target.species==='crest'?55:32);
  return `<div class="species-target panel relation-${member ? 'friendly' : relation.kind}" data-target-id="${target.id}"><div class="target-heading"><strong>${species.libraryOrigin?'✦ Z knihovny · ':''}${isAlpha(s,target.id) ? '♛ Alfa · ' : ''}${escapeHtml(species.name)}</strong><button data-action="species-clear" aria-label="Zrušit výběr cíle" title="Zrušit výběr · Esc">×</button></div><div class="target-meta"><span>${member ? 'Člen tvé smečky' : relation.symbol + ' ' + relation.label} · ${Math.round(horizontalDistance(s.player.pos,target.pos))} m</span><b>${Math.max(0,Math.ceil(target.health))} / ${max} ♥</b></div><meter min="0" max="${max}" value="${Math.max(0,target.health)}" aria-label="Zdraví vybraného cíle"></meter>${combat && !member && nest && nest.relationship >= 60 ? '<small class="target-warning">Útok zruší přátelství a vyžene tento druh ze smečky.</small>' : ''}</div>`;
}

export function creatureStageMarkup(s: GameState, combat: boolean, selection: FeedSelection | null) {
  const life = activeCreatureStage(s); if (!life) return '';
  const progress = creatureIntelligence(s), guide = creatureGuide(s, selection, combat)!;
  return `<div class="species-progress"><span>Inteligence <b>${Math.min(3, progress)} / 3</b></span><span>Smečka <b>${life.pack.length} / ${packCapacity(s)}</b></span></div>
  <div class="species-guide" aria-label="Další krok"><p><b>Teď</b> ${escapeHtml(guide.now)}</p><p><b>Pomůže</b> ${escapeHtml(guide.why)}</p><p><b>Odemkne</b> ${escapeHtml(guide.unlock)}</p></div>
  <details class="species-dossier" name="creature-dossier" data-preserve-open><summary>Hnízda a vztahy <span>${life.nests.filter(n=>n.discovered).length} / ${life.nests.length} ▾</span></summary><div class="species-nests" aria-label="Současné vztahy s druhy">${life.nests.map(n => {
    const relation = creatureRelation(n.relationship), profile = creatureSpeciesProfile(s,n.species);
    const available = n.residents.filter(id => !life.pack.includes(id) && s.world.creatures.some(c => c.id === id && c.health > 0)).length;
    const gift = reconcileNestAvailability(s,n.species);
    return `<section><button data-action="species-focus:${n.species}" class="${n.discovered ? `relation-${relation.kind}` : ''}" title="${n.discovered ? `${relation.label} · vztah ${Math.round(n.relationship)}. Vybrat obyvatele hnízda.` : 'Najdi hnízdo v krajině.'}" ${n.discovered ? '' : 'disabled'}><span>${n.discovered ? (worldSpecies(s.world,n.species).libraryOrigin?'✦ Z knihovny · ':'')+escapeHtml(worldSpecies(s.world,n.species).name) : 'Neznámé hnízdo'}${n.discovered ? `<small class="relation-label">${relation.symbol} ${relation.label} · ${Math.round(n.relationship)}${relation.kind === 'friendly' ? ` · k náboru ${available}` : ''}</small>` : ''}</span><span class="nest-meta"><small>${Math.round(horizontalDistance(s.player.pos,n.pos))} m</small>${n.discovered && n.outcome ? '<small title="Hnízdo už přispělo k inteligenci; současný vztah se může měnit.">✓ Zapsáno</small>' : ''}</span></button>${n.discovered && profile ? `<p class="species-profile">${escapeHtml(profile.temperament)}<br>Oblíbené: <b>${escapeHtml(profile.preferenceLabel)}</b> · Objev: ${escapeHtml(profile.rewardLabel)}<br>${escapeHtml(profile.companion)}</p>` : ''}${n.discovered && (n.relationship<0 || !n.residents.length) ? `<button class="secondary wide species-reconcile" data-action="species-gift:${n.species}" title="${escapeHtml(gift.reason)}" ${gift.ready?'':'disabled'}>${n.residents.length?'Usmíření':'Obnovit hnízdo'} · 25 energie</button><small class="species-gift-reason">${escapeHtml(gift.reason)}</small>` : ''}</section>`;
  }).join('')}</div></details>
  <details class="species-dossier" name="creature-dossier" data-preserve-open><summary>Smečka a objevy <span>▾</span></summary>${life.pack.length ? `<div class="species-pack" aria-label="Tvoje smečka"><strong>Tvoje smečka</strong>${life.pack.map(id => { const c = s.world.creatures.find(c => c.id === id); return c ? `<button data-action="species-dismiss:${id}" title="Propustit společníka">${escapeHtml(worldSpecies(s.world,c.species).name)} · ${Math.ceil(c.health)} ♥ <span>Propustit ×</span></button>` : ''; }).join('')}</div>` : '<p class="tiny species-help">Smečku tvoří přátelé z hnízd. Každé vyřešené hnízdo přidá místo, nejvýše 3.</p>'}${discoveryMarkup(s)}<p class="tiny">Přátelství → kmenová diplomacie +15 %; predace → zásah +15 %; mix → obojí +7,5 %. ✓ označuje zapsané hnízdo, ne současné přátelství.</p></details>`;
}

/** Draw the window from the saved turn clock. Pausing never lets the beat drift. */
function responseMarkup(s:GameState,e:NonNullable<CreatureStageState['encounter']>){
  const beat=socialBeat(e),goal=socialGoal(s,e.target);
  const elapsed=Math.max(0,SOCIAL_TIMING.turn-e.remaining);
  const score=(n:number)=>String(Math.round(n*100)/100).replace('.',',');
  const bonus='+'+score(ECHO_BONUS);
  const phrase=beat==='echo'?'Teď v rytmu · '+bonus:beat==='listen'?'Bonus za '+score(Math.ceil((SOCIAL_TIMING.open-elapsed)*10)/10)+' s':'';
  const position=(100*elapsed/SOCIAL_TIMING.close).toFixed(2);
  const opening=100*SOCIAL_TIMING.open/SOCIAL_TIMING.close;
  const pulse=phrase?`<span class="echo-timing"><i aria-hidden="true" style="--at:${position}%;--open:${opening}%"></i>${phrase}</span>`:'';
  return `<div class="species-response" data-beat="${beat}">
    <span role="status"><kbd>${SOCIAL_ACTIONS.indexOf(e.requested)+1}</kbd> Odpověz: <b>${SPECIES_ACTION_LABELS[e.requested]}</b></span>
    <small>${Math.ceil(e.remaining)} s · ${score(e.progress)}/${goal} · omyly ${e.mistakes}/3</small>
    <meter min="0" max="${goal}" value="${e.progress}" aria-label="Průběh setkání"></meter>${pulse}
  </div>`;
}

export function creatureStageControlsMarkup(s: GameState, combat: boolean, selection: FeedSelection | null) {
  const life = activeCreatureStage(s); if (!life) return '';
  const abilities = speciesAbilities(s.player.genome), e = life.encounter, actions = combat ? COMBAT_ACTIONS : SOCIAL_ACTIONS;
  const recruitment = creatureRecruitment(s,selection), encounter = encounterAvailability(s,selection);
  const threatened = life.guards.some(g => g.target === -1);
  return `<div class="species-tray" data-combat="${combat}"${e&&!combat&&!threatened?' data-duet':''}>${threatened ? '<div class="species-danger" role="status">⚠ Chystá se úder! Uhni ze zářícího kruhu · Shift + pohyb = ústup.</div>' : combat && recruitment.nest?.relationship! <= -40 ? '<div class="species-danger">⚔ Nepřátelé · Shift + pohyb umožní ústup.</div>' : ''}
  ${e ? responseMarkup(s,e) : ''}
  <div class="species-mode"><button data-action="species-mode" aria-pressed="${combat}" title="${e&&!combat?'Ukončit setkání a přepnout na boj · B':'Přepnout společenský a bojový režim · B'}"><span>${combat ? '⚔ Boj' : '♫ Přátelství'}</span><small>B ⇄</small></button><span class="species-mode-hint">${combat ? 'Klikni na cíl → 1–4' : 'V · setkání → 1–4'}</span>${!combat && !e ? `<div class="species-contact"><button class="secondary${encounter.ready?' ready':''}" data-action="communicate" title="${escapeHtml(encounter.reason)}" ${encounter.ready?'':'disabled'}>V · Setkání</button><button class="secondary${recruitment.ready?' ready':''}" data-action="species-recruit" aria-describedby="species-recruit-reason" title="${escapeHtml(recruitment.reason)}" ${recruitment.ready?'':'disabled'}>R · Do smečky</button></div>` : ''}</div>
  <div class="species-actions">${actions.map((action,i)=>{const a=abilities[action],status=speciesActionAvailability(s,action,selection);return `<button data-action="species-action:${action}" ${status.ready?'':'disabled'} class="${e?.requested===action&&!combat?'requested':''}" title="${escapeHtml(status.reason)} · ${a.energy} energie · obnova ${a.recharge} s"><span><kbd>${i+1}</kbd>${SPECIES_ACTION_LABELS[action]}</span><small>${status.ready?`${a.energy} energie · připraveno`:escapeHtml(status.reason)}</small></button>`;}).join('')}</div>
  ${!combat&&!e?`<p id="species-recruit-reason" class="species-contact-hint">${escapeHtml(recruitment.nest?.relationship!>=60||recruitment.kind==='member'?recruitment.reason:encounter.reason)}</p>`:''}</div>`;
}

export function creatureStageEnding(s: GameState): string | null {
  const path = s.creatureStage?.completed;
  return path === 'social' ? 'Tvůj druh spojil sousedy přátelstvím. Společná řeč otevírá cestu ke kmeni.' : path === 'predator' ? 'Tvůj druh zvítězil nad obránci sousedních hnízd. Z územní převahy vzniká první kmen.' : path === 'mixed' ? 'Tvůj druh získal přátele i dobyté území. Tato smíšená historie pokračuje do kmene.' : null;
}

export { syncMarkup as syncCreatureStageMarkup } from './sync-markup';
