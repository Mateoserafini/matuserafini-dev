import * as THREE from 'three';
import { Voxels, FLOOR_Y, type BuildOpts, type VoxelColor } from './voxels';

// Voxel sizes: the head carries the likeness, so it gets the finest grid.
const SH = 0.012;
const SA = 0.014; // arms and hands
const SB = 0.018; // hoodie
const SL = 0.018; // legs and shoes
const U = 0.028; // layout unit of the seated pose (pivots)

const SKIN = 0xd9a47e;
const SKIN_HI = 0xe2b08b;
const SKIN_SH = 0xc78e6b;
const SKIN_DK = 0xa66c50;
const BLUSH = 0xd29678; // ear rims and fingertips
const STUBBLE = 0xc49679;
const LIP = 0xb56c5c;
const LIP_DK = 0x7d3f35;
const LIP_LT = 0xcf776e;
const TEETH = 0xf1e9dd;
const HAIR = [0x0d0a09, 0x15100e, 0x221914, 0x2f211a];
const HAIR_HI = 0x412c1e;
const FADE = [0x2b1f1a, 0x533d30, 0x8d6a54];
const BROW = 0x150f0c;
const LASH = 0x2a1b15;
const STACHE = 0x2c1c14;
const STACHE_LT = 0x4d3427;
const SCLERA = 0xe2d7cc;
const IRIS = 0x2a170f;
const GLINT = 0xffffff;
const SILVER = 0xdfe6ee;
const HOODIE = 0x315a39;
const HOODIE_DK = 0x22422a;
const HOODIE_LT = 0x3b6743;
const STRING = 0xede5d6;
const AGLET = 0xbeb5a4;
const JEANS = 0x343840;
const JEANS_DK = 0x272b31;
const SHOE = 0xefe7d8;
const SHOE_SH = 0xd9cfbc;
const SOLE = 0xcbbda3;

type Curve = readonly (readonly [number, number])[];
type Point = readonly [number, number, number];

