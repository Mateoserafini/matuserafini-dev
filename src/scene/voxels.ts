import * as THREE from 'three';

export const FLOOR_Y = -1.04;

export type VoxelColor = number | THREE.Color;
export type ColorFn = (i: number, j: number, k: number) => VoxelColor | null | undefined;
export interface BuildOpts {
  roughness?: number;
  metalness?: number;
  variance?: number;
  /** Baked ambient occlusion: 0 is off, 1 turns a closed corner black. */
  ao?: number;
  tag?: string;
}

const AO = 0.55;

// Deterministic per-voxel noise in [0, 1).
export const hash = (x: number, y: number, z: number, s: number): number => {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ Math.imul(s | 0, 2246822519);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
};

export const tint = (hex: number, dl: number): THREE.Color => new THREE.Color(hex).offsetHSL(0, 0, dl);

type Cell = [number, number, number, VoxelColor];

// One integer per cell; each axis spans -512..511, so a neighbour is a fixed step away.
const key = (i: number, j: number, k: number): number => ((i + 512) * 1024 + (j + 512)) * 1024 + (k + 512);
const STEP = [1024 * 1024, 1024, 1];

// The six cube faces. Corners run counter-clockwise seen from outside; each one lists the
// three neighbours in front of the face that can occlude it (two sides and the diagonal).
const FACES = [0, 1, 2].flatMap((axis) => [1, -1].map((dir) => {
  const u = (axis + 1) % 3;
  const v = (axis + 2) % 3;
  const loop = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  if (dir < 0) loop.reverse();
  const front = dir * STEP[axis];
  const normal = [0, 0, 0];
  normal[axis] = dir;
  return {
    front,
    normal,
    corners: loop.map(([su, sv]) => {
      const offset = [0, 0, 0];
      offset[axis] = dir;
      offset[u] = su;
      offset[v] = sv;
      const a = front + su * STEP[u];
      const b = front + sv * STEP[v];
      return { offset, a, b, diagonal: a + sv * STEP[v] };
    }),
  };
}));

/**
 * Replaces triangle raycasting with a walk through the voxel grid: the same hits as one box per
 * voxel, for a few dozen lookups whatever the triangle count.
 */
