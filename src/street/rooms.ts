/**
 * Ready-made rooms, houses and gardens for building by hand, and copies of the player's own. A plan is a box of
 * edits (made.ts) from its north-west corner, which turns by quarters. No drawing.
 */
import { GRID, SPAN, parse, type Edit } from './made.ts';
import { handItem, known } from './pieces.ts';

export interface Plan { id: string; name: string; note: string; w: number; d: number; edits: [string, string][]; /** The age it suits, and the pack it needs. */ age?: string; pack?: string; own?: boolean }
type Side = 'n' | 'w' | 's' | 'e';
const SIDE = { n: 0, w: 1, s: 2, e: 3 };
/** Draws up a plan: rooms first, then doors in their walls, then what stands inside. */
class Draft {
  readonly at = new Map<string, string>(); storey = 0;
  room(x: number, y: number, w: number, d: number, skin: string, floor = '', kind = 'wall'): this {
    for (let i = 0; i < w; i++) { this.at.set(`w:${this.storey}:${x + i}:${y}:0`, `${skin}|${kind}`); this.at.set(`w:${this.storey}:${x + i}:${y + d - 1}:2`, `${skin}|${kind}`); }
    for (let i = 0; i < d; i++) { this.at.set(`w:${this.storey}:${x}:${y + i}:1`, `${skin}|${kind}`); this.at.set(`w:${this.storey}:${x + w - 1}:${y + i}:3`, `${skin}|${kind}`); }
    return floor ? this.floor(floor, x, y, w, d) : this;
  }
  /** One wall across a room: north of a row, or west of a column. */
  wall(skin: string, side: 'n' | 'w', x: number, y: number, n: number): this { for (let i = 0; i < n; i++) this.at.set(`w:${this.storey}:${x + (side === 'n' ? i : 0)}:${y + (side === 'w' ? i : 0)}:${SIDE[side]}`, `${skin}|wall`); return this; }
  open(kind: string, side: Side, ...at: [number, number][]): this { for (const [x, y] of at) { const k = `w:${this.storey}:${x}:${y}:${SIDE[side]}`, was = this.at.get(k); if (!was) throw new Error(`No wall at ${k}`); this.at.set(k, kind ? `${was.split('|')[0]}|${kind}` : was); if (!kind) this.at.delete(k); } return this; }
  floor(id: string, x: number, y: number, w: number, d: number): this { for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) this.at.set(`f:${this.storey}:${x + i}:${y + j}`, id); return this; }
  put(id: string, x: number, y: number, turn = 0): this { this.at.set(`i:${this.storey}:${x}:${y}`, `${id}|${turn}`); return this; }
  roof(id: string, x: number, y: number, w: number, d: number): this { this.at.set(`r:${this.storey + 1}:${x}:${y}`, `${id}|${w}|${d}`); return this; }
  up(): this { this.storey++; return this; }
}
const plan = (id: string, name: string, note: string, w: number, d: number, draw: (p: Draft) => void, more: Partial<Plan> = {}): Plan => { const p = new Draft(); draw(p); return { id, name, note, w, d, edits: [...p.at], ...more }; };
export const PLANS: Plan[] = [
  plan('living', 'Living room', 'A sofa, a rug and something on the television.', 7, 6, (p) => p.room(0, 0, 7, 6, 'cream', 'oak').open('wide', 'n', [1, 0], [5, 0]).open('window', 'w', [0, 2]).open('door', 'e', [6, 4]).put('tv', 3, 0).put('rug', 3, 2).put('sofa', 3, 4, 2).put('armchair', 1, 3, 1).put('shelf', 0, 0).put('standlamp', 6, 0).put('pot', 0, 5)),
  plan('kitchen', 'Kitchen', 'Everything within reach, and a table for four.', 6, 6, (p) => p.room(0, 0, 6, 6, 'sage', 'check').open('window', 'n', [2, 0], [3, 0]).open('glassdoor', 's', [4, 5]).open('door', 'w', [0, 4]).put('fridge', 0, 0).put('counter', 1, 0).put('sink', 2, 0).put('counter', 3, 0).put('stove', 4, 0).put('shelf', 5, 0).put('table', 2, 3).put('chair', 2, 2).put('chair', 3, 2).put('chair', 2, 4, 2).put('chair', 3, 4, 2)),
  plan('bedroom', 'Bedroom', 'A bed by the window and a desk to avoid.', 6, 5, (p) => p.room(0, 0, 6, 5, 'blue', 'carpet').open('window', 'n', [0, 0], [3, 0]).open('door', 's', [5, 4]).put('bed', 1, 0).put('standlamp', 0, 0).put('desk', 5, 1, 3).put('chair', 4, 1, 1).put('shelf', 0, 3, 1).put('pot', 0, 4).put('rug', 2, 3)),
  plan('bathroom', 'Bathroom', 'White tiles and a long bath.', 4, 4, (p) => p.room(0, 0, 4, 4, 'cream', 'tiles').open('window', 'n', [1, 0]).open('door', 's', [3, 3]).put('bath', 0, 0).put('toilet', 3, 0).put('sink', 0, 2, 1).put('pot', 0, 3)),
  plan('cottage', 'Small house', 'One big room, a bedroom, a bathroom and a red roof.', 11, 8, (p) => p.room(0, 0, 11, 8, 'cream', 'oak').wall('cream', 'w', 7, 0, 8).wall('cream', 'n', 7, 5, 4).floor('carpet', 7, 0, 4, 5).floor('tiles', 7, 5, 4, 3)
    .open('door', 's', [3, 7]).open('wide', 's', [1, 7], [5, 7]).open('window', 'n', [1, 0], [3, 0], [8, 0]).open('window', 'w', [0, 3], [0, 5]).open('window', 'e', [10, 2], [10, 6]).open('gap', 'w', [7, 3]).open('door', 'n', [8, 5])
    .put('fridge', 0, 0).put('counter', 1, 0).put('sink', 2, 0).put('stove', 3, 0).put('table', 2, 2).put('chair', 2, 3, 2).put('chair', 3, 3, 2).put('sofa', 4, 6, 2).put('tv', 5, 4).put('shelf', 6, 0).put('standlamp', 6, 7).put('pot', 0, 7).put('bed', 8, 0).put('desk', 10, 3, 3).put('bath', 9, 7).put('toilet', 7, 7, 1).put('sink', 10, 5, 3).roof('red', 0, 0, 11, 8)),
  plan('townhouse', 'Two-storey house', 'Living downstairs, sleeping upstairs, brick all round.', 8, 9, (p) => { p.room(0, 0, 8, 9, 'brick', 'oak').wall('cream', 'n', 0, 4, 8).open('gap', 'n', [2, 4]).open('door', 's', [6, 8]).open('wide', 's', [1, 8], [3, 8]).open('glassdoor', 'n', [6, 0]).open('window', 'n', [1, 0], [3, 0]).open('window', 'w', [0, 6]).open('window', 'e', [7, 2])
      .put('fridge', 0, 0).put('stove', 1, 0).put('sink', 2, 0).put('counter', 3, 0).put('table', 4, 2).put('chair', 4, 1).put('chair', 5, 3, 2).put('stairs', 7, 5).put('sofa', 1, 7, 2).put('tv', 1, 4).put('rug', 1, 5).put('pot', 0, 8).put('standlamp', 4, 8);
    p.up().room(0, 0, 8, 9, 'brick', 'dark').wall('cream', 'n', 0, 4, 8).wall('cream', 'w', 5, 0, 4).open('door', 'n', [2, 4], [6, 4]).open('window', 's', [1, 8], [3, 8], [6, 8]).open('window', 'n', [1, 0], [3, 0], [6, 0]).floor('tiles', 5, 0, 3, 4).put('bed', 1, 0).put('shelf', 4, 0).put('bath', 6, 0).put('toilet', 7, 2, 3).put('sink', 5, 2, 1).put('desk', 1, 8, 2).put('chair', 1, 7).put('armchair', 4, 6, 3).put('pot', 7, 8); p.roof('slate', 0, 0, 8, 9); }),
  plan('garden', 'Back garden', 'A hedge, a pool and somewhere to sit.', 10, 8, (p) => p.room(0, 0, 10, 8, 'cream', 'lawn', 'hedge').open('', 's', [4, 7], [5, 7]).floor('pool', 1, 1, 4, 3).floor('deck', 1, 4, 4, 1).put('parasol', 6, 1).put('seat', 6, 3, 2).put('grill', 9, 0).put('tree', 8, 5).put('blooms', 0, 6).put('blooms', 1, 6).put('blooms', 2, 6).put('seat', 6, 6).put('lantern', 3, 7).put('shrub', 9, 2).put('tub', 7, 3)),
  plan('terrace', 'Café terrace', 'Parasols, small tables and a counter.', 9, 6, (p) => p.floor('paving', 0, 0, 9, 6).put('counter', 0, 0).put('sink', 1, 0).put('stove', 2, 0).put('parasol', 4, 0).put('parasol', 1, 3).put('parasol', 7, 2).put('table', 4, 3).put('chair', 4, 2).put('chair', 5, 4, 2).put('chair', 0, 3, 1).put('chair', 3, 5, 2).put('chair', 6, 2, 1).put('chair', 8, 4, 2).put('pot', 8, 0).put('pot', 0, 5).put('lantern', 8, 5)),
  plan('domus', 'Courtyard house', 'Rooms round a pool open to the sky.', 11, 11, (p) => p.room(0, 0, 11, 11, 'limewash', 'mosaicstone').wall('limewash', 'n', 0, 4, 11).wall('limewash', 'n', 0, 8, 11).wall('limewash', 'w', 4, 0, 4).wall('limewash', 'w', 8, 0, 4).floor('pool', 4, 5, 3, 2)
    .open('gap', 'n', [1, 4], [6, 4], [9, 4], [5, 8]).open('door', 's', [5, 10]).open('window', 'w', [0, 2]).open('window', 'e', [10, 2]).put('couch', 0, 0).put('oillamp', 3, 0).put('couch', 5, 0).put('couch', 4, 2, 1).put('table', 5, 2).put('amphora', 7, 0).put('hearth', 9, 0).put('amphora', 10, 0).put('amphora', 8, 0).put('blooms', 1, 5).put('shrub', 9, 6).put('chest', 1, 10, 2).put('oillamp', 7, 9).roof('red', 0, 0, 11, 4).roof('red', 0, 8, 11, 3), { age: 'ancient' }),
  plan('hall', 'Timber hall', 'A hearth, long benches and a loft of thatch.', 10, 7, (p) => p.room(0, 0, 10, 7, 'frame', 'flagstone').wall('frame', 'w', 7, 0, 7).open('gap', 'w', [7, 3]).open('door', 's', [3, 6]).open('window', 's', [1, 6], [5, 6]).open('window', 'n', [1, 0], [5, 0], [8, 0]).put('hearth', 3, 0).put('table', 2, 3).put('table', 4, 3).put('bench', 2, 2).put('bench', 4, 2).put('bench', 2, 4, 2).put('bench', 4, 4, 2).put('barrel', 0, 0).put('barrel', 0, 1).put('candles', 6, 6).put('strawbed', 8, 0).put('chest', 9, 3, 3).put('loom', 8, 6, 2).roof('thatch', 0, 0, 10, 7), { age: 'medieval' }),
  plan('salon', 'Panelled salon', 'A stove, a harpsichord and good light.', 8, 7, (p) => p.room(0, 0, 8, 7, 'panel', 'check').open('wide', 'n', [1, 0], [3, 0], [6, 0]).open('door', 's', [6, 6]).open('window', 'w', [0, 2], [0, 4]).put('harpsichord', 1, 1).put('candles', 0, 0).put('bureau', 4, 0).put('chair', 4, 1, 2).put('fourposter', 6, 1).put('hearth', 7, 5, 3).put('table', 2, 4).put('chair', 2, 3).put('chair', 3, 5, 2).put('chest', 0, 6, 2).put('candles', 4, 6), { age: 'early' }),
  plan('parlour', 'Terrace parlour', 'A range, a gramophone and patterned walls.', 7, 7, (p) => p.room(0, 0, 7, 7, 'redbrick', 'dark').open('wide', 's', [1, 6]).open('door', 's', [5, 6]).open('window', 'n', [1, 0], [5, 0]).put('range', 3, 0).put('sink', 0, 0).put('barrel', 6, 0).put('table', 2, 2).put('chair', 2, 1).put('chair', 3, 3, 2).put('rug', 2, 4).put('armchair', 1, 4, 1).put('gramophone', 5, 3, 3).put('oillamp', 0, 6).put('shelf', 6, 4, 3).roof('slate', 0, 0, 7, 7), { age: 'industrial' }),
  plan('court', 'Island courtyard', 'Whitewash, a pergola and a fountain.', 10, 9, (p) => p.room(0, 0, 10, 9, 'white', 'cotto').wall('white', 'n', 0, 4, 10).open('arch', 'n', [2, 4], [7, 4]).open('door', 's', [5, 8]).open('blueshut', 'n', [1, 0], [4, 0], [8, 0]).open('blueshut', 'w', [0, 2]).put('bed', 0, 0).put('stove', 9, 0).put('counter', 7, 0).put('cushions', 4, 2, 2).put('basin', 4, 5).put('pergola', 6, 5).put('table', 7, 6).put('chair', 6, 6, 1).put('olive', 0, 6).put('jar', 3, 8).roof('vault', 0, 0, 5, 4).roof('flat', 5, 0, 5, 4), { pack: 'east' }),
];

