import { activeCell, CELL_THRESHOLDS } from '../game/cell-growth';
import { activeCreatureStage, creatureIntelligence } from '../game/creature-stage';
import { worldSpecies } from '../game/npc-genome';
import { horizontalDistance } from '../game/random';
import { transitionRequirements, transitionStatus } from '../game/simulation';
import type { GameState } from '../game/types';
import { cellGuide } from './cell-growth';
import { escapeHtml } from './creature-library';
import { journeyGuide, targetLocation } from './journey-guide';

export function objectiveNextMarkup(s: GameState, guide: ReturnType<typeof journeyGuide> | ReturnType<typeof cellGuide>, yaw = 0): string {
  const life = activeCreatureStage(s);
  if (life) {
    const ready = creatureIntelligence(s) >= 3;
    const nest = life.nests.filter(n => n.discovered && !n.outcome).sort((a, b) => horizontalDistance(s.player.pos, a.pos) - horizontalDistance(s.player.pos, b.pos))[0];
    const home = s.world.landmarks.find(l => l.kind === 'nest');
    const target = ready ? home?.pos : nest?.pos;
    return `<p>${ready ? 'Vrať se do vlastního hnízda ◇ a stiskni G.' : nest ? `Navštiv ${escapeHtml(worldSpecies(s.world, nest.species).name)}. Získej přátelství klávesou V nebo přepni na boj klávesou B.` : 'Prozkoumej okolí a najdi sousední hnízdo. S jeho obyvateli se můžeš spřátelit nebo bojovat.'}</p>${target ? `<div class="quest-location">${escapeHtml(targetLocation(s.player.pos, target))}</div>` : ''}`;
  }
  if (guide) {
    const cell = activeCell(s);
    const goal = CELL_THRESHOLDS[3];
    const growth = cell ? `<div class="growth-steps" role="meter" aria-label="Sousta pro růst"
      aria-valuemin="0" aria-valuenow="${cell.nutrition}" aria-valuemax="${goal}">${Array.from({ length: goal }, (_, i) =>
      `<i class="${i < cell.nutrition ? 'eaten' : ''}${CELL_THRESHOLDS.some(n => n === i + 1) ? ' tier' : ''}"></i>`).join('')}<span>${cell.nutrition} / ${goal}</span></div>`
      : `<span class="eyebrow">${escapeHtml(guide.step)}</span>`;
    let course = '';
    if (guide.target) {
      // The input transform rotates local WASD by yaw. Apply its inverse here
      // so the compass still tells the truth after a right-drag orbit.
      const dx = guide.target.x - s.player.pos.x, dz = guide.target.z - s.player.pos.z;
      const bearing = Math.round((Math.atan2(dx, -dz) + yaw) * 180 / Math.PI);
      const pointer = Math.hypot(dx, dz) < 3 ? '◎' : `<span aria-hidden="true" class="quest-bearing" style="transform:rotate(${bearing}deg)">↑</span>`;
      course = `<div class="quest-location">${pointer} Cíl na mapě · ${escapeHtml(guide.location).replace(/([QC]) (↑|↓)/g,'$1\u00a0$2')}</div>`;
    }
    return `<div class="quest-next">${growth}<p>${escapeHtml(guide.instruction)}</p>${course}</div>`;
  }
  if (s.stage === 2 && s.journey.legacy && !s.campaign.won && !transitionStatus(s).ready) {
    return '<p>Zvol cestu proti suchu: obnov prameny, zastav žrouty nebo převeď partnery do útočiště. Postup jednotlivých cest najdeš v Podrobnostech.</p>';
  }
  const next = transitionRequirements(s).find(r => !r.met);
  return `<p>${escapeHtml(next ? `${next.label} · ${next.value}` : transitionStatus(s).detail)}</p>`;
}
