import * as THREE from 'three';
import { CITY_SQUARE_RADIUS, cityHall, cityLot, fieldDecorations } from '../game/city-spatial';
import { CITY_BUILDINGS } from '../game/city-economy';
import type { City } from '../game/cities';
import { fieldGround, type FieldLocation } from '../game/planet-travel';
import type { AtlasCell } from '../game/planet-geography';
import { biomeStyle } from '../ui/home-planet';
import type { Detail } from './command-style';
import { Craft, streetFurniture } from './civic-craft';
import { loamMaterial, meadow, fieldFringe, fieldSurface, type PavedLane } from './civic-meadow';

export interface CivicLane extends PavedLane {
  site:number;start:number;end:number;
}

/** Color the existing topography once, on entry. Buildings shade only the ground;
 * no per-pixel noise, shadow maps or additional simulation/selection entities. */
export function civicLandscape(scene: THREE.Scene, field: FieldLocation, cell: AtlasCell, seed: number, city: City | null | undefined, quality: Detail, lanes:CivicLane[]=[]) {
  const segments = quality === 'low' ? 64 : quality === 'high' ? 128 : 96;
  scene.add(fieldHorizon(cell,seed,quality),fieldFringe(cell,seed,quality==='low'));
  // Continue the same vertex spacing beyond ±78. Keep the playable mesh
  // sampled at exactly the same world positions and with the same relief.
  const ground = new THREE.PlaneGeometry(195,195,segments*1.25,segments*1.25);
  ground.rotateX(-Math.PI/2);
  const position = ground.getAttribute('position');
  const colors = new THREE.BufferAttribute(new Float32Array(position.count*3),3);
  const base = new THREE.Color(biomeStyle[cell.biome].color);
  const shade = new THREE.Color(0x17304b), sun = new THREE.Color(0xe4c782);
  const vegetation = cell.biome === 'rainforest' || cell.biome === 'grassland';
  const blue = new THREE.Color(vegetation ? 0x054051 : 0x325574);
  const sample = new THREE.Color();
  const footprints = city ? [cityHall(city.address.position), ...(city.economy?.buildings ?? []).map(b =>
    ({ ...cityLot(city,b.lot)!, radius: CITY_BUILDINGS[b.kind].radius }))] : [];
  // Staffing still follows the occupied lots when the garden and
  // lantern layers are reduced. The route itself carries gameplay cues.
  if(city)scene.add(inlaidPaths(cell,seed,city.address.position,footprints,lanes));
  if (quality!=='low') {
    const pads=[...footprints,...field.world.patches.map(p=>({...p.center,radius:2.5}))];
    if(city){
      pads.push({...city.address.position,radius:CITY_SQUARE_RADIUS});
      const borders=[];
      for(const path of lanes){
        const n=Math.max(1,Math.floor((path.end-path.start)/4.3));
        for(let i=0;i<n;i++)for(const side of [-1,1]){
          const along=path.start+(path.end-path.start)*(i+.5)/n;
          const across=side*(path.width+.63);
          const x=path.x+path.dx*along+path.dz*across;
          const z=path.z+path.dz*along-path.dx*across;
          if(pads.some(p=>Math.hypot(x-p.x,z-p.z)<p.radius+.52))continue;
          if(lanes.some(l=>l!==path && Math.abs((x-l.x)*l.dz-(z-l.z)*l.dx)<l.width+.65 &&
            Math.abs((x-l.x)*l.dx+(z-l.z)*l.dz-l.length*.5)<l.length*.5))continue;
          borders.push({x,y:fieldGround(seed,cell,x,z),z,lamp:(side>0)===(i%2===0)});
        }
      }
      if(borders.length)scene.add(streetFurniture(borders));
    }
    scene.add(meadow(cell,seed,city?.address.position??{x:0,z:0},pads,lanes,vegetation));
  }
  for (let i=0;i<position.count;i++) {
    const x = position.getX(i), z = position.getZ(i), y = fieldSurface(seed,cell,x,z);
    position.setY(i,y);
    const swale = Math.sin(.095*x+Math.cos(.27*z))*.5 + Math.cos(.17*z-.08*x)*.3 + Math.sin(.6*z+.24*x)*.2;
    const vein = Math.sin(.46*x+.3*z)*Math.cos(.28*z-.19*x);
    const band=Math.cos(.21*x-.15*z+Math.sin(.19*z)+swale);
    sample.copy(base).lerp(blue, (vegetation ? .77 : .40) - .17*swale).lerp(sun, .07+.05*vein)
      .multiplyScalar(.67 + .19*swale + .07*vein + .085*band);
    if(vegetation)sample.lerp(shade,.13+.14*band);
    for (const p of footprints) {
      const dx = x-p.x, dz = z-p.z;
      if (Math.abs(dx)>15 || Math.abs(dz)>9) continue;
      const pad = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx,dz),p.radius,p.radius+2.2);
      const reach=p===footprints[0] ? 11 : 5;
      const along=THREE.MathUtils.clamp((dx-.32*dz)/1.1024,0,reach);
      const shadow=1-THREE.MathUtils.smoothstep(Math.hypot(dx-along,dz+.32*along),p.radius*.73,p.radius+1);
      const contact=1-THREE.MathUtils.smoothstep(Math.hypot(dx,dz),p.radius*.93,p.radius+1);
      sample.lerp(sun,.35*pad).lerp(shade,.76*shadow+.21*contact).multiplyScalar(1-.27*shadow-.22*contact);
    }
    // Break the square silhouette of the map with a shadow at the foot of the ridge.
    const edge=Math.max(Math.abs(x),Math.abs(z))+.95*vein+2.3*swale;
    sample.lerp(shade,.55*THREE.MathUtils.smoothstep(edge,72,93));
    colors.setXYZ(i,sample.r,sample.g,sample.b);
  }
  ground.setAttribute('color',colors); ground.computeVertexNormals();
  scene.add(new THREE.Mesh(ground, loamMaterial(quality==='low')));

  // Real decoration footprint, varied silhouette, one batch instead of ~60 isolated calls.
  const sites = fieldDecorations(field,cell);
  if (!sites.length) return null;
  const geo = vegetation ? canopy(quality==='low') : new THREE.DodecahedronGeometry(1);
  const points = geo.getAttribute('position');
  const tint = new THREE.BufferAttribute(new Float32Array(points.count*3),3);
  const low = new THREE.Color(vegetation ? 0x092b45 : 0x4e5e71);
  const high = new THREE.Color(vegetation ? 0x69c991 : 0xe7c991);
  for (let i=0;i<points.count;i++) {
    sample.copy(low).lerp(high,THREE.MathUtils.clamp(.5 + points.getY(i)*(vegetation ? .95 : .53),0,1));
    tint.setXYZ(i,sample.r,sample.g,sample.b);
  }
  geo.setAttribute('color',tint);
  const batch = new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}),sites.length);
  const pose = new THREE.Object3D();
  sites.forEach(({x,z,radius,index},i) => {
    const stature=.5+.5*Math.sin(index*11.31+seed%71);
    const height = cell.biome === 'rainforest' ? 4.5+3*stature : 1.6+3.1*stature;
    if(vegetation) batch.setColorAt(i,sample.setRGB(.82+.65*stature,.81+.32*stature,1.12-.43*stature));
    pose.position.set(x,fieldGround(seed,cell,x,z) + (vegetation ? height*.5 : .6),z);
    pose.scale.set(radius, vegetation ? height : radius,radius);
    pose.rotation.y = index*2.4; pose.updateMatrix();
    batch.setMatrixAt(i,pose.matrix);
  });
  scene.add(batch);
  return batch;
}

