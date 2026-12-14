import * as THREE from 'three';
import type { Obstacle, World } from '../game/types';
import { groundHeight } from '../game/random';

/** An amber eclipse over the coastal nursery. The horizon is a direction field,
 * not collidable scenery. It stays beyond the climate and terrain silhouettes. */
function eclipseSky() {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, fog: false, toneMapped: false,
    vertexShader: `
      varying vec3 skyRay;
      void main(){
        gl_Position = vec4(position.xy,1.,1.);
        skyRay = vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.) * mat3(viewMatrix);
      }`,
    fragmentShader: `
      varying vec3 skyRay;
      void main(){
        vec3 d=normalize(skyRay);
        float h=max(0.,d.y);
        float az=dot(d.xz,vec2(.85,.51));
        vec3 sun=normalize(vec3(-.395,.094,-1.));
        float r=distance(sun,d);
        vec3 c=mix(vec3(1.,.68,.37),vec3(.085,.35,.47),smoothstep(.0,.41,h));
        c+=vec3(.69,.46,.15)*exp(-r*6.);
        float belt=sin(h*89.+sin(az*12.)+sin(az*45.)*.32);
        c+=vec3(.8,.6,.51)*smoothstep(.1,.96,belt+cos(az*23.)*.33)*smoothstep(0.,.16,h)*.18;
        // Crescent planet and inclined orbital rings, with a front and back arc.
        vec2 p=vec2(dot(d,normalize(vec3(1.,0.,.32))),h-.107);
        float orb=length(p);
        vec2 orbit=mat2(.97,.243,-.243,.97)*p;
        float rho=length(orbit*vec2(1.,6.4));
        float ring=smoothstep(.103,.109,rho)*(1.-smoothstep(.157,.165,rho))*(.46+.33*sin(rho*580.));
        if(d.z<0.){
          if(orbit.y>0.)c=mix(c,vec3(1.,.83,.63),ring);
          float lit=1.-smoothstep(.066,.070,length(p+vec2(.014,-.008)));
          c=mix(c,mix(vec3(1.,.95,.8),vec3(.32,.44,.49),lit),
                .79*(1.-smoothstep(.070,.072,orb)));
          if(orbit.y<=0.)c=mix(c,vec3(1.,.83,.63),ring);
        }
        c+=vec3(1.0,.96,.8)*(1.-smoothstep(.032,.035,r));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = 'coastal-eclipse';
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.raycast = () => {};
  return mesh;
}

/** Three ridgelines beyond the navigable square. Per-vertex aerial perspective;
 * the sunlit edges use the same direction as the cast shadows. */
function ridges(seed: number) {
  const pos: number[] = [], color: number[] = [], index: number[] = [];
  const phase = seed % 256;
  const tint = new THREE.Color();
  for (let layer = 0; layer < 3; layer++) {
    const radius = 121 + layer * 24;
    const base = pos.length / 3;
    const low = new THREE.Color([0x5d867f,0x959b91,0xdeb194][layer]);
    const high = new THREE.Color(0xf4be86);
    for (let i=0;i<=960;i++){
      const a=i/960*Math.PI*2;
      const crest = Math.pow(.5+.5*Math.sin(13*a+phase+layer*7+Math.sin(17*a)),2);
      const h=6+layer*2.7+crest*(5+layer*3)+Math.sin(a*80)*1.3+Math.sin(a*217)*.41+Math.cos(a*7+layer)*3;
      for(const row of [0,1,2]){
        const r=radius+row*2;
        pos.push(Math.cos(a)*r,row===0?-8:row===1?h*.64:h,Math.sin(a)*r);
        tint.copy(low).lerp(high,row===0?.34:row===1?.01:.13+.12*Math.sin(a*43));
        color.push(tint.r,tint.g,tint.b);
        const j=base+i*3+row;
        if(row<2&&i<960) index.push(j,j+1,j+3,j+1,j+4,j+3);
      }
    }
  }
  const geo = geometry(pos,color,index);
  const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}));
  mesh.name='headlands';
  mesh.raycast=()=>{};
  return mesh;
}

function geometry(pos:number[],color:number[],index:number[]) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geo.setIndex(index);
  return geo;
}

/** A rosette of broad, folded fronds with a warm backlit edge. */
function rosette() {
  const pos:number[]=[],color:number[]=[],index:number[]=[];
  const bottom=new THREE.Color(0x163f43), rim=new THREE.Color(0xa6c85a), centre=new THREE.Color(0x438666);
  for(let i=0;i<8;i++){
    const a=2.4*i,x=Math.cos(a),z=Math.sin(a),l=.48+.26*Math.cos(i*1.7);
    const j=pos.length/3, w=.065+.025*Math.sin(i);
    pos.push(0,-.045,0,x*l*.53-z*w,.18,z*l*.53+x*w,x*l*.47,.25,z*l*.47,x*l*.53+z*w,.18,z*l*.53-x*w,x*l,.28+.16*Math.cos(i*4.4),z*l);
    for(const c of [bottom,centre,rim,centre,rim])color.push(c.r,c.g,c.b);
    index.push(j,j+1,j+2,j,j+2,j+3,j+1,j+4,j+2,j+2,j+4,j+3);
  }
  return geometry(pos,color,index);
}

export class CreatureCoast {
  readonly group=new THREE.Group();
  private wind={value:0};
  private dry={value:0};
  private tiles: THREE.InstancedMesh[] = [];
  constructor(world: World) {
    this.group.name='coastal-nursery';
    this.group.add(eclipseSky(),ridges(world.seed));
    // The local stream only distributes decoration. Never consume simulation RNG.
    let seed=world.seed;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const geo=rosette();
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    mat.onBeforeCompile=shader=>{
      shader.uniforms.coastWind=this.wind;shader.uniforms.coastDry=this.dry;
      shader.vertexShader='uniform float coastWind, coastDry;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vec2 offset=instanceMatrix[3].xz;
          float d=distance(cameraPosition.xz,offset);
          transformed*=1.-smoothstep(34.,46.,d);
          transformed.x+=.12*transformed.y*(sin(coastWind+offset.x*.7+offset.y*.22)-sin(offset.x*.7+offset.y*.22));
          transformed.y*=1.-.52*coastDry;
          vColor.rgb=mix(vColor.rgb,vec3(.46,.19,.055),coastDry*.73);
        `);
    };
    mat.customProgramCacheKey=()=>'coast-sedge-v1';
    const scale = new THREE.Vector3(), pos = new THREE.Vector3(), spin = new THREE.Quaternion();
    const axis=new THREE.Vector3(0,1,0),m=new THREE.Matrix4(),shade=new THREE.Color();
    // Tiled for camera culling. Keep the centre of camps, the shore and
    // nutritious plants legible. Tufts are walk-through; no picking or depth proxies.
    geo.addEventListener('dispose',()=>this.tiles.forEach(tile=>tile.dispose()));
    for(let i=-4;i<4;i++) for(let j=-4;j<3;j++){
      const tile=new THREE.InstancedMesh(geo,mat,256);
      tile.raycast=()=>{};
      tile.name='coastal-sedge';
      let count=0;
      for(let k=0;k<64;k++){
        const x=(i+rand())*20,z=(j+rand())*20;
        if(z>51||Math.hypot(x,z)<2.9)continue;
        const mass=.58+.21*Math.sin(x*.63+z*.44)+.21*Math.cos(z*.65-x*.24);
        const bloom=rand()<.11;
        for(let l=0;l<4;l++){
          const px=x+(rand()-.5)*2.8,pz=z+(rand()-.5)*2.8;
          const size=(.45+rand()*1.14)*mass;
          scale.set(size,size*(.85+rand()*.63),size);
          spin.setFromAxisAngle(axis,rand()*6.28);
          pos.set(px,groundHeight(px,pz,2),pz);
          m.compose(pos,spin,scale);
          tile.setMatrixAt(count,m);
          shade.setRGB(.48+mass*.73,.52+mass*.38,.85+rand()*.17);
          if(bloom&&l===0)shade.setRGB(1.65,.45,1.28);
          tile.setColorAt(count++,shade);
        }
      }
      tile.count=count;
      tile.computeBoundingSphere();
      const bounds=tile.boundingSphere!;
      tile.onBeforeRender=(_renderer,_scene,camera)=>{
        // Vertex wind covers at most 46 m. Reject entire clusters before
        // submitting them, rather than shading zero-sized grass in the distance.
        const d=Math.hypot(camera.position.x-bounds.center.x,camera.position.z-bounds.center.z);
        tile.count=d>46+bounds.radius?0:tile.userData.budget;
      };
      tile.userData.count=count;tile.userData.budget=count;
      this.group.add(tile);
      this.tiles.push(tile);
    }
  }
  update(time:number,drought:number,low:boolean) {
    this.wind.value=low?0:time*1.75;
    this.dry.value=drought;
    for(const tile of this.tiles) {
      // Reduce submitted geometry, not just shading, on the low preset.
      tile.userData.budget=low?Math.floor(tile.userData.count*.34):tile.userData.count;
      tile.count=tile.userData.budget;
    }
  }
}

