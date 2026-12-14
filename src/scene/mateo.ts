import * as THREE from 'three';
import { Voxels, hash, FLOOR_Y } from './voxels';

/** Seated Mateo: torso, head and two-joint arms are separate pivots for animation. */
export function buildMateo() {
  const root = new THREE.Group();
  root.position.set(-0.02, FLOOR_Y, -0.68);
  root.rotation.y = 0.06;

  const sb = 0.028;
  const sh = 0.024;

  const SKIN = 0xdca984;
  const SKIN_HI = 0xe4b693;
  const SKIN_SHADE = 0xc9926d;
  const NOSE = 0xd19370;
  const HAIR = 0x1e1815;
  const HAIR_MID = 0x2a211d;
  const HAIR_HI = 0x362b25;
  const FADE1 = 0x4e3c32;
  const FADE2 = 0x866956;
  const BROW = 0x181310;
  const EYE = 0x191411;
  const SCLERA = 0xf0eae0;
  const GLINT = 0xffffff;
  const STACHE = 0x9c7862;
  const STACHE_LT = 0xb58e75;
  const LIP = 0xb87562;
  const SILVER = 0xebeff4;
  const HOODIE = 0x2d5034;
  const HOODIE_DK = 0x223e28;
  const HOODIE_LT = 0x37603f;
  const STRING = 0xede5d6;
  const JEANS = 0x2b2f36;
  const JEANS_DK = 0x22252b;
  const SHOE = 0xefe7d8;
  const SOLE = 0xd0c3ac;
  const lower = new Voxels(sb, 71);
  lower.box(-8, 8, 19, 24, -5, 4, (i, j, k) => {
    if (Math.abs(i) === 8 && (k <= -4 || k >= 3)) return null;
    return j === 19 ? JEANS_DK : JEANS;
  });
  for (const side of [-1, 1]) {
    const cx = side * 4;
    lower.box(cx - 3, cx + 3, 18, 23, 3, 13, (i, j) => {
      if (Math.abs(i - cx) === 3 && (j === 18 || j === 23)) return null;
      return j <= 19 ? JEANS_DK : JEANS;
    });
    lower.box(cx - 2, cx + 2, 4, 20, 10, 14, (i, _j, k) => {
      if (Math.abs(i - cx) === 2 && (k === 10 || k === 14)) return null;
      return JEANS;
    });
    lower.box(cx - 2, cx + 2, 0, 4, 9, 18, (i, j, k) => {
      if (j === 4 && k >= 15) return null;
      if (j === 3 && k >= 17) return null;
      if (Math.abs(i - cx) === 2 && k >= 17) return null;
      if (j <= 1) return SOLE;
      if (j === 3 && k >= 14 && k <= 16 && Math.abs(i - cx) <= 1) return 0xdad0be;
      return SHOE;
    });
  }
  root.add(lower.build({ tag: 'mateo', variance: 0.03 }));
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 24 * sb, 0);
  root.add(torsoGroup);

  const torso = new Voxels(sb, 72);
  torso.box(-10, 10, 0, 26, -6, 5, (i, j, k) => {
    const shTaper = j > 20 ? Math.max(0.58, 1 - (j - 20) * 0.068) : 1.0;
    const rx = 10.2 * shTaper;
    const rz = 5.8 * (j > 22 ? 1 - (j - 22) * 0.06 : 1.0);
    const nx = i / rx, nz = (k + 0.5) / rz;
    if (nx * nx + nz * nz > 1.06) return null;
    if (j === 26 && k >= 1 && Math.abs(i) <= 3) return null;

    if (j <= 2) return HOODIE_DK;
    if (k >= 4 && j >= 5 && j <= 13 && Math.abs(i) <= 6) {
      if (j === 13 || Math.abs(i) === 6) return HOODIE_DK;
      return HOODIE_LT;
    }
    if (k >= 4 && (i === -3 || i === 3) && j >= 16 && j <= 23) {
      return j === 16 ? 0xbeb5a4 : STRING;
    }
    if (j >= 21 && k <= -3 && Math.abs(i) <= 7) return HOODIE_DK;
    return HOODIE;
  });
  torso.box(-5, 5, 25, 27, -5, 3, (i, j, k) => {
    const r = Math.hypot(i / 5.0, (k + 0.8) / 4.6);
    if (r > 1.06 || r < 0.64) return null;
    if (k >= 2 && j >= 26 && Math.abs(i) <= 3) return null;
    return j === 27 ? HOODIE : HOODIE_DK;
  });
  torso.box(-3, 3, 25, 29, -3, 2, (i, j, k) => {
    const rn = (i * i) / (3.35 * 3.35) + ((k + 0.4) * (k + 0.4)) / (3.0 * 3.0);
    if (rn > 1.0) return null;
    if (j >= 28 && k >= 0) return SKIN_SHADE;
    return SKIN;
  });
  torsoGroup.add(torso.build({ tag: 'mateo', variance: 0.028 }));
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 28.6 * sb, 0.015);
  torsoGroup.add(headGroup);

  const head = new Voxels(sh, 73);
  for (let i = -8; i <= 8; i++) {
    for (let j = 0; j <= 20; j++) {
      for (let k = -8; k <= 8; k++) {
        const chinTaper = j < 6 ? 0.78 + 0.22 * (j / 6) : (j > 16 ? 1 - 0.14 * ((j - 16) / 4) : 1);
        const rx = 7.4 * chinTaper;
        const rz = (j < 5 ? 6.8 + 0.7 * (j / 5) : 7.5) * (j > 16 ? 1 - 0.1 * ((j - 16) / 4) : 1);
        const dy = Math.abs(j - 10.0) / 10.4;
        const e = Math.pow(Math.abs(i) / rx, 2.7) + Math.pow(dy, 2.2) * 0.62 + Math.pow(Math.abs(k) / rz, 2.7);
        if (e > 1.0) continue;

        let col = SKIN;
        if (j >= 15) {
          col = hash(i, j, k, 91) > 0.68 ? HAIR_MID : HAIR;
        } else if (k <= -3 && j >= 4) {
          col = hash(i, j, k, 92) > 0.72 ? HAIR_MID : HAIR;
        } else if (Math.abs(i) >= 6 && k <= 1 && j >= 9) {
          if (j >= 13) col = HAIR;
          else if (j >= 11) col = FADE1;
          else col = FADE2;
        } else if (j === 0 && k >= 2) {
          col = SKIN_SHADE;
        }
        head.set(i, j, k, col);
      }
    }
  }

  function paintFront(i: number, j: number, col: number, offsetZ = 0) {
    for (let k = 9; k >= 0; k--) {
      if (head.m.has(i + ',' + j + ',' + k)) {
        head.set(i, j, k + offsetZ, col);
        return k;
      }
    }
    return -1;
  }
  const browL = [[-5, 13], [-4, 14], [-3, 14], [-2, 13]];
  const browR = [[2, 13], [3, 14], [4, 14], [5, 13]];
  for (const [i, j] of [...browL, ...browR]) {
    paintFront(i, j, BROW, 0);
    if (Math.abs(i) === 3 || Math.abs(i) === 4) paintFront(i, j - 1, BROW, 0);
  }

  for (const side of [-1, 1]) {
    const ix = side * 3, ox = side * 4, wx = side * 5;
    paintFront(ix, 11, EYE, 0);
    paintFront(ox, 11, EYE, 0);
    paintFront(ix, 10, EYE, 0);
    paintFront(ox, 10, EYE, 0);
    paintFront(wx, 10, SCLERA, 0);
    paintFront(side < 0 ? -3 : 4, 11, GLINT, 0);
  }

  paintFront(0, 11, SKIN_HI, 1);
  paintFront(0, 10, SKIN, 1);
  paintFront(0, 9, NOSE, 1);
  paintFront(0, 8, NOSE, 1);

  for (const i of [-3, -2, -1, 1, 2, 3]) {
    paintFront(i, 6, Math.abs(i) === 3 ? STACHE_LT : STACHE, 0);
  }

  for (const i of [-2, -1, 0, 1, 2]) paintFront(i, 4, LIP, 0);
  paintFront(-3, 5, SKIN_SHADE, 0);
  paintFront(3, 5, SKIN_SHADE, 0);
  paintFront(0, 2, SKIN_HI, 0);
  for (const sx of [-1, 1]) {
    const ex = sx * 8;
    head.box(ex, ex, 8, 12, -1, 1, (_i, j, k) => {
      if ((j === 8 || j === 12) && k === 1) return null;
      return k === 1 ? SKIN_SHADE : SKIN;
    });
    head.set(sx * 9, 10, 0, SKIN);
    head.set(sx * 9, 11, 0, SKIN);
  }
  head.set(8, 7, 0, SILVER);
  head.set(9, 7, 0, SILVER);
  head.set(9, 8, 0, SILVER);
  for (let i = -9; i <= 9; i++) {
    for (let j = 14; j <= 23; j++) {
      for (let k = -9; k <= 9; k++) {
        const d = (i * i) / (9.0 * 9.0) + ((j - 15.0) * (j - 15.0)) / (7.8 * 7.8) + ((k + 0.4) * (k + 0.4)) / (9.0 * 9.0);
        if (d > 1.0) continue;
        if (k >= 5 && j < 16) continue;
        if (Math.abs(i) >= 7 && k >= -2 && k <= 4 && j < 16) continue;
        if (d > 0.87 && hash(i, j, k, 94) < 0.22) continue;
        const hval = hash(i, j, k, 95);
        head.set(i, j, k, hval > 0.78 ? HAIR_HI : (hval > 0.45 ? HAIR_MID : HAIR));
      }
    }
  }

  const bangDrop: Record<string, number> = {
    '-7': 15, '-6': 14, '-5': 15, '-4': 15, '-3': 14, '-2': 15, '-1': 14,
    '0': 15, '1': 14, '2': 14, '3': 15, '4': 14, '5': 14, '6': 15, '7': 15
  };
  for (let i = -7; i <= 7; i++) {
    const lo = bangDrop[String(i)];
    for (let j = lo; j <= 19; j++) {
      const edgeFade = Math.abs(i) >= 6 ? 7 : 8;
      const maxK = j >= 16 ? edgeFade : Math.max(6, edgeFade - 1);
      for (let k = 6; k <= maxK; k++) {
        if (Math.abs(i) === 7 && k >= 8) continue;
        if (j === lo && k === maxK && hash(i, j, k, 96) < 0.28) continue;
        head.set(i, j, k, hash(i, j, k, 97) > 0.68 ? HAIR_HI : (hash(i, j, k, 98) > 0.4 ? HAIR_MID : HAIR));
      }
    }
  }

  for (let i = -8; i <= 8; i++) {
    for (let j = -4; j <= 16; j++) {
      for (let k = -10; k <= -3; k++) {
        const widthLim = j >= 2 ? 7.8 : 7.8 - (2 - j) * 0.75;
        if (Math.abs(i) > widthLim) continue;
        const backLim = -9.5 + Math.abs(i) * 0.35 + (j < 1 ? (1 - j) * 0.35 : 0) + (j > 13 ? (j - 13) * 0.3 : 0);
        if (k < backLim) continue;
        if (k >= -4 && Math.abs(i) < 5 && j < 4) continue;
        if (j <= -2 && hash(i, j, k, 99) < 0.40) continue;
        head.set(i, j, k, hash(i, j, k, 100) > 0.72 ? HAIR_HI : (hash(i, j, k, 101) > 0.45 ? HAIR_MID : HAIR));
      }
    }
  }
  headGroup.add(head.build({ tag: 'mateo', variance: 0.006 }));
  function makeArticulatedArm(seed: number, isRight: boolean) {
    const shoulderPivot = new THREE.Group();
    const upper = new Voxels(sb, seed);
    upper.box(-2, 2, -11, 2, -2, 2, (i, j, k) => {
      if (Math.abs(i) === 2 && Math.abs(k) === 2) return null;
      if (j === 2 && (Math.abs(i) >= 2 || Math.abs(k) >= 2)) return null;
      if (j === 1 && Math.abs(i) + Math.abs(k) >= 3) return null;
      if (j === -11 && (Math.abs(i) >= 2 || Math.abs(k) >= 2)) return null;
      return HOODIE;
    });
    shoulderPivot.add(upper.build({ tag: 'mateo', variance: 0.03 }));
    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -10.2 * sb, 0);
    shoulderPivot.add(elbowPivot);
    const fore = new Voxels(sb, seed + 10);
    fore.box(-2, 2, -7, 1, -2, 2, (i, j, k) => {
      if (Math.abs(i) === 2 && Math.abs(k) === 2) return null;
      if (j === 1 && (Math.abs(i) >= 2 || Math.abs(k) >= 2)) return null;
      if (j === -7) return HOODIE_DK;
      return HOODIE;
    });
    const thumbDir = isRight ? 1 : -1;
    fore.box(-2, 2, -12, -8, -1, 1, (i, j, k) => {
      if (j === -12 && Math.abs(i) === 2) return null;
      if (j === -12 && Math.abs(k) === 1 && Math.abs(i) >= 1) return null;
      if (j === -8 && Math.abs(i) === 2) return null;
      if (k === 1 && j === -10) return SKIN_HI;
      return SKIN;
    });
    fore.set(thumbDir * 2, -9, 1, SKIN);
    fore.set(thumbDir * 2, -10, 1, SKIN_HI);

    elbowPivot.add(fore.build({ tag: 'mateo', variance: 0.015 }));
    return { shoulder: shoulderPivot, elbow: elbowPivot };
  }
  const armRight = makeArticulatedArm(74, true);
  armRight.shoulder.position.set(-9.6 * sb, 21.8 * sb, 0.0);
  torsoGroup.add(armRight.shoulder);

  const armLeft = makeArticulatedArm(75, false);
  armLeft.shoulder.position.set(9.6 * sb, 21.8 * sb, 0.0);
  torsoGroup.add(armLeft.shoulder);

  return { root, torso: torsoGroup, head: headGroup, armR: armRight, armL: armLeft };
}
