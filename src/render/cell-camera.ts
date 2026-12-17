import { OrthographicCamera, Vector3 } from 'three';
import type { Vec3 } from '../game/types';

/** One scale for the entire feeding plane, including the click and HUD rays.
 * The lens follows the cell exactly. Only the field of view eases as it grows. */
export class CellCamera {
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, .1, 260);
  private readonly center = new Vector3();
  private height = 0;

  follow(pos: Vec3, yaw: number, distance: number, aspect: number, dt: number, snap: boolean) {
    const height = 3 + distance * 1.14;
    this.height += (height - this.height) * (snap || !this.height ? 1 : 1 - Math.exp(-dt * 4.5));
    const half = this.height / 2, camera = this.camera;
    camera.top = half;
    camera.bottom = -half;
    camera.right = half * aspect;
    camera.left = -camera.right;
    camera.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    this.center.copy(pos).addScaledVector(camera.up, .065 * this.height);
    camera.position.copy(this.center);
    // Keep the eye below surface effects even when the frame widens.
    camera.position.y += 14;
    camera.lookAt(this.center);
    camera.updateProjectionMatrix();
    return camera;
  }
}
