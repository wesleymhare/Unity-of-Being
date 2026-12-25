/**
 * Things built by hand, piece by piece, like the build mode of The Sims: walls on the lines between small squares,
 * floors, roofs, furniture and garden things, on three storeys. Eight squares to a tile. No drawing.
 *
 * Every piece has a key and a value, both text, so that saving and undo are simple:
 *   w:storey:x:y:side = skin|kind     side 0 north, 1 west, 2 south, 3 east of the square
 *   f:storey:x:y = floor    i:storey:x:y = thing|quarter turns(|colour)    r:storey above the walls:x:y = roof|width|depth
 */
export const GRID = 8, CELL = 1 / GRID, STOREY = 0.21, STOREYS = 3;
export type Edit = [key: string, value: string | null];
export interface Show { /** Highest storey shown. */ storey: number; /** Walls cut down so that rooms can be seen into. */ low: boolean; roofs: boolean }
export const ALL: Show = { storey: STOREYS, low: false, roofs: true };
export interface Piece { kind: string; storey: number; x: number; y: number; side: number }
export const parse = (key: string): Piece => { const [kind, s, x, y, side] = key.split(':'); return { kind, storey: Number(s), x: Number(x), y: Number(y), side: Number(side ?? 0) }; };
export const tileOf = (key: string): [number, number] => { const p = parse(key); return [Math.floor(p.x / GRID), Math.floor(p.y / GRID)]; };
/** The same line seen from the square on its other side. */
export const otherSide = (p: Piece): string => { const [dx, dy, side] = [[0, -1, 2], [-1, 0, 3], [0, 1, 0], [1, 0, 1]][p.side]; return `w:${p.storey}:${p.x + dx}:${p.y + dy}:${side}`; };

export class Made {
  readonly all = new Map<string, string>(); private readonly by = new Map<string, Set<string>>();
  set(key: string, value: string | null): void {
    const tile = tileOf(key).join(), list = this.by.get(tile);
    if (value === null) { this.all.delete(key); list?.delete(key); if (list && !list.size) this.by.delete(tile); return; }
    this.all.set(key, value); if (list) list.add(key); else this.by.set(tile, new Set([key]));
  }
  on(x: number, y: number): [string, string][] { return [...(this.by.get(`${x},${y}`) ?? [])].map((k) => [k, this.all.get(k)!]); }
  has(x: number, y: number): boolean { return this.by.has(`${x},${y}`); }
  /** The key a wall already has there, whichever side it was put from. */
  wall(key: string): string | null { if (this.all.has(key)) return key; const other = otherSide(parse(key)); return this.all.has(other) ? other : null; }

  /** What to draw: a model, its place and turn. Straight walls join into runs so that their surface is not cut up. */
  standing(show: Show = ALL): { model: string; x: number; y: number; z: number; turn: number; scale: number }[] {
    const out: { model: string; x: number; y: number; z: number; turn: number; scale: number }[] = [], lines = new Map<string, Map<number, string>>(), floors = new Map<string, Map<number, string>>(), ends = new Map<string, [number, number, number, string]>();
    const put = (model: string, x: number, storey: number, z: number, turn = 0): void => { out.push({ model, x: x * CELL, y: storey * STOREY, z: z * CELL, turn: (turn * Math.PI) / 2, scale: 1 }); };
    const into = (m: Map<string, Map<number, string>>, line: string, at: number, v: string): void => { const l = m.get(line); if (l) l.set(at, v); else m.set(line, new Map([[at, v]])); };
    for (const [key, value] of this.all) {
      const p = parse(key); if (p.storey - (p.kind === 'r' ? 1 : 0) > show.storey) continue;
      if (p.kind === 'w') { const x = p.x + (p.side === 3 ? 1 : 0), y = p.y + (p.side === 2 ? 1 : 0); if (p.side % 2) into(lines, `${p.storey}:1:${x}`, y, value); else into(lines, `${p.storey}:0:${y}`, x, value); }
      else if (p.kind === 'f') into(floors, `${p.storey}:${p.y}`, p.x, value);
      else if (p.kind === 'i') { const [id, turn, dye] = value.split('|'), [w, d] = SPAN[id] ?? [1, 1], q = Number(turn) % 2; put(`thing:${id}${dye ? `:${dye}` : ''}`, p.x + (q ? d : w) / 2, p.storey, p.y + (q ? w : d) / 2, Number(turn)); }
      else if (show.roofs) { const [id, w, d] = value.split('|'); put(`roof:${id}:${w}:${d}`, p.x + Number(w) / 2, p.storey, p.y + Number(d) / 2); }
    }
    const runs = (cells: Map<number, string>, joins: (v: string) => boolean, each: (from: number, n: number, v: string) => void): void => {
      const at = [...cells.keys()].sort((a, b) => a - b);
      for (let i = 0; i < at.length;) { const v = cells.get(at[i])!; let n = 1; while (joins(v) && n < 32 && cells.get(at[i] + n) === v) n++; each(at[i], n, v); i += n; }
    };
    for (const [line, cells] of floors) { const [s, y] = line.split(':').map(Number); runs(cells, () => true, (from, n, v) => put(`floor:${v}:${n}`, from + n / 2, s, y + 0.5)); }
    for (const [line, cells] of lines) {
      const [s, way, at] = line.split(':').map(Number);
      runs(cells, (v) => /\|(wall|hedge)$/.test(v), (from, n, v) => {
        const [skin, kind] = v.split('|'), low = show.low && kind !== 'hedge' && kind !== 'fence';
        const mid = from + n / 2; put(`wall:${skin}:${low ? 'low' : kind}:${n}`, way ? at : mid, s, way ? mid : at, way);
        if (kind !== 'hedge' && kind !== 'fence') for (const e of [from, from + n]) { const c = way ? [at, e] : [e, at]; ends.set(`${s}:${c}`, [c[0], s, c[1], `post:${skin}:${low ? 'low' : 'full'}`]); }
      });
    }
    for (const [x, s, y, model] of ends.values()) put(model, x, s, y);
    return out;
  }
  save(): [string, string][] { return [...this.all]; }
}
/** Things wider than one square, across and deep. pieces.ts draws them to fit. */
export const SPAN: Record<string, [number, number]> = { corner: [2, 2], dining: [3, 2], island: [2, 1], aquarium: [2, 1], piano: [2, 1], pooltable: [3, 2], treadmill: [1, 2], bed: [2, 2], sofa: [2, 1], table: [2, 1], bath: [2, 1], rug: [2, 2], car: [2, 3], tub: [2, 2], parasol: [2, 2], tree: [2, 2], olive: [2, 2], pergola: [3, 2], basin: [2, 2], grill: [1, 1], couch: [2, 1], bench: [2, 1], strawbed: [2, 2], loom: [2, 1], fourposter: [2, 2], harpsichord: [2, 1], draw: [2, 2], barrow: [1, 2] };
