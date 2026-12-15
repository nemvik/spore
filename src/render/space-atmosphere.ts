import * as THREE from 'three';
import { engineHalo } from './space-flow';
import { skyVault, corona } from './space-vault';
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
    float day = smoothstep(-.075,.145,incidence);
    float facing = clamp(dot(n,v),0.,1.);
    float grazing = 1.-facing;
    float sunset = 1.-smoothstep(.0,.24,abs(incidence));
    // Oblique projections avoid a hard longitude seam at either pole.
    vec2 uv = vec2(p.x+.43*p.z,p.y-.57*p.z)+origin;
    float grain = texture2D(weather,uv*2.7).r;
    #ifdef LOW_DETAIL
      float rock = grain;
    #else
      float rock = texture2D(weather,p.zy*1.7 + uv*.74 + grain*.045).r;
    #endif
    float detail = (.6*grain+.4*rock)-.5;
    // Keep the original atlas / live climate vertex palette. Only blue water
    // receives wave sparkle; barren blue-grey ice is not a liquid ocean.
    float sea = wet * smoothstep(.015,.105,biome.b-biome.g + detail*.14);
    vec3 base = biome * (1. + detail * 1.65 + (rock-.5)*.8);
    base *= mix(vec3(.87,1.06,.82), vec3(.12,.59,.99), sea);
    // Low: two samples total, static weather, no relief derivatives or glint.
    #ifdef LOW_DETAIL
      float cloud = texture2D(weather,vec2(uv.x+.34*uv.y,uv.y*1.56)+grain*.073).r;
    #else
      vec2 air = vec2(uv.x+.34*uv.y,uv.y*1.56) + vec2(drift,.09*p.x*p.y);
      float warp = texture2D(weather,air*.55).r;
      air += vec2(warp,-warp)*.095;
      float cloud = texture2D(weather,air).r*.74 + texture2D(weather,air*3.1).r*.26;
      #ifdef HIGH_DETAIL
        cloud += (texture2D(weather,air*8.2).r-.5)*.16;
      #endif
    #endif
    cloud = smoothstep(.485,.698,cloud) * min(1.,density*1.45);
    vec3 noon = vec3(1.,.95,.79) * (1.38 * max(incidence,0.) + .19);
    #ifndef LOW_DETAIL
      // Gradient of the same height field: copper sun catches raised coastal ridges.
      vec2 ridgeGrad = vec2(dFdx(detail),dFdy(detail)) / max(.002,length(fwidth(uv)));
      base *= 1. + clamp(dot(ridgeGrad,vec2(-.024,-.014)),-.36,.55)*(1.-sea);
    #endif
    vec3 color = base * mix(vec3(.029,.049,.12),noon,day);
    color += vec3(.003,.006,.02) * (1.-day);
    #ifndef LOW_DETAIL
      float specular = max(0.,dot(n,normalize(lightDir+v)));
      color += sea * day * (1.+detail*2.) * vec3(1.,.87,.64) *
        (.25 * pow(specular,24.) + 1.5 * pow(specular,182.));
    #endif
    color += vec3(.07,.55,.44)*sea*(1.-sea)*max(0.,incidence)*2.7;
    vec3 cloudLight = mix(vec3(.020,.036,.078),noon,day) + vec3(.58,.14,.035)*sunset;
    color = mix(color,cloudLight,cloud*.92);
    color += density * (vec3(.05,.46,.88) * (day+.12) * grazing*grazing
      + vec3(.42,.84,1.) * (day+.08) * (grazing*grazing*grazing)*(grazing*grazing*grazing)
      + vec3(.87,.22,.038) * sunset * (.12+grazing));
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
  const count = quality === 'low' ? 1100 : quality === 'medium' ? 5200 : 8000;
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
        gl_PointSize = 1.85 + pow(brightness,14.) * 8.;
        tint = mix(vec3(.72,.86,1.),vec3(1.,.81,.56),step(.8,fract(brightness*31.))) * (.32+.68*brightness);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        vec2 p = gl_PointCoord-.5;
        float falloff = max(0.,1.-4.*dot(p,p));
        gl_FragColor = vec4(tint,.11*falloff+1.15*pow(falloff,8.));
        #include <colorspace_fragment>
      }`
  }));
}

export class OrbitalLight {
  readonly sky = new THREE.Group();
  private readonly map: THREE.DataTexture;
  private readonly low: boolean;
  private vault: THREE.DataTexture | null = null;
  private density = {value:1};
  private wet = {value:1};
  private drift = {value:0};
  private plumes: THREE.Mesh[] = [];

  constructor(globe: THREE.Group, system: StarSystem, quality: Settings['quality']) {
    this.sky.name = 'orbital-sky';
    this.sky.add(starField(system.seed,quality));

    this.low = quality === 'low';
    this.map = weatherMap();
    const weather = {value:this.map}, lightDir = {value:solarDirection}, origin = {value:grain(system.seed)};
    if (!this.low) this.addVault(system);
    const shell = globe.children.at(-1) as THREE.Mesh<THREE.SphereGeometry,THREE.MeshBasicMaterial>;
    shell.scale.setScalar(1.023);
    shell.material.side = THREE.BackSide; shell.material.blending = THREE.AdditiveBlending;
    shell.material.onBeforeCompile = shader => {
      shader.uniforms.lightDir = lightDir;
      shader.vertexShader = worldVertex; shader.fragmentShader = limbFragment;
    };
    const surface = new THREE.ShaderMaterial({
      vertexColors:true, vertexShader:worldVertex, fragmentShader:surfaceFragment,
      defines:quality === 'high' ? {HIGH_DETAIL:1} : this.low ? {LOW_DETAIL:1} : {},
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

  private addVault(system:StarSystem) {
    this.vault = skyVault(tile!);
    // Raw display-space RGB; only one bilinear lookup and no weather math.
    const panorama = new THREE.Mesh(new THREE.SphereGeometry(640,64,32),new THREE.ShaderMaterial({
      uniforms:{vault:{value:this.vault},
        tint:{value:system.living ? new THREE.Vector3(.88,1.14,1.08) : system.temperature<0 ?
          new THREE.Vector3(.8,.97,1.26) : new THREE.Vector3(1.19,.86,.89)},
        offset:{value:(grain(system.seed)-.5)*.156},
      }, side:THREE.BackSide, depthWrite:false,
      vertexShader:`
        varying vec2 tex;
        void main(){ tex=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`
        varying vec2 tex;
        uniform sampler2D vault;
        uniform vec3 tint;
        uniform float offset;
        void main(){
          vec3 sky=texture2D(vault,vec2(fract(tex.x+offset),tex.y)).rgb;
          gl_FragColor=vec4(sky*tint,1.);
        }`
    }));
    panorama.renderOrder = 2; // fill only sky left uncovered by opaque land
    this.sky.add(panorama,corona());
  }

  // The planet owns this texture; its surface borrows it without another upload.
  get terrainMap() { return this.low ? null : this.map; }

  /** Flight-only finishes. Keep editor geometry, part transforms and paid colors. */
  finishShip(ship: THREE.Group) {
    ship.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      if (node.userData.exhaust) {
        this.plumes.push(node);
        if (this.low) return;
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
          node.material.color.set('#1a465c');
          node.material.emissive.set('#0c3443');
          // Broad reflected strips in the tinted canopy, no probe or cubemap.
          node.material.onBeforeCompile = shader => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
              vec3 reflection = reflect(-normalize(vViewPosition),normal);
              float strip = 1.-smoothstep(.0,.11,abs(reflection.y-.35));
              outgoingLight += vec3(.08,.33,.41)*max(0.,reflection.y)+vec3(.39,.73,.76)*strip;
              #include <opaque_fragment>`);
          };
        }
      }
    });
    if (!this.low) for (const plume of this.plumes) {
      const halo=engineHalo();
      halo.position.y=-.42;
      plume.add(halo);
    }
  }

  update(time: number, reducedMotion: boolean, system: StarSystem, climate?: ForeignPlanet) {
    // At 20 tiles all three cloud frequencies repeat, without a weather jump.
    this.drift.value = reducedMotion || this.low ? 0 : (time * .0014) % 20;
    // animateShip scales the cone about its center. Pin its base to the nozzle.
    for (const plume of this.plumes) {
      plume.scale.y *= this.low ? 1 : 2.15;
      plume.position.z = .55 + .65 * plume.scale.y;
    }
    this.density.value = system.index === 0 ? .9 : THREE.MathUtils.clamp((climate?.atmosphere ?? system.atmosphere)+.8,0,1);
    this.wet.value = system.index === 0 || (climate ? Math.hypot(climate.temperature,climate.atmosphere)<.66 : system.living) ? 1 : 0;
  }

  // disposeObject handles geometries/materials, but never shared texture uniforms.
  dispose() { this.map.dispose(); this.vault?.dispose(); }
}
