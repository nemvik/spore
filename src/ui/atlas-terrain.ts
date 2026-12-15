import { ATLAS_COLUMNS as cols, ATLAS_ROWS as rows, type PlanetAtlas } from '../game/planet-geography';

const coastlines=new WeakMap<PlanetAtlas,string>();
const n=(x:number)=>String(Math.round(x*10)/10);
const mix=(id:number)=>{
  let v=Math.imul(id^(id>>>16),0x45d9f3b);
  v=Math.imul(v^(v>>>16),0x45d9f3b);
  return ((v^(v>>>16))>>>0)/4294967296;
};

interface Knot { x:number; y:number; links:Knot[] }

/** March the real elevations at cell centres. Adjacent squares share edge
 * intersections so each contour closes, including depressions and islands.
 * One sample beyond the frame closes shores at the longitude seam. */
function contour(atlas:PlanetAtlas,level:number){
  const nodes=new Map<number,Knot>();
  const elevation=(x:number,y:number)=>{
    if(y<0||y>=rows||x<0||x>=cols)return -3000;
    return atlas.cells[y*cols+x].elevationMeters;
  };
  const edge=(a:number,b:number)=>Math.max(.18,Math.min(.82,(level-a)/(b-a)))*10;
  const point=(key:number,x:number,y:number)=>{
    let knot=nodes.get(key);
    if(!knot){knot={x,y,links:[]};nodes.set(key,knot);}
    return knot;
  };
  const join=(p:Knot,q:Knot)=>{p.links.push(q);q.links.push(p);};
  const stride=2*(cols+3);
  for(let y=-1;y<rows;y++)for(let x=-1;x<cols;x++){
    const a=elevation(x,y),b=elevation(x+1,y),c=elevation(x+1,y+1),d=elevation(x,y+1);
    if(Math.min(a,b,c,d)>level||Math.max(a,b,c,d)<=level)continue;
    const k=(y+1)*stride+2*(x+1),u=5+10*x,v=5+10*y;
    const cuts:Knot[]=[];
    if((a>level)!==(b>level))cuts.push(point(k,u+edge(a,b),v));
    if((b>level)!==(c>level))cuts.push(point(k+3,u+10,v+edge(b,c)));
    if((d>level)!==(c>level))cuts.push(point(k+stride,u+edge(d,c),v+10));
    if((a>level)!==(d>level))cuts.push(point(k+1,u,v+edge(a,d)));
    if(cuts.length===4){
      if(((a+b+c+d)/4>level)!==(a>level))cuts.push(cuts.shift()!);
      join(cuts[2],cuts[3]);
    }
    join(cuts[0],cuts[1]);
  }
  let path='';
  const seen=new Set<Knot>();
  for(const start of nodes.values()){
    if(seen.has(start))continue;
    let previous=start.links[1],current=start;
    path+='M'+n((previous.x+start.x)/2)+' '+n((previous.y+start.y)/2);
    while(!seen.has(current)){
      seen.add(current);
      const next:Knot=current.links[0]===previous?current.links[1]:current.links[0];
      path+='Q'+n(current.x)+' '+n(current.y)+' '+n((current.x+next.x)/2)+' '+n((current.y+next.y)/2);
      previous=current;
      current=next;
    }
    path+='Z';
  }
  return path;
}

