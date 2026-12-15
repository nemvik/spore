import * as THREE from 'three';
import type { Settings } from '../game/types';

/** Refract the floor's existing vertex colours in world space. A single uniform
 * belongs to this habitat, not the renderer or the persistent world. */
export function prepareCellWater(floor: THREE.MeshStandardMaterial, habitat: THREE.Group, phase: number): void {
  const flow = new THREE.Vector2();
  habitat.userData.cellFlow = flow;
  floor.customProgramCacheKey = () => 'lumavora-microwater-v1';
  floor.onBeforeCompile = shader => {
    shader.uniforms.cellFlow = { value: flow };
    shader.uniforms.cellPhase = { value: phase };
    shader.vertexShader = 'varying vec2 vCellXZ;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvCellXZ = position.xz;');
    shader.fragmentShader = `varying vec2 vCellXZ;
      uniform vec2 cellFlow;
      uniform float cellPhase;
      ${shader.fragmentShader}`.replace('#include <color_fragment>', `
        #include <color_fragment>
        // Broad shafts and fine caustic folds share their refraction. Never
        // overlay the swimmer, food, or action brackets with a screen pass.
        vec2 p = vCellXZ + cellPhase;
        float t = cellFlow.x * .21;
        vec2 lens = sin(p * vec2(.32, .27) + sin(p.yx * .19 + t) * 1.36 - t);
        float pool = .5 + .5 * sin(dot(p, vec2(.22, -.11)) + .72 * lens.y + t * .45);
        float light = pool * pool;
        vec3 silt = diffuseColor.rgb * vec3(.09, .12, .34);
        float trough = .5 + .5 * sin(dot(p, vec2(.38, -.21)) + lens.x * .91 + lens.y * .84);
        float bloom = light * (.23 + .95 * trough * trough);
        diffuseColor.rgb = silt + bloom * vec3(.005, .103, .134);
        if (cellFlow.y > .0) {
          vec2 ripple = sin(p * vec2(.83, .77) + lens.yx * 1.7 + t);
          float seam = abs(dot(lens, vec2(.53, .47)) + dot(ripple, vec2(.15, .12)));
          float caustic = 1.0 - smoothstep(.0, .11 + fwidth(seam), seam);
          float rays = .5 + .5 * sin(dot(p, vec2(.99, -.38)) + lens.x * .46);
          vec3 beam = mix(vec3(.015,.26,.38), vec3(.12,.45,.28), rays * light);
          float nearField = 1.0 - smoothstep(25.0, 60.0, vViewPosition.z);
          vec2 cells = vCellXZ * 1.74 + lens.yx * 1.43 + ripple * .25;
          float veil = sin(cells.x + t) + .57 * sin(cells.y + t) + .78 * cos(dot(cells, vec2(1.47, -.97)));
          float frost = 1.0 - smoothstep(.01, .08 + fwidth(veil), abs(veil));
          float silk = .5 + .5 * cos(cells.y * 6. + 2. * sin(cells.x * 2.) + veil * 4.);
          diffuseColor.rgb *= .82 + silk * .25;
          diffuseColor.rgb += beam * ((.05 + .42 * bloom) * caustic + .21 * rays * bloom +
                                      (.035 + .56 * bloom) * frost) * nearField;
        }
      `);
  };
}

/** Called only for a stage-zero world. Low uses the broad, static wash. */
export function syncCellWater(habitat: THREE.Group, settings: Settings, time: number): void {
  const flow = habitat.userData.cellFlow as THREE.Vector2 | undefined;
  const detail = settings.quality !== 'low';
  flow?.set(settings.reducedMotion || !detail ? 0 : time, detail ? 1 : 0);
}

/** Preserve the game's ordinary body surface, living-edge finish and picking.
 * Material ownership stays in createOrganism. The swimmer keeps its dorsal
 * markings through the reef and sheds this coating on land or low quality. */
type Skin = THREE.MeshStandardMaterial;
const coatings = new WeakMap<Skin, Pick<Skin, 'onBeforeCompile' | 'customProgramCacheKey'>>();
export function setCellMembrane(model: THREE.Group, enabled: boolean): void {
  const body = model.userData.attachmentSurface as THREE.Mesh<THREE.BufferGeometry, Skin> | undefined;
  if (!body) return;
  const mat = body.material;
  const coating = coatings.get(mat);
  if (!enabled) {
    if (!coating) return;
    mat.onBeforeCompile = coating.onBeforeCompile;
    mat.customProgramCacheKey = coating.customProgramCacheKey;
    mat.needsUpdate = true;
    coatings.delete(mat);
    return;
  }
  if (coating) return;
  const original = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  coatings.set(mat, { onBeforeCompile: original, customProgramCacheKey: mat.customProgramCacheKey });
  mat.customProgramCacheKey = () => key + '-microskin-v2';
  mat.onBeforeCompile = (shader, renderer) => {
    original.call(mat, shader, renderer);
    shader.vertexShader = 'varying vec2 vCellUV;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvCellUV = uv;').replace(
      // Pulling back for a mature swimmer at the outflow should reveal more
      // water, not bury its luminous body in the same haze as distant reefs.
      '#include <fog_vertex>', `#include <fog_vertex>
        #ifdef USE_FOG
          vFogDepth = min(vFogDepth, 16.0);
        #endif
      `);
    shader.fragmentShader = 'varying vec2 vCellUV;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        // A curved dorsal vein between the existing paired rows of beads.
        // Periodic angular terms meet seamlessly at the UV wrap.
        float a = vCellUV.x * 6.2831853;
        float z = vCellUV.y;
        float equator = 4.0 * z * (1.0 - z);
        float wave = sin(32.0 * z + 2.4 * cos(a));
        float vein = pow(max(.0, cos(a + .07 * wave)), 92.0) * equator;
        float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
        float flecks = max(.0, sin(a * 24.0 + wave) * sin(89.0 * z + cos(a * 9.0)));
        float detail = 1.0 - smoothstep(.012, .038, fwidth(z));
        float core = pow(max(.0, cos(a)), 12.) * exp(-pow(abs(z - .55) * 8., 2.));
        float seams = smoothstep(.46, .95, sin(z * 61. - 2.8 * cos(a * 2.)));
        float stria = .5 + .5 * cos(a * 9. + sin(z * 7.));
        diffuseColor.rgb *= (.20 + .19 * wave * equator + .13 * flecks * detail * equator) * (.44 + .65 * stria);
        totalEmissiveRadiance += vec3(.015,.30,.32) * seams * (.17 + .64 * stria) * equator;
        totalEmissiveRadiance += vec3(1.,.51,.06) * core * (1.3 + .7 * flecks);
        totalEmissiveRadiance += vec3(.01,.12,.19) * (1. - core) * equator;
        totalEmissiveRadiance += vec3(.12,.77,.94) * rim;
        totalEmissiveRadiance += vec3(.60,.34,.09) * vein * (.36 + .23 * wave);
      `);
  };
  mat.needsUpdate = true;
}