/** A plan turned by quarters, the way furniture turns. */
export function turned(p: Plan, quarters: number): Plan {
  let { w, d, edits } = p;
  for (let q = 0; q < ((quarters % 4) + 4) % 4; q++) {
    edits = edits.map(([key, value]): [string, string] => {
      const k = parse(key), v = value.split('|'), [sw, sd] = k.kind === 'r' ? [Number(v[1]), Number(v[2])] : k.kind === 'i' ? (([a, b]) => (Number(v[1]) % 2 ? [b, a] : [a, b]))(SPAN[v[0]] ?? [1, 1]) : [1, 1], x = k.y, y = w - k.x - sw;
      return [`${k.kind}:${k.storey}:${x}:${y}${k.kind === 'w' ? `:${(k.side + 1) % 4}` : ''}`, k.kind === 'r' ? `${v[0]}|${sd}|${sw}` : k.kind === 'i' ? [v[0], (Number(v[1]) + 1) % 4, ...v.slice(2)].join('|') : value];
    });
    [w, d] = [d, w];
  }
  return { ...p, w, d, edits };
}
/** The edits that put a plan with its corner on a square; `wall` finds the key a wall already has. */
export const laid = (p: Plan, x: number, y: number, storey: number, wall: (storey: number, x: number, y: number, side: number) => string): Edit[] => p.edits.map(([key, value]): Edit => { const k = parse(key), s = k.storey + storey; return [k.kind === 'w' ? wall(s, k.x + x, k.y + y, k.side) : `${k.kind}:${s}:${k.x + x}:${k.y + y}`, value]; }).filter(([key]) => { const k = parse(key); return k.storey < 3 || (k.kind === 'r' && k.storey === 3); });

