import type { GameState } from '../game/types';
import { geographicAddress, locationGeography, planetAtlas } from '../game/planet-geography';
import { navigation, type PlanetNavigation } from '../game/planet-travel';
import { clamp } from '../game/random';
import { ownerColor, ownerName } from '../game/states';
import { cityEscape } from './cities';
import { atlasTerrain } from './atlas-terrain';

type Point={longitude:number;latitude:number};
type Spot={x:number;y:number};
const xy=(p:Point)=>({x:(p.longitude+180)*2,y:(90-p.latitude)*2});
const n=(x:number)=>String(Math.round(x*100)/100);
const number=(index:number)=>String(index+1).padStart(2,'0');
const rose=`<g transform="translate(677 43)" fill="#a5d6c9" stroke="#a5d6c9" stroke-width=".58" pointer-events="none">
  <circle r="17" fill="#051c2f" opacity=".68"/><circle r="13" fill="none" stroke-dasharray="1 3" opacity=".65"/>
  <path d="M-21 0H21M0-19V21M-10-10 10 10M10-10-10 10" opacity=".6"/>
  <path d="M0-16 4 0 0 15-4 0Z" fill="#104761"/><path d="M0-16 4 0H0Z M-4 0H0V15Z" fill="#ffdb92"/>
  <text y="-23" text-anchor="middle" font-size="9" stroke="none">S</text></g>`;

/** Find a place for a key next to its real anchor. Markers stay selectable
 * when labels don't fit. Measure in the unzoomed frame for steady type size. */
function labelPoint(p:Spot,width:number,anchors:Spot[],used:{x:number;y:number;width:number}[]){
  const directions=[0,Math.PI,-Math.PI/2,Math.PI/2,-.68,Math.PI+.68,.68,Math.PI-.68];
  for(const distance of [16,30,51,74])for(const a of directions){
    const x=p.x+Math.cos(a)*(distance+width/2),y=p.y+Math.sin(a)*(distance+6);
    if(x<width/2+6||x>714-width/2||y<14||y>346||x+width/2>646&&y<74)continue;
    if(anchors.some(t=>Math.abs(x-t.x)<width/2+8&&Math.abs(y-t.y)<15))continue;
    if(used.some(t=>Math.abs(x-t.x)<(width+t.width)/2+4&&Math.abs(y-t.y)<22))continue;
    used.push({x,y,width});
    return {x,y};
  }
}

type Camera=PlanetNavigation['camera'];
export function constrainAtlasCamera({x,y,zoom}:Camera):Camera {
  zoom=clamp(zoom,1,8);
  return {x:clamp(x,360/zoom,720-360/zoom),y:clamp(y,180/zoom,360-180/zoom),zoom};
}

/** fx and fy are the pointer's fractions of the viewport, measured from its centre. */
export function zoomAt(camera:Camera,factor:number,fx:number,fy:number):Camera {
  const zoom=clamp(camera.zoom*factor,1,8);
  const delta=1/camera.zoom-1/zoom;
  return constrainAtlasCamera({x:camera.x+720*fx*delta,y:camera.y+360*fy*delta,zoom});
}

function chartView(camera:Camera) {
  const {x,y,zoom}=camera,width=720/zoom,height=360/zoom;
  const left=x-width/2,top=y-height/2;
  const box=`${left} ${top} ${width} ${height}`;
  return {left,top,zoom,box,transform:`translate(${left} ${top}) scale(${1/zoom})`};
}

