import type { GameState } from '../game/types';
import { escapeHtml as esc } from './creature-library';
import { focusDialog } from './dialog';
import { FieldJournal, exposure, photograph, plates, printAlbum, type Exposure } from './field-journal';

type Camera={yaw:number;pitch:number;zoom:number};
type Page='album'|'lens';
const icon='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4.3"/></svg>';
export function cameraButton(menu=false) {
  const title=menu?'Terénní album':'Vyfotit svět · O';
  return `<button class="icon-btn camera-button" data-action="${menu?'album':'lens'}" title="${title}" aria-label="${title}">${icon}</button>`;
}

function download(blob:Blob,name:string){
  const href=URL.createObjectURL(blob),a=document.createElement('a');
  a.download=name+'.jpg';a.href=href;a.click();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
}

export class FieldCamera {
  private journal=new FieldJournal();
  private urls=new Map<Blob,string>();
  private original?:Camera;
  private details?:Exposure;
  private page?:Page;
  private serial=0;
  private loading=false;
  private grid=false;
  private confirm=false;
  private busy=false;
  private note='';
  private zoom=1;
  private selected?:number;
  origin:'menu'|'game'='game';

  get saving(){return this.busy;}
  get magnification(){return this.page==='lens'?this.zoom:1;}
  summary(){return this.page?{mode:this.page,slot:this.details?.slot,size:this.journal.photos.size,temporary:this.journal.temporary,grid:this.grid,zoom:this.zoom}:null;}
  start(s:GameState, origin:'menu'|'game', camera:Camera){
    this.origin=origin;
    this.zoom=1;
    this.grid=this.confirm=false;
    this.selected=undefined;
    this.note='';
    if(origin==='game'){
      const details=exposure(s);
      if(!details)return false;
      this.details=details;
      this.original={yaw:camera.yaw,pitch:camera.pitch,zoom:camera.zoom};
    }
    return true;
  }
  private releaseUrls(){
    const stale=[...this.urls.values()];
    this.urls.clear();
    // Finish any pending image decode from the previous view before releasing.
    if(stale.length)setTimeout(()=>stale.forEach(url=>URL.revokeObjectURL(url)),1000);
  }
  close(camera:Camera){
    if(this.original)Object.assign(camera,this.original);
    this.serial++;
    this.releaseUrls();
    this.original=this.details=this.page=undefined;
  }
  changeZoom(direction:number){
    this.zoom=Math.min(2.5,Math.max(1,this.zoom+direction*.25));
  }
  async show(root:HTMLElement,page:Page){
    const serial=++this.serial;
    this.page=page;
    this.confirm=false;this.selected=undefined;
    this.releaseUrls();
    this.loading=true;this.paint(root);
    await this.journal.load();
    if(serial!==this.serial)return;
    this.loading=false;this.paint(root);
  }
  private url(image:Blob){
    let src=this.urls.get(image);
    if(!src){src=URL.createObjectURL(image);this.urls.set(image,src);}
    return src;
  }
  private paint(root:HTMLElement){
    const previous=root.querySelector<HTMLElement>(':focus')?.dataset.action;
    const journal=this.journal,n=journal.photos.size;
    const status=this.note+(journal.temporary?' Album je dočasné. Před zavřením stránky stáhni snímky.':'');
    if(this.page==='lens'&&this.details){
      const d=this.details,exists=journal.photos.has(d.slot);
      const title=this.loading?'Načítám…':this.busy?'Ukládám…':this.confirm?'Potvrdit nahrazení':exists?'Nahradit snímek':'Uložit do alba';
      root.innerHTML=`<div class="viewfinder${this.grid?' thirds':''}"></div>
        <header class="lens-head">
          <div><small>TERÉNNÍ ALBUM &nbsp; / &nbsp; 0${d.slot+1}</small><h2>${plates[d.slot][0]}</h2><p>${esc(d.subject)} · Gen. ${d.generation} · ${esc(d.location)}</p></div>
          <button data-action="photo:exit" ${this.busy?'disabled':''}>Zpět do hry <kbd>Esc</kbd></button>
        </header>
        <footer class="lens-foot">
          <p role="status">${esc(status||'Čas stojí. Táhni myší pro otočení, kolečkem přiblížíš scénu.')}</p>
          <div>
            <button data-action="photo:grid" aria-pressed="${this.grid}" title="Kompoziční mřížka">Mřížka</button>
            <button data-action="photo:out" aria-label="Oddálit" ${this.zoom===1?'disabled':''}>−</button>
            <span class="lens-factor">${this.zoom.toLocaleString('cs-CZ')}×</span>
            <button data-action="photo:in" aria-label="Přiblížit" ${this.zoom===2.5?'disabled':''}>+</button>
            <button class="primary" data-action="photo:take" ${this.busy||this.loading?'disabled':''}>${icon}${title}</button>
            <button data-action="photo:album" ${this.busy?'disabled':''}>Album · ${n}/9</button>
          </div>
          ${this.confirm?'<button data-action="photo:cancel">Ponechat původní snímek</button>':''}
        </footer>`;
    }else if(this.page==='album'){
      const picked=this.selected!==undefined ? journal.photos.get(this.selected) : undefined;
      const title=picked?plates[picked.slot][0]:'Terénní album';
      const cards=picked?'':plates.map(([name,help],i)=>{
        const photo=this.loading?undefined:journal.photos.get(i);
        return `<button class="album-card" data-action="photo:open-${i}" ${photo?'':'disabled'}>
          ${photo?`<img alt="" src="${this.url(photo.image)}">`:'<div class="blank-plate">'+icon+'</div>'}
          <span><b>0${i+1}</b> ${name}</span><small>${photo?esc(photo.subject)+' · Gen. '+photo.generation:help}</small>
        </button>`;
      }).join('');
      const description=picked?`${esc(picked.subject)} · Gen. ${picked.generation} · ${esc(picked.location)} · Svět ${picked.seed}`:
        `Vyfoť každé prostředí klávesou O. V tomto prohlížeči máš ${n} z 9 snímků.`;
      root.innerHTML=`<div class="album-backdrop"><section class="field-album" role="dialog" aria-modal="true" aria-labelledby="album-title" tabindex="-1">
        <header><div><h2 id="album-title">${title}</h2><p>${description}</p></div>
        <button data-action="photo:back" ${this.busy?'disabled':''}>${picked?'Všechny snímky':this.original?'K fotoaparátu':'Zpět'} <kbd>Esc</kbd></button></header>
        ${picked?`<img class="album-print" alt="${title}" src="${this.url(picked.image)}">`:`<div class="album-grid">${cards}</div>`}
        <footer><p role="status">${esc(this.loading?'Načítám…':status||'Snímky se neodesílají a nejsou součástí herních pozic.')}</p>
          <button class="primary" data-action="photo:print" ${n&&!this.busy&&!this.loading?'':'disabled'}>${picked?'Stáhnout snímek':'Stáhnout album'}</button>
        </footer></section></div>`;
    }
    const focus=previous&&Array.from(root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).find(b=>b.dataset.action===previous);
    if(focus)focus.focus({preventScroll:true});
    else if(this.page==='album')focusDialog(root);
  }
  back(){
    if(this.busy)return 'stay';
    if(this.confirm){this.confirm=false;return 'stay';}
    if(this.page==='album'&&this.selected!==undefined){this.selected=undefined;return 'stay';}
    return this.page==='album'&&this.original?'lens':this.origin;
  }
  async act(root:HTMLElement,source:HTMLCanvasElement,cmd:string){
    if(this.busy||!this.page)return;
    this.note='';
    if(cmd==='grid')this.grid=!this.grid;
    if(cmd==='in'||cmd==='out')this.changeZoom(cmd==='in'?1:-1);
    if(cmd==='cancel')this.confirm=false;
    if(cmd.startsWith('open-'))this.selected=Number(cmd.slice(5));
    const sn=this.serial;
    if(cmd==='take'&&this.details&&!this.loading){
      if(this.journal.photos.has(this.details.slot)&&!this.confirm){
        this.confirm=true;
        this.note='Tato stránka už má snímek. Nový nahradí původní.';
      }else{
        this.busy=true;
        const replace=this.confirm;
        this.paint(root);
        try{
          const captured=await photograph(source,this.details);
          const ok=await this.journal.save(captured,replace);
          this.confirm=false;
          this.note=ok?'Snímek je v albu.':'Stránka se mezitím změnila. Podívej se do alba.';
        }catch{this.note='Snímek se nepodařilo pořídit. Zkus to znovu.';}
        finally{this.busy=false;}
      }
    }
    if(cmd==='print'&&this.journal.photos.size){
      this.busy=true;
      this.paint(root);
      try{
        const shot=this.selected!==undefined?this.journal.photos.get(this.selected):undefined;
        if(shot)download(shot.image,'Lumavora-0'+(shot.slot+1)+'-'+shot.seed);
        else download(await printAlbum(this.journal.photos),'Lumavora-album');
      }catch{this.note='Tisk se nepodařil. Snímky zůstávají v albu.';}
      finally{this.busy=false;}
    }
    if(sn===this.serial)this.paint(root);
  }
}
