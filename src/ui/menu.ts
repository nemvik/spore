import { cameraButton } from './field-camera';
import { CHAPTERS } from '../game/content';
import type { SaveSummary } from '../game/persistence';
import { COPY } from './copy.cs';
import { escapeHtml as esc } from './creature-library';

/** Saved games have already been validated and ordered by loadGames. */
export function mainMenuMarkup(saves: readonly SaveSummary[], brand: string, error = '', blocked = false): string {
  const latest = saves[0];
  return `<div class="menu-shade"></div><header class="topbar">${brand}<div class="toolbar">${cameraButton(true)}<button class="icon-btn" data-action="theme" title="Přehrát úvodní motiv" aria-label="Přehrát úvodní motiv" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5 21 2v15a3 3 0 1 1-2-2.83V7l-9 2.1V19a3 3 0 1 1-2-2.83z"/></svg></button><button class="icon-btn" data-action="help" title="${COPY.howToPlay}" aria-label="${COPY.howToPlay}">?</button><button class="icon-btn" data-action="pause" title="${COPY.settings}" aria-label="${COPY.settings}">⚙</button></div></header>
  <main class="menu-copy menu-refined"><div class="eyebrow">Paměť přílivu</div><h1>Lumavora</h1><p class="intro">Každý oceán začíná kapkou.</p>
  ${latest ? `<button class="primary menu-continue" data-action="load:${esc(latest.id)}"><span>Pokračovat v linii<strong>${esc(latest.name)}</strong><small>${esc(CHAPTERS[latest.stage].short)} · generace ${latest.generation}</small></span><span aria-hidden="true">↗</span></button>` : ''}
  <div class="menu-play-actions"><button class="${latest ? 'secondary' : 'primary'}" data-action="new" id="start-btn"><span>${COPY.newGame}</span><span class="launch-arrow" aria-hidden="true">→</span></button>${saves.length ? `<button class="secondary" data-action="saves">${COPY.myLineages} <span>${saves.length}</span></button>` : ''}</div>
  <details class="menu-library"><summary>Knihovny výtvorů <span>4 dílny ▾</span></summary><div class="menu-library-grid">${[['library','◎','Tvorové'],['building-open','⌂','Budovy'],['vehicle-open','▰','Vozidla'],['ship-open','✧','Lodě']].map(([action,icon,label])=>`<button class="secondary" data-action="${action}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div></details>
  <div class="menu-seed"><label class="tiny" for="seed">${COPY.seedHeading}</label><input id="seed" type="number" min="0" max="4294967295" value="481516" aria-label="${COPY.seedLabel}"><button class="icon-btn" data-action="random-seed" title="${COPY.newSeed}" aria-label="${COPY.newSeed}">⟳</button></div>${blocked ? '<p class="error" role="alert">Prohlížeč blokuje ukládání. Před odchodem ulož rozehranou hru přes Esc → Export linie.</p>':''}${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}</main>
  <div class="hero-caption"><div class="eyebrow">01 &nbsp; / &nbsp; 06</div><div class="line"></div><h3>První nádech</h3></div><footer class="menu-footer"><span>${COPY.menuGenre}</span><span>${blocked?'Dočasná hra · export do souboru':COPY.localDevice}</span><a class="support-link" href="https://buymeacoffee.com/nemvik" target="_blank" rel="noopener noreferrer" title="${COPY.supportDevelopmentHint}">${COPY.supportDevelopment} <span aria-hidden="true">☕</span></a><button data-action="saves" class="menu-import">${COPY.importLineage}</button></footer>`;
}
