import type { GameState } from './types';
import { roster } from './command-plan';

type Team = NonNullable<ReturnType<typeof roster>>;
type Hold = number | 'KeyU' | 'Enter' | 'Space';

/** Accelerate only peaceful work. Recheck the front order on EVERY step:
 * completing a move can expose a region order that spends another shipment. */
export function tempoBlock(s:GameState,team=roster(s)):string|null {
  if(!team||s.military?.deployment)return 'Zrychlení je dostupné doma při vedení jednotek.';
  if(team.kind==='member'){
    const t=team.key;
    if(t.music?.active||t.chief?.active||t.domestication?.active)return 'Nejprve dokonči setkání.';
    if(t.neighbours.some(n=>!n.resolved&&(n.alarm>0||n.society?.expedition?.phase==='warning'||n.society?.expedition?.phase==='outbound')))
      return 'Sousedé jsou v pohotovosti. Čas běží běžnou rychlostí.';
    if(team.live.some(u=>u.hunger>=75||u.intent==='flee'))return 'Někdo potřebuje jídlo nebo bezpečí.';
  }else if(team.key.regions.some(r=>r.alarm>0))return 'Počkej na konec poplachu.';
  for(const u of team.live){
    const target=u.orders[0]?.target.kind;
    // A loaded peaceful vehicle has already paid for this journey. Its
    // cargo drops to zero before the next return trip can draw supplies.
    if(target==='region'&&team.kind==='machine'&&team.key.archetype!=='predator'&&u.cargo>0)continue;
    if(target&&target!=='point'&&target!=='spring'&&target!=='food'&&target!=='hut')
      return 'Při setkání, boji nebo před nákupem zásob běží čas běžnou rychlostí.';
  }
  return null;
}

/** Never saved. A release, danger, damage, or newly completed stage discards
 * the hold. A fresh press is required to start it again. */
export class CommandTempo {
  private hold?:{source:Hold; team:Team['key']; completed:boolean; watched:{body:{health:number}; health:number}[]};
  get active(){return !!this.hold;}
  begin(s:GameState,source:Hold){
    const team=roster(s);
    this.stop();
    if(!team||tempoBlock(s,team))return;
    const bodies=team.kind==='member'?[...team.live,...team.key.huts]:team.live;
    this.hold={source,team:team.key,completed:team.key.completed,watched:bodies.map(body=>({body,health:body.health}))};
  }
  stop(source?:string|number){
    if(source===undefined||source===this.hold?.source)this.hold=undefined;
  }
  private safe(s:GameState){
    const h=this.hold;
    if(!h)return false;
    const team=roster(s);
    if(team?.key!==h.team||h.team.completed!==h.completed||tempoBlock(s,team))return false;
    for(const entry of h.watched){
      if(entry.body.health<entry.health)return false;
      entry.health=entry.body.health;
    }
    return true;
  }
  /** One ordinary clock tick plus up to three more at the same fixed dt. */
  advance(s:GameState,tick:()=>void){
    if(!this.safe(s))this.stop();
    for(let i=0;i<4;i++){
      tick();
      if(!this.safe(s)){this.stop();break;}
    }
  }
}
