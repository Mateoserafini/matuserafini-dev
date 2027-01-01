import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { Voxels, hash, type BuildOpts } from '../../src/scene/voxels';

type Cell = [number, number, number];

const S = 0.1;
const BASE = 0x8f8c88;
const FLAT: BuildOpts = { variance: 0 };

const grid = (cells: Cell[], seed = 0) => {
  const v = new Voxels(S, seed);
  for (const [i, j, k] of cells) v.set(i, j, k, BASE);
  return v;
};

const faces = (mesh: THREE.Mesh) => mesh.geometry.index!.count / 6;

const vec = (mesh: THREE.Mesh, name: 'position' | 'normal' | 'color', n: number) =>
  new THREE.Vector3().fromBufferAttribute(mesh.geometry.getAttribute(name) as THREE.BufferAttribute, n);

/** Brightness of a vertex relative to the base colour: 1 means not occluded. */
const light = (mesh: THREE.Mesh, n: number) => vec(mesh, 'color', n).x / new THREE.Color(BASE).r;

/** The vertex indices of each quad (two triangles) looking along `normal` at height `y`. */
const quads = (mesh: THREE.Mesh, normal: Cell, y: number) => {
  const index = mesh.geometry.index!;
  const out: number[][] = [];
  for (let q = 0; q < index.count; q += 6) {
    const ids = [0, 1, 2, 3, 4, 5].map((n) => index.getX(q + n));
    const facing = vec(mesh, 'normal', ids[0]).distanceTo(new THREE.Vector3(...normal)) < 0.02;
    if (facing && ids.every((n) => Math.abs(vec(mesh, 'position', n).y - y) < 1e-6)) out.push(ids);
  }
  return out;
};

const SOLID: Cell[] = [];
for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) SOLID.push([i, j, k]);

// A blob with steps, holes and diagonal contacts.
const BLOB: Cell[] = [];
for (let i = -3; i <= 3; i++) for (let j = 0; j <= 4; j++) for (let k = -3; k <= 3; k++) {
  if (hash(i, j, k, 5) > 0.55) BLOB.push([i, j, k]);
}

describe('meshing', () => {
  test('a single voxel is one plain mesh with 6 faces covering its cell', () => {
    const mesh = grid([[1, 2, 3]]).build();
    expect(mesh).not.toHaveProperty('isInstancedMesh');
    expect(faces(mesh)).toBe(6);
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox!;
    [0.05, 0.2, 0.25].forEach((n, a) => expect(min.toArray()[a]).toBeCloseTo(n));
    [0.15, 0.3, 0.35].forEach((n, a) => expect(max.toArray()[a]).toBeCloseTo(n));
  });

  test('two adjacent voxels drop the shared faces, on every axis', () => {
    for (const other of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Cell[]) {
      expect(faces(grid([[0, 0, 0], other]).build())).toBe(10);
    }
  });

  test('a solid 3x3x3 block has only its 54 outer faces', () => {
    expect(faces(grid(SOLID).build())).toBe(54);
  });

  test('every triangle faces outwards, along its normal', () => {
    const mesh = grid(BLOB).build();
    const index = mesh.geometry.index!;
    const tri = new THREE.Triangle();
    for (let n = 0; n < index.count; n += 3) {
      const [a, b, c] = [0, 1, 2].map((m) => index.getX(n + m));
      tri.set(vec(mesh, 'position', a), vec(mesh, 'position', b), vec(mesh, 'position', c));
      expect(tri.getNormal(new THREE.Vector3()).dot(vec(mesh, 'normal', a))).toBeGreaterThan(0.99);
    }
  });

  test('a deleted cell is gone', () => {
    const v = grid([[0, 0, 0], [1, 0, 0]]);
    v.delete(1, 0, 0);
    expect(v.has(1, 0, 0)).toBe(false);
    expect(v.has(0, 0, 0)).toBe(true);
    expect(faces(v.build())).toBe(6);
  });
});

