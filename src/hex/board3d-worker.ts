/** Builds the 3D board's blocks off the main thread (board3d-build.ts). Keeps recent heights, so a new year only redresses. */
import { dress, ground, heights, type Dress, type Heights, type World } from './board3d-build.ts';

export type Ask = { world: World } | { base: Uint8Array } | { id: number; bx: number; bz: number; detail: number; ground: boolean; dress: Dress };
let world: World | null = null;
const kept = new Map<string, Heights>();
const post = postMessage as (message: unknown, transfer: Transferable[]) => void;

onmessage = (event: MessageEvent<Ask>) => {
  const m = event.data;
  if ('world' in m) { world = m.world; kept.clear(); return; }
  if ('base' in m) { if (world) world.base = m.base; return; }
  if (!world) return;
  const key = `${m.bx},${m.bz},${m.detail}`;
  let h = kept.get(key);
  if (h) kept.delete(key); else h = heights(world, m.bx, m.bz, m.detail);
  kept.set(key, h);
  if (kept.size > 160) kept.delete(kept.keys().next().value!);
  const g = m.ground ? ground(world, h) : null, t = dress(world, h, m.bx, m.bz, m.detail, m.dress);
  const move: ArrayBufferLike[] = [t.ribPos.buffer, t.ribCol.buffer, t.ribIdx.buffer, ...t.mats.map((a) => a.buffer), ...t.cols.map((a) => a.buffer)];
  if (g) move.push(...Object.values(g).map((a: ArrayBufferView) => a.buffer));
  post({ id: m.id, ground: g, things: t }, move as Transferable[]);
};
