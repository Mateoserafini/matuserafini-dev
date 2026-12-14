import * as THREE from 'three';

export const FLOOR_Y = -1.04;

export type VoxelColor = number | THREE.Color;
export type ColorFn = (i: number, j: number, k: number) => VoxelColor | null | undefined;
export interface BuildOpts {
  roughness?: number;
  metalness?: number;
  variance?: number;
  tag?: string;
}

// Deterministic per-voxel noise in [0, 1).
export const hash = (x: number, y: number, z: number, s: number): number => {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ Math.imul(s | 0, 2246822519);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
};

export const tint = (hex: number, dl: number): THREE.Color => new THREE.Color(hex).offsetHSL(0, 0, dl);

type Cell = [number, number, number, VoxelColor];

/** Sparse voxel grid that bakes into a single InstancedMesh (hidden voxels culled). */
export class Voxels {
  readonly s: number;
  readonly seed: number;
  readonly m = new Map<string, Cell>();

  constructor(s: number, seed = 0) {
    this.s = s;
    this.seed = seed;
  }

  set(i: number, j: number, k: number, c: VoxelColor): void {
    this.m.set(i + ',' + j + ',' + k, [i, j, k, c]);
  }

  has(i: number, j: number, k: number): boolean {
    return this.m.has(i + ',' + j + ',' + k);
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

  build(opts: BuildOpts = {}): THREE.InstancedMesh {
    const s = this.s;
    const m = this.m;
    const has = (i: number, j: number, k: number) => m.has(i + ',' + j + ',' + k);
    const vis = [...m.values()].filter(([i, j, k]) =>
      !(has(i + 1, j, k) && has(i - 1, j, k) && has(i, j + 1, k) && has(i, j - 1, k) && has(i, j, k + 1) && has(i, j, k - 1)));
    const mat = new THREE.MeshStandardMaterial({
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.02,
    });
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(s, s, s), mat, vis.length);
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    const variance = opts.variance ?? 0.04;
    vis.forEach(([i, j, k, c], n) => {
      d.position.set(i * s, (j + 0.5) * s, k * s);
      d.updateMatrix();
      mesh.setMatrixAt(n, d.matrix);
      col.set(c);
      if (variance > 0) col.offsetHSL(0, 0, (hash(i, j, k, this.seed) - 0.5) * variance);
      mesh.setColorAt(n, col);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (opts.tag) mesh.userData.hitTag = opts.tag;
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
