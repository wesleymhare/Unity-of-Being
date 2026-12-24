/**
 * Peds: the townspeople, shared with Third Place. They are built in Blender on the 3D Vicki's recipe
 * (Third-Place/peds3d, where the cast, clothes and credits are) and packed into public/data/street/peds.*.
 * This file reads the pack and poses the figures. No three.js, so the offline picture can use it too.
 */
export interface PedMeta { names: string[]; pack: string | null; /** Another time's clothes; null is today. */ era: string | null; /** In a wheelchair, in every pose. */ rolls: boolean; old: boolean; corners: number; triangles: number; at: number; mats: number }
export interface PedPack { cell: number; poses: string[]; bones: number; peds: PedMeta[] }
/** One figure in one pose: feet on y = 0, facing +z, in tiles. */
export interface PedShape { position: Float32Array; normal: Float32Array; uv: Float32Array; index: Uint16Array; /** 0 to 1 per corner: how loosely it follows the body (hair, hems, cloaks, bags). */ loose: Float32Array }
/** Metres to tiles: a grown ped is a little shorter than a door. */
const SCALE = 0.088;
/** How many of the poses are the walk, and how far one round of it goes, in tiles. */
export const WALK = 8, STRIDE = 0.125;

export class Peds {
  readonly pack: PedPack; private readonly data: ArrayBuffer; private readonly made = new Map<string, PedShape>();
  constructor(pack: PedPack, data: ArrayBuffer) { this.pack = pack; this.data = data; }
  shape(look: number, pose: string): PedShape {
    const key = `${look}-${pose}`, old = this.made.get(key);
    if (old) return old;
    const p = this.pack.peds[look], n = p.corners, bones = this.pack.bones, turn = Math.max(0, this.pack.poses.indexOf(pose));
    const rest = new Int16Array(this.data, p.at, n * 3), uvs = new Uint16Array(this.data, p.at + n * 6, n * 2), index = new Uint16Array(this.data, p.at + n * 10, p.triangles * 3);
    const mats = new Float32Array(this.data, p.mats + turn * bones * 48, bones * 12), after = p.mats + this.pack.poses.length * bones * 48;
    const normals = new Int8Array(this.data, after, n * 3), which = new Uint8Array(this.data, after + n * 3, n * 4), weight = new Uint8Array(this.data, after + n * 7, n * 4);
    const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = Float32Array.from(uvs, (v) => v / 65535), k = SCALE;
    for (let i = 0; i < n; i++) {
      const x = rest[i * 3] / 10000, y = rest[i * 3 + 1] / 10000, z = rest[i * 3 + 2] / 10000, a = normals[i * 3] / 127, b = normals[i * 3 + 1] / 127, c = normals[i * 3 + 2] / 127, o = [0, 0, 0, 0, 0, 0];
      for (let j = 0; j < 4; j++) {
        const w = weight[i * 4 + j] / 255, m = which[i * 4 + j] * 12;
        if (w) for (let r = 0; r < 3; r++) { o[r] += w * (mats[m + r * 4] * x + mats[m + r * 4 + 1] * y + mats[m + r * 4 + 2] * z + mats[m + r * 4 + 3]); o[r + 3] += w * (mats[m + r * 4] * a + mats[m + r * 4 + 1] * b + mats[m + r * 4 + 2] * c); }
      }
      const l = Math.hypot(o[3], o[4], o[5]) || 1;
      for (let r = 0; r < 3; r++) { position[i * 3 + r] = o[r] * k; normal[i * 3 + r] = o[r + 3] / l; }
    }
    const shape = { position, normal, uv, index, loose: Float32Array.from(new Uint8Array(this.data, after + n * 11, n), (v) => v / 255) };
    this.made.set(key, shape);
    return shape;
  }
}
