import * as THREE from 'three';
import type { Resource } from '../game/types';

/** One surface batch per pickable blossom. No texture, extra click collider or
 * transparent proxy. A dark inner fold / warm lip stays legible at thumbnail size. */
class Petals {
  readonly xyz: number[] = [];
  readonly rgb: number[] = [];
  readonly indices: number[] = [];
  add(a: number, inner: number, outer: number, width: number, h: number, arch: number,
      bend: number, root: THREE.Color, edge: THREE.Color, rows: number, columns: number) {
    const start = this.xyz.length / 3, tint = new THREE.Color();
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const swelling = Math.pow(Math.sin(Math.PI * (.03 + .94 * t)), .7);
      const angle = a + t * bend, ca = Math.cos(angle), sa = Math.sin(angle);
      for (let k = 0; k <= columns; k++) {
        const f = k * 2 / columns - 1, fold = Math.abs(f);
        const r = THREE.MathUtils.lerp(inner, outer, t) - width * .18 * f * f;
        const w = width * f * swelling;
        const y = t * h + arch * swelling + width * (.55 * f * f - .22) * swelling;
        this.xyz.push(r * ca - w * sa, y, r * sa + w * ca);
        const lip = Math.pow(t, 6), ribs = .5 + .5 * Math.cos(f * 25);
        tint.copy(root).lerp(edge, Math.min(1, .34 * t * t + .45 * lip + .2 * fold ** 3 + .08 * ribs))
          .multiplyScalar((.32 + t * .84) * (1 + lip * 1.8 + ribs * .15));
        this.rgb.push(tint.r, tint.g, tint.b);
        if (j === rows || k === columns) continue;
        const b = start + j * (columns + 1) + k;
        this.indices.push(b, b + 1, b + columns + 1, b + 1, b + columns + 2, b + columns + 1);
      }
    }
  }

  finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3));
    g.setIndex(this.indices); g.computeVertexNormals();
    return g;
  }
}

/** Fold a cold blue / warm copper iris below the swimmer, not over it.
 * Leave a deliberate gap along the forward sightline to the first meal. */
export function cradleIris(reef: boolean) {
  const shape = new Petals();
  const base = new THREE.Color(reef ? 0x401836 : 0x0a1234);
  const gold = new THREE.Color(0xcc733e), blue = new THREE.Color(reef ? 0xff7264 : 0x176577);
  for (let i = 0; i < 29; i++) {
    const a = i * Math.PI * 2 / 29;
    const rise = Math.cos(a) ** 4;
    shape.add(a, .12, 2.87 + .21 * Math.cos(7 * a), .48, .08 + .52 * rise, -.52,
      .43, base, i % 5 ? blue : gold, 10, 8);
    shape.add(a + .07, .43, 1.84 + .21 * Math.sin(6 * a), .29, -.04, -.13,
      -.23, base, blue, 8, 6);
  }
  const geo = shape.finish();
  geo.translate(0, -.33, 0);
  return geo;
}

export function planktonFruit(r: Resource): THREE.Group {
  const node = new THREE.Group();
  const flower = new Petals();
  const algae = r.kind === 'algae';
  const low = new THREE.Color(algae ? 0x0c5440 : 0x462069);
  const high = new THREE.Color(algae ? 0xaaff5c : 0xff83bc);
  const n = algae ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n;
    flower.add(a, .02, algae ? .57 : .88, algae ? .31 : .35, algae ? 1 + .18 * Math.sin(a) : .52,
      -.14, algae ? .2 : .73, low, high, 6, 4);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide,
    roughness: .34, emissive: low, emissiveIntensity: .4 });
  mat.forceSinglePass = true;
  const petals = new THREE.Mesh(flower.finish(), mat);
  petals.position.y = -.36;
  const pearl = new THREE.Mesh(new THREE.IcosahedronGeometry(algae ? .34 : .47, 1),
    new THREE.MeshStandardMaterial({ color: 0xffe6a1, emissive: algae ? 0xa5df38 : 0xff8319,
      emissiveIntensity: 1.2, roughness: .28 }));
  pearl.position.y = algae ? .27 : .17;
  node.add(petals, pearl);
  node.name = 'plankton-' + r.id;
  return node;
}

/** The ocean's edible blossom reappears as a folded pod on dry land.
 * Its lower leaves meet the ground at the resource's actual presentation scale. */
export function shorePod(leaf: boolean) {
  const shape = new Petals();
  const root = new THREE.Color(leaf ? 0x073239 : 0x352353);
  const blade = new THREE.Color(leaf ? 0x69ed98 : 0xe59af6);
  const tip = new THREE.Color(leaf ? 0xdbff80 : 0xffc7a6);
  const count = leaf ? 5 : 8;
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count;
    shape.add(a, .04, leaf ? .50 : .74, leaf ? .29 : .34,
      leaf ? 1 + .21 * Math.cos(a) : .59, leaf ? .02 : -.11,
      leaf ? .32 : .62, root, blade, 4, 3);
    shape.add(a + .31, .035, leaf ? .19 : .25, .16,
      leaf ? 1.44 : 1 + .12 * Math.sin(a), .15, -.31, root, tip, 3, 2);
  }
  const geo = shape.finish();
  geo.translate(0, leaf ? -.68 : -.57, 0);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide, vertexColors: true, roughness: .56, emissive: root, emissiveIntensity: .35,
  }));
}
