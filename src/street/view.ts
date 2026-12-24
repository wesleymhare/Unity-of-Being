/**
 * Draws a town with three.js: painted ground, one instanced mesh per model with its painted surfaces, a sun with
 * shadows. It draws only when something changed, so a town left alone costs nothing.
 */
import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataArrayTexture, DirectionalLight, Euler, FrontSide, Group, HemisphereLight, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Material, Matrix4, Mesh,
  MeshBasicMaterial, MeshDepthMaterial, MeshLambertMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, Plane, RepeatWrapping, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { LOOK } from './look.ts';
import { model } from './models.ts';
import { CHUNK, paintGround } from './ground.ts';
import { CUT, CUT as LEAVES, GRAIN, GRIT, NAMES, SIZES, TURF, surfaces } from './surface.ts';
import { SIZE, standing, type Standing, type Tile, type Town } from './town.ts';
import type { Item } from './catalog.ts';

const CHUNKS = SIZE / CHUNK;
const NEAR = 5, FAR = 62, SHADE_DEPTH = 135;

export interface StreetView {
  show: (town: Town) => void;
  /** Take in the changes made to the town. */
  refresh: () => void;
  /** Tiles to mark, green or red, and what would stand on them. */
  mark: (tiles: Tile[], good: boolean, item?: Item, turn?: number) => void;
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
/** Lays the painted surfaces over a material whose geometry says which goes where (surface.ts explains the pixels). */
function painted<M extends Material>(m: M, surface: DataArrayTexture, shadow = false): M {
  m.onBeforeCompile = (s: Shader) => {
    s.uniforms.surface = { value: surface };
    s.vertexShader = `attribute vec3 tex;\nvarying vec3 vTex;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTex = tex;');
    const pick = 'vec4 paint = texture(surface, vec3(vTex.xy, floor(vTex.z + 0.5)));', cut = `if (vTex.z > ${f1(CUT - 0.5)} && paint.a < 0.42) discard;`;
    const lay = `if (vTex.z > ${f1(CUT - 0.5)}) diffuseColor.rgb *= paint.rgb * 1.9922;\nelse diffuseColor.rgb = mix(paint.rgb * 1.9922, diffuseColor.rgb * paint.rgb * 1.9922, paint.a);`;
    s.fragmentShader = `uniform mediump sampler2DArray surface;\nvarying vec3 vTex;\n${s.fragmentShader}`.replace(shadow ? '#include <map_fragment>' : '#include <color_fragment>', shadow ? `${pick}\n${cut}` : `#include <color_fragment>\n${pick}\n${cut}\n${lay}`);
  };
  if (shadow) { const inner = m.onBeforeCompile; m.onBeforeCompile = (s: Shader, r) => { inner(s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nif (tex.z > ${f1(LEAVES - 0.5)} && tex.z < ${f1(LEAVES + 0.5)}) gl_Position.z += ${f1((LOOK.leafShade * 2) / SHADE_DEPTH)};`); }; }
  m.customProgramCacheKey = () => (shadow ? 'street-shadow' : 'street-painted');
  return m;
}
/** The painted ground, with blades on its greens and grain on the rest. */
function grounded(m: MeshLambertMaterial, surface: DataArrayTexture): MeshLambertMaterial {
  m.onBeforeCompile = (s: Shader) => {
    s.uniforms.surface = { value: surface };
    s.vertexShader = `varying vec2 vLand;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = `uniform mediump sampler2DArray surface;\nvarying vec2 vLand;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 grass = texture(surface, vec3(vLand / ${f1(SIZES[TURF])}, ${f1(TURF)})).rgb, grit = texture(surface, vec3(vLand / ${f1(SIZES[GRIT])}, ${f1(GRIT)})).rgb;
      float green = smoothstep(0.0, 0.12, (diffuseColor.g - max(diffuseColor.r * 0.9, diffuseColor.b)) / max(diffuseColor.g, 0.01));
      diffuseColor.rgb *= mix(grit, grass, green) * 1.9922;`);
  };
  m.customProgramCacheKey = () => 'street-ground';
  return m;
}
function light(scene: Scene): DirectionalLight {
  scene.add(new HemisphereLight(LOOK.sky, LOOK.earth, LOOK.skyPower));
  const sun = new DirectionalLight(LOOK.sunColour, LOOK.sunPower);
  scene.add(sun, sun.target);
  return sun;
}
export function createView(canvas: HTMLCanvasElement): StreetView {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  scene.background = new Color(LOOK.paper);
  const camera = new PerspectiveCamera(LOOK.fov, 1, 0.5, 400), target = new Vector3(SIZE * 0.42, 0, SIZE / 2);
  let distance = 26, angle = 0.6, town: Town | null = null, queued = 0, gone = false;

  const sun = light(scene);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 2048 : 4096); sun.shadow.normalBias = 0.035; sun.shadow.bias = -0.0006;
  sun.target.position.set(SIZE / 2, 0, SIZE / 2);
  sun.position.copy(sun.target.position).addScaledVector(new Vector3(...LOOK.sun).normalize(), 70);
  const reach = SIZE * 0.72;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 5, far: 5 + SHADE_DEPTH });

  const surface = stack(), paint = painted(new MeshLambertMaterial({ vertexColors: true, shadowSide: FrontSide }), surface), shade = painted(new MeshDepthMaterial(), surface, true);
  const things = new Group(); scene.add(things);

  // ---- Ground: a slab of earth, painted square by square ----
  const px = coarse ? 40 : 64, sheets: { mesh: Mesh; g: CanvasRenderingContext2D; texture: CanvasTexture }[] = [];
  const blank = (size: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: size, height: size });
  for (let cy = 0; cy < CHUNKS; cy++) for (let cx = 0; cx < CHUNKS; cx++) {
    const c = blank(CHUNK * px), texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
    const mesh = new Mesh(new PlaneGeometry(CHUNK, CHUNK).rotateX(-Math.PI / 2), grounded(new MeshLambertMaterial({ map: texture }), surface));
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

  const draw = (): void => { if (!queued && !gone) queued = requestAnimationFrame(render); };
  function render(): void {
    queued = 0;
    const flat = Math.cos(LOOK.pitch) * distance;
    camera.position.set(target.x + Math.sin(angle) * flat, Math.sin(LOOK.pitch) * distance, target.z + Math.cos(angle) * flat);
    camera.lookAt(target);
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
      list.forEach((s, i) => body.setMatrixAt(i, place.compose(at.set(s.x, 0, s.z), spin.setFromAxisAngle(up, s.turn), size.setScalar(s.scale))));
      body.count = list.length; body.instanceMatrix.needsUpdate = true;
    }
  }

  function refresh(): void {
    if (!town || !town.dirty.size) return;
    const stale = new Set<number>();
    // A tile also shows at the edge of the squares beside it.
    for (const i of town.dirty) { const x = i % SIZE, y = Math.floor(i / SIZE); for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const cx = Math.floor((x + dx) / CHUNK), cy = Math.floor((y + dy) / CHUNK); if (cx >= 0 && cy >= 0 && cx < CHUNKS && cy < CHUNKS) stale.add(cy * CHUNKS + cx); } }
    town.dirty.clear();
    for (const k of stale) { paintGround(sheets[k].g, town, k % CHUNKS, Math.floor(k / CHUNKS), px, blank); sheets[k].texture.needsUpdate = true; }
    stand(standing(town));
    renderer.shadowMap.needsUpdate = true;
    draw();
  }

  const ray = new Raycaster(), floor = new Plane(new Vector3(0, 1, 0), 0), spot = new Vector2(), hit = new Vector3();
  function groundAt(clientX: number, clientY: number): Vector3 | null {
    const box = canvas.getBoundingClientRect();
    spot.set(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2);
    ray.setFromCamera(spot, camera);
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
      light(stage).position.set(...LOOK.sun);
      stage.add(new AmbientLight('#ffffff', 0.35));
      for (const name of names) {
        const g = geometry(name).clone(), body = new Mesh(g, body0);
        g.computeBoundingSphere();
        const { center, radius } = g.boundingSphere!, far = (radius * 0.94) / Math.sin((LOOK.fov * Math.PI) / 360);
        eye.position.set(center.x + 0.5 * far * 0.82, center.y + 0.57 * far, center.z + 0.7 * far); eye.lookAt(center);
        stage.add(body); shot.render(stage, eye); out.set(name, small.toDataURL('image/webp', 0.9)); stage.remove(body); g.dispose();
      }
      body0.dispose(); stamp.dispose(); shot.dispose(); shot.forceContextLoss();
      return out;
    },
    dispose: () => {
      gone = true; cancelAnimationFrame(queued);
      for (const s of sheets) { s.texture.dispose(); (s.mesh.material as Material).dispose(); s.mesh.geometry.dispose(); }
      for (const p of pools.values()) p.body.dispose();
      for (const g of geometries.values()) g.dispose(); geometries.clear();
      paint.dispose(); shade.dispose(); ghostMaterial.dispose(); surface.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
