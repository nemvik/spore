import * as THREE from 'three';
import type { Settings } from '../game/types';

/** Scattered light is anchored to the water column, never to the HUD or actors.
 * One depth-tested batch, with empty space between shafts. Angle follows the
 * key light at (-25, 60, 25); its foot is fixed in world coordinates. */
export function waterColumns(phase: number, clock: THREE.IUniform<number>, micro = false): THREE.Mesh {
  const anchors: number[] = [], profiles: number[] = [], indices: number[] = [];
  for (let row = -5; row <= 5; row++) for (let col = -5; col <= 5; col++) {
    const n = (row + 5) * 11 + col + 5;
    const x = n === 60 ? 1 : n === 49 ? -5 : col * 21 + 7 * Math.cos(n * 7.9 + phase);
    const z = n === 60 ? -11 : n === 49 ? -16 : row * 22 + 7 * Math.sin(n * 2.4 - phase);
    const width = n === 60 ? 6.4 : 6.1 + 1.9 * Math.sin(n * 5.2 + phase);
    for (const height of [0, 1]) for (const side of [-1, 1]) {
      anchors.push(x - 12 * height, -6.5 + 19.5 * height, z + 5 * height);
      profiles.push(side, height, width);
    }
    const a = n * 4;
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(anchors, 3));
  geo.setAttribute('profile', new THREE.Float32BufferAttribute(profiles, 3));
  geo.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { reefClock: clock },
    vertexShader: `
      attribute vec3 profile;
      uniform float reefClock;
      varying vec3 vShaft;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        float drift = sin(reefClock * 0.26 + profile.z * 3.5);
        eye.x += profile.z * (profile.x * mix(1.0, 0.60, profile.y) + drift * 0.09);
        vShaft = vec3(profile.xy, -eye.z);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec3 vShaft;
      void main() {
        float plume = 1.0 - smoothstep(0.0, 1.0, abs(vShaft.x));
        float strands = 1.0 - smoothstep(0.0, 0.18, abs(vShaft.x + 0.38))
                      + 0.6 * (1.0 - smoothstep(0.0, 0.08, abs(vShaft.x - 0.32)));
        float haze = smoothstep(7.0, 23.0, vShaft.z) * (1.0 - smoothstep(36.0, 78.0, vShaft.z));
        float height = smoothstep(0.0, 0.34, vShaft.y) * (1.0 - smoothstep(0.80, 1.0, vShaft.y));
        gl_FragColor = vec4(vec3(0.06, 0.85, 0.81), (0.205 * plume + 0.084 * strands) * haze * height);
        #include <colorspace_fragment>
      }`,
  });
  mat.forceSinglePass = true;
  const shafts = new THREE.Mesh(geo, mat);
  shafts.name = micro ? 'cell-scattered-light' : 'reef-scattered-light';
  shafts.raycast = () => {};
  shafts.renderOrder = -1;
  return shafts;
}

/** Separate program key: a rebuild or a quality toggle never recompiles the
 * other habitats' floor shaders. The existing habitat clock freezes at zero
 * with reduced motion. All GPU objects belong to the usual habitat tree. */
export class ReefLight {
  private readonly clock = { value: 0 };
  private readonly detail = { value: 1 };
  readonly shafts: THREE.Mesh;

  constructor(private readonly phase: number) {
    this.shafts = waterColumns(phase, this.clock);
  }

  update(time: number, quality: Settings['quality']): void {
    this.clock.value = time;
    this.detail.value = quality === 'low' ? 0 : quality === 'high' ? 2 : 1;
    this.shafts.visible = this.detail.value > 0;
  }