/** Two curved seed beds face away from the city square. Their height
 * stays below a walking resident and no gameplay footprint is added. */
export function gardenBeds(field:FieldLocation,cell:AtlasCell,seed:number,
  origin:{x:number;z:number},lot:{x:number;z:number},lanes:PavedLane[]){
  const craft=new Craft(false);
  const bearing=Math.atan2(lot.z-origin.z,lot.x-origin.x);
  const trees=fieldDecorations(field,cell);
  let plants=0;
  for(let row=0;row<2;row++)for(let i=-6;i<=6;i++){
    const angle=bearing+i*.225+row*.085, r=2.96+row*.82;
    const x=lot.x+Math.cos(angle)*r,z=lot.z+Math.sin(angle)*r;
    if(Math.max(Math.abs(x),Math.abs(z))>77 || trees.some(t=>Math.hypot(x-t.x,z-t.z)<t.radius+.44))continue;
    if(field.world.patches.some(p=>Math.hypot(x-p.center.x,z-p.center.z)<2.9))continue;
    if(lanes.some(l=>Math.abs((x-l.x)*l.dz-(z-l.z)*l.dx)<l.width+.75 &&
      Math.abs((x-l.x)*l.dx+(z-l.z)*l.dz-l.length*.5)<l.length*.5))continue;
    const y=fieldGround(seed,cell,x,z), h=.53+.11*Math.cos(17*i+row);
    craft.turn([[.35,y-.19,0x38293b],[.36,y+.14,0x965439],[.28,y+.17,0x593746],[0,y+.17,0x38293b]],6,{x,z});
    craft.turn([[.15,y+.1,0x084339],[.35,y+h*.76,0x5bc04b],[.16,y+h,0xb9ed77]],6,{x,z,flutes:3});
    craft.turn([[.12,y+h-.04,0xc54c29],[.22,y+h+.13,0xff8628],[.13,y+h+.32,0xffd457],[0,y+h+.33,0xffd457]],5,{x,z});
    plants++;
  }
  if(!plants)return;
  const beds=craft.finish('city-crops');
  beds.raycast=()=>{};
  return beds;
}

