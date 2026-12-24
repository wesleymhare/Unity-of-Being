// A small house built piece by piece, for data/street-picture.mjs and data/test-street.mjs.
import { Town } from '../src/street/town.ts';
export function demo(style = '') {
  const t = new Town('temperate', 7), east = style === 'east', skin = east ? 'white' : 'sage', edits = []; t.free = true;
  const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  t.use('road', row(20, (i) => ({ x: 16 + i, y: 35 }))); t.use('road', row(9, (i) => ({ x: 22, y: 27 + i })));
  // The lot runs over tiles 24 to 27 by 32 to 34: squares 192 to 223 by 256 to 279.
  const X = 200, Y = 257, W = 15, D = 11, w = (s, x, y, side, v) => { const k = t.wallKey(s, x, y, side); if (k) edits.push([k, v]); };
  const box = (s, x, y, a, b, fill = 'wall') => { for (let i = 0; i < a; i++) { w(s, x + i, y, 0, `${skin}|${fill}`); w(s, x + i, y + b, 0, `${skin}|${fill}`); } for (let j = 0; j < b; j++) { w(s, x, y + j, 1, `${skin}|${fill}`); w(s, x + a, y + j, 1, `${skin}|${fill}`); } };
  const floor = (s, x, y, a, b, id) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) edits.push([`f:${s}:${x + i}:${y + j}`, id]); }, put = (s, x, y, id, turn = 0) => edits.push([`i:${s}:${x}:${y}`, `${id}|${turn}`]);
  box(0, X, Y, W, D); floor(0, X, Y, 9, D, east ? 'mosaic' : 'oak'); floor(0, X + 9, Y, 6, 5, 'check'); floor(0, X + 9, Y + 5, 6, 6, east ? 'cotto' : 'carpet');
  for (let j = 0; j < D; j++) w(0, X + 9, Y + j, 1, `${skin}|${j === 7 || j === 2 ? 'gap' : 'wall'}`); for (let i = 9; i < W; i++) w(0, X + i, Y + 5, 0, `${skin}|wall`);
  const open = east ? 'blueshut' : 'window'; w(0, X + 4, Y + D, 0, `${skin}|${east ? 'arch' : 'door'}`); for (const i of [1, 7, 11, 13]) w(0, X + i, Y + D, 0, `${skin}|${i === 1 && !east ? 'wide' : open}`); for (const i of [2, 5, 8]) { w(0, X, Y + i, 1, `${skin}|${open}`); w(0, X + W, Y + i, 1, `${skin}|${open}`); }
  put(0, X + 1, Y + 1, 'sofa'); put(0, X + 1, Y + 5, 'rug'); put(0, X + 5, Y + 1, 'tv'); put(0, X + 5, Y + 6, 'table'); put(0, X + 5, Y + 5, 'chair'); put(0, X + 6, Y + 7, 'chair', 2); put(0, X + 7, Y + 1, 'shelf'); put(0, X + 1, Y + 8, 'pot');
  ['fridge', 'counter', 'sink', 'stove'].forEach((id, i) => put(0, X + 10 + i, Y, id)); put(0, X + 11, Y + 6, 'bed'); put(0, X + 10, Y + 6, 'standlamp');
  // Upstairs, a smaller room and a terrace.
  floor(1, X, Y, W, D, east ? 'cotto' : 'deck'); box(1, X, Y, 9, D); for (const i of [2, 6]) w(1, X + i, Y + D, 0, `${skin}|${open}`); w(1, X + 9, Y + 5, 1, `${skin}|glassdoor`); for (const i of [3, 7]) w(1, X, Y + i, 1, `${skin}|${open}`);
  for (let i = 9; i < W; i++) { w(1, X + i, Y, 0, 'cream|fence'); w(1, X + i, Y + D, 0, 'cream|fence'); } for (let j = 0; j < D; j++) w(1, X + W, Y + j, 1, 'cream|fence');
  edits.push([`r:2:${X}:${Y}`, `${east ? 'dome' : 'red'}|9|${D}`]); put(1, X + 11, Y + 3, east ? 'pergola' : 'parasol'); put(1, X + 12, Y + 8, 'shrub');
  // The garden.
  floor(0, X + 4, Y + D, 1, 12, east ? 'paving' : 'paving'); floor(0, X - 7, Y + 2, 5, 7, 'pool'); put(0, X - 6, Y + 11, 'parasol'); put(0, X - 3, Y + 11, 'seat'); put(0, X + 8, Y + 14, east ? 'olive' : 'tree'); put(0, X + 12, Y + 13, east ? 'basin' : 'blooms'); put(0, X + 1, Y + 13, 'blooms'); put(0, X + 6, Y + 17, 'lantern'); put(0, X + 17, Y + 12, 'car', 0); put(0, X + 3, Y + 21, 'post'); put(0, X - 5, Y + 16, east ? 'olive' : 'tree');
  for (let i = -8; i < 23; i++) if (i !== 4 && (i < 16 || i > 19)) w(0, X + i, Y + 23, 0, `cream|${east ? 'wall' : 'hedge'}`.replace('cream|wall', 'cream|fence'));
  t.build(edits);
  const lot = (id, model, x, y) => { t.use(id, [{ x, y }]); const n = t.buildings.size + 9000; t.buildings.set(n, { id: n, item: id, model, x, y, size: 1, turn: t.facing(x, y, 1), left: 0 }); t.cover[y * 64 + x] = n; };
  const k = east ? 'eastHouse' : 'house', s = east ? 'eastShop' : 'shop'; for (const [i, x] of [29, 30, 31, 32].entries()) lot('houses', `${k}${i}`, x, 34); for (const [i, x] of [24, 25, 26, 27, 28].entries()) lot('shops', `${s}${i}`, x, 36);
  for (const [x, y] of [[29, 32], [30, 31], [31, 33], [23, 31], [25, 30], [27, 30], [21, 33]]) t.use(east ? 'olive' : 'leaf', [{ x, y }]);
  return t;
}