/** Piecewise linear profile through [position, value] pairs. */
function at(curve: Curve, x: number): number {
  let n = 1;
  while (n < curve.length - 1 && x > curve[n][0]) n++;
  const [x0, y0] = curve[n - 1];
  const [x1, y1] = curve[n];
  return y0 + (y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
}

const inside = (a: number, ra: number, b: number, rb: number, n: number) =>
  Math.abs(a / ra) ** n + Math.abs(b / rb) ** n <= 1;

/** Fills a box given in scene units; `fn` receives the centre of each cell. */
function sculpt(
  v: Voxels,
  [x0, x1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  fn: (x: number, y: number, z: number, i: number, j: number, k: number) => VoxelColor | null,
): void {
  const s = v.s;
  for (let i = Math.round(x0 / s); i <= Math.round(x1 / s); i++) {
    for (let j = Math.floor(y0 / s); j <= Math.ceil(y1 / s) - 1; j++) {
      for (let k = Math.round(z0 / s); k <= Math.round(z1 / s); k++) {
        const c = fn(i * s, (j + 0.5) * s, k * s, i, j, k);
        if (c != null) v.set(i, j, k, c);
      }
    }
  }
}

/** Highest filled k of a column, or null when the column is empty. */
function front(v: Voxels, i: number, j: number): number | null {
  for (let k = 24; k >= -24; k--) if (v.has(i, j, k)) return k;
  return null;
}

// No colour jitter: every tone is placed on purpose.
const build = (v: Voxels, opts: BuildOpts = {}) => v.build({ variance: 0, ...opts, tag: 'mateo' });

/* ---------------------------------------------------------------- head -- */

// Skull profiles by row (0 is the bottom of the chin), in head voxels.
const HALF_W: Curve = [[0, 5.8], [1, 7.6], [2, 9.2], [4, 11.2], [7, 13], [12, 14.4], [16, 15.1], [24, 15.1], [30, 14.6], [34, 13.6], [37, 11.6], [40, 7.5]];
const FRONT: Curve = [[0, 11.6], [3, 13.6], [34, 13.6], [37, 12], [40, 8]];
// A high exponent keeps the face flat up to the cheekbones.
const FACE_N = 4.5;
const BACK: Curve = [[0, 2], [4, 4], [8, 8.5], [13, 11.5], [20, 14], [30, 14.6], [35, 13.2], [38, 10.8], [40, 7]];

// Eye openings are flat, so the irises can slide across them.
const EYE_K = 13;
const EYE_X = 6;
const eyeDepth = (col: number) => (Math.abs(col) >= 9 ? EYE_K - 1 : EYE_K);

function skinTone(i: number, j: number, k: number): number {
  const a = Math.abs(i);
  if (j <= 0 || (j <= 2 && k < 8)) return SKIN_SH;
  // Faint beard shadow on the chin only, never up the sides.
  if (k >= 9 && ((j === 1 && a <= 6) || (j === 2 && a <= 4))) return STUBBLE;
  return SKIN;
}

/** Front surface of the skull at a column, before any feature is added. */
const skullDepth = (i: number, j: number) =>
  Math.floor(at(FRONT, j) * Math.max(0, 1 - Math.abs(i / at(HALF_W, j)) ** FACE_N) ** (1 / FACE_N));

/** Stamps a tapering lock of hair along a quadratic curve. */
function lock(v: Voxels, a: Point, b: Point, c: Point, r0: number, r1: number, color: number, shine = false): void {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
  const steps = Math.ceil(length / 1.2);
  for (let n = 0; n <= steps; n++) {
    const t = n / steps;
    const u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0];
    const y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
    const z = u * u * a[2] + 2 * u * t * b[2] + t * t * c[2];
    const r = r0 + (r1 - r0) * t;
    const col = shine && t > 0.3 && t < 0.62 ? HAIR_HI : color;
    for (let i = Math.ceil(x - r); i <= x + r; i++) {
      for (let j = Math.ceil(y - r - 0.5); j + 0.5 <= y + r; j++) {
        for (let k = Math.ceil(z - r); k <= z + r; k++) {
          if ((i - x) ** 2 + (j + 0.5 - y) ** 2 + (k - z) ** 2 <= r * r) v.set(i, j, k, col);
        }
      }
    }
  }
}

function sculptSkull(v: Voxels): void {
  for (let j = 0; j <= 40; j++) {
    const w = at(HALF_W, j);
    const b = at(BACK, j);
    for (let i = -Math.floor(w); i <= w; i++) {
      // The back of the head is rounder than the face.
      const back = Math.floor(b * (1 - Math.abs(i / w) ** 2.6) ** (1 / 2.6));
      // The underside rises from the chin to the jaw angle.
      for (let k = Math.max(-back, Math.ceil(6 - 2 * j)); k <= skullDepth(i, j); k++) v.set(i, j, k, skinTone(i, j, k));
    }
  }
}

function sculptFace(v: Voxels): void {
  /** Recolours the surface of a column and raises it `out` voxels. */
  const paint = (i: number, j: number, color: number, out = 0) => {
    const k = front(v, i, j);
    if (k == null) return;
    for (let n = 0; n <= out; n++) v.set(i, j, k + n, color);
  };

  for (const side of [-1, 1]) {
    // Eye sockets: a flat floor under the brow.
    for (let col = 3; col <= 9; col++) {
      for (let j = 18; j <= 23; j++) {
        const i = side * col;
        const depth = eyeDepth(col);
        for (let k = depth + 1; k <= 16; k++) v.delete(i, j, k);
        for (let k = 8; k <= depth; k++) v.set(i, j, k, SKIN);
      }
    }
    const eye = (dx: number, j: number, color: number) => {
      const col = EYE_X + dx;
      v.set(side * col, j, eyeDepth(col), color);
    };
    // Almond opening with a heavy lid that drops at the outer corner (dx > 0).
    for (let dx = -2; dx <= 2; dx++) eye(dx, 19, SCLERA);
    for (let dx = -3; dx <= 3; dx++) eye(dx, 20, SCLERA);
    for (let dx = -2; dx <= 2; dx++) eye(dx, 21, SCLERA);
    for (let dx = -2; dx <= 2; dx++) eye(dx, 22, LASH);
    eye(3, 21, LASH);
    eye(-3, 21, SKIN_SH);
    for (let dx = -2; dx <= 2; dx++) eye(dx, 18, SKIN_SH);
    for (let dx = -3; dx <= 3; dx++) eye(dx, 23, SKIN_SH);

    // Thick, almost level brows with a gap above the eye: [column, lowest row, highest row].
    for (const [col, lo, hi] of [
      [2, 26, 27], [3, 25, 27], [4, 25, 27], [5, 25, 27], [6, 25, 27],
      [7, 25, 27], [8, 25, 27], [9, 25, 27], [10, 24, 26], [11, 24, 25],
    ]) {
      for (let j = lo; j <= hi; j++) paint(side * col, j, BROW, 1);
    }

    // Shade along the side of the nose.
    for (let j = 15; j <= 22; j++) paint(side * 2, j, SKIN_SH);
  }

  // Straight, marked nose: bridge, then a rounded tip with wings.
  for (let j = 17; j <= 21; j++) {
    for (const i of [-1, 0, 1]) paint(i, j, i === 0 ? SKIN_HI : SKIN, 1);
  }
  for (const j of [15, 16]) {
    for (const i of [-1, 0, 1]) paint(i, j, SKIN, 2);
  }
  for (let i = -2; i <= 2; i++) {
    const out = Math.abs(i) === 2 ? 2 : 3;
    paint(i, 13, Math.abs(i) === 2 ? SKIN_DK : SKIN_SH, out);
    paint(i, 14, i === 0 ? SKIN_HI : SKIN, out);
  }
  for (const i of [-3, 3]) for (const j of [13, 14]) paint(i, j, j === 13 ? SKIN_SH : SKIN, 2);
  for (let i = -3; i <= 3; i++) paint(i, 12, Math.abs(i) === 2 ? SKIN_DK : SKIN_SH);

  // Moustache: wider than the mouth, parted, thick, tips barely turning down.
  const stache: [number, number, number][] = [[11, 1, 4], [10, 1, 8], [9, 5, 8]];
  for (const [j, from, to] of stache) {
    for (let col = from; col <= to; col++) {
      const color = col >= 7 ? STACHE_LT : STACHE;
      paint(-col, j, color, 1);
      paint(col, j, color, 1);
    }
  }
  paint(0, 10, STACHE_LT, 1);
  paint(0, 11, SKIN_SH);

  // Front of the chin.
  for (let i = -3; i <= 3; i++) paint(i, 1, STUBBLE);
}

function sculptEars(v: Voxels): void {
  for (const side of [-1, 1]) {
    for (let j = 13; j <= 24; j++) {
      for (let k = -5; k <= 2; k++) {
        const rim = ((j - 18.5) / 5.8) ** 2 + ((k + 1.2 + (j - 18.5) * 0.14) / 3.3) ** 2;
        if (rim > 1) continue;
        const reach = j < 16 || j > 21 ? 2 : 3;
        const base = Math.round(at(HALF_W, j));
        const hollow = rim < 0.4 && j >= 16;
        for (let o = -1; o <= reach; o++) {
          if (hollow && o >= reach) continue;
          v.set(side * (base + o), j, k, hollow || ((o === 1 || o === 2) && o < reach && j < 21) ? SKIN_DK : o === reach ? BLUSH : SKIN_SH);
        }
      }
    }
  }
  // Small silver hoop hanging from his left lobe (the viewer's right).
  for (const [i, j] of [[15, 13], [15, 12], [15, 11], [16, 10], [17, 10], [18, 11], [18, 12]]) {
    for (const k of [0, 1]) v.set(i, j, k, SILVER);
  }
}

/** Lowest row of the fringe per column, from his right temple (-13) to his left (13). */
const FRINGE = [
  29, 30, 29, 29, 30, 30, 31, 33, 35, 37, 38, 37, 35, 33, 31, 30, 29, 30, 29, 29, 30, 29, 29, 30, 29, 29, 28,
];

function sculptHair(v: Voxels): void {
  // The rounded volume the locks sit on.
  for (let j = 18; j <= 50; j++) {
    for (let i = -17; i <= 17; i++) {
      for (let k = -19; k <= 16; k++) {
        const d = (i / 17) ** 2 + ((j - 33) / 13.2) ** 2 + ((k + 2) / 16.8) ** 2;
        // A second, smaller mass in front of the crown rounds the top into a dome.
        const dome = (i / 11.5) ** 2 + ((j - 39) / 11) ** 2 + ((k - 2) / 12) ** 2;
        if (d > 1 && dome > 1) continue;
        if (k > 5 && j < 37) continue;
        if (k > -5 && j < 27) continue;
        if (Math.abs(i) >= 13 && k > 1 && j < 30) continue;
        // Broad diagonal bands, so the volume reads as combed hair.
        v.set(i, j, k, HAIR[Math.floor((i + (48 - j) * 0.5 + 40) / 4) % 2]);
      }
    }
  }

  // Fringe: an uneven curtain with a triangle of forehead left of centre.
  for (let i = -13; i <= 13; i++) {
    for (let j = FRINGE[i + 13]; j <= 37; j++) {
      const k = front(v, i, Math.min(j, FRINGE[i + 13])) ?? 0;
      const surface = skullDepth(i, j);
      // Strands two columns wide, each with its own colour and depth.
      const strand = Math.floor((i * (i < -3 ? -1 : 1) + (j - 27) * 0.55 + 44) / 2) % 4;
      const color = HAIR[[1, 3, 0, 2][strand]];
      const depth = (j > 31 ? 2 : 1) + (strand === 1 && j > 29 ? 1 : 0);
      for (let n = j < 30 ? 1 : 0; n <= depth; n++) v.set(i, j, Math.max(surface, Math.min(k, surface)) + n, color);
    }
  }

  // Short faded sides above the ears; it stops at eye level so it never reads as a beard.
  for (const side of [-1, 1]) {
    for (let j = 22; j <= 31; j++) {
      for (let k = -8; k <= 5; k++) {
        if (k > 3 && j < 26) continue;
        const color = j >= 28 ? HAIR[1] : j >= 26 ? FADE[0] : j >= 24 ? FADE[1] : FADE[2];
        for (let col = 16; col >= 11; col--) {
          if (!v.has(side * col, j, k)) continue;
          if (col === 16 && j >= 26) break;
          v.set(side * col, j, k, color);
          break;
        }
      }
    }
  }

  // Mullet: a mass on the nape that ends in uneven points.
  for (let i = -13; i <= 13; i++) {
    const tip = [5, 5, 6, 6, 4, 5, 6][(i + 14) % 7] + (Math.abs(i) > 9 ? 3 : 0);
    for (let j = tip; j <= 24; j++) {
      const depth = at([[4, 10], [8, 12], [13, 14], [20, 15.6], [24, 16]], j) - (i / 13) ** 2 * 4;
      for (let k = -Math.round(depth); k <= -6; k++) v.set(i, j, k, HAIR[Math.abs(i) % 6 < 3 ? 1 : 0]);
    }
  }

  // Back locks, each with its own length.
  for (const [x, end, color] of [[-8, 5, 2], [-2, 3, 1], [4, 4, 2], [9, 6, 1]]) {
    lock(v, [x * 0.8, 30, -14.5], [x * 1.1, 16, -15.5], [x, end, -9], 3.2, 2, HAIR[color]);
  }
  for (const side of [-1, 1]) {
    // Behind the ears, showing from the front around the lobes.
    lock(v, [side * 13, 27, -8], [side * 16.5, 18, -8], [side * 14.5, 10, -6], 3.2, 1.8, HAIR[side > 0 ? 1 : 2]);
    lock(v, [side * 12, 19, -9], [side * 14, 12, -8], [side * 16, 8, -5], 3, 1.2, HAIR[1]);
    lock(v, [side * 9, 15, -10], [side * 9, 9, -10], [side * 10.5, 5, -6], 2.6, 1.2, HAIR[1]);
  }

  // Crown: locks fall from the whorl over the sides and back.
  lock(v, [-1, 44, -6], [-11, 43.5, -10], [-16, 31, -9], 3.2, 2, HAIR[1]);
  lock(v, [1, 44, -6], [11, 43.5, -10], [16, 32, -9], 3.2, 2, HAIR[2]);
  lock(v, [0, 44, -7], [-1, 45.5, -17], [-4, 27, -16], 3, 1.8, HAIR[2], true);
  lock(v, [2, 44, -7], [9, 43, -17], [10, 25, -13], 3, 1.6, HAIR[1]);
  lock(v, [-3, 44, -7], [-10, 42, -17], [-11, 27, -12], 2.8, 1.5, HAIR[3]);
  lock(v, [-2, 44, -5], [-12, 44, -3], [-16, 35, -2], 3, 2, HAIR[2]);
  lock(v, [2, 44, -5], [12, 44, -3], [16, 34, -1], 3, 2, HAIR[1]);

  // Locks combed forward and to the sides, over the fringe.
  lock(v, [-4, 44, -1], [-15, 43.5, 6], [-16, 30, 4], 3.1, 1.4, HAIR[1]);
  lock(v, [-4, 44, 1], [-13, 44.5, 13], [-13, 31, 11.5], 3, 1.1, HAIR[2]);
  lock(v, [-3, 43, 3], [-9, 45, 16], [-10, 34, 14.5], 2.8, 1, HAIR[1], true);
  lock(v, [-1, 44, -1], [13, 44.5, 6], [16, 31, 5], 3.2, 1.5, HAIR[2]);
  lock(v, [-2, 45, 1], [10, 46.5, 14], [13, 31, 11], 3.1, 1.1, HAIR[1], true);
  lock(v, [-2, 44, 3], [8, 47, 17], [10, 31, 14], 2.9, 1, HAIR[2]);
  lock(v, [-3, 43, 5], [3, 45, 18], [6, 32, 15], 2.8, 1, HAIR[1]);

  // Short tufts at uneven heights, so the outline is not a clean cap.
  for (const [x, z, dx, y, color] of [
    [-9, 4, -3, 48, 3], [-4, 7, -2, 49.5, 1], [2, 5, 3, 49.5, 2], [6, 0, 2, 49, 3],
    [10, 5, 3, 47, 1], [-12, -4, -3, 46, 2], [1, -7, -2, 49, 1], [12, -6, 3, 44, 2],
  ]) {
    lock(v, [x, y - 6, z], [x + dx * 0.4, y - 1, z + 1], [x + dx, y - 2, z + 2], 2.7, 1.1, HAIR[color], y > 48.5);
  }
  lock(v, [-14, 37, -3], [-17, 35, 0], [-18, 32, 4], 1.8, 0.7, HAIR[1]);
  lock(v, [14, 38, -5], [17.5, 36, -6], [18, 31, -4], 1.8, 0.7, HAIR[2]);

  // Keep the triangle of forehead open whatever the locks did.
  for (let i = -8; i <= 1; i++) {
    for (let j = 29; j < FRINGE[i + 13]; j++) {
      const surface = skullDepth(i, j);
      for (let k = surface + 1; k <= 20; k++) v.delete(i, j, k);
      v.set(i, j, surface, SKIN);
    }
  }
}

type Decal = [number, number, number];

/** A flat set of voxels lying on the face, lifted `lift` units off it. */
function decal(head: Voxels, cells: Decal[], lift: number, depth?: (i: number) => number): THREE.Mesh {
  const v = new Voxels(SH, 74);
  for (const [i, j, color] of cells) {
    const k = depth ? depth(i) : front(head, i, j);
    if (k != null) v.set(i, j, k, color);
  }
  const mesh = build(v, { ao: 0, roughness: 0.6 });
  mesh.position.z = lift;
  mesh.castShadow = false;
  return mesh;
}

/** Cells of one row, mirrored around the middle of the face. */
const row = (j: number, from: number, to: number, color: number): Decal[] => {
  const cells: Decal[] = [];
  for (let i = from; i <= to; i++) {
    cells.push([i, j, color]);
    if (i) cells.push([-i, j, color]);
  }
  return cells;
};

function buildHead() {
  const group = new THREE.Group();
  const head = new Voxels(SH, 73);
  sculptSkull(head);
  sculptFace(head);
  sculptEars(head);
  sculptHair(head);
  // Lighter occlusion than the clothes, to keep the skin clean.
  group.add(build(head, { ao: 0.28 }));

  // Iris and glint, in their own group so they can look around.
  const irises: Decal[] = [];
  const lids: Decal[] = [];
  for (const side of [-1, 1]) {
    const c = side * EYE_X;
    for (let dx = -1; dx <= 1; dx++) for (const j of [20, 21]) irises.push([c + dx, j, dx === 1 && j === 21 ? GLINT : IRIS]);
    for (let col = 3; col <= 9; col++) {
      for (let j = 19; j <= 22; j++) lids.push([side * col, j, j === 19 ? LASH : j === 22 ? SKIN_SH : SKIN]);
    }
  }
  const pupils = new THREE.Group();
  pupils.add(decal(head, irises, 0.002, eyeDepth));
  const eyelids = new THREE.Group();
  eyelids.add(decal(head, lids, 0.004, eyeDepth));
  eyelids.visible = false;

  // Neutral mouth: a closed smile, corners rising two rows, full lower lip.
  const mouth = decal(head, [
    ...row(7, 5, 6, LIP_DK),
    ...row(6, 0, 3, LIP), ...row(6, 4, 5, LIP_DK),
    ...row(5, 0, 3, LIP_DK),
    ...row(4, 0, 3, LIP_LT),
    ...row(3, 0, 2, LIP_LT),
  ], 0.0015);
  const smile = decal(head, [
    ...row(7, 0, 6, LIP_DK),
    ...row(6, 0, 4, TEETH), ...row(6, 5, 5, LIP_DK),
    ...row(5, 0, 4, LIP_DK),
    ...row(4, 0, 3, LIP_LT),
    ...row(3, 0, 2, LIP_LT),
  ], 0.003);
  smile.visible = false;

  group.add(pupils, eyelids, mouth, smile);
  return { group, pupils, eyelids, mouth, smile };
}

/* ---------------------------------------------------------------- body -- */

const CHEST_W: Curve = [[0, 0.262], [0.056, 0.258], [0.08, 0.284], [0.16, 0.27], [0.3, 0.268], [0.46, 0.286], [0.56, 0.292], [0.62, 0.272], [0.67, 0.232], [0.71, 0.175], [0.75, 0.11]];
const CHEST_D: Curve = [[0, 0.15], [0.056, 0.148], [0.08, 0.17], [0.16, 0.154], [0.3, 0.157], [0.46, 0.17], [0.56, 0.166], [0.67, 0.14], [0.71, 0.122], [0.75, 0.09]];
const CHEST_Z = -0.014;

function buildTorso() {
  const v = new Voxels(SB, 72);
  sculpt(v, [-0.3, 0.3], [0, 0.752], [-0.19, 0.17], (x, y, z) => {
    // Soft folds where the hoodie bunches above the waistband.
    const fold = y > 0.07 && y < 0.2 ? Math.sin(y * 92 + Math.abs(x) * 30) : 0;
    const w = at(CHEST_W, y) + fold * 0.005;
    const d = at(CHEST_D, y) + fold * 0.004;
    if (!inside(x, w, z - CHEST_Z, d, 2.5)) return null;
    // V opening of the collar.
    if (z > 0.08 && y > 0.655 && Math.abs(x) < (y - 0.648) * 0.95) return null;
    if (y < 0.064) return Math.round(x / SB + z / SB) % 2 ? HOODIE : HOODIE_DK;
    if (y < 0.08) return HOODIE_DK;
    if (fold < -0.8 && Math.abs(x) > 0.13) return HOODIE_DK;
    return HOODIE;
  });

  // Kangaroo pocket: a raised panel with slanted openings.
  const pocketTop = Math.floor(0.33 / SB);
  for (let i = -Math.round(0.19 / SB); i <= Math.round(0.19 / SB); i++) {
    for (let j = Math.floor(0.1 / SB); j <= pocketTop; j++) {
      const y = (j + 0.5) * SB;
      const half = y < 0.19 ? 0.19 : 0.19 - (y - 0.19) * 0.6;
      const x = Math.abs(i * SB);
      const k = front(v, i, j);
      if (x > half || k == null) continue;
      v.set(i, j, k + 1, x > half - SB || j === pocketTop ? HOODIE_DK : HOODIE);
    }
  }

  // Neck.
  sculpt(v, [-0.096, 0.096], [0.64, 0.832], [-0.09, 0.096], (x, y, z) =>
    inside(x, 0.086, z - 0.006, 0.08, 4) ? (y > 0.79 ? SKIN_SH : SKIN) : null);

  // Hood: a thick roll around the neck and a pouch resting on the back.
  sculpt(v, [-0.2, 0.2], [0.672, 0.816], [-0.18, 0.096], (x, y, z) => {
    const r = Math.hypot(x / 0.146, (z + 0.012) / 0.126);
    const top = 0.748 + Math.max(0, -z) * 0.44;
    if (r < 0.7 || r > 1.12 || y > top) return null;
    if (z > 0.04 && Math.abs(x) < (y - 0.648) * 0.95) return null;
    return y > top - 0.018 ? HOODIE_LT : r < 0.82 ? HOODIE_DK : HOODIE;
  });
  sculpt(v, [-0.2, 0.2], [0.51, 0.77], [-0.25, -0.1], (x, y, z) => {
    if (((x / 0.19) ** 2 + ((y - 0.68) / (y < 0.68 ? 0.17 : 0.09)) ** 2 + ((z + 0.13) / 0.11) ** 2) > 1) return null;
    const edge = ((x / 0.19) ** 2 + ((y - 0.68) / (y < 0.68 ? 0.17 : 0.09)) ** 2 > 0.72) && z < -0.16;
    return edge || (Math.abs(x) < 0.012 && y < 0.7) ? HOODIE_DK : HOODIE;
  });

  // Edges of the collar and the drawstrings.
  for (const side of [-1, 1]) {
    for (let j = Math.ceil(0.648 / SB); j <= Math.floor(0.74 / SB); j++) {
      const open = Math.max(0, ((j + 0.5) * SB - 0.648) * 0.95);
      const i = side * (Math.floor(open / SB) + 1);
      for (const n of [i, i + side]) {
        const k = front(v, n, j);
        if (k != null) v.set(n, j, k + (n === i ? 1 : 0), HOODIE_LT);
      }
    }
    // The two strings hang at different lengths.
    const i = side * Math.round(0.048 / SB);
    const end = Math.floor((side < 0 ? 0.43 : 0.47) / SB);
    for (let j = end; j <= Math.floor(0.645 / SB); j++) {
      const k = front(v, i, j);
      if (k != null) v.set(i, j, k + 1, j < end + 2 ? AGLET : STRING);
    }
  }
  return v;
}

/** Thin silver chain, laid on whatever the torso shows under it. */
function buildChain(torso: Voxels) {
  const s = 0.008;
  const v = new Voxels(s, 76);
  // Half of the U, from the side of the neck down to the chest: [x, y].
  const path: Curve = [[0.07, 0.768], [0.078, 0.72], [0.084, 0.665], [0.072, 0.605], [0.046, 0.566], [0, 0.546]];
  for (let n = 1; n < path.length; n++) {
    const [x0, y0] = path[n - 1];
    const [x1, y1] = path[n];
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (s * 0.5));
    for (let m = 0; m <= steps; m++) {
      const x = x0 + ((x1 - x0) * m) / steps;
      const y = y0 + ((y1 - y0) * m) / steps;
      for (const side of [-1, 1]) {
        const k = front(torso, Math.round((side * x) / SB), Math.floor(y / SB));
        if (k == null) continue;
        const i = Math.round((side * x) / s);
        const j = Math.floor(y / s);
        v.set(i, j, Math.round(((k + 0.5) * SB) / s), (i + j) % 3 ? SILVER : AGLET);
      }
    }
  }
  return build(v, { ao: 0.2, roughness: 0.34, metalness: 0.35 });
}

