import { escapeHtml as esc } from './creature-library';

export interface CommandTip {
  now:string;
  why:string;
  unlock:string;
  action?:string;
}

export function commandTip(kind:'tribe'|'machine', tip:CommandTip) {
  const title=kind==='tribe'?'kmene':'strojové etapy';
  return `<div class="${kind}-guidance command-tip" aria-label="Další krok ${title}" data-suggest="${esc(tip.action??'')}">
    <div><span>Co teď</span><strong>${esc(tip.now)}</strong></div>
    <details id="${kind}-reason" data-preserve-open>
      <summary>Proč? <i aria-hidden="true">⌃</i></summary>
      <div class="tribe-popover"><p><span>Proč</span>${esc(tip.why)}</p><p><span>Odemkneš</span>${esc(tip.unlock)}</p></div>
    </details>
  </div>`;
}

/** Lead to the real, priced control, through as many closed drawers as needed.
 * Never click it for the player, move focus, or change panel preferences. */
export function highlightCommand(root:HTMLElement, planning:boolean) {
  const last=root.querySelector<HTMLElement>('[data-suggested]');
  const tip=root.querySelector<HTMLElement>('.command-tip');
  const intent=tip?.dataset.suggest;
  const action=intent==='plan:work'?(planning?intent:'plan'):planning?undefined:intent;
  let next:HTMLElement|null=null;
  if(action&&!root.querySelector('.chief-panel,.music-encounter,.domestication')){
    next=root.querySelector<HTMLElement>(`[data-action="${CSS.escape(action)}"]:not(:disabled)`);
    if(next) {
      const closures:HTMLDetailsElement[]=[];
      for(let node=next.parentElement;node&&node!==root;node=node.parentElement){
        if(node instanceof HTMLDetailsElement&&!node.open)closures.push(node);
      }
      if(closures.length)next=closures.at(-1)!.querySelector(':scope > summary');
    }
  }
  if(last===next)return;
  last?.removeAttribute('data-suggested');
  next?.setAttribute('data-suggested','');
}

/** Floating menus can cover resources and the camp button. Leave docked
 * panels, the current submenu and the player's saved layout alone. */
export function closeCommandMenus(root:HTMLElement,keyboard=false,inside?:EventTarget|null){
  const menus=root.querySelectorAll<HTMLElement>('details[open] > .tribe-popover, details[open] > .machine-popover');
  for(const menu of menus){
    const details=menu.parentElement as HTMLDetailsElement;
    if(inside instanceof Node&&details.contains(inside))continue;
    if(keyboard&&details.contains(document.activeElement))
      details.querySelector<HTMLElement>(':scope > summary')?.focus({preventScroll:true});
    details.open=false;
  }
  return menus.length>0;
}
