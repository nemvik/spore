import { activeCell, CELL_THRESHOLDS, cellTier, cellOpeningReady } from '../game/cell-growth';
import { horizontalDistance } from '../game/random';
import { journeyRequirements } from '../game/journey';
import { getAdaptation } from '../game/adaptation-catalog';
import { targetLocation } from './journey-guide';
import type { GameState, Vec3 } from '../game/types';

// A legal cell body can have a default diet but no mouth to take a bite.
export function needsCellMouth(s: GameState, body = s.player.genome) {
  const cell = activeCell(s);
  return !!cell && cell.nutrition < CELL_THRESHOLDS[3] && !body.parts.some(p => getAdaptation(p.kind).category === 'feeding');
}

export function cellGuide(s: GameState) {
  const cell = activeCell(s);
  if (!cell) return null;
  const tier = cellTier(s);
  const step = `Růst ${tier} / 3 · ${cell.nutrition} / ${CELL_THRESHOLDS[Math.min(3, tier + 1)]} soust`;
  const goal = (phase: 'feed' | 'tend' | 'editor' | 'mouth' | 'gate', title: string, instruction: string, target: Vec3 | null, done: string) => ({
    phase, title, step, instruction, target, location: target ? targetLocation(s.player.pos, target) : '', done,
  });
  if (cellOpeningReady(s) || journeyRequirements(s).every(r => r.met)) {
    const gate = s.world.landmarks.find(l => l.kind === 'gate')!;
    return goal('gate', 'Útes je otevřený', 'Doplavej k severnímu odtoku △ a stiskni G.', gate.pos, 'Další schránky a porosty jsou dobrovolné.');
  }
  if (needsCellMouth(s)) {
    const home = s.world.landmarks.find(l => l.kind === 'nest')!;
    return goal('mouth', 'Přidej ústa', 'U kolébky otevři editor klávesou Tab a v části Potrava přidej filtrační věnec.', home.pos, 'Pak můžeš znovu jíst a růst.');
  }
  const rebuilt = cell.parts.some(p => p.usedGeneration !== null);
  if (!rebuilt) {
    const unused = cell.parts[0];
    if (unused) {
      const home = s.world.landmarks.find(l => l.kind === 'nest')!;
      return goal('editor', 'Přestav se', `U kolébky ◇ otevři editor klávesou Tab. Přidej novou část „${getAdaptation(unused.part).name}“.`, home.pos, 'Potvrď novou generaci. Objev ti zůstane i po změně těla.');
    }
    const site = cell.sites.filter((site, i) => !site.collected && i < tier)
      .sort((a, b) => horizontalDistance(s.player.pos, a.pos) - horizontalDistance(s.player.pos, b.pos))[0];
    if (site) return goal('tend', 'Objev část', 'Připlav ke schránce ✧ a stiskni T.', site.pos, 'Uvnitř najdeš část pro své tělo.');
  }
  return goal('feed', 'Sním → vyrostu', 'Klikni na malé sousto nebo plav pomocí WASD a drž mezerník.', null,
    rebuilt ? 'Po sedmi soustech se otevře cesta k útesu.' : 'Po dvou soustech vyrosteš a otevřeš první schránku.');
}

export function cellHud(s: GameState, guide = cellGuide(s)) {
  if (!guide) return null;
  return `<p class="tiny">${guide.step}</p><p>${guide.instruction}</p>${guide.location ? `<p class="tiny">${guide.location}</p>` : ''}<p class="tiny">${guide.done}</p>`;
}
