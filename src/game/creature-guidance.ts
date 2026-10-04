import { getAdaptation } from './adaptation-catalog';
import { partDiscovered, type DiscoveryPart } from './creature-discovery';
import { activeCreatureStage, creatureIntelligence, encounterTarget, packCapacity, SPECIES_ACTION_LABELS } from './creature-stage';
import type { SocialAction } from './creature-stage-types';
import { lineBlocked } from './interactions';
import { worldSpecies } from './npc-genome';
import { distance, horizontalDistance } from './random';
import type { FeedSelection, GameState } from './types';

const personalities: Record<string, { temperament: string; preference: SocialAction; reward: DiscoveryPart }> = {
  bell: { temperament: 'Zpěvavý sběrač řas a nektaru.', preference: 'sing', reward: 'antenna' },
  gnaw: { temperament: 'Nenasytný býložravec; tanec pomáhá získat jeho důvěru.', preference: 'dance', reward: 'spines' },
  gloom: { temperament: 'Sběrač zbytků a nektaru citlivý na okouzlení.', preference: 'charm', reward: 'recycler' },
  crest: { temperament: 'Masozravý lovec; respekt získává výraznou pózou.', preference: 'pose', reward: 'toxin' },
};

/** Describe the installed body, including library replacements, rather than assumed combat stats. */
export function creatureSpeciesProfile(s: GameState, species: string) {
  const personality = personalities[species]; if (!personality) return null;
  const body = worldSpecies(s.world, species);
  return {
    ...personality,
    name: body.name,
    preferenceLabel: SPECIES_ACTION_LABELS[personality.preference],
    rewardLabel: s.creatureStage?.discovery ? `${getAdaptation(personality.reward).name}${partDiscovered(s, personality.reward) ? ' (již znáš)' : ''}` : 'Objevy částí nejsou v této linii aktivní.',
    companion: `Pomoc při odpovědi +0,35 · zásah ${Math.round((body.damage ?? 5) * 10) / 10} · zdraví ${body.maxHealth ?? (species === 'crest' ? 48 : 36)} · rychlost ${body.speed.toFixed(1)} m/s`,
  };
}

export interface CreatureGuide { now: string; why: string; unlock: string }

