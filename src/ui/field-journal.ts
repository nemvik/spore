import type { GameState } from '../game/types';
import { locationArrival } from '../game/home-planet';
import { planetSystem } from '../game/galaxy';
import { activeField, navigation } from '../game/planet-travel';
import { atSea } from '../game/maritime';
import { inCommerce } from '../game/commerce';

export const plates=[
  ['První dech','Vyfoť svou buňku.'],
  ['Zahrada útesu','Ponoř se mezi korály.'],
  ['První stopy','Rozhlédni se na pobřeží.'],
  ['Kolem ohně','Zachyť život kmene.'],
  ['Věk strojů','Zarámuj svoji flotilu.'],
  ['Živá planeta','Vyjeď obnovovat planetu.'],
  ['Za obzorem','Vydej se do terénu, města nebo na moře.'],
  ['Mezi hvězdami','Vyfoť let na orbitě nebo v soustavě.'],
  ['Cizí slunce','Sestup k povrchu cizí planety.'],
] as const;
export type Exposure={slot:number;subject:string;location:string;generation:number;seed:number};
export type Plate=Exposure & {image:Blob};

export function exposure(s:GameState):Exposure|null {
  const vessel=s.space, position=vessel?.location;
  if(!position && navigation(s)?.mode==='global')return null;
  let slot:number=s.stage;
  let location=locationArrival(s)?.replace(/\.$/,'')??'Lumavora';
  if(position && vessel){
    const planet=planetSystem(vessel.homePlanetId,position.planetId);
    slot=position.scale==='surface'&&position.planetId!==vessel.homePlanetId?8:7;
    location=planet?.planetName??'Hvězdná soustava';
  } else if(activeField(s)||atSea(s)||inCommerce(s)){
    slot=6;
    if(atSea(s))location='Otevřené moře';
    if(inCommerce(s))location='Obchodní cesta';
  }
  return {slot,location,subject:s.player.genome.name||'Lumavora',generation:s.player.generation,seed:s.seed};
}

const maxPhotoBytes=5_000_000;
export function validPlate(input:unknown):input is Plate {
  const p=input as Plate|undefined;
  return !!p && Number.isInteger(p.slot) && p.slot>=0 && p.slot<plates.length &&
    typeof p.subject==='string' && p.subject.length<=160 &&
    typeof p.location==='string' && p.location.length<=200 &&
    Number.isSafeInteger(p.generation) && Number.isSafeInteger(p.seed) &&
    p.image instanceof Blob && p.image.type==='image/jpeg' && p.image.size>0 && p.image.size<=maxPhotoBytes;
}

/** Older entries use Blob. WebKit in an ephemeral profile can read and write
 * ordinary bytes even when its IndexedDB implementation refuses Blob data. */
export function decodePlate(row:unknown):Plate|null {
  if(validPlate(row))return row;
  if(!row||typeof row!=='object'||!('image' in row))return null;
  const bytes=row.image;
  if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<5||bytes.byteLength>maxPhotoBytes)return null;
  const jpeg=new Uint8Array(bytes);
  if(jpeg[0]!==0xff||jpeg[1]!==0xd8||jpeg[2]!==0xff||jpeg.at(-2)!==0xff||jpeg.at(-1)!==0xd9)return null;
  const plate={...row,image:new Blob([bytes],{type:'image/jpeg'})};
  return validPlate(plate)?plate:null;
}

/** Nine bounded image slots in a different store from saved games. The DB
 * opens only when the player opens the camera or the album. A blocked store
 * still permits snapshots and downloads during this session. */
const store='photos';
export class FieldJournal {
  readonly photos=new Map<number,Plate>();
  temporary=false;
  private pending?:Promise<IDBDatabase|null>;

