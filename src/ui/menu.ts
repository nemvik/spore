import { CHAPTERS } from '../game/content';
import type { SaveSummary } from '../game/persistence';
import { COPY } from './copy.cs';
import { escapeHtml as esc } from './creature-library';

/** Saved games have already been validated and ordered by loadGames. */
export function mainMenuMarkup(saves: readonly SaveSummary[], brand: string, error = ''): string {
  const latest = saves[0];
  return `<div class="menu-shade"></div><header class="topbar">${brand}<div class="toolbar"><button class="icon-btn" data-action="help" title="${COPY.howToPlay}" aria-label="${COPY.howToPlay}">?</button><button class="icon-btn" data-action="pause" title="${COPY.settings}" aria-label="${COPY.settings}">⚙</button></div></header>
  <main class="menu-copy menu-refined"><div class="eyebrow">${COPY.menuEyebrow}</div><h1>Lumavora<span style="color:var(--mint)">.</span></h1><p class="intro">${COPY.menuPromise}</p><p class="description">${COPY.menuDescription}</p>
  ${latest ? `<button class="primary menu-continue" data-action="load:${esc(latest.id)}"><span>Pokračovat v linii<strong>${esc(latest.name)}</strong><small>${esc(CHAPTERS[latest.stage].short)} · generace ${latest.generation}</small></span><span aria-hidden="true">↗</span></button>` : ''}
  <div class="menu-play-actions"><button class="${latest ? 'secondary' : 'primary'}" data-action="new" id="start-btn">${COPY.newGame}</button>${saves.length ? `<button class="secondary" data-action="saves">${COPY.myLineages} <span>${saves.length}</span></button>` : ''}</div>
  <details class="menu-library"><summary>Knihovny výtvorů <span>4 dílny ▾</span></summary><div class="menu-library-grid">${[['library','◎','Tvorové'],['building-open','⌂','Budovy'],['vehicle-open','▰','Vozidla'],['ship-open','✧','Lodě']].map(([action,icon,label])=>`<button class="secondary" data-action="${action}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div></details>
  <div class="menu-seed"><label class="tiny" for="seed">${COPY.seedHeading}</label><input id="seed" type="number" min="0" max="4294967295" value="481516" aria-label="${COPY.seedLabel}"><button class="icon-btn" data-action="random-seed" title="${COPY.newSeed}" aria-label="${COPY.newSeed}">⟳</button></div>${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}</main>
  <div class="hero-caption"><div class="line"></div><div class="eyebrow">${COPY.organismFirst}</div><h3>${COPY.heroTitle}</h3><span class="tiny">${COPY.heroCaption}</span></div><footer class="menu-footer"><span>${COPY.menuGenre}</span><span>${COPY.localDevice}</span><a class="support-link" href="https://buymeacoffee.com/nemvik" target="_blank" rel="noopener noreferrer" title="${COPY.supportDevelopmentHint}">${COPY.supportDevelopment} <span aria-hidden="true">☕</span></a><button data-action="saves" class="menu-import">${COPY.importLineage}</button></footer>`;
}
