import * as THREE from 'three';
import type { Obstacle } from '../game/types';

/** Weathered basalt is a single batch of adjoining prisms. The foot stays
 * broad and every column fits inside the original collision cylinder. */
export function coastalStone(rock:Obstacle, phase:number) {
  const points:number[]=[], colors:number[]=[];
  const basalt=new THREE.Color('#303242'), face=new THREE.Color('#867264');
  const quartz=new THREE.Color('#d6ae81'), lichen=new THREE.Color('#9eab58');
  const shade=new THREE.Color(), scratch=new THREE.Color();
  type Corner=[number,number,number];
  function triangle(a:Corner,b:Corner,c:Corner,light:number) {
    for(const pt of [a,b,c]) {
      points.push(...pt);
      scratch.copy(shade).multiplyScalar(light*(.55+.45*THREE.MathUtils.smoothstep(pt[1],0,rock.height*.26)));
      colors.push(scratch.r,scratch.g,scratch.b);
    }
  }
  function column(x:number,z:number,r:number,h:number,twist:number,sides:number) {
    const corners=(height:number,width:number):Corner[]=>Array.from({length:sides},(_,i)=>{
      const angle=twist+i*Math.PI*2/sides;
      const radius=width*r*(.943+.052*Math.sin(3*angle+twist));
      const tilt=(Math.cos(angle)*.048+Math.sin(angle*4+phase)*.021)*height;
      return [(x+radius*Math.cos(angle))*rock.radius,h*(height+tilt)*rock.height,
        (z+radius*Math.sin(angle))*rock.radius];
    });
    let row=corners(0,1);
    // The thin warm seam bends with each pillar. Shared corner positions
    // prevent light leaks even on the windward, eroded edge.
    for(const [t,w] of [[.25,1],[.62,.92],[.66,.94],[.93,.89],[.97,.78]]) {
      const next=corners(t,w);
      for(let j=0;j<sides;j++){
        const k=(j+1)%sides, vein=.5+.5*Math.sin(j*12.23+twist*5.7);
        shade.copy(basalt).lerp(face,.13+.5*t+.21*vein);
        if(t===.66)shade.lerp(quartz,vein*.44);
        if(t===.97)shade.lerp(lichen,.18+vein*.68);
        triangle(row[j],next[j],row[k],1);
        triangle(row[k],next[j],next[k],.91+.14*vein);
      }
      row=next;
    }
    const tip:Corner=[x*rock.radius,h*rock.height,z*rock.radius];
    for(let i=0;i<sides;i++){
      shade.copy(face).lerp(lichen,.58+.35*Math.cos(twist+3*i));
      triangle(row[i],tip,row[(i+1)%sides],1.02);
    }
  }
  column(0,0,.79,1,phase,8);
  const n=rock.radius>2.6 ? 8:6;
  for(let i=0;i<n;i++){
    const a=phase+i*Math.PI*2/n;
    const h=.55+.23*Math.cos(a*2+phase)+.12*Math.sin(a*5);
    column(.67*Math.cos(a),.67*Math.sin(a),.32,h,a*.75,6);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return geo;
}
