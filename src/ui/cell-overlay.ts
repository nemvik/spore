import { Vector4, type PerspectiveCamera } from 'three';
import { getAdaptation } from '../game/adaptation-catalog';
import { activeCell } from '../game/cell-growth';
import { has } from '../game/genome';
import { journeyRequirements } from '../game/journey';
import type { GameState, FeedSelection, Genome } from '../game/types';
import { horizontalDistance } from '../game/random';
import { cellPrompt, cellPromptMarkup, type CellPrompt } from './cell-guide';
import { cellHud, needsCellMouth, type cellGuide } from './cell-growth';
import { hideObsoleteFeedToast } from './feed-toast';
import type { ForagingControls } from './foraging';
import { syncMarkup } from './sync-markup';

export function cellGuideToggle(enabled: boolean): string {
  return `<button class="cell-toggle" data-action="cell-guide" data-guided="${enabled}" title="${enabled ? 'Zobrazit mapu, všechny akce a statistiky' : 'Ukázat jeden krok a zvýraznit jeho cíl'}">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="3" width="16" height="14" rx="3"/><path d="M2 12h16M13 3v9"/></svg>
    <span>${enabled ? 'Celé rozhraní' : 'Průvodce'}</span></button>`;
}

/** Keep save, warning and error feedback. The focused panel already covers these milestones. */
function coveredByGuide(text: string) {
  return text.startsWith('Jez malé řasy ·') || text.startsWith('Nová potrava otevírá') || text.startsWith('Potrava drží tělo při životě.') ||
    text.startsWith('Sousto vyčerpáno. Plav') ||
    text.startsWith('Růst ') && text.includes('tělo zesílilo') || text.startsWith('Nová část:') && text.includes('Buněčná schránka');
}

export class CellOverlay {
  prompt?: CellPrompt;
  private pointer: HTMLElement;
  private label: HTMLElement;
  private player: HTMLElement;
  private vitals: HTMLElement;
  private objective: HTMLDetailsElement;
  private details: HTMLDetailsElement;
  private notes: HTMLElement;
  private point = new Vector4();

  constructor(private root: HTMLElement, reducedMotion: boolean) {
    root.insertAdjacentHTML('beforeend', `<div class="cell-pointer" aria-hidden="true" hidden>
      <span></span><svg viewBox="0 0 22 14"><path d="M1 1L11 5L21 1L11 13Z"/></svg>
    </div><div class="cell-player" aria-hidden="true" hidden>Tvoje buňka</div>`);
    this.pointer = root.querySelector('.cell-pointer')!;
    this.pointer.classList.toggle('still', reducedMotion);
    this.label = this.pointer.querySelector('span')!;
    this.player = root.querySelector('.cell-player')!;
    this.vitals = root.querySelector('.vitals')!;
    this.objective = root.querySelector<HTMLDetailsElement>('.objective')!;
    this.details = this.objective.querySelector<HTMLDetailsElement>('.hud-goal-details')!;
    this.notes = document.createElement('div');
    this.notes.className = 'cell-notes';
    this.notes.append(this.details.querySelector('#requirements')!, this.details.querySelector('button')!);
    this.details.append(this.notes);
    root.querySelector('#journey-title')!.setAttribute('role', 'status');
  }

  update(s: GameState, goal: NonNullable<ReturnType<typeof cellGuide>>, yaw: number, selection: FeedSelection | null, foraging: ForagingControls) {
    const prompt = cellPrompt(s, goal, yaw, selection, foraging);
    const title = this.root.querySelector('#journey-title')!;
    if (title.textContent !== prompt.title) title.textContent = prompt.title;
    syncMarkup(this.root.querySelector('#objective-next')!, cellPromptMarkup(prompt));
    this.root.querySelector('#requirements')!.innerHTML = cellHud(s, goal)!;
    this.prompt = prompt;
    this.pointer.dataset.phase = prompt.target === goal.target ? goal.phase : 'feed';
    this.player.hidden = s.player.distance > 1 || s.cellGrowth!.nutrition > 0;
    this.pointer.hidden = !prompt.target;
    this.pointer.classList.toggle('ready', !!prompt.action && !prompt.waiting);
    if (prompt.target) {
      const distance = Math.round(horizontalDistance(s.player.pos, prompt.target));
      this.label.textContent = prompt.marker + (prompt.action ? '' : ` · ${distance} m`);
    }
    const toast = this.root.querySelector<HTMLElement>('#toast')!, recent = s.messages.at(-1);
    // The single prompt replaces the regular interaction strip, including its range warnings.
    toast.hidden = !recent || s.world.time - recent.time >= 4 || coveredByGuide(recent.text)
      || hideObsoleteFeedToast(recent.text, s.world, null, null);
    if (recent && !toast.hidden) toast.textContent = recent.text;
  }

