import { getAdaptation } from '../game/adaptation-catalog';
import { bodyCollisionRadius } from '../game/body-shape';
import { activeCell, cellCanEat, cellScale, CELL_THRESHOLDS } from '../game/cell-growth';
import { reproductionProblem } from '../game/creature-discovery';
import { feedTarget, tendTarget, lineBlocked } from '../game/interactions';
import { steerToward } from '../game/navigation';
import { horizontalDistance } from '../game/random';
import { nearNest, statsFor, transitionStatus } from '../game/simulation';
import type { FeedSelection, GameState, Vec3 } from '../game/types';
import type { cellGuide } from './cell-growth';
import { escapeHtml as esc } from './creature-library';
import type { ForagingControls } from './foraging';

type Goal = NonNullable<ReturnType<typeof cellGuide>>;
export interface CellPrompt {
  title: string;
  hint: string;
  marker: string;
  target: Vec3 | null;
  keys: string[];
  action?: 'feed' | 'tend' | 'editor' | 'gate' | 'clear-target' | 'pause';
  waiting?: boolean;
}

/** Inverse of the camera-relative WASD transform used by inputState. */
export function swimKeys(from: Vec3, to: Vec3, yaw: number): string[] {
  const dx = to.x - from.x, dz = to.z - from.z;
  const x = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const z = dz * Math.cos(yaw) + dx * Math.sin(yaw);
  const keys = [], diagonal = Math.tan(Math.PI / 8);
  if (Math.abs(z) > Math.abs(x) * diagonal) keys.push(z < 0 ? 'W' : 'S');
  if (Math.abs(x) > Math.abs(z) * diagonal) keys.push(x < 0 ? 'A' : 'D');
  return keys;
}

