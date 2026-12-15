import { Vector3 } from 'three';
import { quoteTribeHut, TRIBE_COSTS } from '../game/tribe';
import type { TribeBuildChoice } from './tribe';
import { formationPoints, idleWork, roster, type Formation } from '../game/command-plan';
import type { GameState } from '../game/types';
import type { GameRenderer } from '../render/renderer';
import { CommandTempo, tempoBlock } from '../game/command-tempo';
import { syncMarkup } from './sync-markup';
import { cityBlueprint } from './city-economy';
import { planningCity,cityPlan } from './city-plan';
import { escapeHtml as esc } from './creature-library';

const shapes:Formation[]=['group','line','wedge'];
const captions={group:'Skupina',line:'Řada',wedge:'Klín'};
const hint='Pravým kliknutím zadáš povel. Shift připojí další na konec fronty.';
const launch='Zastavit čas a připravit povely · P';
const resume='Pokračovat s připravenými povely · P';

export class Planning {
  readonly tempo=new CommandTempo();
  active=false;
  shape:Formation='group';
  private here?:{x:number; y:number};
  private point=new Vector3();
  private site?:HTMLElement;
  private preview?:HTMLElement;
  private bar?:HTMLElement;
  private last='';
  private team?:object;

  clear(){
    this.tempo.stop();
    this.active=false;
    this.shape='group';
    this.here=undefined;
    this.bar?.remove();
    this.preview?.remove();
    this.site?.remove();
    this.site=this.bar=this.preview=undefined;
    this.last='';
  }
  toggle(){
    this.tempo.stop();
    this.active=!this.active;
    this.here=undefined;
  }
  rotate(){this.shape=shapes[(shapes.indexOf(this.shape)+1)%shapes.length];}
  aim(x:number,y:number){this.here={x,y};}
  leave(){this.here=undefined;}
  place(root:HTMLElement, graphics:GameRenderer, s:GameState, choice:TribeBuildChoice|null) {
    const at=this.here&&choice?graphics.commandGround(s,this.here.x,this.here.y):null;
    if(!at||!choice||!this.here){
      graphics.previewHut();
      this.site?.remove();this.site=undefined;
      return;
    }
    const ids=graphics.commandSelection.filter(unit=>unit.kind==='member').map(unit=>unit.id);
    const quote=quoteTribeHut(s,choice.kind,choice.tool,at,ids);
    graphics.previewHut({...choice,at,valid:quote.ok});
    if(!this.site||!root.contains(this.site)){
      this.site=document.createElement('span');
      this.site.className='build-site';
      root.append(this.site);
    }
    const message=quote.ok?'✓ Klikni pro stavbu · '+TRIBE_COSTS[choice.kind]+' jídla':'× '+quote.message;
    if(this.site.textContent!==message)this.site.textContent=message;
    this.site.classList.toggle('blocked',!quote.ok);
    this.site.style.left=Math.max(130, Math.min(innerWidth-130,this.here.x))+'px';
    this.site.style.top=this.here.y+'px';
    this.site.classList.toggle('below',this.here.y<135);
  }
  summary(s:GameState){
    const r=roster(s);
    if(!r)return planningCity(s)?{frozen:this.active,speed:this.active?0:1,controls:'P · plán města nebo pokračovat'}:null;
    return {frozen:this.active,speed:this.active?0:this.tempo.active?4:1,shape:this.shape,idle:r.idle.map(u=>u.id),orders:r.live.map(u=>({id:u.id,queue:u.orders})),
      controls:'P plán / pokračovat · držet U zrychlí čas 4× · L rozdělit sběr · R sestava · Z poslední z fronty · Shift + klik přepne člena'};
  }
  update(root:HTMLElement,s:GameState,selected:readonly number[]){
    const r=roster(s),city=planningCity(s),team=r?.key??city;
    if(this.team!==team){this.clear();this.team=team;}
    const toolbar=root.querySelector('.toolbar');
    if(!team||!toolbar){
      delete root.dataset.planning;
      toolbar?.querySelector('.plan-toggle')?.remove();
      toolbar?.querySelector('.plan-speed')?.remove();
      return;
    }
    root.toggleAttribute('data-planning',this.active&&!!r);
    let button=toolbar.querySelector<HTMLButtonElement>('.plan-toggle');
    if(!button){
      button=document.createElement('button');
      button.className='plan-toggle';
      button.dataset.action='plan';
      toolbar.prepend(button);
    }
    const label=city?(this.active?'Spustit čas · P':'Zastavit čas pro stavbu města · P'):this.active?resume:launch;
    if(button.title!==label){
      button.title=label;
      button.setAttribute('aria-label',label);
      button.setAttribute('aria-pressed',String(this.active));
      button.innerHTML='<kbd>P</kbd> <span>'+(this.active?'Spustit':city?'Plán města':'Plánovat')+'</span>';
    }
    if(city){
      if(!this.active){this.bar?.remove();this.bar=undefined;this.last='';return;}
      if(!this.bar||!root.contains(this.bar)){
        this.bar=document.createElement('section');
        this.bar.className='city-plan';
        this.bar.setAttribute('aria-label','Plánování města');
        root.append(this.bar);
        this.last='';
      }
      const layout=root.querySelector('.city-panel[open] .city-construction[open] [data-action="city-econ:build"]:enabled');
      const tip=cityPlan(s,city,!!root.querySelector('.city-confirm:not([hidden])'),layout?cityBlueprint(s)?.kind:undefined);
      const html=`<div><strong>Čas stojí · P</strong><small>${esc(tip.note)}</small></div>
        <button data-action="${esc(tip.action)}">${esc(tip.label)}</button>`;
      if(this.last!==html){syncMarkup(this.bar,html);this.last=html;}
      return;
    }
    if(!r)return;
    let speed=toolbar.querySelector<HTMLButtonElement>('.plan-speed');
    if(!speed){
      speed=document.createElement('button');
      speed.className='plan-speed';
      speed.setAttribute('aria-keyshortcuts','U');
      speed.innerHTML='<kbd>U</kbd><span>4×</span>';
      button.after(speed);
    }
    const reason=tempoBlock(s,r);
    const help=reason??'Podrž U nebo toto tlačítko pro čtyřikrát rychlejší čas. Při nebezpečí zrychlení skončí.';
    speed.hidden=this.active;
    if(speed.title!==help){
      speed.title=help;
      speed.setAttribute('aria-label','Zrychlit čas 4×. '+help);
      speed.setAttribute('aria-disabled',String(!!reason));
    }
    speed.setAttribute('aria-pressed',String(this.tempo.active));
    if(!this.active){
      this.bar?.remove();this.preview?.remove();
      this.bar=this.preview=undefined;
      this.last='';
      return;
    }
    if(!this.bar || !root.contains(this.bar)){
      this.bar=document.createElement('section');
      this.bar.className='planning-bar';
      this.bar.setAttribute('aria-label','Zadávání povelů při zastaveném čase');
      this.preview=document.createElement('div');
      this.preview.className='planning-marks';
      this.preview.setAttribute('aria-hidden','true');
      root.append(this.bar,this.preview);
      this.last='';
    }
    const n=idleWork(s).length;
    const queued=r.live.some(u=>selected.includes(u.id)&&u.orders.length>1);
    const jobs=r.kind==='member'?'Sbírat jídlo':'Obsadit prameny';
    const title=r.kind==='member'?'Pošli volné členy pro různou potravu v okolí':'Pošli volné pásové stroje k neutrálním pramenům';
    const text=selected.length ? 'Pravý klik zadá povel · Shift přidá' : 'Vyber jednotky nebo rozděl práci';
    const html=`<div class="planning-lead"><strong>Čas stojí</strong><small>${text}</small></div>
      <button data-action="plan:work" title="${title}"${n?'':' disabled'}><kbd>L</kbd> ${jobs} · ${n}</button>
      <button data-action="plan:shape" title="${hint}"><kbd>R</kbd> ${captions[this.shape]}</button>
      <button data-action="plan:trim" title="U vybraných zruš poslední povel za aktuálním"${queued?'':' disabled'}><kbd>Z</kbd> Zkrátit frontu</button>`;
    if(html!==this.last){syncMarkup(this.bar,html);this.last=html;}
  }

