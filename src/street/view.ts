/**
 * Draws a town with three.js: painted ground, one instanced mesh per model with its painted surfaces, a sun with
 * shadows. It draws only when something changed, so a town left alone costs nothing.
 */
import {
  AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataArrayTexture, DataTexture, DirectionalLight, DoubleSide, Euler, FrontSide, Group, HemisphereLight, LineBasicMaterial, LineSegments, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Material, Matrix4, Mesh,
  MeshBasicMaterial, MeshDepthMaterial, MeshLambertMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, RingGeometry, Raycaster, Plane, RepeatWrapping, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { LOOK, NOON_LOOK, daylight } from './look.ts';
import { ALL, CELL, type Show } from './made.ts';
import { LAMPS } from './moving.ts';
import { swing, type Peds, type Spring } from './peds.ts';
import type { Mover } from './traffic.ts';
import { model } from './models.ts';
import { CHUNK, paintGround } from './ground.ts';
import { CUT, CUT as LEAVES, GLOW, GRAIN, GRIT, NAMES, PANES, SIZES, TURF, surfaces } from './surface.ts';
import { SIZE, standing, type Standing, type Tile, type Town } from './town.ts';
import type { Item } from './catalog.ts';

const CHUNKS = SIZE / CHUNK;
const NEAR = 2.2, FAR = 62, SHADE_DEPTH = 135;

export interface StreetView {
  show: (town: Town) => void;
  /** Take in the changes made to the town. */
  refresh: () => void;
  /** Tiles to mark, green or red, and what would stand on them. */
  mark: (tiles: Tile[], good: boolean, item?: Item, turn?: number) => void;
  /** Boxes drawn on the ground or a floor, for building by hand: middles, sizes and height, in tiles. */
  trace: (boxes: { x: number; y: number; z: number; w: number; d: number }[], good: boolean, piece?: { model: string; x: number; y: number; z: number; turn: number }) => void;
  /** Rules the building grid on the open ground round the eye, at a floor's height; null takes it away. */
  grid: (height: number | null) => void;
  /** The spot under a point of the screen, on the ground or on a floor above it. */
  pointAt: (clientX: number, clientY: number, height?: number) => { x: number; z: number } | null;
  /** Which storeys, walls and roofs of hand-built things to show. */
  cut: (show: Show) => void;
  /** Greys the town and colours its tiles, four bytes each (the last: how strongly); null puts its own colours back. */
  tint: (tiles: Uint8Array | null) => void;
  /** What the eye is on, and which way it looks. */
  eye: () => { x: number; z: number; angle: number };
  /** The picture as it stands, as a file. */
  photo: () => Promise<Blob | null>;
  /** Sets the light to an hour, 0 to 24. */
  light: (hour: number, season?: string) => void;
  /** Hands over the peds; the picture is their clothes and faces. */
  cast: (peds: Peds, picture: TexImageSource) => void;
  /** Where the peds are now, and which one is picked. */
  people: (all: Figure[], picked: number | null) => void;
  /** What drives, trots and flutters about. */
  movers: (all: Mover[]) => void;
  /** The ped under a point of the screen. */
  pedAt: (clientX: number, clientY: number) => number | null;
  /** A small picture of a ped's face. */
  face: (look: number) => string;
  /** How far the eye is from the town. */
  far: () => number;
  /** The tile under a point of the screen. */
  tileAt: (clientX: number, clientY: number) => Tile | null;
  pan: (dx: number, dy: number) => void;
  zoom: (factor: number, clientX?: number, clientY?: number) => void;
  turn: (by: number) => void;
  look: (x: number, y: number, distance?: number) => void;
  resize: () => void;
  /** Small pictures of models for the toolbar. */
  portraits: (names: string[]) => Map<string, string>;
  dispose: () => void;
}

export interface Figure { id: number; look: number; pose: string; x: number; y?: number; z: number; turn: number; scale?: number }

const linear = (values: number[]): Float32Array => {
  const out = new Float32Array(values.length), c = new Color();
  for (let i = 0; i < values.length; i += 3) { c.setRGB(values[i], values[i + 1], values[i + 2], SRGBColorSpace); out[i] = c.r; out[i + 1] = c.g; out[i + 2] = c.b; }
  return out;
};
const geometries = new Map<string, BufferGeometry>();
function geometry(name: string): BufferGeometry {
  let g = geometries.get(name);
  if (!g) {
    const s = model(name);
    g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(s.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(s.normal), 3));
    g.setAttribute('color', new BufferAttribute(linear(s.colour), 3));
    g.setAttribute('tex', new BufferAttribute(new Float32Array(s.tex), 3));
    geometries.set(name, g);
  }
  return g;
}