describe('colour and ambient occlusion', () => {
  const vertexCount = (mesh: THREE.Mesh) => mesh.geometry.getAttribute('position').count;

  test('a lone voxel keeps its linear colour on every vertex', () => {
    const mesh = grid([[0, 0, 0]]).build({ variance: 0, ao: 1 });
    const want = new THREE.Color(BASE);
    for (let n = 0; n < vertexCount(mesh); n++) {
      expect(vec(mesh, 'color', n).distanceTo(new THREE.Vector3(want.r, want.g, want.b))).toBeLessThan(1e-4);
    }
  });

  test('variance is the deterministic per-voxel lightness shift', () => {
    const mesh = grid([[2, 1, -4]], 7).build({ variance: 0.2 });
    const want = new THREE.Color(BASE).offsetHSL(0, 0, (hash(2, 1, -4, 7) - 0.5) * 0.2);
    expect(vec(mesh, 'color', 0).distanceTo(new THREE.Vector3(want.r, want.g, want.b))).toBeLessThan(1e-4);
  });

  test('one neighbour darkens the vertices along an inner edge by a third of the strength', () => {
    // A floor of two voxels with a wall standing on the first one.
    const mesh = grid([[0, 0, 0], [1, 0, 0], [0, 1, 0]]).build({ variance: 0, ao: 0.6 });
    const [top] = quads(mesh, [0, 1, 0], S);
    for (const n of new Set(top)) {
      expect(light(mesh, n)).toBeCloseTo(vec(mesh, 'position', n).x < 0.1 ? 0.8 : 1, 3);
    }
  });

  test('two walls meeting darken the inner corner vertex by the whole strength', () => {
    const mesh = grid([[0, 0, 0], [1, 1, 0], [0, 1, 1]]).build({ variance: 0, ao: 0.6 });
    const [top] = quads(mesh, [0, 1, 0], S);
    const corner = top.find((n) => {
      const p = vec(mesh, 'position', n);
      return p.x > 0 && p.z > 0;
    })!;
    expect(light(mesh, corner)).toBeCloseTo(0.4, 3);
  });

  test('ao 0 turns the shading off and the default is a soft shade', () => {
    const cells: Cell[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
    const darkest = (mesh: THREE.Mesh) => Math.min(...quads(mesh, [0, 1, 0], S)[0].map((n) => light(mesh, n)));
    expect(darkest(grid(cells).build({ variance: 0, ao: 0 }))).toBeCloseTo(1, 3);
    const soft = darkest(grid(cells).build(FLAT));
    expect(soft).toBeLessThan(0.95);
    expect(soft).toBeGreaterThan(0.75);
  });

  test('the quad diagonal avoids a lone dark vertex, whichever corner it is', () => {
    for (const [i, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const mesh = grid([[0, 0, 0], [i, 1, k]]).build(FLAT);
      const [top] = quads(mesh, [0, 1, 0], S);
      const dark = top.find((n) => light(mesh, n) < 0.99)!;
      expect(top.filter((n) => n === dark), `corner ${i},${k}`).toHaveLength(1);
    }
  });

  test('building twice gives identical buffers, another seed does not', () => {
    const buffers = (seed: number) => {
      const { geometry } = grid(BLOB, seed).build({ variance: 0.1 });
      return ['position', 'normal', 'color'].map((name) => Array.from(geometry.getAttribute(name).array))
        .concat([Array.from(geometry.index!.array)]);
    };
    expect(buffers(3)).toEqual(buffers(3));
    expect(buffers(4)[2]).not.toEqual(buffers(3)[2]);
  });

  test('keeps material, shadows and hit tag', () => {
    const mesh = grid([[0, 0, 0]]).build({ roughness: 0.3, metalness: 0.4, tag: 'cat' });
    expect(mesh.material).toMatchObject({ roughness: 0.3, metalness: 0.4, vertexColors: true });
    expect(mesh.castShadow && mesh.receiveShadow).toBe(true);
    expect(mesh.userData.hitTag).toBe('cat');
  });
});

describe('raycasting a tagged mesh', () => {
  // The reference is one box per voxel, which is what a hit meant before merging.
  const boxes = (cells: Cell[]) => {
    const group = new THREE.Group();
    const geometry = new THREE.BoxGeometry(S, S, S);
    for (const [i, j, k] of cells) {
      const box = new THREE.Mesh(geometry);
      box.position.set(i * S, (j + 0.5) * S, k * S);
      group.add(box);
    }
    return group;
  };

  test('hits and misses exactly like one box per voxel, also when transformed', () => {
    const mesh = grid(BLOB).build({ tag: 'cat' });
    const reference = boxes(BLOB);
    for (const object of [mesh, reference]) {
      object.position.set(0.4, -0.2, 0.1);
      object.rotation.y = 0.5;
      object.scale.y = 1.1;
      object.updateMatrixWorld(true);
    }
    const raycaster = new THREE.Raycaster();
    let hit = 0;
    let missed = 0;
    for (let n = 0; n < 600; n++) {
      const from = new THREE.Vector3(hash(n, 1, 0, 1) - 0.5, hash(n, 2, 0, 1) - 0.3, 0.5).normalize().multiplyScalar(3);
      const to = new THREE.Vector3(0.4 + (hash(n, 3, 0, 1) - 0.5), (hash(n, 4, 0, 1) - 0.2) * 0.8, 0.1 + (hash(n, 5, 0, 1) - 0.5) * 0.6);
      raycaster.set(from, to.sub(from).normalize());
      const want = raycaster.intersectObjects(reference.children, false)[0];
      const got = raycaster.intersectObject(mesh, false)[0];
      if (!want) {
        missed++;
        expect(got, `ray ${n}`).toBeUndefined();
        continue;
      }
      hit++;
      expect(got?.object, `ray ${n}`).toBe(mesh);
      expect(got.distance, `ray ${n}`).toBeCloseTo(want.distance, 5);
    }
    expect(hit).toBeGreaterThan(100);
    expect(missed).toBeGreaterThan(50);
  });
});
