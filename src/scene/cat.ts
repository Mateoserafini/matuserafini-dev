import * as THREE from 'three';
import { Voxels, type BuildOpts } from './voxels';

// Voxel sizes: body and tail, head, and the fine detail (eyes and whiskers), half a head voxel.
const BS = 0.012;
const HS = 0.011;
const FS = HS / 2;

// Cool greys: the scene's warm lights bring them back to neutral.
const WHITE = 0xf4f7fd;
const SHADE = 0xd8dce5;
const PALE = 0xb8c0cc;
const GREY = 0x9da6b4;
const MID = 0x8e97a5;
const DARK = 0x79828f;
const LINER = 0x2a2624;
const PUPIL = 0x11100f;
const PINK = 0xe2949f;
const EAR_PINK = 0xeaccd4;

const OPTS: BuildOpts = { tag: 'cat', variance: 0.022, ao: 0.42 };

/** 1 on the surface of the ellipsoid, less inside. */
const ell = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  return a * a + b * b + c * c;
};

/** Distance from a point to the segment a-b. */
const segment = (x: number, y: number, z: number, a: number[], b: number[]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t);
};

/** Sitting body with chest, legs and paws; grey saddle with mackerel stripes. */
function buildBody() {
  const v = new Voxels(BS, 41);
  v.fill(24, 36, 27, (x, y, z) => {
    const ax = Math.abs(x);
    const paw = ell(ax, y, z, 0.056, 0.024, 0.248, 0.047, 0.033, 0.052) <= 1;
    const leg = segment(ax, y, z, [0.062, 0.24, 0.13], [0.055, 0.03, 0.215]) <= 0.043;
    const foot = ell(ax, y, z, 0.152, 0.022, 0.095, 0.046, 0.03, 0.092) <= 1;
    const thigh = ell(ax, y, z, 0.118, 0.108, -0.055, 0.105, 0.122, 0.142) <= 1;
    const trunk = ell(x, y, z, 0, 0.135, -0.07, 0.185, 0.15, 0.175) <= 1
      || ell(x, y, z, 0, 0.215, -0.015, 0.17, 0.17, 0.15) <= 1
      // The chest is squarer than an ellipsoid and broken into tufts, so it does not step in rings.
      || ax < 0.125 && z > -0.05 && Math.abs(x / 0.124) ** 3 + Math.abs((y - 0.25) / 0.14) ** 3
        + ((z - 0.07 - 0.0036 * Math.sin(x * 165 + Math.sin(y * 58) * 2.1 + 1.1) * Math.sin(y * 71 + x * 83 + 2.3)) / 0.11) ** 2 <= 1
      || ell(x, y, z, 0, 0.335, 0.075, 0.108, 0.095, 0.092) <= 1
      || ell(x, y, z, 0, 0.085, 0.03, 0.125, 0.095, 0.125) <= 1;
    if (!(paw || leg || foot || thigh || trunk)) return null;
    // Toe creases.
    if (paw && z > 0.284 && y < 0.036 && (Math.abs(ax - 0.039) < 0.006 || Math.abs(ax - 0.075) < 0.006)) return SHADE;
    if (paw || foot) return WHITE;

    // The saddle: behind the shoulders, over the back and down the flanks and hips.
    const wave = Math.sin(y * 47) * 0.009 + Math.sin(z * 61 + x * 23) * 0.007;
    const front = 0.056 + (y - 0.2) * 0.36 + wave;
    const bottom = 0.07 + Math.max(0, z + 0.09) * 0.45 + wave * 1.6;
    if (z > front || y < bottom || y > 0.375) return WHITE;
    if (ax < 0.018 && y > 0.22) return DARK;
    const stripe = Math.cos(((z - y * 0.55 + Math.sin(y * 31 + ax * 19) * 0.011) / 0.07) * Math.PI * 2);
    return stripe > 0.6 ? DARK : stripe > 0.05 ? MID : GREY;
  });
  return v.build(OPTS);
}

