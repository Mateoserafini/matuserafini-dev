import * as THREE from 'three';
import { Voxels, place } from './voxels';

/** Grey tabby cat with a separate tail group. */
export function buildCat() {
  const s = 0.024, v = new Voxels(s, 41);
  const G = 0x8f8c88, D = 0x5d5a57, W = 0xf4f1eb;
  const E = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
    return a * a + b * b + c * c;
  };
  const sc = 0.78;
  v.fill(15, 29, 15, (x, y, z, i, j, k) => {
    const hd = E(x, y, z, 0, 0.59 * sc, 0.21 * sc, 0.20 * sc, 0.17 * sc, 0.16 * sc);
    if (hd <= 1) {
      const hx = x, hy = y - 0.59 * sc, hz = z - 0.21 * sc, ax = Math.abs(hx);
      if (Math.sqrt(hd) > 0.78 && hz > 0.065 * sc) {
        if (ax < 0.022 * sc && hy > -0.048 * sc && hy < -0.01 * sc) return 0xe86a92;
        if (ax > 0.052 * sc && ax < 0.12 * sc && hy > 0.022 * sc && hy < 0.085 * sc) return 0xb9c93a;
        if (hy > -0.125 * sc && hy < 0 && ax < 0.02 * sc + (hy + 0.125 * sc) * 0.9) return W;
      }
      if (hy > 0.065 * sc && Math.abs(i) % 3 === 0) return D;
      if (ax > 0.13 * sc && j % 3 === 0) return D;
      return G;
    }
    if (E(x, y, z, 0.105 * sc, 0.19 * sc, 0.28 * sc, 0.062 * sc, 0.19 * sc, 0.075 * sc) <= 1 || E(x, y, z, -0.105 * sc, 0.19 * sc, 0.28 * sc, 0.062 * sc, 0.19 * sc, 0.075 * sc) <= 1) return W;
    if (E(x, y, z, 0.095 * sc, 0.04 * sc, 0.35 * sc, 0.072 * sc, 0.048 * sc, 0.085 * sc) <= 1 || E(x, y, z, -0.095 * sc, 0.04 * sc, 0.35 * sc, 0.072 * sc, 0.048 * sc, 0.085 * sc) <= 1) return W;
    const body = E(x, y, z, 0, 0.25 * sc, -0.02 * sc, 0.285 * sc, 0.245 * sc, 0.34 * sc) <= 1 || E(x, y, z, 0.21 * sc, 0.19 * sc, -0.09 * sc, 0.13 * sc, 0.19 * sc, 0.22 * sc) <= 1 || E(x, y, z, -0.21 * sc, 0.19 * sc, -0.09 * sc, 0.13 * sc, 0.19 * sc, 0.22 * sc) <= 1;
    if (!body) return null;
    if (z > 0.17 * sc && Math.abs(x) < 0.16 * sc && y < 0.48 * sc) return W;
    if (z < 0.13 * sc && (((k + (j >> 1)) % 4) + 4) % 4 === 0) return D;
    return G;
  });
  const hw = [2, 2, 1, 1, 0], hdp = [1, 1, 1, 0, 0];
  for (const sx of [-1, 1]) for (let l = 0; l < 5; l++) for (let a = -hw[l]; a <= hw[l]; a++) for (let b = -hdp[l]; b <= hdp[l]; b++) {
    if (sx === 1 && ((l === 3 && a === 0) || l === 4)) continue;
    v.set(sx * 4 + a, 21 + l, 6 + b, b === hdp[l] && Math.abs(a) < hw[l] && l < 3 ? 0xd99a9a : G);
  }

  const cat = new THREE.Group();
  cat.add(v.build({ tag: 'cat', variance: 0.035 }));

  const t = new Voxels(s, 42), N = 110;
  const a0 = 165 * Math.PI / 180, rad0 = 0.41 * sc;
  const x0 = rad0 * Math.sin(a0), z0 = -0.02 * sc + rad0 * Math.cos(a0);
  for (let n = 0; n <= N; n++) {
    const f = n / N, a = (165 - 128 * f) * Math.PI / 180, rad = (0.41 + 0.02 * Math.sin(f * 3)) * sc;
    const x = rad * Math.sin(a) - x0, z = -0.02 * sc + rad * Math.cos(a) - z0, y = (0.045 + 0.095 * f * f) * sc;
    const c = f > 0.93 ? 0x5d5a57 : (Math.floor(f * 14) % 2 ? 0x5d5a57 : 0x8f8c88);
    const ci = Math.round(x / s), cj = Math.floor(y / s), ck = Math.round(z / s);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++)
      if (dx * dx + dy * dy + dz * dz <= 1.5 && cj + dy >= 0) t.set(ci + dx, cj + dy, ck + dz, c);
  }
  const tail = place(t, x0, 0, z0, 0, { tag: 'cat', variance: 0.03 });
  cat.add(tail);

  cat.position.set(0.98, 0, 0.14);
  cat.rotation.y = -0.40;
  return { group: cat, tail };
}