  /** Project the same terrain points used by the order transaction. Never
   * intercept clicks or put a movement ghost over a contextual target. */
  draw(s:GameState,renderer:GameRenderer,building:boolean){
    const preview=this.preview;
    if(!preview)return;
    const ids=renderer.commandSelection.map(u=>u.id);
    preview.hidden=true;
    if(!this.active||!this.here||building||ids.length<2)return;
    const {x,y}=this.here;
    const hit=renderer.pickCommand(s,x,y);
    if(hit&&!['machine','member'].includes(hit.kind))return;
    const ground=renderer.commandGround(s,x,y);
    if(!ground)return;
    const spots=formationPoints(s,ids,ground,renderer.yaw,this.shape);
    while(preview.childElementCount>spots.length)preview.lastElementChild!.remove();
    for(const [i,spot] of spots.entries()){
      const node=preview.children[i] as HTMLElement|undefined ?? document.createElement('span');
      if(!node.parentElement)preview.append(node);
      const p=this.point.copy(spot.pos);
      if(spot.air)p.y-=14.2;
      p.project(renderer.camera);
      node.hidden=p.z>1||p.z< -1;
      const label=String(spot.id);
      if(node.textContent!==label)node.textContent=label;
      node.style.transform=`translate3d(${(p.x+1)*innerWidth*.5}px,${(1-p.y)*innerHeight*.5}px,0) translate(-50%,-50%)`;
    }
    preview.hidden=false;
  }
}