/** Pelvis, legs and shoes, in the root's space. */
function buildLower() {
  const v = new Voxels(SL, 71);
  sculpt(v, [-0.238, 0.238], [0.522, 0.702], [-0.162, 0.126], (x, y, z) => {
    if (!inside(x, 0.246, z + 0.018, 0.15, 3.5)) return null;
    return y > 0.66 ? JEANS_DK : JEANS;
  });
  for (const side of [-1, 1]) {
    const cx = side * 0.114;
    // Thigh, running forward from the hip.
    sculpt(v, [cx - 0.1, cx + 0.1], [0.5, 0.666], [0.072, 0.4], (x, y, z) => {
      if (!inside(x - cx, 0.098, y - 0.584, 0.09, 2.8)) return null;
      if (z > 0.35 && !inside(y - 0.57, 0.095, z - 0.32, 0.09, 2)) return null;
      return y < 0.53 || Math.abs(x) < 0.03 ? JEANS_DK : JEANS;
    });
    // Shin, with folds at the knee and above the shoe.
    sculpt(v, [cx - 0.09, cx + 0.09], [0.11, 0.55], [0.252, 0.42], (x, y, z) => {
      const fold = y < 0.2 ? Math.sin(y * 110 + x * 24 * side) : 0;
      const r = at([[0.11, 0.07], [0.2, 0.066], [0.34, 0.072], [0.48, 0.08]], y) + fold * 0.004;
      if (!inside(x - cx, r, z - 0.336, r, 2.8)) return null;
      return fold < -0.75 ? JEANS_DK : JEANS;
    });
    sculpt(v, [cx - 0.08, cx + 0.08], [0, 0.126], [0.252, 0.522], (x, y, z) => {
      const height = at([[0.25, 0.126], [0.36, 0.126], [0.42, 0.09], [0.52, 0.066]], z);
      const toe = z > 0.46 ? Math.sqrt(Math.max(0, 1 - ((z - 0.46) / 0.075) ** 2)) : 1;
      const half = 0.076 * toe;
      if (y > height || Math.abs(x - cx) > half) return null;
      if (y > height - SL && y > 0.05 && Math.abs(x - cx) > half - SL) return null;
      if (y < 0.036) return SOLE;
      // Laces across the instep, a dark tongue line and the heel tab.
      if (z > 0.37 && z < 0.45 && Math.abs(x - cx) < 0.03 && y > height - 2 * SL) return Math.round(z / SL) % 2 ? SHOE_SH : GLINT;
      if (z < 0.27 && y > 0.07) return SHOE_SH;
      return SHOE;
    });
  }
  return v;
}