// The surface symbols are an illustration of the geographic baseline.
// They do not generate resources, settlements, visits or discoveries.
const symbols=`
<defs>
 <linearGradient id="ocean" x2="0" y2="1"><stop stop-color="#081e34"/><stop offset=".55" stop-color="#0e3853"/><stop offset="1" stop-color="#0a233c"/></linearGradient>
 <pattern id="soundings" width="60" height="40" patternUnits="userSpaceOnUse"><path d="M0 0H60V40H0Z" fill="none" stroke="#90dbc9" stroke-opacity=".14" stroke-width=".55"/></pattern>
 <pattern id="meridians" x="0" y="0" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10V0H10" fill="none" stroke="#d7ffe2" stroke-opacity=".28" stroke-width=".35"/></pattern>
 <g id="mount">
   <path d="M-6 3L0-6 6 3 2 4H-3Z" fill="#263e4d"/>
   <path d="M-6 3L0-6 -1 1 -3 2Z" fill="#8faba0"/>
   <path d="M-3.5-.7L0-6 3.2-1 .6-2 -1-.3 -2-1.6Z" fill="#faf2d1"/>
 </g>
 <g id="ridge"><path d="M-5 2L-2-2 0 0 2-3 5 2 0 3Z" fill="#405462"/><path d="M-5 2L-2-2 -2 0ZM0 0L2-3 2 0 -1 2Z" fill="#b3c5a4"/></g>
 <g id="woods">
   <path d="M-4 3L-2-2 0 2 2-1 4 3Z" fill="#105354"/>
   <path d="M-2 2L0-4 2 2Z" fill="#123d49"/><path d="M-2 1L0-4V0Z" fill="#8dd1a6"/>
 </g>
 <g id="dune"><path d="M-5 1Q0-4 5 1Q2 3-5 1Z" fill="#d2af68"/><path d="M-5 1Q-1-3 2-.7L0-.5Z" fill="#f3dc94"/></g>
 <path id="marine" d="M-7 0q1.7 1.8 3.5 0t3.5 0 3.5 0 3.5 0m-9 3q1.7-1.8 3.5 0" fill="none" stroke="#83d8ce" stroke-width=".62" stroke-linecap="round"/>
 <path id="frost" d="M-3 0H3M-1.5-2.6l3 5.2m-3 0 3-5.2" stroke="#e0f7db" stroke-width=".8"/>
</defs>`;

const strata:[number,string,string,number][]=[
  [-1920,'#123b55','#38748a',.43],[-1260,'#15455f','#275c75',.54],
  [-780,'#17516a','#397489',.52],[-440,'#1b687a','#418d97',.75],
  [-240,'#247f89','#48a2a3',.66],[-95,'#4d9d97','#80bbae',1.2],
  [0,'#dbbd7b','#f4e3b2',1.6],[82,'#a4b86c','#b9ce7a',.6],
  [200,'#77a968','#97b263',.9],[370,'#509474','#6caf84',.72],
  [555,'#3f7a65','#559c78',.72],[705,'#466956','#5a8b71',.85],
  [850,'#5b756d','#85a486',.8],[984,'#849b89','#abc5a8',.8],
];

export function atlasTerrain(atlas:PlanetAtlas){
  const cached=coastlines.get(atlas);
  if(cached)return cached;
  const sea=strata.map(([level,fill,stroke,width])=>{
    const d=contour(atlas,level);
    return d?`<path d="${d}" fill-rule="evenodd" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`:'';
  }).join('');
  let details='';
  for(const c of atlas.cells){
    const value=mix(c.id+17*c.moisture);
    const kind=c.biome==='rainforest'?'woods':c.biome==='mountain'?'mount':
      c.biome==='desert'?'dune':c.biome==='tundra'?'frost':
      c.biome==='ocean'&&value<.029?'marine':'';
    if(!kind)continue;
    const x=n((c.longitude+180)*2+3.8*(mix(c.id+773)-.5));
    const y=n((90-c.latitude)*2+4*(mix(c.id+390)-.5));
    const peak=kind==='mount'&&value>.54;
    const scale=peak?.84+value*.58:.42+value*.57;
    details+=`<use href="#${kind==='mount'&&!peak?'ridge':kind}" transform="translate(${x} ${y}) scale(${scale.toFixed(2)})" opacity="${kind==='marine'?'.42':'.93'}"/>`;
  }
  // Thin current lines chart the open sea. The first depth band masks them.
  let currents='';
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    const y=8+i*65+j*4, bend=i%2===0?36:-41;
    currents+=`M-12 ${y}q108 ${bend} 223 1t235 1t300 8`;
  }
  const layer=`<g pointer-events="none">${symbols}<rect width="720" height="360" fill="url(#ocean)"/>
    <path d="${currents}" fill="none" stroke="#52c0c6" stroke-width=".58" stroke-opacity=".16"/>${sea}
    <rect width="720" height="360" fill="url(#soundings)"/>${details}
    <path d="M0 180H720" stroke="#d2ebd5" stroke-dasharray="4 4" stroke-opacity=".3" stroke-width=".65"/>
  </g>`;
  coastlines.set(atlas,layer);
  return layer;
}
