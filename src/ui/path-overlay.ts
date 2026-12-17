import { Vector4, type Camera } from 'three';
import type { GameState } from '../game/types';
import { activeField } from '../game/planet-travel';
import { REEF_RATION_COST } from '../game/journey';
import { horizontalDistance } from '../game/random';
import { escapeHtml as esc } from './creature-library';
import { swimKeys } from './cell-guide';
import { gap, observer, Wayfinder } from './wayfinder';
import { syncMarkup } from './sync-markup';

const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 1 22 22 12 17 2 22Z" fill="currentColor"/></svg>';
const cycle = (label:string) => '<button data-action="route-next" title="Další cíl · L, předchozí · Shift + L"><kbd>L</kbd> '+label+'</button>';

export class PathOverlay {
  private point = new Vector4();
  private pin?:HTMLElement;
  private panel?:HTMLElement;
  private text = '';
  private reef = false;

  clear(root:HTMLElement) {
    this.pin?.remove();
    this.panel?.remove();
    this.panel=this.pin=undefined;
    this.text='';
    delete root.dataset.route;
    delete root.dataset.guidance;
  }

  update(root:HTMLElement,s:GameState,way:Wayfinder,yaw:number,focused:boolean,assistDepth=false) {
    const field=activeField(s);
    this.reef=s.stage===1 && !field && !s.space?.location;
    const goal=way.visible;
    const coast=s.stage===2 && !field && !s.space?.location;
    if (!way.count || (this.reef || coast) && !focused && !way.explicit) { this.clear(root);return; }
    const kind=this.reef && focused && goal ? 'reef' : coast ? 'coast' : s.space?.location ? 'space' : field ? 'field' : s.stage===5 ? 'planet' : 'other';
    if(focused && goal && (coast || this.reef))root.dataset.guidance=goal.kind;
    else delete root.dataset.guidance;
    root.dataset.route=kind;
    const inside=kind==='reef' || coast ? root.querySelector('.objective') : null;
    if (!this.panel || !root.contains(this.panel) || this.panel.parentElement!==(inside??root)) {
      this.panel?.remove();
      this.panel=document.createElement('div');
      this.panel.className='path-panel';
      this.panel.setAttribute('role','group');
      this.panel.setAttribute('aria-label','Navádění k cíli');
      if(inside)inside.querySelector(coast?'#requirements':'.hud-goal-details')!.before(this.panel);
      else root.append(this.panel);
      this.text='';
    }
    if (!this.pin || !root.contains(this.pin)) {
      this.pin=document.createElement('div');
      this.pin.className='path-pin';
      this.pin.setAttribute('aria-hidden','true');
      this.pin.innerHTML='<i></i><span>'+arrow+'<b></b></span>';
      root.append(this.pin);
    }
    this.pin.hidden=!goal || !!goal.civic || goal.founding==='here' || goal.id==='offer' || goal.kind==='home' && gap(s,goal.pos)<2;
    this.panel.classList.toggle('quiet',!goal);
    if (!goal) {
      this.text='';
      syncMarkup(this.panel,'<button data-action="route-next"><kbd>L</kbd> Ukázat cíl</button>');
      return;
    }
    const pos=observer(s), target=way.waypoint!, d=gap(s,goal.pos);
    const bearing=Math.atan2(target.x-pos.x,pos.z-target.z)+yaw;
    const dy=(s.space?.location||s.stage===1) ? target.y-pos.y : 0;
    const close=d<=goal.radius;
    const keys=horizontalDistance(pos,target)>1.5 ? swimKeys(pos,target,yaw) : [];
    const automatic=assistDepth && this.reef && keys.length>0;
    if(Math.abs(dy)>1.55&&!automatic)keys.push(dy>0?'Q':'C');
    const guide=goal.restoration;
    const moving=way.moving, ready=!!goal.key && !moving;
    const title=goal.ration!==undefined?'Odlákej lovce od pastvy':ready ? goal.hint : moving ? 'Vedení k cíli' : way.blocked ? 'Obejdi překážku' : goal.hint;
    const short=ready?goal.key:close?'◎':keys.join(' + ');
    const note=goal.civic||goal.founding==='here'?goal.name:goal.name + ' · '+Math.round(d)+' m';
    const offer=goal.site && !moving && (close || goal.site.action!=='society-panel')
      ? '<button class="path-offer" data-action="site:'+esc(goal.site.action)+'">'+esc(goal.site.label)+'</button>'
      : goal.dock
      ? '<button class="path-offer" data-action="ship-dock">Otevřít dílnu</button>'
      : goal.civic
      ? '<button class="path-offer" data-action="'+esc(goal.civic.action)+'">'+esc(goal.civic.label)+'</button>'
      : goal.rite&&goal.rite!=='approach'
      ? '<button class="path-offer" data-action="city-jump:reply">'+(goal.rite==='final'?'K závěru':'Zvolit odpověď')+'</button>'
      : goal.founding==='here'
      ? '<button class="path-offer" data-action="city-jump:name">Pojmenovat město</button>'
      : goal.ration!==undefined&&ready
      ? '<button class="path-offer" data-action="reef-gift:'+goal.ration+'">Sousto · −'+REEF_RATION_COST+' energie</button>'
      : guide?.action&&!moving
      ? '<button class="path-offer" data-action="restore:'+esc(guide.action)+'">'+esc(guide.label!)+'</button>' : '';
    const hold=close || offer || ready && goal.kind!=='sample' ? '' :
      '<button data-route-hold title="Drž K nebo toto tlačítko. Ruční pohyb má přednost."><kbd>K</kbd> '+(moving?'Pusť pro zastavení':'Drž pro cestu')+'</button>';
    const text=guide ? [guide.detail, close||offer?'':note].filter(Boolean).join(' · ') : kind==='reef'?title:note;
    const html=goal.visit?`<div class="path-copy"><strong>${esc(goal.name)}</strong>
        <span>Náměstí · ${Math.round(d)} m</span>${close?'':hold}</div>
      <div class="visit-options">
        <button data-action="city-jump:rites">Obřady${goal.visit.remaining!==undefined?' od '+goal.visit.remaining+' ◈':''}</button>
        <button data-action="city-jump:trade">Obchod${goal.visit.price!==undefined?' · '+goal.visit.price+' ◈':''}</button>
        ${cycle('Další cíl')}
      </div>`:`<span class="path-key${ready?' ready':''}"${goal.civic?' hidden':''}><i style="transform:rotate(${bearing}rad)">${arrow}</i>${esc(short)}</span>
      <div class="path-copy"><strong>${esc(kind==='reef'?note:title)}</strong>
        <span>${esc(text)}</span></div>
      <div class="path-buttons">${offer}${hold}${cycle(goal.ration!==undefined?'Ustoupit zdarma':goal.founding || goal.id.startsWith('carry-')?'Jiné místo':'Další cíl')}</div>`;
    if (this.text!==html) { syncMarkup(this.panel,html);this.text=html; }
    this.pin.dataset.kind=goal.kind;
    this.pin.classList.toggle('near',close||ready);
    this.pin.querySelector('b')!.textContent=goal.ration!==undefined?'Lovec · '+Math.round(d)+' m':ready ? goal.key+' · '+goal.hint
      : Math.round(d)+' m'+(Math.abs(dy)>1.55 ? automatic ? dy>0?' · Auto ↑':' · Auto ↓' : dy>0?' · Q ↑':' · C ↓':'');
    if(inside && kind==='reef') {
      const titleEl=inside.querySelector('#journey-title')!;
      titleEl.textContent=title;
      root.querySelectorAll('.actions [data-action]').forEach(button=>{
        const key=button.querySelector('kbd')?.textContent;
        button.classList.toggle('path-action',ready && (key===goal.key || key==='␣'&&goal.key==='Mezerník'));
      });
    }
  }

