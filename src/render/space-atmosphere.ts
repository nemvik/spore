import * as THREE from 'three';
import type { Settings } from '../game/types';
import type { StarSystem } from '../game/galaxy';
import type { ForeignPlanet } from '../game/space-expedition-types';

export const solarDirection = new THREE.Vector3(-.84, .48, -.35).normalize();

// One small seamless tile, shared by sky, land and weather. Pure rendering math:
// never sample the simulation RNG or store any weather in the save.
function grain(i: number) {
  let n = Math.imul(i ^ (i >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

let tile: Uint8Array | undefined;
function weatherMap() {
  const size = 256;
  if (!tile) {
    tile = new Uint8Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let value = 0, weight = .43;
      for (let grid = 8; grid <= size; grid *= 2) {
        const u = x * grid / size, v = y * grid / size;
        const i = Math.floor(u), j = Math.floor(v);
        const row = (k: number) => THREE.MathUtils.lerp(grain(grid * grid + k * grid + i),
          grain(grid * grid + k * grid + (i + 1) % grid), THREE.MathUtils.smoothstep(u - i, 0, 1));
        value += weight * THREE.MathUtils.lerp(row(j), row((j + 1) % grid), THREE.MathUtils.smoothstep(v - j, 0, 1));
        weight *= .58;
      }
      tile[y * size + x] = Math.min(255, Math.round(255 * value));
    }
  }
  const map = new THREE.DataTexture(tile, size, size, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const worldVertex = /* glsl */ `
  varying vec3 local, nWorld, eye;
  #ifdef USE_COLOR
    varying vec3 biome;
  #endif
  void main() {
    local = position;
    nWorld = mat3(modelMatrix) * position;
    eye = cameraPosition - (modelMatrix * vec4(position,1.)).xyz;
    #ifdef USE_COLOR
      biome = color;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`;

const surfaceFragment = /* glsl */ `
  varying vec3 local, nWorld, eye, biome;
  uniform sampler2D weather;
  uniform vec3 lightDir;
  uniform float origin, drift, density, wet;
  void main() {
    vec3 n = normalize(nWorld), v = normalize(eye), p = normalize(local);
    float incidence = dot(n,lightDir);
    float day = smoothstep(-.13,.18,incidence);
    float facing = clamp(dot(n,v),0.,1.);
    float grazing = 1.-facing;
    float sunset = 1.-smoothstep(.0,.24,abs(incidence));
    // Oblique projections avoid a hard longitude seam at either pole.
    vec2 uv = vec2(p.x+.43*p.z,p.y-.57*p.z)+origin;
    float grain = texture2D(weather,uv*2.7).r;
    float rock = texture2D(weather,p.zy*1.7 + uv*.74 + grain*.045).r;
    float detail = (.6*grain+.4*rock)-.5;
    // Keep the original atlas / live climate vertex palette. Only blue water
    // receives wave sparkle; barren blue-grey ice is not a liquid ocean.
    float sea = wet * smoothstep(.015,.105,biome.b-biome.g + detail*.14);
    vec3 base = biome * (1. + detail * 1.65 + (rock-.5)*.8);
    base *= mix(vec3(1.09,1.,.86), vec3(.38,.72,1.15), sea);
    vec2 air = vec2(uv.x+.34*uv.y,uv.y*1.56) + vec2(drift,.09*p.x*p.y);
    float warp = texture2D(weather,air*.55).r;
    air += vec2(warp,-warp)*.095;
    float cloud = texture2D(weather,air).r*.74 + texture2D(weather,air*3.1).r*.26;
    #ifdef HIGH_DETAIL
      cloud += (texture2D(weather,air*8.2).r-.5)*.16;
    #endif
    cloud = smoothstep(.516,.71,cloud) * min(1.,density*1.45);
    vec3 noon = vec3(1.,.95,.79) * (1.38 * max(incidence,0.) + .19);
    vec3 color = base * mix(vec3(.037,.045,.086),noon,day);
    color += vec3(.003,.006,.02) * (1.-day);
    float specular = max(0.,dot(n,normalize(lightDir+v)));
    color += sea * day * (1.+detail*2.) * vec3(1.,.87,.64) *
      (.25 * pow(specular,24.) + 1.5 * pow(specular,182.));
    vec3 cloudLight = mix(vec3(.020,.036,.078),noon,day) + vec3(.58,.14,.035)*sunset;
    color = mix(color,cloudLight,cloud*.86);
    color += density * (vec3(.11,.38,.84) * (day+.12) * pow(grazing,2.1)
      + vec3(.42,.84,1.) * (day+.08) * pow(grazing,6.)
      + vec3(.58,.10,.045) * sunset * (.12+grazing));
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Retain the mutable atmosphere material used by updateForeignGlobe.
// Back faces are occluded by the opaque planet except at its silhouette.
const limbFragment = /* glsl */ `
  varying vec3 nWorld, eye;
  uniform vec3 lightDir, diffuse;
  uniform float opacity;
  void main() {
    vec3 n = normalize(nWorld);
    float incidence = dot(n,lightDir);
    float radial = clamp(-dot(n,normalize(eye)) * 3.25,0.,1.);
    float lit = smoothstep(-.45,.34,incidence);
    vec3 tint = mix(vec3(.09,.36,1.),vec3(.19,.64,1.) + diffuse*.45,lit);
    tint += vec3(1.,.28,.085) * (1.-smoothstep(0.,.24,abs(incidence)));
    gl_FragColor = vec4(tint,radial*radial*radial*(.13+.87*lit)*min(1.,opacity*7.));
    #include <colorspace_fragment>
  }`;

function starField(seed: number, quality: Settings['quality']) {
  const count = quality === 'low' ? 1000 : quality === 'medium' ? 4000 : 6800;
  const vertices = new Float32Array(count*3), intensity = new Float32Array(count);
  for (let i=0; i<count; i++) {
    const theta = grain(seed+i*3)*Math.PI*2, y = grain(seed+i*3+1)*2-1;
    const ring = Math.sqrt(1-y*y)*500;
    vertices.set([ring*Math.cos(theta),y*500,ring*Math.sin(theta)],i*3);
    intensity[i] = grain(seed+i*3+2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(vertices,3));
  geo.setAttribute('brightness',new THREE.BufferAttribute(intensity,1));
  return new THREE.Points(geo,new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader: `
      attribute float brightness;
      varying vec3 tint;
      void main(){
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize = 1.35 + pow(brightness,8.) * 5.;
        tint = mix(vec3(.72,.86,1.),vec3(1.,.81,.56),step(.8,fract(brightness*31.))) * (.32+.68*brightness);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        vec2 p = gl_PointCoord-.5;
        float falloff = max(0.,1.-4.*dot(p,p));
        gl_FragColor = vec4(tint,.13*falloff+.87*pow(falloff,6.));
        #include <colorspace_fragment>
      }`
  }));
}

export class OrbitalLight {
  readonly sky = new THREE.Group();
  private map: THREE.DataTexture | null = null;
  private density = {value:1};
  private wet = {value:1};
  private drift = {value:0};
  private plumes: THREE.Mesh[] = [];

  constructor(globe: THREE.Group, system: StarSystem, quality: Settings['quality']) {
    this.sky.name = 'orbital-sky';
    this.sky.add(starField(system.seed,quality));
    if (quality === 'low') return;
    this.map = weatherMap();
    const weather = {value:this.map}, lightDir = {value:solarDirection}, origin = {value:grain(system.seed)};
    this.sky.add(new THREE.Mesh(new THREE.SphereGeometry(640,32,16),new THREE.ShaderMaterial({
      uniforms:{weather,origin},side:THREE.BackSide,depthWrite:false,vertexShader:worldVertex,
      fragmentShader: `
        uniform sampler2D weather;
        uniform float origin;
        varying vec3 local;
        void main(){
          vec3 d=normalize(local);
          vec2 uv=vec2(d.x+.48*d.z,d.y-.37*d.z)+origin;
          float w=texture2D(weather,uv*.56).r;
          float streak=d.y+.30+.40*d.x+.32*(w-.5);
          float haze=texture2D(weather,uv*1.65+w*.25).r;
          float nebula=exp(-19.*abs(streak))*(.15+haze*haze*1.8);
          vec3 tint=mix(vec3(.053,.028,.115),vec3(.012,.103,.155),smoothstep(.26,.64,w));
          gl_FragColor=vec4(vec3(.0018,.0034,.011)+tint*(nebula + .12*w),1.);
          #include <colorspace_fragment>
        }`
    })));
    const shell = globe.children.at(-1) as THREE.Mesh<THREE.SphereGeometry,THREE.MeshBasicMaterial>;
    shell.scale.setScalar(1.023);
    shell.material.side = THREE.BackSide; shell.material.blending = THREE.AdditiveBlending;
    shell.material.onBeforeCompile = shader => {
      shader.uniforms.lightDir = lightDir;
      shader.vertexShader = worldVertex; shader.fragmentShader = limbFragment;
    };
    const surface = new THREE.ShaderMaterial({
      vertexColors:true, vertexShader:worldVertex, fragmentShader:surfaceFragment,
      defines:quality === 'high' ? {HIGH_DETAIL:1} : {},
      uniforms:{weather,origin,lightDir,density:this.density,drift:this.drift,wet:this.wet}
    });
    for (const layer of globe.children) {
      if (!(layer instanceof THREE.Mesh) || layer === shell) continue;
      const geometry = layer.geometry;
      if (!geometry.hasAttribute('color')) {
        const colors = new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count*3),3);
        for (let i=0;i<colors.count;i++) colors.setXYZ(i,layer.material.color.r,layer.material.color.g,layer.material.color.b);
        geometry.setAttribute('color',colors);
      }
      layer.material.dispose(); layer.material = surface;
    }
  }

  // The planet owns this texture; its surface borrows it without another upload.
  get terrainMap() { return this.map; }

  /** Flight-only finishes. Keep editor geometry, part transforms and paid colors. */
  finishShip(ship: THREE.Group) {
    ship.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      if (node.userData.exhaust) {
        this.plumes.push(node);
        if (!this.map) return;
        node.material.dispose();
        node.material = new THREE.ShaderMaterial({
          transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
          vertexShader:`
            varying float tip;
            void main(){
              tip=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
          fragmentShader:`
            varying float tip;
            void main(){
              vec3 light=mix(vec3(.64,1.,1.),vec3(.015,.39,1.),smoothstep(0.,.77,tip));
              gl_FragColor=vec4(light,1.-smoothstep(.15,1.,tip));
              #include <colorspace_fragment>
            }`
        });
      } else if (node.material instanceof THREE.MeshStandardMaterial) {
        if (node.parent?.userData.kind === 'hull') node.material.roughness = .29;
        if (node.parent === ship && node.geometry instanceof THREE.SphereGeometry) {
          node.material.color.set('#65bcd7');
          node.material.emissive.set('#0c3443');
        }
      }
    });
  }

  update(time: number, reducedMotion: boolean, system: StarSystem, climate?: ForeignPlanet) {
    // At 20 tiles all three cloud frequencies repeat, without a weather jump.
    this.drift.value = reducedMotion ? 0 : (time * .0014) % 20;
    // animateShip scales the cone about its center. Pin its base to the nozzle.
    for (const plume of this.plumes) plume.position.z = .55 + .65 * plume.scale.y;
    this.density.value = system.index === 0 ? .9 : THREE.MathUtils.clamp((climate?.atmosphere ?? system.atmosphere)+.8,0,1);
    this.wet.value = system.index === 0 || (climate ? Math.hypot(climate.temperature,climate.atmosphere)<.66 : system.living) ? 1 : 0;
  }

  // disposeObject handles geometries/materials, but never shared texture uniforms.
  dispose() { this.map?.dispose(); }
}