// The head is a union of ellipsoids (centre, radii), in head voxels from the neck pivot, mirrored in x.
const SKULL = [
  [0, 11, 4.5, 12.2, 10.6, 10.4],
  [4.6, 14.6, 4, 6.2, 5.8, 6.6],
  [6.8, 6.4, 5.4, 8.4, 6, 7.8], // cheeks, low and round
  [3, 4.4, 12.3, 4.6, 3.6, 3.9], // muzzle pads
  [0, 2.4, 10.4, 4.4, 2.8, 4.2], // chin
  [0, 8, 11.4, 2.9, 4.6, 3.3], // nose bridge
];

/** Depth of the front of the head at a point of the face. */
const headFront = (x: number, y: number) => Math.max(...SKULL.map(([cx, cy, cz, rx, ry, rz]) => {
  const rest = 1 - ((Math.abs(x) - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
  return rest < 0 ? 0 : cz + rz * Math.sqrt(rest);
}));

// Left and right edge of the white blaze, from row 8 up: ragged, ending in a point.
const BLAZE = [[-3, 3], [-2, 2], [-2, 2], [-2, 2], [-2, 1], [-1, 1], [-1, 2], [-1, 1], [-1, 0], [0, 0], [0, 0]];

/** Head volume and markings, in head voxels. */
function headCell(i: number, j: number, k: number) {
  const ai = Math.abs(i);
  if (!SKULL.some(([cx, cy, cz, rx, ry, rz]) => ell(ai, j, k, cx, cy, cz, rx, ry, rz) <= 1)) return null;
  // White chin and throat, a wide round muzzle and the blaze above it.
  if (j <= 2 || (j <= 4 && k > 1)) return WHITE;
  if (k > 7 && (ai / 11.2) ** 2 + ((j - 2) / 6.3) ** 2 <= 1) return WHITE;
  const blaze = BLAZE[j - 8];
  if (k > 7 && blaze && i >= blaze[0] && i <= blaze[1]) return WHITE;
  // Tabby lines from the brows back over the crown.
  if (j >= 16 && (ai === 4 || ai === 8)) return DARK;
  if (j >= 18 && i === 0 && k < 8) return DARK;
  // Cheek lines running back from the eyes.
  if (ai >= 10 && k < 13) {
    if (j === 10 + Math.floor((k - 12) / 4)) return DARK;
    if (j === 7 + Math.floor((k - 12) / 4)) return MID;
  }
  return GREY;
}

function buildHead() {
  const v = new Voxels(HS, 47);
  v.box(-16, 16, 0, 22, -7, 18, headCell);

  /** Depth of the face surface at a column. */
  const face = (i: number, j: number) => {
    let k = 18;
    while (k > 0 && !v.has(i, j, k)) k--;
    return k;
  };
  const painted = new Map<string, number>();
  const paint = (i: number, j: number, c: number) => {
    painted.set(`${i},${j}`, c);
    v.set(i, j, face(i, j), c);
  };
  /** Colour of the face at a column. */
  const fur = (i: number, j: number) => painted.get(`${i},${j}`) ?? headCell(i, j, face(i, j)) ?? GREY;

  for (const side of [-1, 1]) {
    // Pale fur over the eyes and a soft stripe below the outer corner.
    for (let ai = 5; ai <= 7; ai++) paint(side * ai, 15, PALE);
    for (let ai = 10; ai <= 13; ai++) paint(side * ai, ai < 12 ? 8 : 7, MID);
  }
  // Warm nose bridge with a freckle, pink nose and a small smile.
  for (const [i, j] of [[-1, 7], [0, 7], [1, 7], [0, 8]]) paint(i, j, 0xdfcbc8);
  paint(-1, 8, 0xb98a82);
  for (let i = -2; i <= 2; i++) paint(i, 6, PINK);
  for (let i = -1; i <= 1; i++) paint(i, 5, PINK);
  paint(-2, 6, 0xcb7e89);
  paint(2, 6, 0xcb7e89);
  paint(1, 6, 0xbc7378);
  paint(0, 4, 0xc08486);
  for (const [i, j] of [[0, 3], [-1, 2], [1, 2], [-2, 3], [2, 3]]) paint(i, j, Math.abs(i) === 2 ? 0xcdb6b6 : 0xad8a8c);
  // Whisker pores.
  for (const [i, j] of [[3, 4], [6, 5], [5, 3]]) for (const side of [-1, 1]) paint(side * i, j, 0xc9c8ca);

  return { voxels: v, face, fur };
}

// The eyes are drawn twice as fine as the head so they can be round. Units here are fine voxels,
// with x running from the middle of the face outwards.
const EYE_X = 12.5;
const EYE_Y = 22.5;
const EYE_RX = 7.4;
// The upper half is a little flatter than the lower one, which reads calm rather than startled.
const EYE_RY_TOP = 6.4;
const EYE_RY = 7;
// The dark tear line running down from the inner corner.
const TEAR = ['5,19', '5,18', '4,17', '4,16'];

/** Offsets from the centre of an eye; the outer corner sits higher than the inner one. */
const fromEye = (x: number, y: number) => [x - EYE_X, y - EYE_Y - (x - EYE_X) * 0.12];
const inEye = (x: number, y: number) => {
  const [dx, dy] = fromEye(x, y);
  return (dx / EYE_RX) ** 2 + (dy / (dy > 0 ? EYE_RY_TOP : EYE_RY)) ** 2 <= 1;
};

/** Colour of a fine cell of an eye; `side` is -1 or 1 so both glints fall on the same side. */
function eyeColor(x: number, y: number, side: number) {
  const [dx, dy] = fromEye(x, y);
  // One voxel of eyeliner all round, softer on top.
  if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => inEye(x + a, y + b))) return dy > 2.5 ? 0x5c534f : 0x3a3431;
  const right = dx * side;
  if (right > 0 && right < 2.5 && dy > 0.8 && dy < 3) return 0xffffff;
  if (right < -1.5 && right > -2.9 && dy < -1.4 && dy > -2.8) return 0xdfe6c8;
  if ((dx / 4.3) ** 2 + ((dy + 0.3) / 4.2) ** 2 <= 1) return PUPIL;
  return dy > 2.5 ? 0x9bb056 : dy > -2.5 ? 0xc3d362 : 0xe2e68a;
}

