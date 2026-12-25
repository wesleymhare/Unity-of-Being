/**
 * The 3D board (docs/TILES.md, "3D board"): close up, the tiles are real ground with a low sun, seen at a tilt.
 * It is one layer of the map, drawn by three.js in the map's own canvas, so panning, zooming, tile clicks, city
 * banners, lenses and the flat board under it all go on working. Blocks of tiles are built by workers as they come
 * into view; until a block is ready the flat board shows in its place.
 */
import {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, Camera, CanvasTexture, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group,
  HemisphereLight, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, MeshStandardMaterial, PCFShadowMap, RepeatWrapping, Scene, SphereGeometry,
  Vector2, Vector3, WebGLRenderer, type Material,
} from 'three';
import type { CustomLayerInterface, Map as MapLibre } from 'maplibre-gl';
import { COLS, HEX_W, ROWS, Y0, mercX, mercY } from './grid.ts';
import { BLOCK, BLOCKS_X, SHAPES, STEP, beside, blockOrigin, type Dress, type Ground, type Things, type World } from './board3d-build.ts';
import type { Board } from './board-data.ts';

/** The 3D board shows from this zoom; below it the flat board does. */
export const RISE = 4.7;
const TILT = 46;
/** How far the map leans at a zoom: flat for the wide view, then steadily down to the tiles. */
export const tiltAt = (zoom: number): number => { const t = Math.max(0, Math.min(1, (zoom - RISE) / 1.5)); return TILT * t * t * (3 - 2 * t); };
const detailAt = (zoom: number): number => (zoom < 5.5 ? 0 : zoom < 6.4 ? 1 : zoom < 7.7 ? 2 : 3);

/** What the year puts on the tiles. Answers are by slot of the board, except towns and roads. */
export interface Year3D {
  /** Who holds a tile, and the realm it answers to; below zero, nobody. */
  owner: (s: number) => number; realm: (o: number) => number; colour: (o: number) => string;
  wash: (s: number) => string | null;
  farmed: (s: number) => number;
  /** By hex: packTown(). */
  towns: Map<number, number>;
  /** Lines of [lng, lat]. */
  roads: number[][][]; age: number;
}
interface Block { id: number; bx: number; bz: number; group: Group; detail: number; sig: number; asked: string; solid: Mesh[]; things: (Mesh | InstancedMesh)[]; seen: number }

export interface Board3D {
  layer: CustomLayerInterface;
  /** A new year, new borders or a new lens. */
  dress: (year: Year3D) => void;
  /** The ground itself changed (an era's climate). */
  reground: () => void;
  show: (on: boolean) => void;
  /** Everything in view is built. */
  ready: () => boolean;
}

/** Vertex colours are kept as square roots (board3d-build.ts); this squares them on the way in. `up` lights both faces from above. */
function squared<T extends Material>(material: T, up = false): T {
  material.onBeforeCompile = (shader) => {
    if (up) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;');
  };
  return material;
}
function texture(size: number, paint: (x: number, y: number) => [number, number, number]): CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const k = c.getContext('2d')!, im = k.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) im.data.set([...paint(x, y), 255], (y * size + x) * 4);
  k.putImageData(im, 0, 0);
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4;
  return t;
}