const UPPER_R: Curve = [[-0.31, 0.056], [-0.282, 0.071], [-0.22, 0.064], [-0.1, 0.069], [0, 0.074], [0.052, 0.066], [0.084, 0.04]];
const FORE_R: Curve = [[-0.2, 0.052], [-0.166, 0.052], [-0.152, 0.07], [-0.11, 0.062], [-0.02, 0.066], [0.026, 0.072], [0.056, 0.052]];

/** Hoodie sleeve segment; folds bunch near `bunch`. */
function sleeve(v: Voxels, radius: Curve, from: number, to: number, bunch: number, cuff: number): void {
  sculpt(v, [-0.084, 0.084], [from, to], [-0.084, 0.084], (x, y, z) => {
    const fold = Math.abs(y - bunch) < 0.045 ? Math.sin((y - bunch) * 140 + x * 34) : 0;
    const r = at(radius, y) + fold * 0.004;
    if (!inside(x, r, z, r, 2.7)) return null;
    if (y < cuff) return Math.round(Math.atan2(x, z) * 5) % 2 ? HOODIE : HOODIE_DK;
    if (y < cuff + SA) return HOODIE_DK;
    return fold < -0.72 ? HOODIE_DK : HOODIE;
  });
}

/** Relaxed hand below the cuff: four fingers along -y, thumb on the inner side. */
function hand(v: Voxels, thumb: number): void {
  const top = Math.floor(-0.196 / SA);
  for (let n = 0; n < 10; n++) {
    const j = top - n;
    // Wrist, then palm.
    const half = n < 2 ? 3 : 5;
    if (n < 5) {
      for (let i = -half; i <= half; i++) {
        for (let k = -1; k <= 1; k++) {
          if (n >= 2 && Math.abs(i) === 5 && k !== 0) continue;
          v.set(i, j, k, k < 0 ? SKIN_HI : SKIN);
        }
      }
    }
  }
  // Fingers, indexed from the thumb side: [first column, last column, length].
  for (const [a, b, length] of [[4, 5, 4], [1, 2, 5], [-2, -1, 5], [-5, -4, 3]]) {
    for (let n = 0; n < length; n++) {
      for (let i = a; i <= b; i++) {
        for (let k = -1; k <= (n < 2 ? 1 : 0); k++) {
          v.set(i * thumb, top - 5 - n, k, n === 2 ? SKIN_SH : n === length - 1 ? BLUSH : SKIN);
        }
      }
    }
  }
  // Knuckle grooves.
  for (const i of [-3, 0, 3]) v.set(i, top - 4, 1, SKIN_SH);
  for (const [col, n] of [[6, 2], [6, 3], [7, 3], [6, 4], [7, 4], [7, 5], [7, 6], [8, 5], [8, 6]]) {
    for (const k of [-1, 0]) v.set(col * thumb, top - n, k, n === 6 ? BLUSH : SKIN);
  }
}