/**
 * Replaces the face around both eyes with fine voxels following the skull, and builds the closed
 * lids that sit just in front of them.
 */
function buildEyes(head: ReturnType<typeof buildHead>, detail: Voxels) {
  const lids = new Voxels(FS, 61);
  const lidTop = Math.ceil(EYE_Y + 8);
  /** How many fine voxels deep the face is at a point of an eye patch. */
  const frontAt = (x: number, y: number) => Math.round(2 * headFront(x / 2, y / 2 - 0.5) + 1.2);
  for (const side of [-1, 1]) for (let ai = 1; ai <= 11; ai++) for (let j = 6; j <= 16; j++) {
    const i = side * ai;
    // The four fine columns that cover this head column.
    const cells = [2 * i - 1, 2 * i].flatMap((a) => [2 * j, 2 * j + 1].map((b) => {
      const x = side * (a + 0.5), y = b + 0.5;
      return { a, b, x, y, eye: inEye(x, y), tear: TEAR.includes(`${x - 0.5},${b}`), front: frontAt(x, y) };
    }));
    if (!cells.some((c) => c.eye || c.tear)) continue;
    const colour = head.fur(i, j);
    const face = head.face(i, j);
    const base = Math.min(face, Math.floor(Math.min(...cells.map((c) => c.front)) / 2) - 1);
    for (let k = base + 1; k <= face; k++) head.voxels.delete(i, j, k);
    for (const { a, b, x, y, eye, tear, front } of cells) {
      for (let c = 2 * base + 1; c < front; c++) detail.set(a, b, c, eye ? eyeColor(x, y, side) : tear ? 0x5a514e : colour);
      if (!eye) continue;
      // Closed, each eye is a low happy arc.
      const [dx, dy] = fromEye(x, y);
      const arc = dy - 2.6 * (dx / EYE_RX) ** 2 + 2;
      const shade = Math.abs(arc) < 0.8 ? LINER : arc > 0 ? GREY : PALE;
      // Where a neighbouring column is deeper, the lid climbs to hide the side of its eye.
      const reach = Math.max(front + 1, frontAt(x + 1, y), frontAt(x - 1, y), frontAt(x, y + 1), frontAt(x, y - 1));
      for (let c = front; c < reach; c++) lids.set(a, b - lidTop, c, shade);
    }
  }
  const eyelids = new THREE.Group();
  eyelids.position.y = lidTop * FS;
  const mesh = lids.build(OPTS);
  mesh.position.set(FS / 2, 0, FS / 2);
  eyelids.add(mesh);
  eyelids.visible = false;
  return eyelids;
}