/** Makes a plan of what stands in a box of squares, from one storey up; null when it is empty. */
export function copied(all: Map<string, string>, x: number, y: number, w: number, d: number, storey: number, name: string): Plan | null {
  const edits: [string, string][] = [];
  for (const [key, value] of all) { const k = parse(key), up = k.storey - storey; if (up < 0) continue; const v = value.split('|'), wide = k.kind === 'r' ? Number(v[1]) : 1, deep = k.kind === 'r' ? Number(v[2]) : 1; if (k.x >= x && k.y >= y && k.x + wide <= x + w && k.y + deep <= y + d) edits.push([`${k.kind}:${up}:${k.x - x}:${k.y - y}${k.kind === 'w' ? `:${k.side}` : ''}`, value]); }
  return edits.length ? { id: `own-${Date.now().toString(36)}`, name, note: 'Copied from your town.', w, d, edits, own: true } : null;
}
const KEY = 'uob-street-rooms';
export function ownPlans(): Plan[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? (v as Plan[]).filter((p) => p && typeof p.id === 'string' && /^own-\w+$/.test(p.id) && p.w > 0 && p.d > 0 && p.w <= 8 * GRID && p.d <= 8 * GRID && Array.isArray(p.edits) && p.edits.every(([k, w]) => /^[wfir]:[0-3]:\d+:\d+(:[0-3])?$/.test(k) && known(k[0], w))).map((p) => ({ ...p, name: String(p.name).slice(0, 30), note: 'Copied from your town.', own: true })) : []; } catch { return []; }
}
export const keepPlans = (plans: Plan[]): boolean => { try { localStorage.setItem(KEY, JSON.stringify(plans.slice(-16))); return true; } catch { return false; } };
/** The packs a plan's pieces come from. */
export const packsIn = (p: Plan): string[] => [...new Set(p.edits.flatMap(([k, v]) => { const [a, b] = v.split('|'), ids = k[0] === 'w' ? [`w-${a}`, `o-${b}`] : [`${k[0]}-${a}`]; return ids.map((id) => handItem(id)?.pack).filter((q): q is string => !!q); }))];