export function createBoard3d(map: MapLibre, b: Board, rivers: Promise<GeoJSON.FeatureCollection | null>, changed: () => void): Board3D {
  const size = COLS * ROWS, small = Math.min(innerWidth, innerHeight) < 600;
  const base = (): Uint8Array => { const out = new Uint8Array(size); for (let s = 0; s < b.size; s++) out[b.hexes[s]] = b.base(s) || 2; return out; };
  const slotOf = (h: number): number => (h < 0 ? -1 : b.slot[h]);
  const land = (s: number): boolean => s >= 0 && b.isLand(s);

  // ---- Workers -----------------------------------------------------------------------------------------
  const hands = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
  const workers = Array.from({ length: hands }, () => new Worker(new URL('./board3d-worker.ts', import.meta.url), { type: 'module' }));
  const busy = new Array<number>(hands).fill(0);
  let started = false, on = false, year: Year3D | null = null, next = 1;
  const blocks = new Map<number, Block>(), waiting = new Map<number, { block: Block; detail: number; sig: number; ground: boolean; hand: number }>();
  void rivers.then((data) => {
    const world: World = { base: base(), feature: new Uint8Array(size), relief: new Uint8Array(size), depth: new Uint8Array(size), rivers: [] };
    for (let s = 0; s < b.size; s++) { world.feature[b.hexes[s]] = b.feature(s); world.relief[b.hexes[s]] = b.relief[s]; }
    let edge = b.shore.slice();
    for (const h of edge) world.depth[h] = 1;
    for (let d = 2; d <= 4; d++) { const out: number[] = []; for (const h of edge) for (let e = 0; e < 6; e++) { const j = beside(h, e); if (j >= 0 && b.slot[j] < 0 && !world.depth[j]) { world.depth[j] = d; out.push(j); } } edge = out; }
    for (const f of data?.features ?? []) {
      const g = f.geometry, rank = Number((f.properties as { scalerank?: number } | null)?.scalerank ?? 5);
      const lines = g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : [];
      for (const l of lines) { const p = new Float32Array(l.length * 2); l.forEach(([x, y], i) => { p[i * 2] = mercX(x) * COLS; p[i * 2 + 1] = (mercY(y) - Y0) / HEX_W; }); world.rivers.push({ w: Math.max(0.04, 0.085 - rank * 0.007), p }); }
    }
    for (const w of workers) w.postMessage({ world });
    started = true; plan();
  });
  workers.forEach((w, hand) => {
    w.onmessage = (event: MessageEvent<{ id: number; ground: Ground | null; things: Things }>) => {
      const { id, ground, things } = event.data, job = waiting.get(id);
      waiting.delete(id); busy[hand]--;
      if (job && blocks.get(keyOf(job.block.bx, job.block.bz)) === job.block) {
        if (ground) { drop(job.block.solid); job.block.solid = solidOf(ground); job.block.group.add(...job.block.solid); job.block.detail = job.detail; }
        drop(job.block.things); job.block.things = thingsOf(things, job.detail);
        if (job.block.things.length) job.block.group.add(...job.block.things);
        job.block.sig = job.sig;
        shade = true;
        map.triggerRepaint();
      }
      plan();
    };
    w.onerror = (event) => console.error('3D board worker:', event.message);
  });

  // ---- Scene ----------------------------------------------------------------------------------------------
  const scene = new Scene(), root = new Group(), camera = new Camera();
  scene.add(root);
  camera.matrixAutoUpdate = false; camera.matrixWorldAutoUpdate = false;
  scene.add(new HemisphereLight('#dcecff', '#8a7c5c', 1.75));
  const sun = new DirectionalLight('#ffe6bd', 3.3);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1536 : 3072, small ? 1536 : 3072); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.015;
  scene.add(sun, sun.target);
  const h1 = (x: number, y: number): number => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const soft = (x: number, y: number, cell: number): number => { const g = 256 / cell, i = Math.floor(x / cell), j = Math.floor(y / cell), u = (x % cell) / cell, v = (y % cell) / cell, at = (p: number, q: number): number => h1(((p + g) % g) + cell * 999, (q + g) % g), a = u * u * (3 - 2 * u), c = v * v * (3 - 2 * v); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - c) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * c; };
  const grain = texture(256, (x, y) => { const v = 196 + 34 * soft(x, y, 16) + 30 * soft(x, y, 4) + 22 * h1(x, y); return [v, v, v]; });
  const swell = (x: number, y: number): number => { const s = (p: number, q: number, f: number): number => Math.sin(((p * x + q * y) * Math.PI) / 128 + f); return s(3, 7, 0) + s(-5, 9, 2) + 0.7 * s(11, 13, 1) + 0.6 * s(-17, 12, 4) + 0.5 * s(23, -19, 3); };
  const ripple = texture(256, (x, y) => [128 + (swell(x - 1, y) - swell(x + 1, y)) * 70, 128 + (swell(x, y - 1) - swell(x, y + 1)) * 70, 255]);
  const earth = squared(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: grain }));
  const water = squared(new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, transparent: true, normalMap: ripple, normalScale: new Vector2(0.05, 0.05) }));
  const laid = squared(new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), true);
  const plain = new MeshLambertMaterial({ flatShading: true }), slopes = new MeshLambertMaterial({ flatShading: true, side: DoubleSide }), leafy = new MeshLambertMaterial();
  const gable = new BufferGeometry();
  gable.setAttribute('position', new Float32BufferAttribute([-0.5, 0, -0.5, 0, 1, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, 0, 1, 0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0, 1, -0.5, -0.5, 0, -0.5, -0.5, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5, 0.5, 0, -0.5, 0, 1, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, 0, 1, -0.5, 0, 1, 0.5], 3));
  gable.computeVertexNormals();
  const tree = (rounds: number): BufferGeometry => new IcosahedronGeometry(0.042, rounds).scale(1, 0.9, 1).translate(0, 0.036, 0);
  /** From further off, and on phones, a tree is a plain faceted lump: a quarter of the triangles. */
  const lump = tree(0);
  const shapes: [BufferGeometry, Material][] = [
    [new ConeGeometry(0.036, 0.13, 6).translate(0, 0.065, 0), plain], [tree(1), leafy], [new ConeGeometry(0.014, 0.13, 6).translate(0, 0.065, 0), plain],
    [new BoxGeometry(1, 1, 1), plain], [gable, slopes], [new SphereGeometry(1, 10, 5, 0, 6.2832, 0, 1.5708), leafy], [new CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), plain],
  ];
  if (shapes.length !== SHAPES.length) throw new Error('3D board: a shape is missing');

  function solidOf(g: Ground): Mesh[] {
    const make = (pos: Float32Array, nor: Float32Array | null, col: Uint8Array, idx: Uint32Array, scale: number, material: Material): Mesh => {
      const q = new BufferGeometry(), n = pos.length / 3, uv = new Float32Array(n * 2), up = nor ?? new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { uv[i * 2] = pos[i * 3] * scale; uv[i * 2 + 1] = (pos[i * 3 + 2] / STEP) * scale; if (!nor) up[i * 3 + 1] = 1; }
      q.setAttribute('position', new BufferAttribute(pos, 3)); q.setAttribute('normal', new BufferAttribute(up, 3)); q.setAttribute('color', new BufferAttribute(col, 4, true)); q.setAttribute('uv', new BufferAttribute(uv, 2));
      q.setIndex(new BufferAttribute(idx, 1));
      const m = new Mesh(q, material); m.receiveShadow = material === earth;
      return m;
    };
    const out: Mesh[] = [];
    if (g.idx.length) { const m = make(g.pos, g.nor, g.col, g.idx, 0.5, earth); m.castShadow = true; out.push(m); }
    if (g.seaIdx.length) { const m = make(g.seaPos, null, g.seaCol, g.seaIdx, 0.375, water); m.renderOrder = 1; out.push(m); }
    return out;
  }
  function thingsOf(t: Things, detail: number): (Mesh | InstancedMesh)[] {
    const out: (Mesh | InstancedMesh)[] = [];
    if (t.ribIdx.length) {
      const q = new BufferGeometry(), up = new Int8Array((t.ribPos.length / 3) * 4);
      for (let i = 1; i < up.length; i += 4) up[i] = 127;
      q.setAttribute('position', new BufferAttribute(t.ribPos, 3)); q.setAttribute('normal', new BufferAttribute(up, 4, true)); q.setAttribute('color', new BufferAttribute(t.ribCol, 4, true));
      q.setIndex(new BufferAttribute(t.ribIdx, 1));
      const m = new Mesh(q, laid); m.receiveShadow = true; m.renderOrder = 2; out.push(m);
    }
    t.mats.forEach((list, k) => {
      if (!list.length) return;
      const m = new InstancedMesh(k === 1 && (small || detail < 3) ? lump : shapes[k][0], shapes[k][1], list.length / 16);
      m.instanceMatrix = new InstancedBufferAttribute(list, 16); m.instanceColor = new InstancedBufferAttribute(t.cols[k], 3);
      m.castShadow = m.receiveShadow = true; out.push(m);
    });
    return out;
  }
  function drop(list: (Mesh | InstancedMesh)[]): void {
    for (const m of list) { m.removeFromParent(); if (m instanceof InstancedMesh) m.dispose(); else m.geometry.dispose(); }
    list.length = 0;
  }

  // ---- Which blocks -------------------------------------------------------------------------------------------
  const keyOf = (bx: number, bz: number): number => bz * 4096 + bx + 1024;
  const wrap = (bx: number): number => ((bx % BLOCKS_X) + BLOCKS_X) % BLOCKS_X;
  let matrix: number[] | null = null, complete = false, roadsBy = new Map<number, Float32Array[]>();
  /** A spot of the board (hexes; x may run past the date line) on the screen, -1..1 each way. */
  function screen(x: number, z: number): [number, number] {
    const m = matrix!, X = x * HEX_W, Y = Y0 + z * HEX_W, w = m[3] * X + m[7] * Y + m[15];
    return w <= 0 ? [9, 9] : [(m[0] * X + m[4] * Y + m[12]) / w, (m[1] * X + m[5] * Y + m[13]) / w];
  }
  function inView(): { bx: number; bz: number; far: number }[] {
    const box = map.getBounds(), x0 = Math.floor((mercX(box.getWest()) * COLS) / BLOCK) - 1, x1 = Math.floor((mercX(box.getEast()) * COLS) / BLOCK) + 1;
    const z0 = Math.floor((mercY(Math.min(85, box.getNorth())) - Y0) / HEX_W / STEP / BLOCK) - 1, z1 = Math.floor((mercY(Math.max(-85, box.getSouth())) - Y0) / HEX_W / STEP / BLOCK) + 1;
    const out: { bx: number; bz: number; far: number }[] = [];
    for (let bz = Math.max(0, z0); bz <= Math.min(Math.ceil(ROWS / BLOCK) - 1, z1); bz++) for (let bx = x0; bx <= x1; bx++) {
      const [ox, oz] = blockOrigin(bx, bz), c = [screen(ox, oz), screen(ox + BLOCK, oz), screen(ox, oz + BLOCK * STEP), screen(ox + BLOCK, oz + BLOCK * STEP)], xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
      // Mountains just below the screen's edge still reach into it.
      if (Math.max(...xs) < -1.05 || Math.min(...xs) > 1.05 || Math.max(...ys) < -1.35 || Math.min(...ys) > 1.05) continue;
      out.push({ bx, bz, far: Math.hypot((xs[0] + xs[3]) / 2, (ys[0] + ys[3]) / 2 + 0.2) });
    }
    return out.sort((a, c) => a.far - c.far);
  }

  function dressOf(bx: number, bz: number): { dress: Dress; sig: number } {
    const n = BLOCK * BLOCK, d: Dress = { colour: new Int32Array(n).fill(-1), edges: new Uint8Array(n), inner: new Uint8Array(n), wash: new Int32Array(n).fill(-1), farmed: new Uint8Array(n), town: new Int32Array(n), roads: roadsBy.get(bz * BLOCKS_X + wrap(bx)) ?? [], roadAge: year!.age };
    const y = year!;
    let sig = 17;
    const note = (v: number): void => { sig = (Math.imul(sig ^ v, 16777619) + 13) | 0; };
    for (let k = 0; k < n; k++) {
      const row = bz * BLOCK + Math.floor(k / BLOCK), h = row * COLS + wrap(bx) * BLOCK + (k % BLOCK), s = row < ROWS ? slotOf(h) : -1;
      if (!land(s)) continue;
      const o = y.owner(s), realm = y.realm(o);
      if (o >= 0) {
        for (let e = 0; e < 6; e++) {
          const t = slotOf(beside(h, e));
          if (!land(t)) continue;
          const u = y.owner(t);
          if (u === o) continue;
          if (u >= 0 && y.realm(u) === realm) { if (o < u) d.inner[k] |= 1 << e; } else d.edges[k] |= 1 << e;
        }
        if (d.edges[k]) d.colour[k] = int(y.colour(o));
      }
      const wash = y.wash(s);
      if (wash) d.wash[k] = int(wash);
      d.farmed[k] = y.farmed(s); d.town[k] = y.towns.get(h) ?? 0;
      note(d.colour[k]); note(d.edges[k] | (d.inner[k] << 8) | (d.farmed[k] << 16)); note(d.wash[k]); note(d.town[k]);
    }
    for (const r of d.roads) for (let i = 0; i < r.length; i += 3) note(Math.round(r[i] * 50));
    if (d.roads.length) note(y.age);
    return { dress: d, sig };
  }
  const ints = new Map<string, number>();
  function int(colour: string): number {
    let v = ints.get(colour);
    if (v === undefined) {
      const k = document.createElement('canvas').getContext('2d')!; k.fillStyle = colour; const hex = k.fillStyle;
      ints.set(colour, (v = hex[0] === '#' ? parseInt(hex.slice(1), 16) : 0x888888));
    }
    return v;
  }

  let clock = 0;
  function plan(): void {
    if (!on || !started || !year || !matrix || map.getZoom() < RISE - 0.15) return;
    const detail = Math.min(small ? 2 : 3, detailAt(map.getZoom())), view = inView();
    clock++;
    let missing = 0;
    for (const { bx, bz } of view) {
      const key = keyOf(bx, bz);
      let block = blocks.get(key);
      if (!block) blocks.set(key, (block = { id: key, bx, bz, group: new Group(), detail: -1, sig: NaN, asked: '', solid: [], things: [], seen: clock }));
      if (!block.group.parent) root.add(block.group);
      block.seen = clock;
      const { dress, sig } = dressOf(bx, bz), want = `${detail}|${sig}|${ground}`;
      if (block.detail < 0) missing++;
      if (block.asked === want) continue;
      const hand = (((wrap(bx) + bz * 7) % hands) + hands) % hands;
      if (busy[hand] >= 2) continue;
      const fresh = block.detail !== detail || !block.asked.endsWith(`|${ground}`);
      block.asked = want; busy[hand]++;
      const id = next++;
      waiting.set(id, { block, detail, sig, ground: fresh, hand });
      workers[hand].postMessage({ id, bx: wrap(bx), bz, detail, ground: fresh, dress });
    }
    if (blocks.size > view.length + 90) for (const [key, block] of [...blocks].sort((a, c) => a[1].seen - c[1].seen).slice(0, blocks.size - view.length - 60)) if (block.seen !== clock) { drop(block.solid); drop(block.things); block.group.removeFromParent(); blocks.delete(key); }
    const was = complete;
    complete = view.length > 0 && !missing;
    if (was !== complete) changed();
  }
  let ground = 0, timer = 0;
  const soon = (): void => { if (on && !timer) timer = window.setTimeout(() => { timer = 0; plan(); }, 90); };
  map.on('move', soon); map.on('resize', soon);

  // ---- Drawing ---------------------------------------------------------------------------------------------------
  let renderer: WebGLRenderer | null = null, shade = true, shadeKey = '';
  const M = new Matrix4(), P = new Matrix4(), eye = new Vector3();
  const layer: CustomLayerInterface = {
    id: 'hex-3d', type: 'custom', renderingMode: '3d',
    onAdd(_map, gl) {
      renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl as WebGL2RenderingContext });
      renderer.autoClear = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false;
      renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
    },
    onRemove() { for (const b2 of blocks.values()) { drop(b2.solid); drop(b2.things); } blocks.clear(); renderer?.dispose(); renderer = null; },
    render(gl, args) {
      const first = !matrix;
      matrix = Array.from(args.defaultProjectionData.mainMatrix as ArrayLike<number>);
      if (first) soon();
      const zoom = map.getZoom();
      if (!on || !renderer || zoom < RISE) return;
      // Work near the middle of the screen, so far-off places lose no precision.
      const c = map.getCenter(), ox = Math.round(mercX(c.lng) * COLS), oz = Math.round((mercY(c.lat) - Y0) / HEX_W), k = HEX_W;
      M.set(k, 0, 0, ox * k, 0, 0, k, Y0 + oz * k, 0, k, 0, 0, 0, 0, 0, 1);
      P.fromArray(matrix).multiply(M);
      const at = new Matrix4().copy(P).invert().elements;
      eye.set(at[8] / at[11], at[9] / at[11], at[10] / at[11]);
      camera.matrixWorld.makeTranslation(eye.x, eye.y, eye.z); camera.matrixWorldInverse.makeTranslation(-eye.x, -eye.y, -eye.z);
      camera.projectionMatrix.copy(P).multiply(camera.matrixWorld); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      for (const block of blocks.values()) {
        block.group.visible = block.seen === clock;
        const [x, z] = blockOrigin(block.bx, block.bz);
        block.group.position.set(x - ox, 0, z - oz);
      }
      // The sun's shadows cover what is on screen; drawn again only when that or the board changed.
      const tall = map.getCanvas().clientHeight / (512 * 2 ** zoom * HEX_W), reach = Math.min(60, Math.max(4, Math.hypot(tall * 0.95, (tall * map.getCanvas().clientWidth) / map.getCanvas().clientHeight * 0.75))), key = `${ox},${oz},${Math.round(Math.log2(reach) * 4)},${clock}`;
      if (shade || key !== shadeKey) {
        const f = sun.shadow.camera;
        f.left = f.bottom = -reach; f.right = f.top = reach; f.near = 0.1; f.far = reach * 4; f.updateProjectionMatrix();
        sun.target.position.set(0, 0, -tall * 0.15); sun.position.set(-1.35 * reach, 1.2 * reach, -0.7 * reach - tall * 0.15);
        sun.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; shade = false; shadeKey = key;
      }
      renderer.resetState();
      const canvas = map.getCanvas();
      renderer.setViewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      renderer.render(scene, camera);
      renderer.resetState();
    },
  };
  if (import.meta.env.DEV) Object.assign(window, { __board3d: () => ({ blocks: blocks.size, ...renderer?.info.render }) });
  return {
    layer,
    dress(value) {
      year = value; roadsBy = new Map();
      for (const line of value.roads) {
        const p = new Float32Array(line.length * 2), seen = new Set<number>();
        line.forEach(([lng, lat], i) => { p[i * 2] = mercX(lng) * COLS; p[i * 2 + 1] = (mercY(lat) - Y0) / HEX_W; });
        for (let i = 0; i < p.length; i += 2) for (const [ax, az] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) seen.add(Math.floor((p[i + 1] + az + STEP / 2) / STEP / BLOCK) * BLOCKS_X + wrap(Math.floor((p[i] + ax) / BLOCK)));
        for (const key of seen) { const l = roadsBy.get(key) ?? []; l.push(p); roadsBy.set(key, l); }
      }
      plan();
    },
    reground() { const next2 = base(); for (const w of workers) w.postMessage({ base: next2 }); ground++; plan(); },
    show(value) { if (on === value) return; on = value; if (!on) { complete = false; } else { matrix = null; map.triggerRepaint(); } },
    ready: () => complete,
  };
}
