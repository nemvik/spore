import { validReplay } from '../game/current-replay';
import { buildTrack, currentRider, currentTrack, CurrentRun, TRACK_NAMES, type RunRecord } from '../game/currents';
import type { GameState } from '../game/types';
import { currentThrust } from '../game/locomotion';
import { horizontalDistance } from '../game/random';
import { swimKeys } from './cell-guide';
import { syncMarkup } from './sync-markup';

const storageKey = 'lumavora:currents:1';
type StoragePort = Pick<Storage,'getItem'|'setItem'>;
const seconds = (n:number) => n.toFixed(2).replace('.',',') + ' s';
const shortcut = '<kbd>P</kbd> <span>Proudy</span>';
export const currentButton = `<button data-action="currents" class="current-launch" title="Proudy předků · volitelný závod (P)" aria-label="Proudy předků · volitelný závod, klávesa P">${shortcut}</button>`;

/** Keep a bounded, local scorebook independent of campaign slots and exports. */
export function currentRecords(storage:StoragePort) {
  const valid = new Map<string, RunRecord>();
  try {
    const raw = JSON.parse(storage.getItem(storageKey) ?? '[]');
    if (Array.isArray(raw)) for (const pair of raw.slice(-32)) {
      if (!Array.isArray(pair)) continue;
      const [key,r] = pair;
      if (typeof key === 'string' && key.length < 64 && Number.isFinite(r?.time) && r.time > 0 &&
          Number.isInteger(r.hearts) && r.hearts >= 0 && r.hearts <= 10) {
        const score:RunRecord={time:r.time,hearts:r.hearts};
        if(validReplay(r.replay,r.time))score.replay={path:r.replay.path,splits:r.replay.splits};
        valid.set(key,score);
      }
    }
  } catch { /* Corrupt or inaccessible scores should never interrupt a game. */ }
  return valid;
}

export class CurrentChallenge {
  run:CurrentRun|null = null;
  private best?:RunRecord;
  private echo=true;
  private still=false;
  private status = '';
  private outcome = '';
  constructor(private storage:StoragePort) {}

  get open(){ return !!this.run || !!this.status; }

  close() {
    this.run = null;
    this.status = this.outcome = '';
  }

  toggle(s:GameState, retry=false) {
    if (this.open && !retry) { this.close(); return; }
    this.close();
    const t = buildTrack(s);
    if (!t) {
      this.status = 'Pro tuhle velikost těla se sem trať nevejde.';
      return;
    }
    this.best = currentRecords(this.storage).get(t.key);
    this.run = new CurrentRun(s,t,this.best?.replay);
    this.run.showReplay=this.echo;
  }

  toggleReplay(){
    if(!this.run?.opponent||this.run.result||this.still)return;
    this.run.showReplay=this.echo=!this.echo;
  }

  validate(s:GameState) {
    if (this.run && !this.run.matches(s) || this.status && !currentTrack(s)) this.close();
    return this.run;
  }

  advance(s:GameState) {
    const run = this.validate(s);
    if (!run) return null;
    const event = run.advance(currentRider(s),1/60);
    if (event === 'finish' && run.result) {
      const records = currentRecords(this.storage), key = run.track.key, best = records.get(key);
      this.best = best;
      if (!best || run.result.time < best.time || run.result.time === best.time && run.hearts > best.hearts) {
        this.outcome = best ? 'Nový rekord' : 'První čas na trati';
        records.delete(key);
        const trace=run.recording.replay;
        records.set(key,validReplay(trace,run.result.time)?{...run.result,replay:trace}:run.result);
        const recent=[...records].slice(-32);
        // Keep only eight motion traces. If the device is nearly full, try
        // the plain scorebook without dropping any of the remembered times.
        for(const [,score] of recent.slice(0,-8))delete score.replay;
        try { this.storage.setItem(storageKey,JSON.stringify(recent)); }
        catch {
          for(const [,score] of recent)delete score.replay;
          try { this.storage.setItem(storageKey,JSON.stringify(recent)); }
          catch { this.outcome = 'Hotovo · rekord se nepodařilo uložit'; }
        }
      } else this.outcome = 'Kolo dokončeno';
    }
    return event;
  }

  summary(s:GameState) {
    const run = this.validate(s);
    if (!run) return null;
    return { track:run.track.kind, target:run.result ? null : run.target, next:run.next, count:run.track.gates.length,
      radius:run.track.radius, heart:run.track.heart, pos:currentRider(s), elapsed:run.elapsed, boost:run.boost,
      streak:run.streak, hearts:run.hearts, best:this.best?{time:this.best.time,hearts:this.best.hearts}:null,
      splitMs:run.splitDelta, replay:!!run.opponent&&run.showReplay&&!this.still, result:run.result, outcome:this.outcome,
      controls:'WASD · '+(run.track.spatial?'Q/C výška · ':'')+'K natočit kameru · P konec'+(run.opponent&&!this.still?' · L stopa rekordu':'') };
  }