  /** Project after the camera has moved. A target behind the lens still gets an edge arrow. */
  position(camera: PerspectiveCamera, s: GameState) {
    if (!this.prompt?.target && this.player.hidden) return;
    const width = innerWidth, height = innerHeight;
    const bottom = this.objective.getBoundingClientRect().top;
    const notes = this.objective.open && this.details.open ? this.notes.getBoundingClientRect() : null;
    if (!this.player.hidden) {
      const p = s.player.pos;
      const {x, y, w} = this.point.set(p.x, p.y, p.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
      this.player.style.transform = `translate(${(1 + x / w) * width / 2}px, ${(1 - y / w) * height / 2}px)`;
    }
    const prompt = this.prompt, target = prompt?.target;
    if (!target) return;
    const shell = this.pointer.dataset.phase === 'tend';
    const point = this.point.set(target.x, target.y + (shell ? 1 : 0), target.z, 1)
      .applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    // Clamp in clip space before dividing, even as the lens passes the target.
    const x = point.x * width / 2, y = -point.y * height / 2;
    const limitX = Math.max(24, width / 2 - 100);
    const top = width <= 680 && !shell ? 140 : 160;
    const limitY = Math.max(30, y < 0 ? height / 2 - top : bottom - height / 2 - (shell ? 52 : 38));
    let scale = Math.max(.001, point.w, Math.abs(x) / limitX, Math.abs(y) / limitY);
    // On small windows the meters move above the player. Keep a visible ring
    // on its target and move only the caption when it would cover a meter.
    const vitals = width <= 900 && x < 0 ? this.vitals.getBoundingClientRect() : null;
    if (vitals && height / 2 + y / scale < vitals.bottom + 24) {
      scale = Math.max(scale, -x / Math.max(24, width / 2 - vitals.right - 100));
    }
    // Leave room for expanded notes only if the target would actually hit them.
    const clearance = y / scale > 10 ? 105 : shell ? 44 : 30;
    if (notes && notes.left > width / 2 && height / 2 + y / scale + clearance > notes.top) {
      scale = Math.max(scale, x / Math.max(24, notes.left - width / 2 - 100));
    }
    const edge = scale > point.w;
    const px = x / scale, py = y / scale;
    const below = !edge && py > 10 && height / 2 + py + (shell ? 105 : 92) < bottom;
    const nearVitals = vitals && width / 2 + px < vitals.right + 85 && height / 2 + py < vitals.bottom + (shell ? 105 : 92);
    const beside = !edge && !below && (nearVitals || py > 10 && Math.abs(px) < 100);
    this.pointer.classList.toggle('edge', edge);
    this.pointer.classList.toggle('below', below);
    this.pointer.classList.toggle('beside', beside);
    this.player.classList.toggle('left', (beside && !nearVitals) || px > 48);
    if (edge) this.pointer.style.setProperty('--direction', `${Math.atan2(y, x) - Math.PI / 2}rad`);
    this.pointer.style.transform = `translate(${width / 2 + px}px, ${height / 2 + py}px)`;
  }
}

/** Suggest one real control in the normal editor. Never commit a part or
 * inheritance, or change the player's chosen category on their behalf. */
export function guideBodyEditor(root: HTMLElement, s: GameState, draft: Genome) {
  const cell=activeCell(s);
  let installed:boolean, spec:ReturnType<typeof getAdaptation>;
  if(cell) {
    const first = cell.parts.length > 0 && cell.parts.every(p => p.usedGeneration === null);
    const needsMouth = needsCellMouth(s, draft);
    if (!first && !needsMouth && !needsCellMouth(s)) return;
    installed = !needsMouth && (!first || cell.parts.some(p => has(draft,p.part)));
    spec = getAdaptation(needsMouth || !first ? 'filter' : cell.parts[0].part);
  } else {
    if(s.stage!==1 || s.journey.legacy || !journeyRequirements(s).every(r=>r.met) ||
      has(s.player.genome,'legs')&&has(s.player.genome,'lungs'))return;
    installed=has(draft,'legs')&&has(draft,'lungs');
    spec=getAdaptation(has(draft,'legs')?'lungs':'legs');
  }
  const title = root.querySelector<HTMLElement>('.editor-heading h2')!;
  const card = root.querySelector<HTMLButtonElement>(`[data-action="add:${spec.id}"]`);
  const confirm = root.querySelector<HTMLButtonElement>('[data-action="confirm-editor"]')!;
  const target = installed ? confirm : card ?? root.querySelector<HTMLButtonElement>(`[data-action="category:${spec.category}"]`)!;
  title.classList.add('cell-editor-title');
  target.dataset.cellStep = installed ? (cell ? 'Potvrď novou generaci' : 'Potvrď tělo pro souš')
    : card ? `Přidej ${spec.name.toLocaleLowerCase('cs')}` : `Otevři záložku ${target.textContent}`;
  refreshBodyEditorGuide(root);
  if (card && (cell || !installed)) {
    card.querySelector('small')!.textContent = spec.description;
    root.querySelector('.category-tabs')!.after(card);
  }
  if (installed && cell) {
    const inheritance = root.querySelector('details:has([data-action^="cell-adaptation:"]:enabled)');
    if (inheritance) root.querySelector('.editor-right')!.prepend(inheritance);
  }
}

/** Revalidate the suggested button during live name, size and budget edits. */
export function refreshBodyEditorGuide(root: HTMLElement) {
  const next = root.querySelector<HTMLButtonElement>('[data-cell-step]');
  if (!next) return;
  const undo = root.querySelector<HTMLButtonElement>('[data-action="undo"]')!;
  const invalid = !!root.querySelector('[data-action="confirm-editor"]:disabled');
  undo.classList.toggle('cell-suggestion', invalid && !undo.disabled);
  next.classList.toggle('cell-suggestion', !invalid);
  root.querySelector('.cell-editor-title')!.textContent = invalid
    ? undo.disabled ? 'Zkontroluj návrh těla' : 'Vrať poslední změnu'
    : next.dataset.cellStep!;
}
