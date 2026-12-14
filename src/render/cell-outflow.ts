import * as THREE from 'three';
import { transitionStatus } from '../game/simulation';
import type { GameState } from '../game/types';

/** The outflow is a world-space opening inside the reeds. Its cyan tide only
 * ignites once the same checks as G pass; a golden rim means G works here. */
export class CellOutflow {
  private clock = { value: 0 };
  private inRange = { value: 0 };
  readonly lens: THREE.Mesh;
  constructor() {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, uniforms: { tide: this.clock, inRange: this.inRange },
      vertexShader: `
        varying vec2 uv0;
        void main() {
          uv0 = uv * 2. - 1.;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec2 uv0;
        uniform float tide;
        uniform float inRange;
        void main() {
          float r = length(uv0);
          float theta = atan(uv0.y, uv0.x + .00001);
          float twist = theta * 6. + r * 9. - tide * .87;
          float d = r - .57 - .034 * sin(twist) - .023 * sin(11. * theta - tide * .43);
          float veil = 1. - smoothstep(.0, .39, abs(d));
          float edge = 1. - smoothstep(.0, .025 + fwidth(r), abs(d));
          float strand = .5 + .5 * sin(r * 53. - tide * 2. + sin(twist) * 2.4);
          float flare = pow(.5 + .5 * sin(twist), 5.);
          vec3 pigment = mix(vec3(.015,.52,.76), vec3(.96,.72,.16), inRange * (edge + .24 * flare));
          float light = veil * (.16 + .14 * strand + .38 * flare) + edge * .66;
          gl_FragColor = vec4(pigment, min(1., light));
          #include <colorspace_fragment>
        }`,
    });
    material.forceSinglePass = true;
    this.lens = new THREE.Mesh(new THREE.PlaneGeometry(11, 12.5), material);
    this.lens.name = 'earned-outflow';
    this.lens.raycast = () => {};
  }

  update(s: GameState, reduced: boolean) {
    const status = transitionStatus(s);
    this.lens.visible = !!status.gate && !s.deathReason && s.player.health > 0 &&
      status.requirements.every(r => r.met);
    if (!this.lens.visible || !status.gate) return;
    const { x, y, z } = status.gate.pos;
    this.lens.position.set(x, y + 2.8, z - .35);
    this.clock.value = reduced ? 0 : s.world.time;
    this.inRange.value = Number(status.ready);
  }
}