/** Every painted surface, stacked in one texture. */
function stack(): DataArrayTexture {
  const t = new DataArrayTexture(surfaces(), GRAIN, GRAIN, NAMES.length);
  t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
type Shader = Parameters<Material['onBeforeCompile']>[0];
const f1 = (v: number): string => v.toFixed(4);
/** Lamps, and about half the windows, shine at night. */
const LIT = `float sort = floor(vTex.z + 0.5), chance = (vTex.z - sort) * 2.5;
if (sort == ${f1(GLOW)}) totalEmissiveRadiance += vColor.rgb * night * 1.4;
else if (${PANES.map((p) => `sort == ${f1(p)}`).join(' || ')}) totalEmissiveRadiance += paint.rgb * vec3(2.0, 1.32, 0.62) * night * (chance < 0.55 ? 0.35 + chance : 0.02);`;
/** The coloured views: a pixel to a tile, and how far they are turned on. */
interface Tint { map: { value: DataTexture }; power: { value: number } }
const plain = (): Tint => { const t = new DataTexture(new Uint8Array(SIZE * SIZE * 4), SIZE, SIZE); t.colorSpace = SRGBColorSpace; t.magFilter = t.minFilter = LinearFilter; t.needsUpdate = true; return { map: { value: t }, power: { value: 0 } }; };
const TINT = `if (tintPower > 0.0) { vec4 mark = texture(tintMap, vPlace / ${f1(SIZE)}); vec3 dull = vec3(0.12 + dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 0.8); diffuseColor.rgb = mix(diffuseColor.rgb, mix(dull, mark.rgb * (0.35 + dull * 1.1), mark.a * 0.85), tintPower); }`;
/** Lays the painted surfaces over a material whose geometry says which goes where (surface.ts explains the pixels). */
function painted<M extends Material>(m: M, surface: DataArrayTexture, shadow = false, night = { value: 0 }, tint = plain()): M {
  m.onBeforeCompile = (s: Shader) => {
    s.uniforms.surface = { value: surface }; s.uniforms.night = night; s.uniforms.tintMap = tint.map; s.uniforms.tintPower = tint.power;
    s.vertexShader = `attribute vec3 tex;\nvarying vec3 vTex;\nvarying vec2 vPlace;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTex = tex;\n#ifdef USE_INSTANCING\nvPlace = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;\n#else\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xz;\n#endif');
    const pick = 'vec4 paint = texture(surface, vec3(vTex.xy, floor(vTex.z + 0.5)));', cut = `if (vTex.z > ${f1(CUT - 0.5)} && paint.a < 0.42) discard;`;
    const lay = `if (vTex.z > ${f1(CUT - 0.5)}) diffuseColor.rgb *= paint.rgb * 1.9922;\nelse diffuseColor.rgb = mix(paint.rgb * 1.9922, diffuseColor.rgb * paint.rgb * 1.9922, paint.a);`;
    s.fragmentShader = `uniform mediump sampler2DArray surface;\nuniform float night;\nuniform sampler2D tintMap;\nuniform float tintPower;\nvarying vec3 vTex;\nvarying vec2 vPlace;\n${s.fragmentShader}`.replace(shadow ? '#include <map_fragment>' : '#include <color_fragment>', shadow ? `${pick}\n${cut}` : `#include <color_fragment>\n${pick}\n${cut}\n${lay}\n${TINT}`);
    if (!shadow) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT}`);
  };
  if (shadow) { const inner = m.onBeforeCompile; m.onBeforeCompile = (s: Shader, r) => { inner(s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nif (tex.z > ${f1(LEAVES - 0.5)} && tex.z < ${f1(LEAVES + 0.5)}) gl_Position.z += ${f1((LOOK.leafShade * 2) / SHADE_DEPTH)};`); }; }
  m.customProgramCacheKey = () => (shadow ? 'street-shadow' : 'street-painted');
  return m;
}
/** The painted ground, with blades on its greens and grain on the rest. */
function grounded(m: MeshLambertMaterial, surface: DataArrayTexture, tint = plain()): MeshLambertMaterial {
  m.onBeforeCompile = (s: Shader) => {
    s.uniforms.surface = { value: surface }; s.uniforms.tintMap = tint.map; s.uniforms.tintPower = tint.power;
    s.vertexShader = `varying vec2 vLand;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = `uniform mediump sampler2DArray surface;\nuniform sampler2D tintMap;\nuniform float tintPower;\nvarying vec2 vLand;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 grass = texture(surface, vec3(vLand / ${f1(SIZES[TURF])}, ${f1(TURF)})).rgb, grit = texture(surface, vec3(vLand / ${f1(SIZES[GRIT])}, ${f1(GRIT)})).rgb;
      float green = smoothstep(0.0, 0.12, (diffuseColor.g - max(diffuseColor.r * 0.9, diffuseColor.b)) / max(diffuseColor.g, 0.01));
      diffuseColor.rgb *= mix(grit, grass, green) * 1.9922;
      ${TINT.replace('vPlace', 'vLand')}`);
  };
  m.customProgramCacheKey = () => 'street-ground';
  return m;
}
function light(scene: Scene): { sun: DirectionalLight; air: HemisphereLight } {
  const air = new HemisphereLight(LOOK.sky, LOOK.earth, LOOK.skyPower); scene.add(air);
  const sun = new DirectionalLight(LOOK.sunColour, LOOK.sunPower);
  scene.add(sun, sun.target);
  return { sun, air };
}
/** A picture with the thing filling it: the empty margin is cut off, and what is left keeps the same shape and size. */
function filled(shot: HTMLCanvasElement): string {
  const w = shot.width, h = shot.height, sheet = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = sheet.getContext('2d', { willReadFrequently: true });
  if (!g) return shot.toDataURL('image/webp', 0.9);
  g.drawImage(shot, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return shot.toDataURL('image/webp', 0.9);
  // Never more than twice the size, so a small thing still looks small beside a big one.
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, k = Math.min(2, (w - 4) / cw, (h - 4) / ch);
  g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(shot, x0, y0, cw, ch, (w - cw * k) / 2, (h - ch * k) / 2, cw * k, ch * k);
  return sheet.toDataURL('image/webp', 0.9);
}

export function createView(canvas: HTMLCanvasElement): StreetView {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  scene.background = new Color(LOOK.paper);
  const camera = new PerspectiveCamera(LOOK.fov, 1, 0.3, 400), target = new Vector3(SIZE * 0.42, 0, SIZE / 2);
  let distance = 26, angle = 0.6, town: Town | null = null, queued = 0, gone = false;

  const { sun, air } = light(scene), night = { value: 0 }, tint = plain();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 2048 : 4096); sun.shadow.normalBias = 0.035; sun.shadow.bias = -0.0006;
  sun.target.position.set(SIZE / 2, 0, SIZE / 2);
  const reach = SIZE * 0.72;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 5, far: 5 + SHADE_DEPTH });

  const surface = stack(), paint = painted(new MeshLambertMaterial({ vertexColors: true, shadowSide: FrontSide }), surface, false, night, tint), shade = painted(new MeshDepthMaterial(), surface, true);
  const things = new Group(); scene.add(things);

  // ---- Ground: a slab of earth, painted square by square ----
  const px = coarse ? 40 : 64, sheets: { mesh: Mesh; g: CanvasRenderingContext2D; texture: CanvasTexture }[] = [];
  const blank = (size: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: size, height: size });
  for (let cy = 0; cy < CHUNKS; cy++) for (let cx = 0; cx < CHUNKS; cx++) {
    const c = blank(CHUNK * px), texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
    const mesh = new Mesh(new PlaneGeometry(CHUNK, CHUNK).rotateX(-Math.PI / 2), grounded(new MeshLambertMaterial({ map: texture }), surface, tint));
    mesh.position.set((cx + 0.5) * CHUNK, 0, (cy + 0.5) * CHUNK); mesh.receiveShadow = true;
    scene.add(mesh); sheets.push({ mesh, g: c.getContext('2d')!, texture });
  }
  const slab = new Mesh(new BoxGeometry(SIZE, 1.6, SIZE), new MeshLambertMaterial({ color: '#9a7048' }));
  slab.position.set(SIZE / 2, -0.81, SIZE / 2); scene.add(slab);

  // ---- Marks under the pointer ----
  const marks = new InstancedMesh(new PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, opacity: 0.5, depthTest: false }), 4096);
  marks.count = 0; marks.renderOrder = 5; marks.frustumCulled = false; scene.add(marks);
  const ghostMaterial = painted(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.72 }), surface);
  let ghost: Mesh | null = null;

  // Soft round spots: light under the lamps, shade under the peds.
  const dot = blank(64), dg = dot.getContext('2d')!, fade = dg.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of [[0, 1], [0.35, 0.62], [0.7, 0.18], [1, 0]]) fade.addColorStop(k, `rgba(255,255,255,${a})`); dg.fillStyle = fade; dg.fillRect(0, 0, 64, 64);
  const spotted = new CanvasTexture(dot), disc = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const poolPaint = new MeshBasicMaterial({ map: spotted, color: '#ffb45c', transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0 }), shadePaint = new MeshBasicMaterial({ map: spotted, color: '#22301c', transparent: true, depthWrite: false, opacity: 0.5 });
  let glows = new InstancedMesh(disc, poolPaint, 1); glows.count = 0; scene.add(glows);
  const feet = new InstancedMesh(disc, shadePaint, 256); feet.count = 0; feet.frustumCulled = false; feet.renderOrder = 2; scene.add(feet);
  const ring = new Mesh(new RingGeometry(0.052, 0.068, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false })); ring.visible = false; ring.renderOrder = 3; scene.add(ring);

  const draw = (): void => { if (!queued && !gone) queued = requestAnimationFrame(render); };
  // The squares of building by hand, ruled only where something can stand.
  const ruled = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false })); ruled.frustumCulled = false; ruled.visible = false; scene.add(ruled);
  let gridAt: number | null = null, gridded = '';
  function rule(): void {
    ruled.visible = gridAt !== null && !!town; if (gridAt === null || !town) return;
    const cx = Math.floor(target.x), cz = Math.floor(target.z), key = `${cx},${cz},${town.version},${gridAt}`, reach = 6;
    if (key === gridded) return; gridded = key;
    const out: number[] = [], y = gridAt + 0.012;
    for (let tz = cz - reach; tz <= cz + reach; tz++) for (let tx = cx - reach; tx <= cx + reach; tx++) {
      if (!town.open(tx, tz) && !town.made.has(tx, tz)) continue;
      for (let a = 0; a <= 1; a += CELL) out.push(tx + a, y, tz, tx + a, y, tz + 1, tx, y, tz + a, tx + 1, y, tz + a);
    }
    ruled.geometry.dispose(); ruled.geometry = new BufferGeometry(); ruled.geometry.setAttribute('position', new BufferAttribute(new Float32Array(out), 3));
  }
  function render(): void {
    queued = 0;
    const flat = Math.cos(LOOK.pitch) * distance;
    camera.position.set(target.x + Math.sin(angle) * flat, Math.sin(LOOK.pitch) * distance, target.z + Math.cos(angle) * flat);
    camera.lookAt(target);
    rule();
    renderer.render(scene, camera);
  }

  const place = new Matrix4(), spin = new Quaternion(), up = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3();
  const pools = new Map<string, { body: InstancedMesh; room: number }>();
  function pool(name: string, count: number): InstancedMesh {
    let p = pools.get(name);
    if (!p || p.room < count) {
      if (p) { things.remove(p.body); p.body.dispose(); }
      const room = Math.max(8, Math.ceil(count * 1.4)), g = geometry(name), body = new InstancedMesh(g, paint, room);
      // Loose grass throws no shade worth drawing.
      body.customDepthMaterial = shade; body.castShadow = !name.startsWith('grass'); body.receiveShadow = true; body.frustumCulled = false;
      things.add(body);
      p = { body, room }; pools.set(name, p);
    }
    return p.body;
  }
  function stand(all: Standing[]): void {
    const by = new Map<string, Standing[]>();
    for (const s of all) { const list = by.get(s.model); if (list) list.push(s); else by.set(s.model, [s]); }
    for (const [name, p] of pools) if (!by.has(name)) p.body.count = 0;
    for (const [name, list] of by) {
      const body = pool(name, list.length);
      list.forEach((s, i) => body.setMatrixAt(i, place.compose(at.set(s.x, s.y ?? 0, s.z), spin.setFromAxisAngle(up, s.turn), size.setScalar(s.scale))));
      body.count = list.length; body.instanceMatrix.needsUpdate = true;
    }
    const lamps = all.filter((s) => LAMPS.test(s.model));
    if (glows.instanceMatrix.count < lamps.length) { scene.remove(glows); glows.dispose(); glows = new InstancedMesh(disc, poolPaint, Math.ceil(lamps.length * 1.3)); glows.frustumCulled = false; glows.renderOrder = 1; scene.add(glows); }
    lamps.forEach((s, i) => glows.setMatrixAt(i, place.compose(at.set(s.x, (s.y ?? 0) + 0.014, s.z), spin.identity(), size.setScalar(s.model === 'thing:standlamp' ? 0.8 : 1.6)))); glows.count = lamps.length; glows.instanceMatrix.needsUpdate = true;
  }

  // ---- Peds: one instanced mesh for each look in each pose, posed the first time it is needed ----
  let cast: Peds | null = null, clothes: MeshLambertMaterial | null = null, figures: Figure[] = [];
  const troupe = new Map<string, InstancedMesh>(), cloth = new Map<number, { uv: BufferAttribute; index: BufferAttribute; loose: BufferAttribute }>();
  let springs = new Map<number, Spring>(), swungAt = 0;
  function posed(look: number, pose: string): BufferGeometry {
    const s = cast!.shape(look, pose), g = new BufferGeometry(); let c = cloth.get(look);
    if (!c) cloth.set(look, c = { uv: new BufferAttribute(s.uv, 2), index: new BufferAttribute(s.index, 1), loose: new BufferAttribute(s.loose, 1) });
    g.setAttribute('position', new BufferAttribute(s.position, 3)); g.setAttribute('normal', new BufferAttribute(s.normal, 3)); g.setAttribute('uv', c.uv); g.setAttribute('loose', c.loose); g.setIndex(c.index);
    return g;
  }
  const dress = (picture: TexImageSource): MeshLambertMaterial => {
    const map = new CanvasTexture(picture as HTMLImageElement); map.flipY = false; map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
    const m = new MeshLambertMaterial({ map, alphaTest: 0.42, side: DoubleSide });
    // Hair, hems, cloaks and bags lag behind their owner (`swing` in peds.ts).
    m.onBeforeCompile = (s: Shader) => { s.vertexShader = `#ifdef USE_INSTANCING\nattribute float loose;\nattribute vec2 sway;\n#endif\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.xz += sway * loose;\n#endif'); };
    return m;
  };
  function people(all: Figure[], picked: number | null): void {
    if (!cast || !clothes) return;
    figures = all;
    const now = performance.now(), time = Math.min(0.12, (now - swungAt) / 1000), kept = new Map<number, Spring>(); swungAt = now;
    for (const f of all) kept.set(f.id, swing(springs.get(f.id), f.x, f.z, f.turn, time));
    springs = kept;
    const by = new Map<string, Figure[]>();
    for (const f of all) { const k = `${f.look}|${f.pose}`, list = by.get(k); if (list) list.push(f); else by.set(k, [f]); }
    for (const [k, body] of troupe) if (!by.has(k)) { body.count = 0; body.visible = false; }
    for (const [k, list] of by) {
      let body = troupe.get(k);
      if (!body || body.instanceMatrix.count < list.length) {
        const old = body, [look, pose] = k.split('|');
        body = new InstancedMesh(old?.geometry ?? posed(Number(look), pose), clothes, Math.max(4, list.length * 2)); body.frustumCulled = false; body.receiveShadow = true; scene.add(body); troupe.set(k, body);
        body.geometry.setAttribute('sway', new InstancedBufferAttribute(new Float32Array(body.instanceMatrix.count * 2), 2));
        if (old) { scene.remove(old); old.dispose(); }
      }
      list.forEach((f, i) => body.setMatrixAt(i, place.compose(at.set(f.x, 0.004 + (f.y ?? 0), f.z), spin.setFromAxisAngle(up, f.turn), size.setScalar(f.scale ?? 1))));
      const sway = body.geometry.getAttribute('sway') as InstancedBufferAttribute;
      list.forEach((f, i) => { const s = springs.get(f.id)!, c = Math.cos(f.turn), q = Math.sin(f.turn); sway.setXY(i, s.ox * c - s.oz * q, s.ox * q + s.oz * c); }); sway.needsUpdate = true;
      body.count = list.length; body.visible = true; body.instanceMatrix.needsUpdate = true;
    }
    feet.count = Math.min(256, all.length);
    for (let i = 0; i < feet.count; i++) feet.setMatrixAt(i, place.compose(at.set(all[i].x + 0.008, 0.013, all[i].z), spin.identity(), size.set(0.12, 1, 0.12)));
    feet.instanceMatrix.needsUpdate = true;
    const one = all.find((f) => f.id === picked); ring.visible = !!one; if (one) ring.position.set(one.x, 0.016, one.z);
    draw();
  }
  // ---- Cars, carts, dogs and birds: an instanced mesh each, with a soft spot for a shadow ----
  const fleet = new Map<string, InstancedMesh>(), under = new InstancedMesh(disc, shadePaint, 256), beams = new InstancedMesh(disc, poolPaint, 64);
  for (const m of [under, beams]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 2; scene.add(m); }
  function movers(all: Mover[]): void {
    const by = new Map<string, Mover[]>(); for (const m of all) { const l = by.get(m.model); if (l) l.push(m); else by.set(m.model, [m]); }
    for (const [k, body] of fleet) if (!by.has(k)) body.count = 0;
    for (const [k, l] of by) {
      let body = fleet.get(k);
      if (!body || body.instanceMatrix.count < l.length) { if (body) { scene.remove(body); body.dispose(); } body = new InstancedMesh(geometry(k), paint, Math.max(4, l.length * 2)); body.frustumCulled = false; body.receiveShadow = true; scene.add(body); fleet.set(k, body); }
      l.forEach((m, i) => body.setMatrixAt(i, place.compose(at.set(m.x, m.y, m.z), spin.setFromAxisAngle(up, m.turn), size.setScalar(Math.max(0.001, m.scale))))); body.count = l.length; body.instanceMatrix.needsUpdate = true;
    }
    under.count = Math.min(256, all.length); let n = 0;
    for (let i = 0; i < under.count; i++) { const m = all[i]; under.setMatrixAt(i, place.compose(at.set(m.x + 0.012, 0.012, m.z), spin.setFromAxisAngle(up, m.turn), size.set(m.wide * 1.7 * m.scale, 1, m.long * 1.35 * m.scale))); if (m.lit && n < 64 && night.value > 0.01) beams.setMatrixAt(n++, place.compose(at.set(m.x + Math.sin(m.turn) * 0.42, 0.015, m.z + Math.cos(m.turn) * 0.42), spin, size.set(0.4 * m.scale, 1, 0.7 * m.scale))); }
    beams.count = n; under.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true; draw();
  }
  function setLight(hour: number, season?: string): void {
    const l = daylight(hour, season);
    sun.position.copy(sun.target.position).addScaledVector(at.set(...l.sun).normalize(), 70); sun.color.set(l.sunColour); sun.intensity = l.sunPower;
    air.color.set(l.sky); air.groundColor.set(l.earth); air.intensity = l.skyPower; (scene.background as Color).set(l.paper);
    night.value = l.lamps; poolPaint.opacity = l.lamps * 0.5; glows.visible = l.lamps > 0.01; shadePaint.opacity = 0.5 - l.lamps * 0.2;
    renderer.shadowMap.needsUpdate = true; draw();
  }
  setLight(NOON_LOOK);

  let shown: Show = ALL;
  function refresh(): void {
    if (!town || !town.dirty.size) return;
    const stale = new Set<number>();
    // A tile also shows at the edge of the squares beside it.
    for (const i of town.dirty) { const x = i % SIZE, y = Math.floor(i / SIZE); for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const cx = Math.floor((x + dx) / CHUNK), cy = Math.floor((y + dy) / CHUNK); if (cx >= 0 && cy >= 0 && cx < CHUNKS && cy < CHUNKS) stale.add(cy * CHUNKS + cx); } }
    town.dirty.clear();
    for (const k of stale) { paintGround(sheets[k].g, town, k % CHUNKS, Math.floor(k / CHUNKS), px, blank); sheets[k].texture.needsUpdate = true; }
    stand(standing(town, shown));
    renderer.shadowMap.needsUpdate = true;
    draw();
  }

  const ray = new Raycaster(), floor = new Plane(new Vector3(0, 1, 0), 0), spot = new Vector2(), hit = new Vector3();
  function groundAt(clientX: number, clientY: number, height = 0): Vector3 | null {
    const box = canvas.getBoundingClientRect();
    spot.set(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2);
    ray.setFromCamera(spot, camera);
    floor.constant = -height;
    return ray.ray.intersectPlane(floor, hit);
  }
  const hold = (): void => { target.x = Math.max(0, Math.min(SIZE, target.x)); target.z = Math.max(0, Math.min(SIZE, target.z)); };

  function resize(): void {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw();
  }

  return {
    show: (next) => { town = next; town.touchAll(); refresh(); },
    refresh,
    mark: (tiles, good, it, turn = 0) => {
      const paintMark = marks.material as MeshBasicMaterial;
      paintMark.color.set(good ? '#f7f0c8' : '#d8574a');
      marks.count = Math.min(4096, tiles.length);
      for (let i = 0; i < marks.count; i++) marks.setMatrixAt(i, place.makeTranslation(tiles[i].x + 0.5, 0.015, tiles[i].y + 0.5));
      marks.instanceMatrix.needsUpdate = true;
      if (ghost) { scene.remove(ghost); ghost = null; }
      if (it && it.models.length && !it.zone && good && tiles.length) {
        ghost = new Mesh(geometry(it.models[0]), ghostMaterial);
        ghost.position.set(tiles[0].x + it.size / 2, 0.01, tiles[0].y + it.size / 2); ghost.rotation.copy(new Euler(0, (turn * Math.PI) / 2, 0));
        scene.add(ghost);
      }
      draw();
    },
    trace: (boxes, good, piece) => {
      (marks.material as MeshBasicMaterial).color.set(good ? '#ffffff' : '#ff6a55'); marks.count = Math.min(4096, boxes.length);
      for (let i = 0; i < marks.count; i++) { const b = boxes[i]; marks.setMatrixAt(i, place.compose(at.set(b.x, b.y + 0.016, b.z), spin.identity(), size.set(Math.max(0.03, b.w) / 0.94, 1, Math.max(0.03, b.d) / 0.94))); }
      marks.instanceMatrix.needsUpdate = true;
      if (ghost) { scene.remove(ghost); ghost = null; }
      if (piece) { ghost = new Mesh(geometry(piece.model), ghostMaterial); ghost.position.set(piece.x * CELL, piece.y, piece.z * CELL); ghost.rotation.y = (piece.turn * Math.PI) / 2; scene.add(ghost); }
      draw();
    },
    grid: (height) => { gridAt = height; gridded = ''; draw(); },
    pointAt: (x, y, height = 0) => { const p = groundAt(x, y, height); return p && p.x >= 0 && p.z >= 0 && p.x < SIZE && p.z < SIZE ? { x: p.x, z: p.z } : null; },
    cut: (next) => { shown = next; if (town) { stand(standing(town, shown)); renderer.shadowMap.needsUpdate = true; draw(); } },
    light: setLight,
    tint: (tiles) => { tint.power.value = tiles ? 1 : 0; if (tiles) { tint.map.value.image.data!.set(tiles); tint.map.value.needsUpdate = true; } draw(); },
    eye: () => ({ x: target.x, z: target.z, angle }),
    photo: () => { const were = [marks.visible, ring.visible]; marks.visible = ring.visible = false; render(); [marks.visible, ring.visible] = were; return new Promise((done) => canvas.toBlob(done, 'image/png')); },
    cast: (peds, picture) => { cast = peds; clothes = dress(picture); },
    people, movers,
    pedAt: (x, y) => {
      const box = canvas.getBoundingClientRect(); let best: number | null = null, least = coarse ? 30 : 20;
      for (const f of figures) { if (f.id < 0) continue; at.set(f.x, 0.07 + (f.y ?? 0), f.z).project(camera); const d = Math.hypot(((at.x + 1) / 2) * box.width + box.left - x, ((1 - at.y) / 2) * box.height + box.top - y); if (d < least) { least = d; best = f.id; } }
      return best;
    },
    face: (look) => {
      if (!cast || !clothes) return '';
      const small = Object.assign(document.createElement('canvas'), { width: 160, height: 160 }), shot = new WebGLRenderer({ canvas: small, antialias: true, alpha: true, preserveDrawingBuffer: true }), stage = new Scene(), eye = new PerspectiveCamera(20, 1, 0.02, 4), g = posed(look, 's'), wear = dress(clothes.map!.image as HTMLImageElement);
      shot.setSize(160, 160, false); stage.add(new HemisphereLight('#ffffff', '#c9b49c', 2.6)); const key = new DirectionalLight('#fff1dc', 1.9); key.position.set(-0.6, 0.8, 1); stage.add(key);
      const body = new Mesh(g, wear); body.rotation.y = 0.28; stage.add(body); g.computeBoundingBox();
      const top = g.boundingBox!.max.y - 0.016; eye.position.set(0, top + 0.006, 0.2); eye.lookAt(0, top, 0); shot.render(stage, eye);
      const url = small.toDataURL('image/webp', 0.9); g.dispose(); wear.map!.dispose(); wear.dispose(); shot.dispose(); shot.forceContextLoss();
      return url;
    },
    far: () => distance,
    tileAt: (x, y) => { const p = groundAt(x, y); return p && p.x >= 0 && p.z >= 0 && p.x < SIZE && p.z < SIZE ? { x: Math.floor(p.x), y: Math.floor(p.z) } : null; },
    pan: (dx, dy) => {
      const k = (distance * 2 * Math.tan((LOOK.fov * Math.PI) / 360)) / Math.max(1, canvas.clientHeight), sx = -dx * k, sy = (-dy * k) / Math.sin(LOOK.pitch);
      target.x += Math.cos(angle) * sx + Math.sin(angle) * sy; target.z += -Math.sin(angle) * sx + Math.cos(angle) * sy; hold(); draw();
    },
    zoom: (factor, x, y) => {
      const next = Math.max(NEAR, Math.min(FAR, distance * factor)), k = 1 - next / distance;
      // Zooms towards the pointer.
      const p = x === undefined || y === undefined ? null : groundAt(x, y);
      if (p) { target.x += (p.x - target.x) * k; target.z += (p.z - target.z) * k; hold(); }
      distance = next; draw();
    },
    turn: (by) => { angle += by; draw(); },
    look: (x, y, d) => { target.set(x, 0, y); if (d) distance = d; draw(); },
    resize,
    portraits: (names) => {
      const out = new Map<string, string>(), small = document.createElement('canvas');
      small.width = 192; small.height = 144;
      const shot = new WebGLRenderer({ canvas: small, antialias: true, alpha: true, preserveDrawingBuffer: true }), stage = new Scene(), eye = new PerspectiveCamera(LOOK.fov, 4 / 3, 0.1, 40), stamp = stack(), body0 = painted(new MeshLambertMaterial({ vertexColors: true }), stamp);
      shot.setSize(192, 144, false);
      light(stage).sun.position.set(...LOOK.sun);
      stage.add(new AmbientLight('#ffffff', 0.35));
      for (const name of names) {
        const g = geometry(name).clone(), body = new Mesh(g, body0);
        g.computeBoundingSphere();
        const { center, radius } = g.boundingSphere!, far = (radius * 0.94) / Math.sin((LOOK.fov * Math.PI) / 360);
        eye.position.set(center.x + 0.5 * far * 0.82, center.y + 0.57 * far, center.z + 0.7 * far); eye.lookAt(center);
        stage.add(body); shot.render(stage, eye); out.set(name, filled(small)); stage.remove(body); g.dispose();
      }
      body0.dispose(); stamp.dispose(); shot.dispose(); shot.forceContextLoss();
      return out;
    },
    dispose: () => {
      gone = true; cancelAnimationFrame(queued);
      for (const s of sheets) { s.texture.dispose(); (s.mesh.material as Material).dispose(); s.mesh.geometry.dispose(); }
      for (const p of pools.values()) p.body.dispose();
      for (const b of troupe.values()) { b.geometry.dispose(); b.dispose(); } for (const b of [...fleet.values(), under, beams]) b.dispose(); clothes?.map?.dispose(); clothes?.dispose(); spotted.dispose();
      for (const g of geometries.values()) g.dispose(); geometries.clear();
      paint.dispose(); shade.dispose(); ghostMaterial.dispose(); ruled.geometry.dispose(); (ruled.material as Material).dispose(); surface.dispose(); tint.map.value.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