/** Derived from the current save and the actual interaction gates, never a tutorial counter. */
export function cellPrompt(s: GameState, goal: Goal, yaw: number, selection: FeedSelection | null, foraging?: ForagingControls): CellPrompt {
  const p = s.player, cell = activeCell(s)!;
  const swim = (target: Vec3, marker: string, title: string, hint: string): CellPrompt => {
    const waypoint = steerToward(s.world, p.pos, target, bodyCollisionRadius(p.genome, 0) * cellScale(s), p.heading);
    const keys = swimKeys(p.pos, waypoint, yaw);
    if (lineBlocked(s, p.pos, target)) hint = 'Obepluj kámen a pokračuj ke značce.';
    else if (goal.phase === 'feed' && !cell.nutrition && keys.length) hint = `Drž ${keys.join(' + ')} a sleduj zlatou značku.`;
    return { title, hint, marker, target, keys };
  };
  if (foraging?.swimming && selection?.kind === 'food') {
    const food = feedTarget(s, selection);
    if (food && ['distance', 'ready', 'cooldown'].includes(food.reason) && food.distance <= 22 && !lineBlocked(s, p.pos, food.pos)) {
      return { title: 'Plavu k potravě', hint: 'Buňka si sama vezme jedno sousto.', target: food.pos, marker: 'Potrava', keys: [] };
    }
  }
  if (goal.phase === 'gate' && goal.target) {
    return transitionStatus(s).ready
      ? { title: 'Vpluj do útesů', hint: 'Tvoje linie pokračuje v další etapě.', marker: 'Odtok', target: goal.target, keys: ['G'], action: 'gate' }
      : swim(goal.target, 'Odtok', 'Doplavej k odtoku', 'Cesta k útesu je otevřená.');
  }
  if (goal.phase === 'tend' && goal.target) {
    const site = tendTarget(s);
    if (site?.kind === 'culture' && horizontalDistance(site.pos, goal.target) === 0 && site.distance <= site.range && site.reason !== 'blocked') {
      // The input controller accepts a single T even while finishing a bite.
      const waiting = !!foraging?.waitingForShell;
      return { title: waiting ? 'Otevírám schránku' : 'Prozkoumej schránku', hint: 'Uvnitř najdeš novou část těla.', marker: 'Schránka', target: goal.target,
        keys: ['T'], action: 'tend', waiting };
    }
    return swim(goal.target, 'Schránka', 'Připlav ke schránce', 'Buňka vyrostla. Schránka je teď otevřená.');
  }
  const repairing = goal.phase === 'mouth';
  const lowEnergy = goal.phase === 'editor' && p.energy < 25;
  if (repairing && p.energy < 25) {
    return { title: 'Chybí ústa i energie', hint: 'V pauze můžeš načíst starší hru.', marker: '', target: null, keys: ['Esc'], action: 'pause' };
  }
  if ((goal.phase === 'editor' || repairing) && goal.target && !lowEnergy) {
    const hint = repairing ? 'Bez úst nemůžeš jíst. Přidej filtrační věnec.' : `Nová část těla · ${getAdaptation(cell.parts[0].part).name}`;
    if (!nearNest(s)) return swim(goal.target, 'Kolébka', 'Vrať se ke kolébce', hint);
    const reason = reproductionProblem(s);
    return { title: 'Otevři editor těla', hint: reason ?? hint, marker: '', target: null, keys: ['Tab'], action: 'editor', waiting: !!reason };
  }

  const feeding = feedTarget(s, selection);
  const hint = lowEnergy ? 'K přestavbě potřebuješ 25 energie.'
    : cell.nutrition === 0 ? 'Podrž mezerník. Po dvou soustech vyrosteš.'
    : cell.nutrition === 1 ? 'Ještě jedno sousto a vyrosteš.'
    : `Cesta k útesu · ${cell.nutrition} ze ${CELL_THRESHOLDS[3]} soust`;
  if (feeding && ['ready', 'cooldown', 'distance', 'blocked'].includes(feeding.reason)) {
    const prey = feeding.kind === 'prey', marker = prey ? 'Kořist' : 'Potrava';
    if (feeding.ready || feeding.reason === 'cooldown') {
      return { title: prey ? 'Kousni kořist' : cell.nutrition === 0 ? 'Dej si první sousto' : 'Jez dál',
        hint: prey ? 'Po ulovení sněz maso.' : hint,
        target: feeding.pos, marker, keys: ['Mezerník'], action: 'feed', waiting: !feeding.ready };
    }
    return swim(feeding.pos, marker, prey ? 'Připlav ke kořisti' : 'Připlav k potravě', hint);
  }
  if (selection) {
    const reason = !feeding || feeding.reason === 'depleted' ? 'Tady už není co jíst.' : feeding.detail ?? 'Tenhle cíl teď nemůžeš sníst.';
    return { title: 'Zruš výběr cíle', hint: reason, marker: '', target: null, keys: ['Zrušit'], action: 'clear-target' };
  }
  // The actual mouth query is local. Beyond its range, point toward compatible food only.
  const diet = statsFor(p.genome).diet;
  const food = s.world.resources.filter(r => r.amount >= 1 && cellCanEat(s, r) && diet.includes(r.kind))
    .sort((a, b) => horizontalDistance(p.pos, a.pos) - horizontalDistance(p.pos, b.pos))[0];
  return food ? swim(food.pos, 'Potrava', 'Připlav k potravě', hint)
    : { title: 'Hledej potravu', hint: 'Prozkoumej okolí pomocí WASD.', marker: '', target: null, keys: [] };
}

export function cellPromptMarkup(prompt: CellPrompt): string {
  const { action, keys, waiting, hint } = prompt;
  const control = action
    ? `<button data-action="${action}" class="cell-key" ${waiting ? 'disabled' : ''} aria-label="${esc(prompt.title)} · ${esc(keys[0])}">${esc(keys[0])}</button>`
    : `<span class="swim-keys" role="img" aria-label="${keys.length ? 'Drž ' + esc(keys.join(' a ')) : 'Pohyb WASD'}">${['W', 'A', 'S', 'D'].map(key =>
      `<kbd class="${keys.includes(key) ? 'suggested' : ''}">${key}</kbd>`).join('')}</span>`;
  return `<div class="cell-control">${control}</div><p>${esc(hint)}</p>`;
}
