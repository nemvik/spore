import * as THREE from 'three';
import { waterColumns } from './reef-light';
import type { Settings, World } from '../game/types';
import { groundHeight, random } from '../game/random';

/** Silhouettes below the swimming plane. One double-sided batch instead of
 * growing a forest of meshes. All decorative geometry is click-through and
 * dissolves before reaching the centre of the lens in the foreground. */
function forest(world: World, tide: THREE.IUniform<number>) {
  const pos: number[] = [], rgb: number[] = [], indices: number[] = [];
  const rng = { rng: world.seed ^ 917185 }, roll = () => random(rng);
  const reef = world.stage === 1;
  const deep = new THREE.Color(reef ? 0x011526 : 0x030525);
  const crown = new THREE.Color(), c = new THREE.Color();
  // Sculpted fern and spiral-anemone beds flank the nursery. Around the rest
  // of the world they follow grounded outcrops, never elevated reef shelves.
  const beds = [
    [-9, -4, 7], [10, -9, 8], [-15, -20, 12], [5, -24, 9], [-8, 5, 6], [8, 6, 6],
    [-1, 16, 5], [-8, -39, 7], [13, -57, 8],
    [-12, -69, 13], [14, -66, 12],
  ];
  const nurseryCount = beds.length;
  beds.push(...world.obstacles.filter(o => o.pos.y < -3).map(o => [o.pos.x, o.pos.z, o.radius * 1.6]));
  let nurseryIndices = 0;
  for (const [index, [x0, z0, h]] of beds.entries()) {
    if (index === nurseryCount) nurseryIndices = indices.length;
    const coral = roll() < (reef ? .67 : .21);
    const count = index < nurseryCount ? 14 : 8;
    for (let blade = 0; blade < count; blade++) {
      const a = blade * 2.4, radius = .65 + Math.sqrt(blade / count) * 4.1;
      const x = x0 + Math.cos(a) * radius, z = z0 + Math.sin(a) * radius;
      const bottom = groundHeight(x, z, world.stage) - .32;
      const length = h * (.43 + .65 * roll()) * (1.2 - radius * .14);
      const curl = .4 + roll() * .8, wide = length * (.091 + roll() * .13);
      const tilt = Math.cos(a), lean = Math.sin(a);
      crown.setHex(coral ? (reef ? 0xff6968 : 0x6965ff) : (reef ? 0x3cd497 : 0x09d6c6));
      const brightness = .48 + .94 * roll();
      const p = (t: number, dist: number, rise: number, light: number) => {
        const d = (Math.sin(t * 3.3 - .5) * .22 + t * curl) * t * length * .53;
        pos.push(x + tilt * d + lean * dist, bottom + length * t + rise, z + lean * d - tilt * dist);
        c.copy(deep).lerp(crown, Math.min(1, .02 + t * t * .38)).multiplyScalar(light * brightness);
        rgb.push(c.r, c.g, c.b);
      };
      let last = 0;
      for (let j = 0; j <= 10; j++) {
        const t = j / 10, breadth = Math.sin(Math.PI * (.04 + t * .95)) * wide;
        const k = pos.length / 3;
        const luminous = j === 10 ? 5 : 1;
        p(t, -.27 * breadth, 0, .35 * luminous);
        p(t, 0, .06 * breadth, 1.15 * luminous);
        p(t, .27 * breadth, 0, .58 * luminous);
        if (j) {
          indices.push(last, k, k + 1, last, k + 1, last + 1, last + 1, k + 1, k + 2, last + 1, k + 2, last + 2);
        }
        last = k;
        if (j <= 1 || j === 10) continue;
        for (const side of [-1, 1]) {
          const b = pos.length / 3;
          const reach = side * breadth * (.72 + roll() * .58) * (1 + .26 * Math.sin(t * 11 + a));
          p(t, 0, 0, .49);
          p(t, reach * .64, .04 * length, .32);
          p(t, reach * .49, .10 * length, .76);
          p(t, reach, (.10 + t * .025) * length, (coral ? 2 : 1.2) + (j % 3 ? 0 : .58));
          indices.push(b, b + 1, b + 2, b + 1, b + 2, b + 3);
        }
      }
    }
  }
  // Gorgonians branch in a tilted plane, with a bright line of polyps
  // on the leading edge. Keep them in the existing fern batch and off the
  // line from the cradle to the first bite.
  const fans = [[-7.7,-3.1,4.7],[8,-5.7,5.1],[-12.4,-12,7],[6.8,4.3,3.8],[-4,9,3.6]];
  for(const patch of world.patches)for(let i=0;i<6;i++) {
    const a=roll()*Math.PI*2,r=patch.radius*(.5+.5*roll());
    fans.push([patch.center.x+r*Math.cos(a),patch.center.z+r*Math.sin(a),2.6+roll()*3.2]);
  }
  // A pair of fans has 94 branches, 72 of which are fine terminal
  // twigs. Those only need a single span. Keep the existing batch budget.
  const trianglesPerFan=(72+22*3)*4;
  for(const [x,z,height] of fans){
    if(indices.length/3+trianglesPerFan>=42000)break;
    const y=groundHeight(x,z,world.stage)-.19;
    const a=(roll()-.5)*1.5,dx=Math.cos(a),dz=Math.sin(a);
    const hue=roll()<.35?0xfb7bcf:0xff764c;
    const base=new THREE.Color(reef?0x4d162d:0x151639);
    const tip=new THREE.Color(reef?hue:roll()>.55?0x8770f6:0x369bcf);
    const head=new THREE.Color(reef?0xffdb94:0x84f5ed);
    const grow=(u:number,v:number,angle:number,depth:number,reach:number)=>{
      const bend=(roll()-.5)*.51, length=reach*(.87+.22*roll());
      let w=0;
      const spans=depth<2?1:3;
      for(let j=0;j<=spans;j++){
        const t=j/spans, h=height*(v+Math.cos(angle+bend*t)*length*t);
        const side=height*(u+Math.sin(angle+bend*t)*length*t);
        const width=height*(depth+.87-.5*t)*.0057;
        const light=1-(depth+1-t)/6, twist=.22*Math.sin(side*1.6)+.14*h;
        c.copy(base).lerp(tip,light*light);
        if(!depth && j===spans)c.copy(head).multiplyScalar(1.7);
        const k=pos.length/3;
        for(const sign of [-1,0,1]){
          const lateral=side+sign*width*Math.cos(angle),face=twist+(sign===0?width:0);
          pos.push(x+dx*lateral-dz*face,y+h-sign*width*Math.sin(angle),z+dz*lateral+dx*face);
          const glow=sign===0?1.32:sign===-1?.79:.37;
          rgb.push(c.r*glow,c.g*glow,c.b*glow);
        }
        if(j)indices.push(w,w+1,k,k,w+1,k+1,w+1,w+2,k+1,k+1,w+2,k+2);
        w=k;
      }
      if(!depth)return;
      const end=angle+bend,px=u+Math.sin(end)*length,py=v+Math.cos(end)*length;
      grow(px,py,end*.67+.27+.3*roll(),depth-1,reach*.81);
      grow(px,py,end*.67-.27-.3*roll(),depth-1,reach*.81);
    };
    grow(0,0,(roll()-.5)*.39,5,.31);
    grow(0,0,x<0?-.92:.92,4,.21);
  }
  const geo = new THREE.BufferGeometry();
  geo.userData.nurseryIndices = nurseryIndices || indices.length;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, side: THREE.DoubleSide, vertexColors: true,
    uniforms: { tide, mist: { value: new THREE.Color(reef ? 0x10556b : 0x08203c) } },
    vertexShader: `
      uniform float tide;
      varying vec3 pigment;
      varying vec3 lens;
      void main() {
        vec3 p = position;
        p.x += .048 * max(0., p.y + 6.) * sin(.42 * tide + p.y * .38 + p.z * .24);
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * eye;
        lens = vec3(gl_Position.xy / max(.1, gl_Position.w), -eye.z);
        pigment = color;
      }`,
    fragmentShader: `
      varying vec3 pigment;
      varying vec3 lens;
      uniform vec3 mist;
      void main() {
        float open = smoothstep(.16, .7, length(lens.xy)) + smoothstep(25., 38., lens.z);
        float opacity = smoothstep(3., 9., lens.z) * clamp(open, 0., 1.);
        if (opacity < .15) discard;
        gl_FragColor = vec4(mix(pigment, mist, smoothstep(12., 64., lens.z)), opacity);
        #include <colorspace_fragment>
      }`,
  });
  mat.forceSinglePass = true;
  const meadow = new THREE.Mesh(geo, mat);
  meadow.name = 'nursery-fronds';
  meadow.raycast = () => {};
  meadow.renderOrder = -3;
  return meadow;
}