/** Contextual milestones come from existing progress, so old saves need no tutorial flags. */
export function creatureGuide(s: GameState, selection?: FeedSelection | null, combat = false): CreatureGuide | null {
  const life = activeCreatureStage(s); if (!life) return null;
  const progress = creatureIntelligence(s);
  if (life.completed) return { now: 'Zvol „Založit kmen“.', why: 'Tři vyřešená hnízda završila život druhu.', unlock: 'Vedení potomků, stavby a vztahy se sousedními kmeny.' };
  if (life.guards.some(g => g.target === -1)) return { now: 'Uhni ze zářícího kruhu; Shift + pohyb pomůže ustoupit.', why: 'Obránce připravuje úder do označeného místa.', unlock: 'Bezpečný prostor pro vlastní akci nebo návrat k hnízdu.' };
  if (life.encounter) return { now: `Odpověz: ${SPECIES_ACTION_LABELS[life.encounter.requested]} · zvýrazněná klávesa 1–4.`, why: 'Správná odpověď posune setkání; blízká smečka pomáhá.', unlock: life.nests.find(n => n.species === life.encounter!.species)?.outcome ? 'Obnovené přátelství umožní nábor; odměna za hnízdo se neopakuje.' : 'Přátelství umožní nábor a přidá inteligenci.' };
  if (progress >= 3) {
    const home = s.world.landmarks[0].pos, gap = horizontalDistance(s.player.pos, home);
    return { now: gap <= 11 ? 'Ve vlastním hnízdě stiskni G a poté zvol „Založit kmen“.' : `Vrať se k vlastnímu hnízdu ◇ (${Math.ceil(gap)} m). G funguje do 11 m.`, why: 'Tři hnízda už dala druhu potřebnou inteligenci.', unlock: 'Kmen zdědí tvé tělo a bonus diplomacie či boje podle této cesty.' };
  }
  if (combat) {
    const target = selection?.kind === 'creature' && selection.stage === 2 ? s.world.creatures.find(c=>c.id===selection.id&&c.health>0) : null;
    const nest = target && life.nests.find(n=>n.residents.includes(target.id));
    if (target && life.pack.includes(target.id)) return { now: 'Člen smečky není protivník. Vyber jiného tvora.', why: 'Smečka bojuje po tvém boku.', unlock: 'Dostupné útoky se ukážou pro vybraného protivníka.' };
    return { now: target ? 'Použij dostupný útok 1–4. Shift + pohyb umožní ustoupit.' : 'Klikni na protivníka; bez výběru se neútočí.', why: nest?.relationship! >= 60 ? 'Útok zruší přátelství a propustí členy tohoto druhu.' : 'Každý útok potřebuje energii, dosah a dokončenou obnovu.', unlock: nest ? nest.outcome ? 'Hnízdo je už zapsané; další boj nepřidá inteligenci.' : 'Poražení obou obránců: +12 DNA, inteligence a místo smečky.' : 'Inteligenci získáš u obránců hnízd, ne lovem náhodných tvorů.' };
  }
  const target = encounterTarget(s, selection);
  const friends = life.nests.filter(n => n.relationship >= 60 && n.residents.some(id => !life.pack.includes(id) && s.world.creatures.some(c => c.id === id && c.health > 0)));
  const friendly = friends.find(n => target && n.residents.includes(target.id)) ?? friends.sort((a, b) => horizontalDistance(a.pos, s.player.pos) - horizontalDistance(b.pos, s.player.pos))[0];
  if (friendly && !life.pack.length && packCapacity(s) > 0) {
    const eligible = target && friendly.residents.includes(target.id);
    const ready = eligible && distance(s.player.pos, target.pos) <= 7 && !lineBlocked(s, s.player.pos, target.pos);
    return { now: ready ? 'První společník: stiskni R u vybraného přítele.' : `Vyber přítele ${worldSpecies(s.world, friendly.species).name}, přibliž se na 7 m s volným výhledem a stiskni R.`, why: 'Společník pomůže při setkání a brání tě před nepřáteli.', unlock: 'První místo smečky; další vyřešené hnízdo přidá další.' };
  }
  const selectedNest = target && life.nests.find(n => n.residents.includes(target.id));
  if (selectedNest && selectedNest.relationship <= -40) return { now: 'Pro smír nabídni u hnízda dar: 25 energie, do 8 m.', why: 'Nepřátelský druh odmítá setkání; dar obnoví ochotu naslouchat.', unlock: selectedNest.outcome ? 'Nové přátelství a nábor; odměna za hnízdo se neopakuje.' : 'Můžeš získat toto hnízdo přátelstvím místo boje.' };
  const next = selectedNest && !selectedNest.outcome ? selectedNest : life.nests.find(n => n.discovered && !n.outcome && n.residents.some(id => s.world.creatures.some(c => c.id === id && c.health > 0)));
  if (!next && life.nests.some(n => n.discovered && !n.outcome && !n.residents.length)) return { now: 'Obnov prázdné hnízdo darem: 25 energie, do 8 m.', why: 'Bez obyvatel nemůže začít setkání ani nábor.', unlock: 'Noví obyvatelé umožní získat další inteligenci.' };
  const profile = next && creatureSpeciesProfile(s, next.species);
  const reward = profile && life.discovery && !partDiscovered(s, profile.reward) ? `, část ${profile.rewardLabel}` : '';
  return {
    now: next ? `${progress ? 'Další hnízdo' : 'První přátelství'}: vyber ${profile?.name ?? 'souseda'}, dojdi na 9 m a stiskni V. Odpovídej 1–4.` : 'Najdi další hnízdo. Vyber obyvatele pro setkání nebo vědomě zvol boj.',
    why: progress ? `Zapsáno ${progress}/3 hnízd. Přátelství nebo poražení obránců přidá další inteligenci.` : 'Správné odpovědi získají přátelství; přítel se může přidat do smečky.',
    unlock: `+12 DNA${reward}, ${progress ? 'další' : 'první'} místo smečky; při 3/3 cesta ke kmeni.`,
  };
}
