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
/** Where loose things (hair, hems, cloaks, bags) sit in one frame of the walk, in metres: a beat behind the step, trailing a little. */
export const bounce = (frame: number, rolls = false): [number, number, number] => {
  const step = (frame / WALK) * Math.PI * 2;
  return rolls ? [0, 0, -0.014] : [0.016 * Math.sin(step - 0.7), 0.015 * Math.sin(step * 2 - 0.9), -0.016 + 0.008 * Math.cos(step * 2 - 0.5)];
};
/** One figure's spring: how far its loose things lag behind it, in tiles across the ground. */
export interface Spring { x: number; z: number; turn: number; vx: number; vz: number; ox: number; oz: number; sx: number; sz: number }
const STIFF = 120, DAMP = 6.5, MOST = 0.014;
/** Moves a spring on by `time` seconds to a figure's new place. Setting off drags hair back, stopping throws it on, and both settle. */
export function swing(old: Spring | undefined, x: number, z: number, turn: number, time: number): Spring {
  if (!old || !(time > 0) || Math.hypot(x - old.x, z - old.z) > 0.12) return { x, z, turn, vx: 0, vz: 0, ox: 0, oz: 0, sx: 0, sz: 0 };
  const s = old, vx = (x - s.x) / time, vz = (z - s.z) / time, spin = Math.atan2(Math.sin(turn - s.turn), Math.cos(turn - s.turn));
  // Turning swings them out to the side that is left behind.
  s.sx -= vx - s.vx + Math.cos(turn) * spin * 0.05; s.sz -= vz - s.vz - Math.sin(turn) * spin * 0.05;
  for (let i = 0, h = Math.min(time, 0.1) / 6; i < 6; i++) { s.sx -= (STIFF * s.ox + DAMP * s.sx) * h; s.sz -= (STIFF * s.oz + DAMP * s.sz) * h; s.ox += s.sx * h; s.oz += s.sz * h; }
  const far = Math.hypot(s.ox, s.oz); if (far > MOST) { s.ox *= MOST / far; s.oz *= MOST / far; }
  s.x = x; s.z = z; s.turn = turn; s.vx = vx; s.vz = vz;
  return s;
}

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
    const loose = Float32Array.from(new Uint8Array(this.data, after + n * 11, n), (v) => v / 255), sway = /^\d$/.test(pose) ? bounce(Number(pose), p.rolls) : [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const x = rest[i * 3] / 10000, y = rest[i * 3 + 1] / 10000, z = rest[i * 3 + 2] / 10000, a = normals[i * 3] / 127, b = normals[i * 3 + 1] / 127, c = normals[i * 3 + 2] / 127, o = [0, 0, 0, 0, 0, 0];
      for (let j = 0; j < 4; j++) {
        const w = weight[i * 4 + j] / 255, m = which[i * 4 + j] * 12;
        if (w) for (let r = 0; r < 3; r++) { o[r] += w * (mats[m + r * 4] * x + mats[m + r * 4 + 1] * y + mats[m + r * 4 + 2] * z + mats[m + r * 4 + 3]); o[r + 3] += w * (mats[m + r * 4] * a + mats[m + r * 4 + 1] * b + mats[m + r * 4 + 2] * c); }
      }
      const l = Math.hypot(o[3], o[4], o[5]) || 1;
      for (let r = 0; r < 3; r++) { position[i * 3 + r] = (o[r] + sway[r] * loose[i]) * k; normal[i * 3 + r] = o[r + 3] / l; }
    }
    const shape = { position, normal, uv, index, loose };
    this.made.set(key, shape);
    return shape;
  }
}
