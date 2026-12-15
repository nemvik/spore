import * as THREE from 'three';
import type { Genome } from '../game/types';
import { createOrganism, disposeObject } from './organism';
import { distantBody } from './distant-model';
import { Craft } from './civic-craft';

const night=0x14182f, slate=0x363960, basalt=0x262742, jade=0x14847e, porcelain=0xbff1cb;
const sea=0x42c7b1, blue=0x115567, bronze=0xb0793b, gold=0xffdb94, ember=0xffba57;
const tau=Math.PI*2;
function radial(angle:number,radius:number){
  return {x:Math.sin(angle)*radius,z:Math.cos(angle)*radius,angle};
}

function terrace(c:Craft,r:number){
  c.turn([[r,-.6,night],[r,.04,basalt],[r*.92,.17,slate],[r*.87,.18,bronze],[r*.85,.24,gold],
    [r*.82,.26,night],[r*.76,.38,slate],[r*.72,.41,jade],[r*.68,.42,gold],[r*.65,.43,blue],
    [r*.44,.46,night],[r*.4,.47,bronze],[0,.48,slate]],40,{flutes:10});
}

/** Fluted petal sanctuary at the center. The cup holds an imprint of the
 * actual evolved body after the encounter, even on a later return visit. */
export function starLotus(simple=false){
  const c=new Craft(simple);
  terrace(c,3.8);
  c.turn([[1.42,.43,night],[1.17,.77,bronze],[1.1,.89,ember],[.8,1.04,jade],[.6,1.18,sea],[0,1.18,porcelain]],24);
  for(let i=0;i<10;i++){
    const a=tau*i/10, tall=i%2===0;
    c.turn([[.26,.14,night],[.68,.7,basalt],[.72,1.26,blue],[.63,1.47,bronze],[.58,1.57,gold],
      [.48,tall?2.45:1.9,jade],[.2,tall?2.96:2.1,sea],[0,tall?3.25:2.22,porcelain]],
      10,{...radial(a,2.1),lean:.39,width:.79});
    c.turn([[.14,.28,bronze],[.19,.44,ember],[.12,.62,gold],[0,.93,porcelain]],6,radial(a+.314,3.03));
    c.turn([[.23,.56,bronze],[.39,.94,blue],[.29,1.28,jade],[0,1.82,gold]],8,
      {...radial(a+.314,1.35),width:.79,lean:.51});
  }
  return c.finish('star-lotus');
}

export function lineageImprint(genome:Genome){
  const model=createOrganism(genome);
  const geometry=distantBody(model,.051);
  disposeObject(model);
  geometry.center();
  geometry.computeBoundingSphere();
  const size=1.95/Math.max(.01,geometry.boundingSphere!.radius);
  geometry.scale(size,size,size);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.15,roughness:.36,emissive:0x36210b});
  const echo=new THREE.Mesh(geometry,material);
  echo.name='lineage-imprint';
  return echo;
}

/** One continuous bole, spreading buttress roots and three tiers of fronds.
 * Only actual climate anchors ever show this tree. */
export function lightTree(simple=false){
  const c=new Craft(simple);
  c.turn([[1,-.54,basalt],[.8,.18,bronze],[.46,1.5,bronze],[.38,1.81,gold],[.34,2,blue],[.2,3.95,jade],
    [.46,4.35,gold],[.31,4.66,ember],[0,5.08,porcelain]],16,{flutes:4});
  for(let i=0;i<7;i++){
    const a=tau*i/7;
    c.turn([[.35,-.3,slate],[.32,.19,bronze],[.18,.63,gold],[0,1.56,bronze]],6,
      {...radial(a,1.96),width:1.25,lean:-1.07});
  }
  for(let i=0;i<18;i++){
    const tier=Math.floor(i/6),a=i*2.39996,h=1.35+.85*tier,r=2.15-.49*tier;
    c.turn([[.18,h,bronze],[.13,h+.42,ember],[.12,h+1.1,gold],[0,h+1.55,bronze]],6,{...radial(a,.05),lean:r/1.6});
    c.turn([[0,h+.76,blue],[.72,h+1.13,blue],[.85,h+1.32,jade],[.73,h+1.44,sea],[.32,h+1.62,porcelain],
      [0,h+1.74,gold]],10,{...radial(a,r*.51),width:.54,lean:.71});
    c.turn([[0,h+1.02,ember],[.16,h+1.43,gold],[0,h+1.8,porcelain]],6,radial(a,r));
  }
  return c.finish('climate-canopy');
}

