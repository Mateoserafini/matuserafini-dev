import * as THREE from 'three';
import { Voxels, hash, tint, place, FLOOR_Y } from './voxels';

/** Open wooden desk with a clear legwell. */
export function buildDesk() {
  const g = new THREE.Group();
  const s = 0.055;
  const top = new Voxels(s, 1);
  top.box(-24, 24, 0, 1, -8, 8, (i, j, k) => {
    if (Math.abs(i) === 24 && Math.abs(k) === 8) return null;
    const plank = Math.floor((k + 8) / 4);
    let dl = (hash(plank, 0, 0, 5) - 0.5) * 0.12;
    if (Math.abs((i + plank * 7) % 17) === 0) dl -= 0.035;
    if (j === 0) dl -= 0.05;
    return tint(0xc19664, dl);
  });
  g.add(place(top, 0, -2 * s, 0, 0, { variance: 0.03 }));
  const frame = new Voxels(s, 2);
  frame.box(-22, 22, 16, 16, -7, 7, (i, _j, k) => {
    if (Math.abs(i) < 21 && Math.abs(k) < 6) return null;
    return 0x7c5937;
  });
  for (const sx of [-22, 21]) for (const sz of [-7, 6]) {
    frame.box(sx, sx + 1, 0, 16, sz, sz + 1, (_i, j) => {
      if (j === 0) return 0x313438;
      return 0x6e4e30;
    });
  }
  for (const sx of [-22, 21]) {
    frame.box(sx, sx + 1, 3, 4, -6, 6, 0x63462b);
  }
  g.add(place(frame, 0, -19 * s, 0, 0, { variance: 0.03 }));
  return g;
}

/** Minimal chair behind the desk. */
export function buildChair() {
  const s = 0.042;
  const v = new Voxels(s, 9);
  const wood = 0x5c4430, dark = 0x33363b, cushion = 0x434941;
  v.box(-6, 6, 11, 12, -6, 6, (i, j, k) => {
    if (Math.abs(i) === 6 && Math.abs(k) === 6) return null;
    return j === 12 ? cushion : wood;
  });
  for (const sx of [-5, 5]) for (const sz of [-5, 5]) {
    v.box(sx, sx, 0, 10, sz, sz, (_i, j) => j === 0 ? dark : wood);
  }
  for (const sx of [-5, 5]) v.box(sx, sx, 13, 25, -6, -6, wood);
  v.box(-5, 5, 20, 25, -6, -6, (i, j) => j === 25 && Math.abs(i) === 5 ? null : wood);
  return place(v, -0.02, FLOOR_Y, -0.72, 0.06, { variance: 0.03 });
}

/** Imperial mate with silver rim, yerba and bombilla. */
export function buildMate() {
  const s = 0.015, v = new Voxels(s, 11);
  const P = [
    [0, 0.092], [0.016, 0.092], [0.034, 0.078], [0.075, 0.112],
    [0.145, 0.132], [0.205, 0.125], [0.25, 0.098], [0.275, 0.084], [0.295, 0.096], [0.325, 0.102]
  ];
  const R = (y: number) => {
    for (let n = 1; n < P.length; n++) if (y <= P[n][0]) {
      const a = P[n - 1], b = P[n];
      return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
    }
    return 0;
  };
  v.fill(10, 23, 10, (x, y, z) => {
    const r = Math.hypot(x, z), Ry = R(y);
    if (!Ry || r > Ry) return null;
    if (y < 0.036) {
      if (Math.abs(x) > 0.028 && Math.abs(z) > 0.028) return 0x1a1918;
      return r < 0.055 ? 0x262524 : null;
    }
    if (y >= 0.262) {
      if (r > Ry - 1.35 * s) {
        if (z > 0.06 && Math.abs(x) < 0.032 && y >= 0.268 && y <= 0.315) return 0xe5b842;
        return 0xd6dade;
      }
      return y <= 0.305 ? 0x6f9439 : null;
    }
    return 0x1e1d1c;
  });
  const a = [0.008, 0.28, 0.008], b = [0.115, 0.48, 0.025];
  for (let t = 0; t <= 1; t += 0.012) v.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0xe9edf0);
  v.at(b[0] + s, b[1], b[2], 0xe9edf0);
  v.at(b[0] + 2 * s, b[1], b[2], 0xe9edf0);
  return place(v, -0.76, 0, 0.20, -0.28, { tag: 'mate', roughness: 0.65, variance: 0.035 });
}