function voxelRaycast(mesh: THREE.Mesh, s: number, filled: ReadonlySet<number>): void {
  const { min, max } = mesh.geometry.boundingBox!;
  // Grid space: cell (i, j, k) spans [i, i + 1) on every axis.
  const toGrid = (p: THREE.Vector3) => [p.x / s + 0.5, p.y / s, p.z / s + 0.5];
  const lo = toGrid(min).map(Math.round);
  const hi = toGrid(max).map(Math.round);
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();

  mesh.raycast = (raycaster, intersects) => {
    local.copy(raycaster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
    const o = toGrid(local.origin);
    const d = local.direction.toArray();
    // Where the ray enters and leaves the grid, in cells travelled.
    let t = 0;
    let exit = Infinity;
    for (let a = 0; a < 3; a++) {
      if (!d[a]) {
        if (o[a] < lo[a] || o[a] >= hi[a]) return;
        continue;
      }
      const t0 = (lo[a] - o[a]) / d[a];
      const t1 = (hi[a] - o[a]) / d[a];
      t = Math.max(t, Math.min(t0, t1));
      exit = Math.min(exit, Math.max(t0, t1));
    }
    if (t > exit) return;
    const cell = o.map((p, a) => Math.min(hi[a] - 1, Math.max(lo[a], Math.floor(p + d[a] * t))));
    // Distance at which the ray crosses into the next cell along each axis.
    const next = cell.map((c, a) => (d[a] ? (c + (d[a] > 0 ? 1 : 0) - o[a]) / d[a] : Infinity));
    while (!filled.has(key(cell[0], cell[1], cell[2]))) {
      const a = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
      t = next[a];
      cell[a] += Math.sign(d[a]);
      next[a] += 1 / Math.abs(d[a]);
      if (cell[a] < lo[a] || cell[a] >= hi[a]) return;
    }
    const point = local.at(t * s, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
    const distance = raycaster.ray.origin.distanceTo(point);
    if (distance >= raycaster.near && distance <= raycaster.far) intersects.push({ distance, point, object: mesh });
  };
}

/** Sparse voxel grid that bakes into a single mesh of the exposed faces. */
export class Voxels {
  readonly s: number;
  readonly seed: number;
  private readonly cells = new Map<number, Cell>();

  constructor(s: number, seed = 0) {
    this.s = s;
    this.seed = seed;
  }

  set(i: number, j: number, k: number, c: VoxelColor): void {
    this.cells.set(key(i, j, k), [i, j, k, c]);
  }

  has(i: number, j: number, k: number): boolean {
    return this.cells.has(key(i, j, k));
  }

  delete(i: number, j: number, k: number): void {
    this.cells.delete(key(i, j, k));
  }

  at(x: number, y: number, z: number, c: VoxelColor): void {
    this.set(Math.round(x / this.s), Math.floor(y / this.s + 1e-6), Math.round(z / this.s), c);
  }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cFn: VoxelColor | ColorFn): this {
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) {
      const c = typeof cFn === 'function' ? cFn(i, j, k) : cFn;
      if (c != null) this.set(i, j, k, c);
    }
    return this;
  }

  fill(
    rx: number, ry: number, rz: number,
    fn: (x: number, y: number, z: number, i: number, j: number, k: number) => VoxelColor | null | undefined,
  ): this {
    const s = this.s;
    for (let i = -rx; i <= rx; i++) for (let j = 0; j <= ry; j++) for (let k = -rz; k <= rz; k++) {
      const c = fn(i * s, (j + 0.5) * s, k * s, i, j, k);
      if (c != null) this.set(i, j, k, c);
    }
    return this;
  }

  build(opts: BuildOpts = {}): THREE.Mesh {
    const s = this.s;
    const cells = this.cells;

    // Which faces of each cell are exposed, one bit per face.
    const exposed = new Uint8Array(cells.size);
    let faces = 0;
    let cell = 0;
    for (const at of cells.keys()) {
      for (let f = 0; f < 6; f++) {
        if (cells.has(at + FACES[f].front)) continue;
        exposed[cell] |= 1 << f;
        faces++;
      }
      cell++;
    }

    const position = new Float32Array(faces * 12);
    // Normals and colours are padded to four components to stay 4-byte aligned on the GPU.
    const normal = new Int8Array(faces * 16);
    const color = new Uint16Array(faces * 16);
    const index = faces * 4 > 65536 ? new Uint32Array(faces * 6) : new Uint16Array(faces * 6);

    const col = new THREE.Color();
    const variance = opts.variance ?? 0.04;
    const ao = opts.ao ?? AO;
    const occluders = [0, 0, 0, 0];
    let vertex = 0;
    let corner = 0;
    cell = 0;
    for (const [at, [i, j, k, c]] of cells) {
      const mask = exposed[cell++];
      if (!mask) continue;
      col.set(c);
      if (variance > 0) col.offsetHSL(0, 0, (hash(i, j, k, this.seed) - 0.5) * variance);
      for (let f = 0; f < 6; f++) {
        if (!(mask & (1 << f))) continue;
        const face = FACES[f];
        for (let n = 0; n < 4; n++, vertex++) {
          const { offset, a, b, diagonal } = face.corners[n];
          const sideA = cells.has(at + a);
          const sideB = cells.has(at + b);
          // Two filled sides close the corner whether or not the diagonal is there.
          const occ = sideA && sideB ? 3 : Number(sideA) + Number(sideB) + Number(cells.has(at + diagonal));
          occluders[n] = occ;
          const light = (1 - (ao * occ) / 3) * 65535;
          position[vertex * 3] = (i + offset[0] / 2) * s;
          position[vertex * 3 + 1] = (j + 0.5 + offset[1] / 2) * s;
          position[vertex * 3 + 2] = (k + offset[2] / 2) * s;
          for (let axis = 0; axis < 3; axis++) normal[vertex * 4 + axis] = face.normal[axis] * 127;
          color[vertex * 4] = Math.round(col.r * light);
          color[vertex * 4 + 1] = Math.round(col.g * light);
          color[vertex * 4 + 2] = Math.round(col.b * light);
          color[vertex * 4 + 3] = 65535;
        }
        // Split along the diagonal that keeps the shading symmetric.
        const first = vertex - 4;
        const flip = occluders[0] + occluders[2] > occluders[1] + occluders[3] ? 1 : 0;
        for (const n of [0, 1, 2, 0, 2, 3]) index[corner++] = first + ((n + flip) % 4);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    geometry.computeBoundingBox();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.02,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (opts.tag) {
      mesh.userData.hitTag = opts.tag;
      voxelRaycast(mesh, s, new Set(cells.keys()));
    }
    return mesh;
  }
}

export function place(v: Voxels, x: number, y: number, z: number, ry = 0, opts?: BuildOpts): THREE.Group {
  const g = new THREE.Group();
  g.add(v.build(opts));
  g.position.set(x, y, z);
  g.rotation.y = ry;
  return g;
}