/** Thin white whiskers, added to the fine detail grid; ends are in metres from the neck pivot. */
function addWhiskers(v: Voxels) {
  const line = (from: number[], to: number[], sag: number) => {
    // One voxel per step along the longest axis keeps the line a single voxel thin.
    const steps = Math.ceil(Math.max(...from.map((a, axis) => Math.abs(to[axis] - a))) / FS);
    for (let n = 0; n <= steps; n++) {
      const f = n / steps;
      const p = from.map((a, axis) => a + (to[axis] - a) * f);
      v.at(p[0] - FS / 2, p[1] - sag * f * f, p[2] - FS / 2, 0xffffff);
    }
  };
  for (const s of [-1, 1]) {
    line([s * 0.052, 0.062, 0.176], [s * 0.185, 0.086, 0.14], 0.01);
    line([s * 0.052, 0.049, 0.176], [s * 0.192, 0.044, 0.132], 0.016);
    line([s * 0.046, 0.037, 0.172], [s * 0.165, 0.01, 0.15], 0.014);
  }
}

// Ear silhouettes from the inner to the outer edge, top row first: # fur, o pink inside.
const EAR = [
  '........##.',
  '.......###.',
  '......#oo#.',
  '.....#ooo#.',
  '....#oooo#.',
  '...#ooooo#.',
  '..#oooooo#.',
  '.##oooooo#.',
  '.##ooooooo#',
  '##oooooooo#',
  '###########',
];
// The cat's left tip has a nick in its outer edge.
const NICKED_EAR = ['...........', '.......##..', '......##...', '.....#o..#.', '....#oo.##.', ...EAR.slice(5)];

/** A large pointed ear, cupped and pink inside. `side` is +1 for the cat's left. */
function buildEar(side: 1 | -1) {
  const v = new Voxels(HS, 59);
  const rows = side === 1 ? NICKED_EAR : EAR;
  // Rows below 0 repeat the base, sunk into the skull.
  for (let j = -3; j < rows.length; j++) {
    const row = rows[Math.min(rows.length - 1, rows.length - 1 - j)];
    // The ear is thick at the base and thins to one voxel at the tip.
    const back = j > 7 ? 0 : j > 4 ? -1 : -2;
    const front = j > 8 ? 0 : j > 5 || j < 2 ? 1 : 2;
    [...row].forEach((code, n) => {
      // The sunk rows narrow so they stay inside the head.
      if (code === '.' || (j < 0 && Math.abs(n - 5) > 5 + j * 2)) return;
      const i = side * (n - 5);
      for (let k = back; k <= front; k++) {
        // Cupped: nothing in front of the pink.
        const depth = Math.max(back, front - 2);
        if (code === 'o' && k > depth) continue;
        const tuft = j < 3 && n < 5;
        v.set(i, j, k, code === 'o' && k === depth ? (tuft ? 0xf3e3e6 : EAR_PINK) : k === back ? MID : GREY);
      }
    });
  }
  const ear = new THREE.Group();
  ear.position.set(side * 6.4 * HS, 18.3 * HS, 4.7 * HS);
  ear.add(v.build(OPTS));
  return ear;
}

