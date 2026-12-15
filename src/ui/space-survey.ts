import type { foreignSpecimenTargets } from '../game/space-expedition';
import { LIFE_PROFILES } from '../game/space-life';
import { escapeHtml as esc } from './creature-library';

type Targets = ReturnType<typeof foreignSpecimenTargets>;

/** Only individuals still living here count. After transport, death or a
 * birth the guide and the biology panel must describe the same population. */
export function localSurvey(targets: Targets) {
  const present = new Set(targets.map(({life}) => life.taxonKey));
  const seen = new Set(targets.filter(row => row.scanned).map(({life}) => life.taxonKey));
  return {present, seen, progress: `${seen.size}/${present.size}`};
}

const shortNames = {
  'small-plant': 'Řasy', 'medium-plant': 'Spóry', 'large-plant': 'Nektar',
  'herbivore-a': 'Zvonkonoš', 'herbivore-b': 'Žrout', 'predator': 'Predátor',
};

/** Targets arrive in increasing distance order. A checked tile revisits the
 * nearest scanned individual, even if a closer unscanned sibling exists. */
export function surveyMarkup(targets: Targets, selected: string | null, disabled: boolean) {
  if (!targets.length) return '';
  const {present, seen, progress} = localSurvey(targets);
  const items = LIFE_PROFILES.filter(p => present.has(p.key)).map(p => {
    const known = seen.has(p.key);
    const {life} = targets.find(t => t.life.taxonKey === p.key && t.scanned === known)!;
    return `<button data-action="space-focus:${esc(life.id)}" ${disabled?'disabled':''}
        aria-pressed="${selected === life.id}" aria-label="Zaměřit · ${esc(p.label)} · ${known?'prozkoumáno':'chybí sken'}">
      <span aria-hidden="true">${known?'✓':'○'}</span> ${shortNames[p.role]}</button>`;
  }).join('');
  return `<section class="space-survey" aria-label="Místní průzkum">
    <strong>${seen.size===present.size?'Všechny místní druhy':'Místní druhy'} · ${progress}</strong>
    <div>${items}</div>
    <p class="tiny">Klikni na druh nebo přímo na organismus v krajině. Drž K pro přiblížení. E zaplatí sken za 1 energii.</p>
  </section>`;
}