/** Marine snow with focus falloff. It exists in world space, not on the HUD. */
function plankton(world: World, tide: THREE.IUniform<number>) {
  const rng = { rng: world.seed ^ 45166 }, xyz = [], variety = [];
  for (let i = 0; i < 4600; i++) {
    const diameter = i % 3 ? 156 : 49;
    xyz.push((random(rng) - .5) * diameter, random(rng) * 17 - 5, (random(rng) - .5) * diameter);
    variety.push(random(rng));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('variety', new THREE.Float32BufferAttribute(variety, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tide },
    vertexShader: `
      attribute float variety;
      uniform float tide;
      varying vec3 seed;
      void main() {
        vec3 pt = position;
        float phase = variety * 29.0 + tide * .42;
        pt.xy += vec2(.45 * sin(phase + pt.y * .32), .52 * cos(phase + pt.x * .21));
        vec4 eye = modelViewMatrix * vec4(pt, 1.);
        float far = max(0., -eye.z);
        float blur = 1. - smoothstep(1., 9., far);
        float fade = smoothstep(1.2, 4., far) * (1. - smoothstep(13., 41., far));
        seed = vec3(variety, blur, fade * (.55 + .26 * sin(phase)));
        gl_PointSize = min(55., (41. + 75. * variety + 115. * blur) / max(1., far));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec3 seed;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        float glint = .08 * (1. - smoothstep(0., 1., d)) + .61 * (1. - smoothstep(0., .52, d));
        float mist = .05 * (1. - smoothstep(.55, 1., d));
        vec3 tint = mix(vec3(.29, .92, .91), vec3(1., .68, .25), step(.83, seed.x));
        gl_FragColor = vec4(tint, mix(glint, mist, seed.y) * seed.z);
        #include <colorspace_fragment>
      }`,
  });
  const result = new THREE.Points(geo, mat);
  result.name = 'marine-snow'; result.raycast = () => {};
  return result;
}

export class ReefGardens {
  private readonly time = { value: 0 };
  readonly plants: THREE.Mesh;
  readonly snow: THREE.Points;
  readonly beams?: THREE.Mesh;
  constructor(world: World, parent: THREE.Group) {
    this.plants = forest(world, this.time);
    this.snow = plankton(world, this.time);
    parent.add(this.plants, this.snow);
    if (world.stage === 0) {
      this.beams = waterColumns(world.seed % 30, this.time, true);
      parent.add(this.beams);
    }
  }
  update(time: number, quality: Settings['quality']) {
    this.time.value = quality === 'low' ? 0 : time;
    this.snow.visible = quality !== 'low';
    if (this.beams) this.beams.visible = this.snow.visible;
    this.plants.geometry.setDrawRange(0, quality === 'low' ? this.plants.geometry.userData.nurseryIndices : Infinity);
  }
}