/** Radial paving in the existing traversable area. The last course carries
 * the actual owner colour and follows ground height, even on a slope. */
export function civicPlaza(origin:{x:number;y:number;z:number}, owner:string, seed:number, cell:AtlasCell) {
  const segments = 48;
  const geometry = new THREE.RingGeometry(0,CITY_SQUARE_RADIUS,segments,7);
  geometry.rotateX(-Math.PI/2);
  const vertices = geometry.getAttribute('position');
  const tint = new THREE.BufferAttribute(new Float32Array(vertices.count*3),3);
  const courses = [0xffe6aa,0xe6b678,0x557178,0xe7b579,0xe6c78e,0xf5dfaa,0x284653,owner].map(color=>new THREE.Color(color));
  for (let i=0;i<vertices.count;i++) {
    const row = Math.floor(i/(segments+1)), col = i%(segments+1);
    const streak = col%6===0 && (row===3 || row===4);
    const color = streak ? courses[2] : courses[row];
    tint.setXYZ(i,color.r,color.g,color.b);
    vertices.setY(i,fieldGround(seed,cell,origin.x+vertices.getX(i),origin.z+vertices.getZ(i))-origin.y+.08);
  }
  geometry.setAttribute('color',tint); geometry.computeVertexNormals();
  const pavement = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}));
  pavement.position.set(origin.x,origin.y,origin.z);
  return pavement;
}

/** The hall is the landmark, not a second goal. One draw for all inset windows. */
export function hallWindows() {
  const geometry = new THREE.CylinderGeometry(2.082,2.082,1.58,4,1,true,0,.24);
  const mesh = new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({color:0xffbc53,toneMapped:false}),12);
  for (let i=0;i<12;i++) mesh.setMatrixAt(i,new THREE.Matrix4().makeRotationY((i+.5)*Math.PI/6-.12));
  return mesh;
}