function atlasMarks(s:GameState){
  const nav=navigation(s)!,atlas=planetAtlas(s.homePlanet!)!;
  const {left,top,zoom}=chartView(nav.camera);
  const onChart=(p:Point)=>{const a=xy(p);return {x:(a.x-left)*zoom,y:(a.y-top)*zoom};};
  const here=onChart(locationGeography(s)!.anchor);
  const target=onChart(atlas.cells[nav.selectedCell]);
  const dots=nav.fields.filter(f=>nav.visits.some(v=>v.locationId===f.id)).map(f=>{
    const p=onChart(atlas.cells[f.cellId]);
    return `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="2.5" fill="#fff" stroke="#164a5b" stroke-width="1"/>`;
  }).join('');
  const places=(s.cities?.entries??[]).map((city,index)=>{
    const p=onChart(geographicAddress(s,city.address)!.point);
    return {city,p,index,selected:city.id===s.cities?.selectedId&&nav.fields.some(f=>f.id===city.address.locationId&&f.cellId===nav.selectedCell)};
  }).filter(({p})=>p.x>=0&&p.x<=720&&p.y>=0&&p.y<=360)
    .sort((a,b)=>Number(b.selected)-Number(a.selected)||a.p.y-b.p.y);
  const anchors=[here,target,...places.map(v=>v.p)],used:{x:number;y:number;width:number}[]=[];
  let keys='',lines='',marks='';
  for(const {city,p,index,selected} of places){
    const color=ownerColor(s,city),name=cityEscape(city.name);
    const title=name+' · '+cityEscape(ownerName(s,city));
    const action='city-select:'+cityEscape(city.id);
    const stroke=selected?'#fff5b9':color;
    const link=`data-action="${action}"`;
    marks+=`<path ${link} transform="translate(${n(p.x)} ${n(p.y)})" d="M0-4.1 4.1 0 0 4.1-4.1 0Z" fill="${color}" stroke="#062839" stroke-width="1.1"><title>${title}</title></path>`;
    if(used.length>=7)continue;
    const letters=[...city.name],short=letters.length>15?letters.slice(0,14).join('')+'…':city.name;
    const text=zoom>=2.2?number(index)+'  '+short:number(index);
    const w=zoom>=2.2?Math.ceil(7.1*[...text].length+14):24;
    const point=labelPoint(p,w,anchors,used);
    if(!point)continue;
    const px=n(point.x),py=n(point.y);
    lines+=`<path d="M${n(p.x)} ${n(p.y)}L${px} ${py}" stroke="${stroke}" stroke-width="1.2"/>`;
    keys+=`<g ${link} transform="translate(${px} ${py})"><title>${title}</title>
      <rect x="${-w/2}" y="-9" width="${w}" height="18" rx="6" stroke="${stroke}" stroke-width="${selected?1.8:1}" fill="${selected?'#f9d991':'#082434'}"/>
      <text y="3.6" text-anchor="middle" font-size="10.5" fill="${selected?'#0c2434':'#fff8df'}" font-weight="700">${cityEscape(text)}</text></g>`;
  }
  const span=10*zoom;
  return `<g pointer-events="none">${dots}
        <rect x="${n(target.x-span/2)}" y="${n(target.y-span/2)}" width="${span}" height="${span}" rx="2" fill="#ffc346" fill-opacity=".26" stroke="#ffda80" stroke-width="1.8"/>
        ${lines}
        <circle cx="${n(here.x)}" cy="${n(here.y)}" r="6" fill="#0c374a" stroke="#fff9dd" stroke-width="1.6"/>
        <circle cx="${n(here.x)}" cy="${n(here.y)}" r="2.3" fill="#f3f4dc"/>
      </g>${keys}${marks}${rose}`;
}

export function atlasChart(s:GameState){
  const atlas=planetAtlas(s.homePlanet!)!,view=chartView(navigation(s)!.camera);
  const tiles=atlas.cells.map(c=>`<rect data-cell="${c.id}" x="${xy(c).x-5}" y="${xy(c).y-5}" width="10" height="10"/>`).join('');
  return `<svg id="travel-map" viewBox="${view.box}" role="img" aria-label="Mapa Lumavory. Klikni na místo nebo vyber město ze seznamu.">
    ${atlasTerrain(atlas)}
    <rect class="atlas-grid" width="720" height="360" fill="url(#meridians)" opacity="${view.zoom>=2?1:0}" pointer-events="none"/>
    <g fill="transparent">${tiles}</g>
    <g class="atlas-marks" transform="${view.transform}">${atlasMarks(s)}</g>
  </svg>`;
}

/** Keep terrain and all 2,592 hit targets mounted for the entire gesture. */
export function bindChart(map:SVGElement,s:GameState,moved:()=>void){
  const nav=navigation(s)!,marks=map.querySelector('.atlas-marks')!,grid=map.querySelector('.atlas-grid')!;
  const paint=(camera:Camera)=>{
    if(camera.zoom===nav.camera.zoom&&camera.x===nav.camera.x&&camera.y===nav.camera.y)return;
    nav.camera=camera;
    const view=chartView(camera);
    map.setAttribute('viewBox',view.box);
    marks.setAttribute('transform',view.transform);
    marks.innerHTML=atlasMarks(s);
    grid.setAttribute('opacity',view.zoom>=2?'1':'0');
    moved();
  };
  let start:{id:number;x:number;y:number;camera:Camera}|undefined,dragged=false;
  map.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||!e.deltaY||start)return;
    const rect=map.getBoundingClientRect();
    const step=e.deltaMode===1?16:e.deltaMode===2?rect.height:1;
    const camera=zoomAt(nav.camera,Math.exp(-e.deltaY*step*.0025),
      (e.clientX-rect.left)/rect.width-.5,(e.clientY-rect.top)/rect.height-.5);
    if(camera.zoom!==nav.camera.zoom){e.preventDefault();paint(camera);}
  },{passive:false});
  map.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragged=false;
    start={id:e.pointerId,x:e.clientX,y:e.clientY,camera:nav.camera};
  });
  map.addEventListener('pointermove',e=>{
    if(!start||start.id!==e.pointerId)return;
    const {camera}=start,dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!dragged){
      if(Math.hypot(dx,dy)<5)return;
      dragged=true;
      map.setPointerCapture(e.pointerId);
      map.classList.add('dragging');
    }
    const rect=map.getBoundingClientRect(),zoom=camera.zoom;
    paint(constrainAtlasCamera({x:camera.x-dx*720/(rect.width*zoom),y:camera.y-dy*360/(rect.height*zoom),zoom}));
  });
  const end=(e:PointerEvent)=>{
    if(e.pointerId===start?.id){start=undefined;map.classList.remove('dragging');}
  };
  map.addEventListener('pointerup',end);
  map.addEventListener('pointercancel',end);
  map.addEventListener('lostpointercapture',end);
  map.addEventListener('pointerleave',e=>{if(!dragged)end(e);});
  map.addEventListener('click',e=>{
    if(dragged&&e.detail>0){e.stopPropagation();e.preventDefault();}
  },true);
}