  private database(){
    return this.pending??=new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('lumavora-field-journal',1);
      request.onupgradeneeded=()=>request.result.createObjectStore(store,{keyPath:'slot'});
      request.onblocked=()=>reject(new Error('Album unavailable'));
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        if(this.temporary){db.close();return;}
        db.onversionchange=()=>{db.close();this.temporary=true;};
        resolve(db);
      };
    }).catch(()=>{this.temporary=true;return null;});
  }
  async load(){
    if(this.temporary)return;
    const db=await this.database();
    if(!db)return;
    try{
      const data=await new Promise<unknown[]>((resolve,reject)=>{
        const req=db.transaction(store,'readonly').objectStore(store).getAll(undefined,plates.length);
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
      });
      this.photos.clear();
      for(const row of data){
        const plate=decodePlate(row);
        if(plate)this.photos.set(plate.slot,plate);
      }
    }catch{this.temporary=true;}
  }
  async save(photo:Plate,replace:boolean){
    if(!validPlate(photo)||(!replace&&this.photos.has(photo.slot)))return false;
    const db=await this.database();
    if(db&&!this.temporary){
      try{
        // Finish reading the JPEG before opening the transaction so it stays active.
        const row={...photo,image:await photo.image.arrayBuffer()};
        await new Promise<void>((resolve,reject)=>{
          const tx=db.transaction(store,'readwrite'),photos=tx.objectStore(store);
          tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
          // Another tab can have filled an empty slot since the view opened.
          if(replace)photos.put(row);else photos.add(row);
        });
      }catch(error){
        if(error instanceof DOMException && error.name==='ConstraintError'){
          await this.load();
          return false;
        }
        this.temporary=true;
      }
    }
    this.photos.set(photo.slot,photo);
    return true;
  }
}

function jpeg(page:HTMLCanvasElement) {
  return new Promise<Blob>((resolve,reject)=>page.toBlob(b=>b?resolve(b):reject(new Error('Empty frame')),'image/jpeg',.91));
}

/** Read the renderer only, never the browser chrome, HTML, or another tab. */
export async function photograph(source:HTMLCanvasElement, details:Exposure){
  const page=document.createElement('canvas'),scale=Math.min(1,1920/Math.max(source.width,source.height));
  page.width=Math.max(1,Math.round(source.width*scale));
  page.height=Math.max(1,Math.round(source.height*scale));
  page.getContext('2d')!.drawImage(source,0,0,page.width,page.height);
  return {...details,image:await jpeg(page)};
}

/** Produce an offline contact sheet using only pictures the player saved. */
export async function printAlbum(shots:ReadonlyMap<number,Plate>) {
  const page=document.createElement('canvas');
  page.width=1920;page.height=1480;
  const g=page.getContext('2d')!;
  g.fillStyle='#061c2c';g.fillRect(0,0,page.width,page.height);
  g.fillStyle='#76ecdc';g.font='600 23px sans-serif';g.fillText('L U M A V O R A     /     P A M Ě Ť   P Ř Í L I V U',58,62);
  g.fillStyle='#e6f1e4';g.font='62px Georgia, serif';g.fillText('Terénní album',55,133);
  g.fillStyle='#ffd48c';g.font='32px Georgia, serif';g.textAlign='right';g.fillText(shots.size+'  /  '+plates.length,1862,128);g.textAlign='left';
  for(const [i,[title]] of plates.entries()){
    const x=58+(i%3)*608, y=184+Math.floor(i/3)*427, w=588,h=331;
    g.fillStyle='#0e3140';g.fillRect(x,y,w,h);
    const photo=shots.get(i);
    if(photo){
      const bitmap=await createImageBitmap(photo.image);
      const zoom=Math.max(w/bitmap.width,h/bitmap.height);
      g.drawImage(bitmap,(bitmap.width-w/zoom)/2,(bitmap.height-h/zoom)/2,w/zoom,h/zoom,x,y,w,h);
      bitmap.close();
    }else{
      g.fillStyle='#2e5960';g.font='italic 64px Georgia, serif';g.textAlign='center';g.fillText('0'+(i+1),x+w/2,y+184);g.textAlign='left';
    }
    g.fillStyle=photo?'#ffd48c':'#80a1ab';g.font='29px Georgia, serif';g.fillText('0'+(i+1)+'   '+title,x,y+h+38,w);
    if(photo){
      g.fillStyle='#cce0d7';g.font='20px sans-serif';g.fillText(photo.subject+'  /  Gen. '+photo.generation+'  /  '+photo.location,x,y+h+70,w);
    }
  }
  return jpeg(page);
}