/** One continuous, faceted ridge beyond the playable square. The bottom
 * row follows the original boundary; the slopes never cover interior lots. */
function fieldHorizon(cell:AtlasCell,seed:number,quality:Detail) {
  const rim=new THREE.Group(), simple=quality==='low';
  rim.name='field-horizon';
  const geometry=new THREE.BufferGeometry();
  const segments=simple ? 96 : 224;
  const xyz:number[]=[], rgb:number[]=[], idx:number[]=[];
  const base=new THREE.Color(0x0e2d41),peak=new THREE.Color(0x729f91),shade=new THREE.Color(0x3c4867);
  const clouds=new THREE.Color(0xefbd89),sample=new THREE.Color();
  const foothills=new THREE.Color(biomeStyle[cell.biome].color).lerp(base,.55);
  const courses=[0,5,12,16,24,32,49,61,73,102];
  for(let i=0;i<segments;i++){
    const a=2*Math.PI*i/segments,x=Math.sin(a),z=Math.cos(a),e=1/Math.max(Math.abs(x),Math.abs(z));
    const r=95*e,y=fieldSurface(seed,cell,r*x,r*z);
    const fold=2*Math.cos(a*11+seed%47)+Math.sin(a*23+1.1)+Math.sin(a*41)*1.5;
    const h=y+9+4.4*Math.cos(a*7)+fold*1.18;
    const hr=12+6*Math.cos(a*6+4)+Math.sin(a*15)*4-fold;
    const profile=[y-.35,y+1+fold*.35,y+(h-y)*.34,y+(h-y)*.57,y+(h-y)*.53,h,1,hr,hr*.65,2];
    for(let j=0;j<courses.length;j++){
      const radius=r+courses[j];
      xyz.push(radius*x,profile[j],radius*z);
      if (j<=5) sample.copy(base).lerp(peak,.15+.04*fold+.27*(j===3||j===5?1:0));
      else sample.copy(shade).lerp(clouds,.27+.04*fold);
      if(j<4)sample.lerp(foothills,[.8,.74,.53,.26][j]);
      sample.multiplyScalar(.62+.07*fold+.16*Math.sin(a*32));
      rgb.push(sample.r,sample.g,sample.b);
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  // Far to near since the backdrop doesn't write depth.
  for(let j=courses.length-1;j>0;j--)for(let i=0;i<segments;i++){
    const k=i*courses.length+j,next=((i+1)%segments)*courses.length+j;
    idx.push(k-1,k,next-1,k,next,next-1);
  }
  geometry.setIndex(idx);
  // A warm windward plane and cool leeward plane, baked once per face.
  const ridge=geometry.toNonIndexed();geometry.dispose();
  const vertices=ridge.getAttribute('position'), tints=ridge.getAttribute('color');
  const normal=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  const light=new THREE.Vector3(-.84,.5,.18);
  for(let i=0;i<vertices.count;i+=3){
    a.fromBufferAttribute(vertices,i); b.fromBufferAttribute(vertices,i+1); c.fromBufferAttribute(vertices,i+2);
    THREE.Triangle.getNormal(a,b,c,normal);
    if(normal.y<0)normal.negate();
    const slope=normal.dot(light);
    for(let j=0;j<3;j++){
      sample.fromBufferAttribute(tints,i+j).multiplyScalar(.65+.45*slope);
      sample.lerp(clouds,.16*Math.max(0,slope-.23));
      tints.setXYZ(i+j,sample.r,sample.g,sample.b);
    }
  }
  // The diorama always paints over its backdrop, even when orbiting a border town.
  const hills=new THREE.Mesh(ridge,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,depthWrite:false}));
  hills.renderOrder=-4;
  rim.add(hills);
  const sky=new THREE.SphereGeometry(172,simple?24:48,26);
  const points=sky.getAttribute('position');
  const colors=new THREE.BufferAttribute(new Float32Array(points.count*3),3);
  const zenith=new THREE.Color(0x142444),high=new THREE.Color(0x307482);
  for(let i=0;i<points.count;i++){
    const elevation=points.getY(i)/172;
    const dawn=new THREE.Color(cell.biome==='tundra'?0xa9d2dc:0xf9bd86);
    sample.copy(dawn).lerp(high,THREE.MathUtils.smoothstep(elevation,-.25,.25))
      .lerp(zenith,THREE.MathUtils.smoothstep(elevation,.05,.68));
    colors.setXYZ(i,sample.r,sample.g,sample.b);
  }
  sky.setAttribute('color',colors);
  const dome=new THREE.Mesh(sky,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));
  dome.renderOrder=-5;
  dome.onBeforeRender=(_r,_s,camera)=>{dome.matrixWorld.setPosition(camera.position);};
  rim.add(dome);
  return rim;
}