  finishFloor(mat: THREE.MeshStandardMaterial): void {
    mat.customProgramCacheKey = () => 'lumavora-reef-light-v1';
    mat.onBeforeCompile = shader => {
      shader.uniforms.reefClock = this.clock;
      shader.uniforms.reefDetail = this.detail;
      shader.uniforms.reefPhase = { value: this.phase };
      shader.vertexShader = `varying vec2 vReefBed;\n${shader.vertexShader}`
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvReefBed = position.xz;');
      shader.fragmentShader = `
        varying vec2 vReefBed;
        uniform float reefClock;
        uniform float reefDetail;
        uniform float reefPhase;
        ${shader.fragmentShader}`
        .replace('#include <color_fragment>', `#include <color_fragment>
          // Keep the authored patch colours visible through blue absorption.
          vec2 sand = vReefBed + reefPhase;
          float swell = sin(sand.x * 0.27 + sand.y * 0.11 + 1.8 * sin(sand.y * 0.25));
          float pool = smoothstep(-1.0, 1.0, 0.7 * swell + 0.45 * cos(sand.x * 0.16 - sand.y * 0.17));
          diffuseColor.rgb *= vec3(.09, .11, .33) * (.25 + 2.4 * pool * pool);
          diffuseColor.rgb += vec3(0.004, 0.005, 0.015);
          if (reefDetail > 0.0) {
            // Animated, refracted arcs; fade the lattice before it aliases at a distance.
            float t = reefClock * 0.27;
            float nearBed = 1.0 - smoothstep(18.0, 49.0, length(vViewPosition));
            vec2 p = sand * vec2(1.72, 2.04) + 1.4 * sin(sand.yx * vec2(1.35, 0.81) + vec2(t, -t));
            float arc = sin(p.x * 1.48 + t) + sin(p.y * 1.16 - t) + cos(dot(p, vec2(1.02, -0.94)));
            float lace = 1.0 - smoothstep(0.0, 0.22 + fwidth(arc), abs(arc));
            float glint = smoothstep(-0.2, 0.8, sin(p.y * 0.62 - t) + cos(p.x * 0.55 + t));
            float ripple = sand.y * 9.0 + 1.8 * cos(sand.x * 1.45 + swell) + sin(sand.y * 3.2);
            float bed = sin(ripple) + 0.4 * sin(ripple * 2.0);
            if (reefDetail > 1.0) {
              bed += 0.55 * sin(ripple * 2.8 + 4.0 * sin(sand.x * 2.8));
            }
            diffuseColor.rgb *= 1.0 + bed * nearBed * 0.085;
            float light = (0.28 + lace * (0.17 + glint)) * (0.11 + 0.89 * pool) * nearBed;
            diffuseColor.rgb += vec3(.038, .175, .165) * light;
          }
        `);
    };
  }
}

/** Pleat the existing coral membranes in local space, with no new triangles.
 * Keep the original cap radius; the ordinary obstacle clamp remains authoritative. */
export function pleatReefFan(geometry: THREE.BufferGeometry, radius: number, phase: number): void {
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), t = Math.min(1, Math.hypot(x, z) / radius);
    const angle = Math.atan2(z, x);
    const fold = Math.cos(angle * 5 + phase + t * 1.1);
    const scale = 1 - t * t * (0.12 + fold * 0.10);
    p.setXYZ(i, x * scale, p.getY(i) + radius * t * t * (0.16 + fold * 0.11), z * scale);
  }
  geometry.computeVertexNormals();
}

/** Vertex tint survives standard material cloning when the camera fades scenery.
 * Keep the underlying patch/health tint; no shader hooks on pickable plants. */
export function shadeReefGrowth(node: THREE.Group): void {
  const shade = new THREE.Color();
  const base = new THREE.Color(0x537292);
  const mid = new THREE.Color(0xaff6f6);
  const lip = new THREE.Color(0xffce97);
  for (const part of node.children) {
    if (!(part instanceof THREE.Mesh) || !(part.material instanceof THREE.MeshStandardMaterial)) continue;
    const geometry: THREE.BufferGeometry = part.geometry;
    const position = geometry.getAttribute('position');
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    const scale = 1 / Math.max(0.001, max.y - min.y);
    const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    for (let i = 0; i < position.count; i++) {
      const t = (position.getY(i) - min.y) * scale;
      const vein = 0.5 + 0.5 * Math.cos(position.getX(i) * 7 + position.getZ(i) * 5 - t * 3);
      shade.copy(base).lerp(mid, t * (0.65 + 0.35 * vein)).lerp(lip, THREE.MathUtils.smoothstep(t, 0.73, 1));
      colors.setXYZ(i, shade.r * (1 + t * t * 1.9), shade.g, shade.b);
    }
    geometry.setAttribute('color', colors);
    part.material.vertexColors = true;
  }
}