/** Grey thermos with stickers; tagged "mate" so it also triggers the steam. */
export function buildTermo() {
  const s = 0.022, v = new Voxels(s, 22);
  const R = (y: number) => y <= 0.60 ? 0.132 : y <= 0.655 ? 0.132 - 0.03 * (y - 0.60) / 0.055 : y <= 0.745 ? 0.102 : 0;
  const PATCHES = [
    { th: -0.52, y: 0.30, a: 0.38, b: 0.075, c: 0xe8743b },
    { th: 0.38, y: 0.42, a: 0.38, b: 0.075, c: 0xf2c14e },
    { th: 0.06, y: 0.19, a: 0.34, b: 0.06, c: 0xe86a92 },
    { th: 0.75, y: 0.23, a: 0.32, b: 0.06, c: 0x3ba99c },
    { th: -0.78, y: 0.49, a: 0.30, b: 0.06, c: 0x6c8ee8 }
  ];
  v.fill(7, 36, 7, (x, y, z) => {
    const r = Math.hypot(x, z), Ry = R(y);
    if (!Ry || r > Ry) return null;
    if (y < 0.065) return 0xdce0e4;
    if (y >= 0.60) return 0x4b5056;
    if (r > Ry - 1.35 * s) {
      const th = Math.atan2(x, z);
      for (const p of PATCHES) { const q = (th - p.th) / p.a, w = (y - p.y) / p.b; if (q * q + w * w < 1) return p.c; }
    }
    return 0x858d95;
  });
  const lip = 0x5d636a;
  for (let x = 0.095; x <= 0.185; x += s) for (let z = -0.022; z <= 0.023; z += s) {
    if (x <= 0.185) v.at(x, 0.675, z, lip);
    if (x <= 0.16) v.at(x, 0.697, z, lip);
    if (x <= 0.135) v.at(x, 0.719, z, lip);
  }
  for (let y = 0.22; y <= 0.51; y += s) for (let z = -0.022; z <= 0.023; z += s) v.at(-0.205, y, z, 0x4b5056);
  for (let x = -0.205; x <= -0.105; x += s) for (let z = -0.022; z <= 0.023; z += s) { v.at(x, 0.22, z, 0x4b5056); v.at(x, 0.51, z, 0x4b5056); }
  return place(v, -1.04, 0, -0.04, 0.42, { tag: 'mate', roughness: 0.64, variance: 0.03 });
}

const CODE_LINES = (() => {
  const P = 0xe86a92, G = 0xc9cdd2, Y = 0xf2c14e, N = 0x7fd06a, B = 0x6c8ee8;
  const src: [number, [number, number][]][] = [
    [0, [[3, P], [5, G], [2, Y]]],
    [1, [[4, N], [6, G]]],
    [2, [[3, Y], [3, G], [5, N]]],
    [2, [[5, B], [3, G], [2, P]]],
    [1, [[2, P], [7, N], [3, G]]],
    [0, [[3, P], [4, G]]],
    [1, [[8, N]]]
  ];
  return src.map(([ind, toks]) => {
    const a: number[] = []; let c = 1 + ind * 2;
    for (const [n, col] of toks) { for (let q = 0; q < n; q++) a[c + q] = col; c += n + 1; }
    return a;
  });
})();

/** Notebook angled away from Mateo, with code on the screen. */
export function buildNotebook() {
  const g = new THREE.Group();
  const s = 0.024;
  const base = new Voxels(s, 33);
  base.fill(11, 1, 7, (_x, _y, _z, i, j, k) => {
    if (k > 6) return null;
    if (j === 0) return 0x3b3f46;
    if (k === -7) return 0x2d3036;
    if (k >= 3 && k <= 5 && Math.abs(i) <= 4) return 0x4b5058;
    if (k <= 1 && Math.abs(i % 2) === 0 && Math.abs(k % 2) === 1) return 0x222429;
    return 0x3b3f46;
  });
  g.add(place(base, 0, 0, 0, 0, { tag: 'notebook', roughness: 0.6, variance: 0.025 }));

  const lid = new Voxels(s, 34);
  lid.fill(11, 15, 1, (_x, _y, _z, i, j, k) => {
    if (k < 0) return null;
    if (k === 0) return 0x3b3f46;
    if (Math.abs(i) === 11 || j <= 1 || j === 15) return 0x23262b;
    const r = 14 - j;
    if (r >= 0 && r % 2 === 0 && r / 2 < CODE_LINES.length) {
      const c = CODE_LINES[r / 2][i + 10];
      if (c) return c;
    }
    return 0x1b2922;
  });
  const hinge = place(lid, 0, 2 * s, -7 * s, 0, { tag: 'notebook', roughness: 0.5, variance: 0.02 });
  hinge.rotation.x = -0.24;
  g.add(hinge);

  g.position.set(0.42, 0, 0.22);
  g.rotation.y = -0.44;
  return { group: g, hinge };
}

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