  /** Clamp before perspective division. Targets outside the safe central
   * corridor retain a bearing even when behind the player or beyond the fog. */
  position(camera:Camera, way:Wayfinder) {
    const pin=this.pin, target=way.visible?.anchor??way.visible?.pos;
    if(!pin || !target || pin.hidden || !pin.isConnected)return;
    const v=this.point.set(target.x,target.y,target.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    const w=innerWidth/2, h=innerHeight/2;
    const dx=v.x*w,dy=-v.y*h;
    const side=this.reef ? 217 : 363;
    const xmax=Math.max(65,w-side), ymin=Math.max(55,h-(this.reef?155:235)), ymax=Math.max(45,h-(this.reef?265:210));
    const scale=Math.max(.001,v.w,Math.abs(dx)/xmax,dy<0?-dy/ymin:dy/ymax);
    const edge=scale>v.w;
    pin.classList.toggle('edge',edge);
    pin.classList.toggle('under-hull',!!way.visible?.specimen && !edge && Math.abs(dx/scale)<115 && Math.abs(dy/scale)<118);
    pin.style.transform=`translate3d(${w+dx/scale}px,${h+dy/scale}px,0)`;
    pin.style.setProperty('--bearing',Math.atan2(dy,dx)+Math.PI/2+'rad');
  }
}