/** The tip of the tongue left hanging out. */
function buildTongue(face: (i: number, j: number) => number) {
  const v = new Voxels(HS, 67);
  const depth = face(0, 3) + 1;
  [1, 2, 2, 1].forEach((half, row) => {
    for (let i = -half; i <= half; i++) v.set(i, 2 - row, depth, i === 0 && row < 2 ? 0xd65873 : 0xf07e96);
  });
  for (let i = -2; i <= 2; i++) v.set(i, 1, depth - 1, 0xd65873);
  const tongue = v.build(OPTS);
  tongue.visible = false;
  return tongue;
}

/** Ringed tail lying around the cat's left side and across its ankles. Pivots behind the rump. */
function buildTail() {
  const v = new Voxels(BS, 43);
  const a0 = (165 * Math.PI) / 180, rad0 = 0.41 * 0.78;
  const x0 = rad0 * Math.sin(a0), z0 = -0.02 * 0.78 + rad0 * Math.cos(a0);
  const path = new THREE.CatmullRomCurve3(
    [
      [0.03, 0.05, -0.215], [0.15, 0.038, -0.235], [0.245, 0.036, -0.12], [0.262, 0.036, 0.04],
      [0.23, 0.036, 0.17], [0.158, 0.045, 0.25], [0.085, 0.066, 0.26], [0.028, 0.072, 0.258],
    ].map(([x, y, z]) => new THREE.Vector3(x - x0, y, z - z0)),
  );
  const N = 100;
  path.getSpacedPoints(N).forEach((p, n) => {
    const f = n / N;
    const radius = f > 0.9 ? 0.032 - (f - 0.9) * 0.09 : 0.032;
    const c = f > 0.9 || Math.floor(f * 13) % 2 ? 0x6a7381 : GREY;
    const reach = Math.ceil(radius / BS);
    const ci = Math.round(p.x / BS), cj = Math.floor(p.y / BS), ck = Math.round(p.z / BS);
    for (let i = ci - reach; i <= ci + reach; i++)
      for (let j = Math.max(0, cj - reach); j <= cj + reach; j++)
        for (let k = ck - reach; k <= ck + reach; k++)
          if (Math.hypot(i * BS - p.x, (j + 0.5) * BS - p.y, k * BS - p.z) <= radius) v.set(i, j, k, c);
  });
  const tail = new THREE.Group();
  tail.position.set(x0, 0, z0);
  tail.add(v.build(OPTS));
  return tail;
}

/**
 * Grey-and-white tabby, sitting and facing +z. "Left" is the cat's own left (+x).
 * `head` turns at the neck, `earL`/`earR` at their bases; `eyelids` and `tongue` start hidden.
 */
export function buildCat() {
  const cat = new THREE.Group();
  const head = new THREE.Group();
  head.position.set(0, 0.335, 0.105);

  const skull = buildHead();
  // Eyes and whiskers share one fine mesh; it is too thin to shade anything.
  const fine = new Voxels(FS, 53);
  const eyelids = buildEyes(skull, fine);
  addWhiskers(fine);
  const detail = fine.build({ tag: 'cat', variance: 0.008, ao: 0.22 });
  detail.position.set(FS / 2, 0, FS / 2);
  detail.castShadow = false;
  const earL = buildEar(1);
  const earR = buildEar(-1);
  const tongue = buildTongue(skull.face);
  head.add(skull.voxels.build(OPTS), detail, earL, earR, eyelids, tongue);

  const tail = buildTail();
  cat.add(buildBody(), head, tail);

  cat.position.set(0.98, 0, 0.14);
  cat.rotation.y = -0.4;
  return { group: cat, tail, head, earL, earR, eyelids, tongue };
}
