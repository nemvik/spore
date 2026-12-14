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
        vec3 silt = diffuseColor.rgb * vec3(.24, .33, .71);
        diffuseColor.rgb = silt + light * vec3(.004, .056, .073);
        if (cellFlow.y > .0) {
          vec2 ripple = sin(p * vec2(.83, .77) + lens.yx * 1.7 + t);
          float seam = abs(dot(lens, vec2(.53, .47)) + dot(ripple, vec2(.15, .12)));
          float caustic = 1.0 - smoothstep(.0, .11 + fwidth(seam), seam);
          float rays = .5 + .5 * sin(dot(p, vec2(.99, -.38)) + lens.x * .46);
          vec3 beam = mix(vec3(.015,.19,.22), vec3(.16,.24,.14), rays * light);
          float nearField = 1.0 - smoothstep(25.0, 60.0, vViewPosition.z);
          diffuseColor.rgb += beam * ((.07 + .32 * light) * caustic + .15 * rays * light) * nearField;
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
 * Material ownership stays in createOrganism; a cached model can go to the
 * reef (or switch to low) without carrying a cell shader with it. */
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
  mat.customProgramCacheKey = () => key + '-microskin-v1';
  mat.onBeforeCompile = (shader, renderer) => {
    original.call(mat, shader, renderer);
    shader.vertexShader = 'varying vec2 vCellUV;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvCellUV = uv;');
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
        diffuseColor.rgb *= .70 + .13 * wave * equator + .22 * flecks * detail * equator;
        totalEmissiveRadiance += vec3(.12,.77,.94) * rim;
        totalEmissiveRadiance += vec3(.60,.34,.09) * vein * (.36 + .23 * wave);
      `);
  };
  mat.needsUpdate = true;
}

/** A recessed calyx; keep the centre much darker than the hatchling. */
export function tintCellNest(petals: THREE.BufferGeometry, mat: THREE.MeshStandardMaterial, ribs: THREE.MeshStandardMaterial): void {
  const pos = petals.getAttribute('position');
  const colors: number[] = [];
  const deep = new THREE.Color(0x102237), edge = new THREE.Color(0xdc9853), tint = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const ray = .5 + .5 * Math.cos(18 * Math.atan2(z, x));
    const r = Math.min(1, Math.hypot(x, z) / 2.15);
    tint.copy(deep).lerp(edge, Math.pow(r, 4) * (.14 + .86 * ray));
    colors.push(tint.r, tint.g, tint.b);
  }
  petals.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mat.vertexColors = true;
  mat.color.setHex(0xffffff);
  mat.emissive.setHex(0x19324d);
  mat.opacity = .56; // Translucent scenery stays click-through (< .6).
  ribs.color.setHex(0xb9865e);
  ribs.roughness = .4;
}