export function archiveBase(passage:boolean,simple=false){
  const c=new Craft(simple);
  terrace(c,3.05);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    c.turn([[.2,.09,night],[.27,.35,bronze],[.21,.52,passage?sea:gold],[0,.75,porcelain]],6,radial(a,2.4));
  }
  if(passage){
    // Nautilus coil built from overlapping nacre chambers in a vertical plane.
    for(let i=0;i<48;i++){
      const a=i*.225-.87,r=.21*Math.exp(i*.048),w=.13+r*.25;
      const h=2.67+Math.sin(a)*r;
      c.turn([[w*.4,h-w,blue],[w,h-.14*w,jade],[w*1.03,h,sea],[w*.93,h+.21*w,i%4===0?gold:porcelain],
        [0,h+w,blue]],10,{x:Math.cos(a)*r,width:.91,lean:-.22});
    }
  }else{
    for(let i=0;i<6;i++){
      const a=tau*i/6+Math.PI/2,h=i%3===0?3.62:1.75;
      c.turn([[.46,.38,slate],[.4,.74,bronze],[.32,.87,gold],[.3,h-.44,basalt],[.32,h-.28,bronze],
        [.26,h,ember],[0,h+.66,porcelain]],8,{...radial(a,1.82),lean:.1});
    }
  }
  return c.finish(passage?'nacre-shell':'memory-archive');
}

/** Independent layers correspond to contact, the shared workshop, and the
 * service pact. The village grows without changing saved building data. */
export function starVillage(simple=false){
  const village=new Craft(simple),workshop=new Craft(simple),service=new Craft(simple);
  terrace(village,3.94);
  function lodge(c:Craft,x:number,z:number,r:number,h:number,tint:number){
    c.turn([[r,-.39,slate],[r,.48,slate],[r*.98,.62,bronze],[r*.85,.74,porcelain],
      [r*.8,h-.35,porcelain],[r*.79,h-.31,night],[r*.78,h-.09,blue],[r*.86,h,bronze],
      [r*1.16,h+.08,gold,.04],[r*1.14,h+.18,tint,.04],[r*.74,h+.38,tint,.08],
      [r*.4,h+.65,sea],[r*.18,h+.71,gold],[0,h+.93,ember]],24,{x,z,flutes:6});
    for(let j=0;j<9;j++){
      const a=tau*j/9;
      c.turn([[.06,.43,bronze],[.046,h-.28,bronze],[.065,h-.18,ember],[.04,h+.18,gold]],5,
        {x:x+Math.sin(a)*r*.83,z:z+Math.cos(a)*r*.83});
    }
  }
  lodge(village,-1.7,.32,1.26,1.72,jade);
  lodge(village,1.7,.32,1.26,1.72,jade);
  lodge(workshop,0,-1.99,1.46,2.58,blue);
  for(const sign of [-1,1]){
    service.turn([[.58,-.35,night],[.56,.55,bronze],[.27,.73,gold],[.11,2.94,jade],[.13,3.12,ember],
      [.95,3.6,jade,.09],[1.31,3.98,gold,.24],[1.25,4,porcelain,.21],[.32,3.77,jade],[.19,3.9,ember],[0,4.34,gold]],
      28,{x:sign*3.48,z:.1,flutes:7});
    for(let j=0;j<3;j++){
      const x=sign*(.75+j*.76);
      village.turn([[.12,.21,slate],[.08,.72,bronze],[.16,.83,ember],[0,1.08,gold]],6,{x,z:2.5-j*.36});
    }
  }
  return {village:village.finish('lantern-homes'),workshop:workshop.finish('shared-workshop'),service:service.finish('service-gardens')};
}
