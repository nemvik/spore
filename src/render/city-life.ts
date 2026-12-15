import * as THREE from 'three';
import type { City } from '../game/cities';
import { CITY_BUILDINGS, type CityEconomy } from '../game/city-economy';
import { fieldGround } from '../game/planet-travel';
import type { AtlasCell } from '../game/planet-geography';
import type { CivicLane } from './civic-landscape';
import { distantBody } from './distant-model';

const goods={garden:0xa7fb68,workshop:0xffac40,park:0xff8ebf,house:0x58eed6,tower:0x9fe0f0};

/** One local resident per census entry. Staffing comes straight from the next
 * economic cycle. A route is visual only, never a new unit, shipment or job. */
export function staffLanes(e:CityEconomy,lanes:readonly CivicLane[],staffed:readonly number[]){
  return staffed.flatMap(id=>{
    const index=e.buildings.findIndex(b=>b.id===id);
    const lane=lanes.find(l=>l.site===index);
    if(!lane||index===-1||lane.end<=lane.start)return [];
    const kind=e.buildings[index].kind;
    return Array.from({length:CITY_BUILDINGS[kind].workers},()=>({lane,kind}));
  });
}

export class CityLife {
  readonly bodies:THREE.InstancedMesh;
  readonly parcels:THREE.InstancedMesh;
  private lift:number;
  private scale:number;
  private pivot=new THREE.Object3D();
  private paint=new THREE.Color();
  private staffed='';
  private routes:ReturnType<typeof staffLanes>=[];

  constructor(
    private city:City,private lanes:readonly CivicLane[],private seed:number,
    private cell:AtlasCell,model:THREE.Group,simple:boolean,
  ){
    const population=city.economy!.residents.length;
    const lineage=city.owner.kind==='lineage';
    const body=lineage?distantBody(model,simple?.27:.185):new THREE.CapsuleGeometry(.29,.72,3,7);
    body.computeBoundingBox();
    const box=body.boundingBox!,span=box.getSize(new THREE.Vector3());
    this.scale=1.86/Math.max(1.7,span.x,span.y,span.z);
    this.lift=-box.min.y*this.scale;
    this.bodies=new THREE.InstancedMesh(body,new THREE.MeshStandardMaterial({
      color:lineage?0xffffff:0xffdfac,vertexColors:lineage,roughness:.72,side:THREE.DoubleSide,
    }),population);
    this.parcels=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.28),new THREE.MeshStandardMaterial({
      color:0xffffff,emissive:0x663618,emissiveIntensity:.3,
    }),population);
    this.bodies.name='city-residents';this.parcels.name='city-wares';
    this.bodies.frustumCulled=this.parcels.frustumCulled=false;
    this.bodies.raycast=this.parcels.raycast=()=>{};
  }

  update(time:number,still:boolean,staffed:readonly number[]){
    const economy=this.city.economy!,key=staffed.join('|');
    if(this.staffed!==key){
      this.routes=staffLanes(economy,this.lanes,staffed);
      this.staffed=key;
    }
    const t=still?0:time,plaza=this.city.address.position;
    let deliveries=0;
    for(const [i,resident] of economy.residents.entries()){
      const job=this.routes[i],phase=resident.id*2.39996;
      const gait=still?0:Math.sin(t*7.2+phase);
      let x:number,z:number,yaw:number,carrying=false;
      if(job){
        const l=job.lane,length=l.end-l.start;
        const a=t*Math.min(.81,3.8/length)+phase;
        const u=(1-Math.cos(a))*.5,distance=l.start+length*u;
        const side=Math.sin(a)*l.width*.48;
        x=l.x+distance*l.dx+side*l.dz;z=l.z+distance*l.dz-side*l.dx;
        yaw=Math.atan2(l.dx,l.dz)+Math.atan2(l.width*Math.cos(a),length*Math.sin(a));
        carrying=Math.sin(a)<0;
      }else{
        const a=phase+t*.31,rad=1.46+(i%5)*.39;
        x=plaza.x+Math.sin(a)*rad;z=plaza.z+Math.cos(a)*rad;yaw=a+Math.PI*.5;
      }
      const y=fieldGround(this.seed,this.cell,x,z)+(job?.09:.21)+Math.abs(gait)*.086;
      this.pivot.position.set(x,y+this.lift,z);this.pivot.scale.setScalar(this.scale);
      this.pivot.rotation.set(.05*gait,yaw,.044*gait,'YXZ');
      this.pivot.updateMatrix();this.bodies.setMatrixAt(i,this.pivot.matrix);
      if(carrying){
        this.pivot.position.set(x+.38*Math.cos(yaw),y+1.12,z-.38*Math.sin(yaw));
        this.pivot.scale.setScalar(1);this.pivot.updateMatrix();
        this.parcels.setMatrixAt(deliveries,this.pivot.matrix);
        this.parcels.setColorAt(deliveries++,this.paint.setHex(goods[job.kind]));
      }
    }
    this.bodies.instanceMatrix.needsUpdate=this.parcels.instanceMatrix.needsUpdate=true;
    if(this.parcels.instanceColor)this.parcels.instanceColor.needsUpdate=true;
    this.parcels.count=deliveries;
  }
  dispose(){
    this.bodies.dispose();
    this.parcels.dispose();
  }
}