/** A minimum spanning tree of paved seams joining the real occupied lots,
 * not potential plots or nav hints. One draw including both stone borders. */
function inlaidPaths(cell:AtlasCell,seed:number,origin:{x:number;z:number},sites:{x:number;z:number;radius:number}[],lanes:CivicLane[]) {
  const linked=[{...origin,radius:CITY_SQUARE_RADIUS}],remaining=sites.slice();
  const xyz:number[]=[], rgb:number[]=[], idx:number[]=[];
  const courses=[-1,-.89,-.74,-.08,.08,.74,.89,1];
  const colors=[0x132730,0xd19352,0x353c3e,0xb4966d,0xc3a77a,0x373e42,0xd19352,0x132730].map(t=>new THREE.Color(t));
  while (remaining.length) {
    let best=Infinity,from=linked[0],end=0;
    for(const a of linked)for(let i=0;i<remaining.length;i++){
      const b=remaining[i],distance=Math.hypot(b.x-a.x,b.z-a.z);
      if(distance<best){best=distance;from=a;end=i;}
    }
    const to=remaining.splice(end,1)[0]; linked.push(to);
    if(best<1)continue;
    const dx=(to.x-from.x)/best,dz=(to.z-from.z)/best;
    const width=to===sites[0] ? 1.22 : .78;
    lanes.push({x:from.x,z:from.z,dx,dz,width,length:best,
      site:sites.indexOf(to)-1,start:from.radius+.35,end:best-to.radius-.35});
    const length=best-to.radius-from.radius;
    const n=Math.max(2,Math.ceil(length*1.4));
    for(let j=0;j<=n;j++){
      const along=from.radius-.3+(length+.6)*j/n;
      for(let i=0;i<courses.length;i++){
        const across=courses[i]*width;
        const x=from.x+dx*along+dz*across,z=from.z+dz*along-dx*across;
        const k=xyz.length/3,back=k-courses.length;
        xyz.push(x,fieldGround(seed,cell,x,z)+.047,z);
        const c=colors[i],v=j%3===0 ? .63 : 1;
        rgb.push(c.r*v,c.g*v,c.b*v);
        if(i>0&&j>0)idx.push(k-1,k,back,back,back-1,k-1);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));geo.setIndex(idx);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name='civic-paving';
  return mesh;
}

/** Fanned tiers with a visible trunk, instanced once per real site. */
function canopy(simple:boolean) {
  const geom=new THREE.BufferGeometry(), xyz:number[]=[], idx:number[]=[];
  const rows=[[.16,-.5],[.13,-.25],[.94,-.23],[.5,-.05],[1,.02],[.45,.19],[.71,.23],[0,.5]];
  const n=simple?5:7;
  for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n+j*.18,[r,y]=rows[j];
    const k=j*n+i,l=j*n+(i+1)%n;
    xyz.push(r*Math.sin(a),y+.034*r*Math.cos(3*a),r*Math.cos(a));
    if(j)idx.push(k-n,l-n,k,l-n,l,k);
  }
  geom.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geom.setIndex(idx);
  return geom;
}