  face(s:GameState) {
    const run=this.validate(s);
    if (!run || run.result) return;
    const p=currentRider(s), dx=run.target.x-p.x, dz=run.target.z-p.z;
    if (Math.hypot(dx,dz) > .05) return Math.atan2(-dx,-dz);
  }

  update(root:HTMLElement, s:GameState, yaw:number,reducedMotion=false) {
    this.still=reducedMotion;
    const run = this.validate(s);
    const toolbar = root.querySelector('.toolbar');
    if (toolbar) {
      const button = toolbar.querySelector('.current-launch');
      if (!currentTrack(s)) button?.remove();
      else if (!button) toolbar.insertAdjacentHTML('afterbegin',currentButton);
    }
    root.toggleAttribute('data-racing',!!run);
    let slot = root.querySelector<HTMLElement>('.course-hud');
    if (!run && !this.status) { slot?.remove(); return; }
    if (!slot) {
      slot=document.createElement('section');
      slot.className='course-hud';
      slot.setAttribute('aria-label','Proudy předků');
      root.append(slot);
    }
    const leave = '<button data-action="currents" class="leave-current">P · Zavřít</button>';
    if (!run) { syncMarkup(slot,`<div class="course-card">${this.status} ${leave}</div>`);return; }
    const t = run.track, target = run.target, p = currentRider(s);
    const dz = target.z - p.z, dx = target.x - p.x;
    const dy = t.spatial ? target.y-p.y : 0;
    const distance = Math.hypot(horizontalDistance(p,target),dy);
    const keys = horizontalDistance(p,target) > t.heart ? swimKeys(p,target,yaw) : [];
    if (Math.abs(dy) > (s.space?.location ? 1.6 : 1)) keys.push(dy>0?'Q':'C');
    const direction = Math.atan2(dx,-dz)+yaw;
    const height = Math.abs(dy)>1 ? (dy>0?'výš':'níž')+' '+Math.round(Math.abs(dy))+' m' : '';
    const name = TRACK_NAMES[t.kind];
    const record = this.best ? 'Rekord '+seconds(this.best.time) : '';
    const delta=run.splitDelta;
    const split=delta===null?'':delta===0?'Stejně':(delta>0?'+':'−')+seconds(Math.abs(delta)/1000);
    const replay=run.opponent&&!this.still?`<button data-action="currents:trace" class="course-replay" title="Stopa osobního rekordu · L"
      aria-label="Stopa osobního rekordu" aria-pressed="${run.showReplay}">L · Stopa</button>`:'';
    if (run.result) {
      syncMarkup(slot,`<div class="course-card finish">
        <small>${name} · ${this.outcome}</small><strong>${seconds(run.elapsed)}</strong>
        ${split?'<span>Proti rekordu · '+split+'</span>':''}
        <span>Přesně ${run.hearts} z ${t.gates.length} · Nejdelší série ${run.bestStreak}${record ? ' · '+record : ''}</span>
        <div><button data-action="currents:retry">Další kolo</button> ${leave}</div></div>`);
      return;
    }
    const gain = Math.round((currentThrust(run.thrust)-1)*100);
    const trait = s.lineageHistory?.cellAdaptation?.part;
    const hint = trait === 'antenna' ? 'Tykadla rozšiřují zlatý střed.' : trait === 'spines' ? 'Ostny prodlouží zrychlení.' : 'Zlatý střed ti dá větší zrychlení.';
    const step = !run.next ? 'Projeď startem' : run.next === t.gates.length ? 'Cíl' : 'Brána '+run.next+' / '+t.gates.length;
    const note = run.next ? gain ? (run.streak ? 'Přesně ×'+run.streak : 'Okraj')+' · +'+gain+' %' : 'Přesně '+run.hearts+' · Zamiř na střed' : hint;
    syncMarkup(slot,`<div class="course-time"><span>${name}</span><b>${run.next ? seconds(run.elapsed) : record || 'Start bez odpočtu'}</b>
      ${split?'<span class="split-time '+(delta!>0?'behind':'ahead')+'">'+split+'</span>':''}${replay}${leave}</div>
      <div class="course-card">
        <div class="course-bearing"><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" style="transform:rotate(${direction}rad)"><path d="M16 3 28 27 16 21 4 27Z" fill="currentColor"/></svg></div>
        <div><strong>${step} · ${Math.round(distance)} m</strong><span>${note}</span></div>
        <div class="course-keys"><b>${keys.join(' + ') || '◎'} ${height}</b><button data-action="currents:face">K · Natočit pohled</button></div>
        <div class="course-chain">${t.gates.map((_,i)=>'<i class="'+(i<run.next-1?'done':i===run.next-1?'now':'')+'"></i>').join('')}</div>
      </div>`);
  }
}