function buildArm(seed: number, thumb: number) {
  const shoulder = new THREE.Group();
  const upper = new Voxels(SA, seed);
  sleeve(upper, UPPER_R, -0.31, 0.084, -0.25, -1);
  shoulder.add(build(upper));

  const elbow = new THREE.Group();
  elbow.position.set(0, -10.2 * U, 0);
  shoulder.add(elbow);
  const fore = new Voxels(SA, seed + 10);
  hand(fore, thumb);
  sleeve(fore, FORE_R, -0.196, 0.056, 0.01, -0.164);
  elbow.add(build(fore));
  return { shoulder, elbow };
}

/** Seated Mateo: torso, head and two-joint arms are separate pivots for animation. */
export function buildMateo() {
  const root = new THREE.Group();
  root.position.set(-0.02, FLOOR_Y, -0.68);
  root.rotation.y = 0.06;
  root.add(build(buildLower()));

  const torso = new THREE.Group();
  torso.position.set(0, 24 * U, 0);
  root.add(torso);
  const chest = buildTorso();
  torso.add(build(chest), buildChain(chest));

  const { group: head, pupils, eyelids, mouth, smile } = buildHead();
  head.position.set(0, 28.6 * U, 0.015);
  torso.add(head);

  // His right arm is on the viewer's left; each thumb points to the body.
  const armR = buildArm(74, 1);
  armR.shoulder.position.set(-9.6 * U, 21.8 * U, 0);
  const armL = buildArm(75, -1);
  armL.shoulder.position.set(9.6 * U, 21.8 * U, 0);
  torso.add(armR.shoulder, armL.shoulder);

  // Anchor on the right palm (the side that faces the desk at rest).
  const handR = new THREE.Object3D();
  handR.position.set(0, -0.255, -0.028);
  armR.elbow.add(handR);

  return { root, torso, head, armR, armL, eyelids, pupils, mouth, smile, handR };
}