/** Colour the obstacle cylinders before they are clipped to their physical bounds.
 * The roots darken to wet indigo, the folded sails refract into hot orange rims. */
export function coastObstacle(node:THREE.Group,rock:Obstacle,phase:number) {
  const moss=new THREE.Color(0x88af69);
  const tree=rock.kind==='tree', glow=new THREE.Color(0xffaf54),shade=new THREE.Color();
  const base=new THREE.Color(tree?0x132e37:0x273440),tip=new THREE.Color(tree?0x997b59:0x94716b);
  const canopy=new THREE.Color(rock.id%3===0?0x368784:rock.id%3===1?0xcc454f:0xd36830);
  for (const [layer,mesh] of node.children.entries()){
    if(!(mesh instanceof THREE.Mesh)) continue;
    const geo = mesh.geometry as THREE.BufferGeometry, p=geo.getAttribute('position'), colors:number[]=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,x);
      const t=y/rock.height, r=Math.min(1,Math.hypot(x,z)/rock.radius);
      if(layer&&tree){
        const fold=Math.sin(7*a+phase+3*r);
        const lift=.042*r*Math.sin(a*3+phase)+.024*fold*r;
        const w=1.13+.075*fold;
        p.setXYZ(i,x*w,y+rock.height*lift,z*w);
        shade.copy(base).lerp(canopy,Math.min(1,r*1.9)).lerp(glow,Math.pow(r,4)*.85);
        shade.multiplyScalar(.75+.33*fold+.21*t);
      }else{
        if(tree){
          // Seat buttress roots on the true slope, including uphill trees.
          const floor=groundHeight(rock.pos.x+x,rock.pos.z+z,2)-rock.pos.y;
          const weight=1-THREE.MathUtils.smoothstep(t,0,.26);
          p.setY(i,y+weight*(floor-.14));
        }
        shade.copy(base).lerp(tip,t).multiplyScalar(.82+.18*Math.cos(8*a+phase+2*t));
        if(!tree) shade.lerp(moss,Math.max(0,t-.86)*6);
      }
      colors.push(shade.r,shade.g,shade.b);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    mesh.material.vertexColors=true;mesh.material.color.setHex(0xffffff);
    mesh.material.emissiveIntensity=.025;
  }
}
