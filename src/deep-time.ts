/**
 * Deep time (docs/BIOMES.md, "Deep time"): the earth from its forming to 3400 BCE, where the year slider begins.
 *
 * A SKETCH, NOT A RECONSTRUCTION. Continents are today's outlines moved as stiff pieces: the last 200 million years by a few
 * published opening rotations (Bullard, Everett and Smith 1965 for the Atlantic; Smith and Hallam 1970 for Gondwana, rounded) and
 * rounded ages of opening; earlier than that by places set by hand from general geology. Before about 635 million years ago the land is
 * invented altogether. No plate model, old coastline or sea level is behind it. When a plate model is loaded, it replaces
 * `turnsAt` and nothing else. No DOM here.
 */
import { climateOf, ICE, landColour, pairOf } from './deep-lands.ts';
import { fbm, noise } from './painted/noise.ts';

export interface Stage { id: string; name: string; /** Millions of years ago, older end first. */ from: number; to: number; text: string; life: string }
export const STAGES: Stage[] = [
  { id: 'forming', name: 'The earth forms', from: 4540, to: 4400, text: 'Dust, rock and small worlds fall together into a planet hot enough to melt. A body about the size of Mars probably struck it early on, and the Moon gathered from what was thrown out.', life: 'None' },
  { id: 'hadean', name: 'First crust and seas', from: 4400, to: 4000, text: 'The surface cools to a dark crust and steam falls as rain. Crystals of zircon from Australia, up to 4.4 billion years old, hint at solid rock and water this early.', life: 'No trace yet' },
  { id: 'archean', name: 'Small lands, green seas', from: 4000, to: 2500, text: 'The oldest rocks that survive. Small stable pieces of land rise from seas full of dissolved iron, under air with almost no oxygen.', life: 'Microbes; layered mats called stromatolites by about 3.5 billion years ago' },
  { id: 'oxygen', name: 'Oxygen', from: 2500, to: 1800, text: 'Microbes that live on sunlight fill the air with some oxygen from about 2.4 billion years ago. Iron rusts out of the sea, and rocks on land turn red. A long cold spell comes with it.', life: 'Microbes; perhaps the first cells with a nucleus' },
  { id: 'calm', name: 'The long calm', from: 1800, to: 720, text: 'Land gathers into one mass, breaks up, and gathers again as Rodinia about a billion years ago. Climate and life change slowly.', life: 'Cells with a nucleus; red algae by about one billion years ago' },
  { id: 'snowball', name: 'Snowball earth', from: 720, to: 635, text: 'Ice reaches the tropics at least twice. How much open water was left is still argued over.', life: 'Algae and microbes hold on' },
  { id: 'cambrian', name: 'Animals in the sea', from: 635, to: 485, text: 'The ice goes. Large soft creatures appear about 575 million years ago, and most main groups of animals within the Cambrian, from 539 million years ago. Most land lies in the south, and it is bare.', life: 'Animals with shells, legs and eyes; nothing much on land' },
  { id: 'greening', name: 'Plants come ashore', from: 485, to: 419, text: 'Small plants without roots creep over wet ground. A short ice age about 445 million years ago ends in one of the great extinctions.', life: 'Moss-like plants, reefs, jawed fish' },
  { id: 'forests', name: 'First forests', from: 419, to: 299, text: 'Trees by about 390 million years ago, then wide swamps near the equator that became coal. The southern lands freeze as the forests grow.', life: 'Forests, insects, four-limbed animals on land' },
  { id: 'pangaea', name: 'One land: Pangaea', from: 299, to: 201, text: 'The continents are one. Its middle is dry. The worst extinction known ends the Permian 252 million years ago.', life: 'Conifers and reptiles; the first dinosaurs and mammals' },
  { id: 'jurassic', name: 'The Atlantic opens', from: 201, to: 145, text: 'Pangaea splits, first between North America and Africa. A warm world with little or no ice at the poles.', life: 'Large dinosaurs, conifers, cycads; the first birds' },
  { id: 'cretaceous', name: 'High warm seas', from: 145, to: 66, text: 'The South Atlantic opens and India sets off north. Seas stand far higher than today (not drawn). An asteroid strikes Mexico 66 million years ago.', life: 'Flowering plants spread; dinosaurs to the end, all but the birds' },
  { id: 'mammals', name: 'Age of mammals', from: 66, to: 2.58, text: 'Very warm at first. India meets Asia about 50 million years ago, Antarctica freezes about 34 million years ago, and grassland spreads as the world dries and cools.', life: 'Mammals, grasses; in Africa, the first of our own line' },
  { id: 'ice', name: 'Ice ages', from: 2.58, to: 0.0117, text: 'Ice sheets come and go over the north some fifty times. At the last great cold, about 21,000 years ago, the sea stood some 120 metres lower (not drawn).', life: 'Mammoths; Homo sapiens from about 300,000 years ago, over most of the earth by the end' },
  { id: 'holocene', name: 'After the ice', from: 0.0117, to: 0.0054, text: 'Warm, steady climate. Grass and lakes cover much of the Sahara. Farming begins in several places on its own.', life: 'People farm, herd and settle' },
];
/**
 * How wide each stage is drawn: by how many times further back its start lies than its end, so the same step left always means
 * the same multiple of time, plus a little so that the shortest can still be read. In true proportion everything since 3400 BCE
 * would be a millionth of the bar.
 */
const SHARE = 0.22;
export const WIDTHS: number[] = STAGES.map((s) => Math.log10(s.from / s.to) + SHARE);
const TOTAL = WIDTHS.reduce((a, b) => a + b, 0), STARTS = WIDTHS.map((_, i) => WIDTHS.slice(0, i).reduce((a, b) => a + b, 0) / TOTAL);
/** The part of the Biomes bar that the years since 3400 BCE take, by the same rule (from 5,400 years ago to 10). */
export const HUMAN_SHARE = (Math.log10(5400 / 10) + SHARE) / (TOTAL + Math.log10(5400 / 10) + SHARE);
/** Position on the slider (0 to 1) and age in millions of years. */
export function ageAt(position: number): number {
  const x = Math.max(0, Math.min(1, position)), i = Math.max(0, STARTS.filter((v) => v <= x).length - 1), s = STAGES[i];
  return s.from * (s.to / s.from) ** Math.min(1, (x - STARTS[i]) / (WIDTHS[i] / TOTAL));
}
export function positionOf(age: number): number { const i = Math.max(0, STAGES.findIndex((s) => age >= s.to)), s = STAGES[i]; return STARTS[i] + (Math.log(s.from / Math.min(s.from, age)) / Math.log(s.from / s.to)) * (WIDTHS[i] / TOTAL); }
export const stageOf = (age: number): Stage => STAGES.find((s) => age > s.to) ?? STAGES[STAGES.length - 1];
export const ageText = (age: number): string => (age >= 1000 ? `${(age / 1000).toFixed(2)} billion years ago` : age >= 10 ? `${Math.round(age)} million years ago` : age >= 1 ? `${age.toFixed(1)} million years ago` : `${(Math.round((age * 1e6) / 100) * 100).toLocaleString('en-US')} years ago`);
/** From here the climate model draws the land where it lies today: warmth against the present in degrees of latitude, and whether the Sahara is wet. */
export const RECENT = 2.58;
export function recentClimate(age: number): { warm: number; humid: boolean } {
  if (age <= 0.0117) return { warm: 0.9, humid: true };
  // About a hundred thousand years from one great cold to the next, the last at 21,000 years ago (rounded; the real record is uneven).
  const phase = (((age - 0.021) / 0.1) % 1 + 1) % 1, cold = Math.max(0, 1 - Math.min(phase / 0.75, (1 - phase) / 0.12));
  return { warm: 0.5 - 7.5 * cold, humid: cold < 0.2 };
}

// ---- Turning on a sphere --------------------------------------------------------------------------------
type V = [number, number, number];
type Q = [number, number, number, number]; // w, x, y, z
const RAD = Math.PI / 180;
const vec = (lat: number, lon: number): V => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
const about = (axis: V, degrees: number): Q => { const s = Math.sin((degrees * RAD) / 2); return [Math.cos((degrees * RAD) / 2), axis[0] * s, axis[1] * s, axis[2] * s]; };
const times = (a: Q, b: Q): Q => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const back = (q: Q): Q => [q[0], -q[1], -q[2], -q[3]];
const turn = (q: Q, v: V): V => { const r = times(times(q, [0, ...v]), back(q)); return [r[1], r[2], r[3]]; };
const NONE: Q = [1, 0, 0, 0];
function between(a: Q, b: Q, t: number): Q {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d *= s;
  const w = Math.acos(Math.min(1, d)), k = Math.sin(w), p = k < 1e-6 ? 1 - t : Math.sin((1 - t) * w) / k, q = (k < 1e-6 ? t : Math.sin(t * w) / k) * s;
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q];
}
/** Carries a place to another and spins the piece about it, clockwise for a positive spin. */
function carry(home: [number, number], to: [number, number, number]): Q {
  const level = (lat: number, lon: number): Q => times(about([0, 0, 1], lon), about([0, 1, 0], -lat));
  return times(times(level(to[0], to[1]), about([1, 0, 0], -to[2])), back(level(...home)));
}

// ---- The pieces ---------------------------------------------------------------------------------------------
export const PIECES = ['africa', 'southAmerica', 'northAmerica', 'greenland', 'europe', 'siberia', 'china', 'india', 'madagascar', 'australia', 'antarctica'] as const;
export type Piece = typeof PIECES[number];
/** A place in the middle of each piece, and how far (degrees) the piece reaches from it. */
const HOME: Record<Piece, [lat: number, lon: number, reach: number]> = { africa: [6, 20, 47], southAmerica: [-18, -60, 42], northAmerica: [48, -100, 58], greenland: [72, -40, 20], europe: [50, 35, 48], siberia: [62, 105, 50], china: [28, 110, 45], india: [20, 78, 20], madagascar: [-19, 47, 10], australia: [-24, 136, 48], antarctica: [-88, 60, 32] };
/** Which piece a present-day place belongs to. Straight cuts, roughly along the old seams. */
export function pieceOf(lat: number, lon: number): Piece {
  if (lat < -60) return 'antarctica';
  if (lon > 42 && lon < 52 && lat < -11 && lat > -27) return 'madagascar';
  if (lon < -168) return lat > 0 ? 'siberia' : 'australia';
  if (lon < -10 && lat > 59 && (lon > -57 || (lon > -73 && lat > 75.5))) return lon > -26 && lat < 67 ? 'europe' : 'greenland';
  if (lon < -30) return lat < 13 && lon > -82 && !(lon < -77 && lat > 8) ? 'southAmerica' : 'northAmerica';
  if (lon > 110 && (lat < -9 || (lon > 129 && lat < 1))) return 'australia';
  if (lon < 60 && (lat < 30 || (lat < 33.5 && lon < 47) || (lat < 37.5 && lon < 11.5)) && !(lon > 49 && lat > 26.5)) return 'africa';
  if (lon > 66 && lon < 92.5 && lat < 34 - (lon - 74) * 0.42) return 'india';
  if (lon > 92 && lat < 42) return 'china';
  if (lon > 76 && lat < 36) return 'china';
  return lon > 60 && lat > 47 ? 'siberia' : lon > 100 ? 'siberia' : 'europe';
}

const clamp = (v: number): number => Math.max(0, Math.min(1, v));
/** How far an ocean has still to open: 1 before `starts`, 0 at `ends` (millions of years ago). */
const closed = (age: number, starts: number, ends = 0): number => clamp((age - ends) / (starts - ends));
type Key = [age: number, lat: number, lon: number, spin: number];
function path(home: [number, number], keys: Key[], age: number, first: Q = NONE): Q {
  const list: [number, Q][] = keys.map(([a, lat, lon, spin]) => [a, carry(home, [lat, lon, spin])]);
  if (!keys.length || keys[0][0] > 0) list.unshift([keys.length && first !== NONE ? 200 : 0, first]);
  for (let i = 1; i < list.length; i++) if (age <= list[i][0]) return between(list[i - 1][1], list[i][1], clamp((age - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
  return list[list.length - 1][1];
}
const at = (p: Piece): [number, number] => [HOME[p][0], HOME[p][1]];
/** Africa carries Gondwana; its own path from today back. */
const AFRICA: Key[] = [[50, -1, 17, 3], [100, -8, 8, 14], [150, -14, 5, 24], [200, -12, 2, 26], [250, -22, 0, 30], [300, -38, 4, 38], [400, -56, 14, 60], [450, -64, 34, 100], [500, -42, 52, 140], [640, -26, 66, 150]];
const OLD: Partial<Record<Piece, Key[]>> = {
  northAmerica: [[250, 14, -52, 32], [300, 4, -48, 34], [400, -12, -104, 40], [500, 0, -112, 78], [640, -34, -104, 100]],
  europe: [[250, 28, 6, 40], [300, 16, 2, 44], [400, -14, -52, 52], [500, -44, -62, 150], [640, -50, -48, 170]],
  siberia: [[400, 34, -10, 150], [500, 10, -34, 180], [640, 2, -30, 180]],
  china: [[250, 18, 112, -20], [300, 6, 118, -20], [400, 4, 130, 0], [500, 8, 138, 20], [640, 10, 140, 20]],
};
/** Where every piece has turned to at an age in millions of years. */
export function turnsAt(age: number): Record<Piece, Q> {
  const africa = path(at('africa'), AFRICA, age), from = (axis: [number, number], degrees: number): Q => about(vec(...axis), degrees);
  const drift = (a: number): Record<'northAmerica' | 'europe' | 'siberia' | 'china' | 'greenland', Q> => {
    const base = path(at('africa'), AFRICA, a), north = times(base, from([67.6, -14], 74.8 * closed(a, 180))), shut = from([88.5, 27.7], -38 * closed(a, 60));
    // Europe and Asia ride with North America while the Atlantic between them is shut, and settle to today's places as it opens.
    const asia = between(times(north, shut), path([50, 60], [[50, 46, 56, 4]], a), 1 - closed(a, 110, 20));
    return { northAmerica: north, europe: asia, siberia: asia, china: asia, greenland: times(north, from([68, -118], -13 * closed(a, 60))) };
  };
  const recent = drift(Math.min(age, 200)), old = (p: 'northAmerica' | 'europe' | 'siberia' | 'china'): Q => (age <= 200 ? recent[p] : path(at(p), OLD[p]!, age, recent[p]));
  // Siberia joined Europe along the Urals, and rides with it from then on.
  const joined = 280, europe = old('europe'), siberia = age <= joined ? europe : between(path(at('europe'), OLD.europe!, joined, recent.europe), path(at('siberia'), OLD.siberia!, Math.max(400, age)), clamp((age - joined) / (400 - joined)));
  const antarctica = times(africa, from([1.3, -36], 58.4 * closed(age, 160)));
  const northAmerica = old('northAmerica');
  return {
    africa, northAmerica, antarctica: age < 30 ? between(NONE, antarctica, age / 30) : antarctica,
    southAmerica: times(africa, from([44, -30.6], 57 * closed(age, 130))),
    greenland: age <= 200 ? recent.greenland : times(northAmerica, from([68, -118], -13)),
    europe, siberia, china: old('china'),
    madagascar: times(africa, path(at('madagascar'), [[120, -19, 47, 0], [160, -5, 43, 0]], age)),
    india: age < 50 ? path(at('india'), [[50, 8, 74, 4]], age) : between(carry(at('india'), [8, 74, 4]), times(path(at('africa'), AFRICA, Math.max(age, 130)), carry(at('india'), [-27, 58, 32])), closed(age, 130, 50)),
    australia: between(NONE, times(antarctica, from([1.3, 37.7], -31)), closed(age, 90)),
  };
}

/** Noise over the sphere without seams or stretching, 0 to 1. */
function tri(v: V, scale: number, salt: number): number {
  const a = v[0] * v[0], b = v[1] * v[1], c = v[2] * v[2], x = v[0] * scale + 100, y = v[1] * scale + 100, z = v[2] * scale + 100;
  return (a > 0.02 ? noise(y, z, salt) * a : 0.5 * a) + (b > 0.02 ? noise(x, z, salt + 1) * b : 0.5 * b) + (c > 0.02 ? noise(x, y, salt + 2) * c : 0.5 * c);
}

// ---- Painting -----------------------------------------------------------------------------------------------
export interface Mask { width: number; height: number; /** 0 sea, else 1 + the piece's number. */ piece: Uint8Array }
/** Today's land cut into its pieces on a half-degree grid. */
export function cutLand(isLand: (lng: number, lat: number) => boolean): Mask {
  const width = 720, height = 360, piece = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const lat = 90 - (y + 0.5) / 2, lon = (x + 0.5) / 2 - 180; if (isLand(lon, lat)) piece[y * width + x] = 1 + PIECES.indexOf(pieceOf(lat, lon)); }
  return { width, height, piece };
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** [age, value] pairs, oldest last. */
function along(age: number, keys: [number, number][]): number { for (let i = 1; i < keys.length; i++) if (age <= keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * clamp((age - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; }
function hue(age: number, keys: [number, RGB][]): RGB { for (let i = 1; i < keys.length; i++) if (age <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], clamp((age - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return keys[keys.length - 1][1]; }
/** Latitude the lasting ice reaches down to. */
const iceLine = (age: number): number => along(age, [[0, 66], [2.58, 72], [30, 74], [36, 92], [280, 92], [300, 58], [330, 60], [360, 92], [440, 92], [445, 60], [452, 92], [632, 92], [638, 4], [715, 4], [724, 88], [2200, 92], [2300, 40], [2400, 46], [2480, 92], [4600, 95]]);
/** How much of the land that could be green is. */
const greenness = (age: number): number => along(age, [[0, 1], [360, 1], [390, 0.75], [420, 0.4], [470, 0.12], [485, 0], [4600, 0]]);
const SEA: [number, RGB][] = [[0, [38, 82, 112]], [600, [36, 84, 108]], [900, [34, 78, 88]], [1800, [38, 80, 80]], [2300, [50, 88, 80]], [3000, [54, 88, 74]], [4000, [52, 76, 62]], [4300, [44, 52, 52]], [4600, [40, 40, 42]]];
const ROCK: [number, RGB][] = [[0, [168, 146, 108]], [500, [166, 132, 96]], [1500, [168, 104, 74]], [2300, [160, 92, 68]], [2600, [112, 106, 98]], [4000, [82, 80, 80]], [4600, [60, 52, 50]]];

/** Paints the whole world for an age into RGBA pixels, `size` square, in the map's own projection. */
export function paintEarth(age: number, mask: Mask, pixels: Uint8ClampedArray, size: number, /** Filled with the pair (deep-lands.ts) of every pixel of known land. */ cells?: Uint16Array): void {
  const sea = hue(age, SEA), rock = hue(age, ROCK), ice = iceLine(age), green = greenness(age), hot = clamp((age - 4350) / 150), pieces = clamp((700 - age) / 1) > 0 && age < 640;
  const turns = turnsAt(age), inverse = PIECES.map((p) => back(turns[p])), middle = PIECES.map((p) => turn(turns[p], vec(HOME[p][0], HOME[p][1]))), reach = PIECES.map((p) => Math.cos(HOME[p][2] * RAD));
  const sum = PIECES.reduce<V>((t, _, k) => (k === 6 || k === 7 ? t : [t[0] + middle[k][0], t[1] + middle[k][1], t[2] + middle[k][2]]), [0, 0, 0]), long = Math.hypot(...sum) || 1, heart: V = [sum[0] / long, sum[1] / long, sum[2] / long];
  // Early land: noise on the sphere, rising above a line that falls as land grows. It creeps, so it changes with age.
  const share = along(age, [[600, 0.525], [1000, 0.525], [2000, 0.55], [2700, 0.59], [3500, 0.645], [4000, 0.69], [4400, 0.76], [4600, 0.9]]), creep = age / 260;
  for (let y = 0; y < size; y++) {
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / size))) / RAD, c = Math.cos(lat * RAD), sz = Math.sin(lat * RAD), high = Math.abs(lat);
    for (let x = 0; x < size; x++) {
      const lon = ((x + 0.5) / size) * 360 - 180, v: V = [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), sz], i = (y * size + x) * 4;
      let land = 0, piece = 0, on: V = v; // on land, the place on its piece that the texture rides on
      if (pieces) {
        for (let k = 0; k < PIECES.length; k++) {
          if (v[0] * middle[k][0] + v[1] * middle[k][1] + v[2] * middle[k][2] < reach[k]) continue;
          const h = turn(inverse[k], v), la = Math.asin(Math.max(-1, Math.min(1, h[2]))) / RAD, lo = Math.atan2(h[1], h[0]) / RAD;
          if (mask.piece[Math.min(359, Math.floor((90 - la) * 2)) * 720 + Math.min(719, Math.floor((lo + 180) * 2))] !== k + 1) continue;
          land = 1; on = h; piece = k + 1; break;
        }
      } else {
        const a = v[0] * 1.7 + 9 + creep * 0.3, b = v[1] * 1.7 + 5, d = v[2] * 1.7 + 3 + creep * 0.17;
        const n = (fbm(a + d * 0.7, b - d * 0.4, 401) + fbm(b + d, a - d * 0.6, 405) + fbm(a - b, d + 4, 409)) / 3;
        land = n + (tri(v, 9, 411) - 0.5) * 0.09 + (tri(v, 24, 413) - 0.5) * 0.04 > share ? 1 : 0;
      }
      const grain = tri(on, 26, 421), fine = tri(on, 95, 423);
      let out: RGB;
      if (land) {
        const bare = mix(rock, [rock[0] * 0.72, rock[1] * 0.7, rock[2] * 0.7], grain * 0.9), edge = (grain - 0.5) * 16;
        // Climates by latitude, each piece of land in colours of its own; the middle of Pangaea is dry.
        out = bare;
        if (piece) {
          const edge = (tri(on, 7, 425) - 0.5) * 15 + (tri(on, 22, 427) - 0.5) * 5, inner = age > 200 && age < 300 ? clamp(1.25 - Math.acos(clamp(v[0] * heart[0] + v[1] * heart[1] + v[2] * heart[2])) / 0.75) : 0;
          const pair = pairOf(piece, high + edge * 0.4 > ice ? ICE : climateOf(Math.max(0, high + edge), ice, inner));
          if (cells) cells[y * size + x] = pair;
          out = mix(bare, landColour(pair), green * (0.8 + fine * 0.2));
        }
        const lit = 0.9 + fine * 0.2; out = [out[0] * lit, out[1] * lit, out[2] * lit];
      } else { const swell = 0.9 + tri(v, 4, 431) * 0.2; out = [sea[0] * swell, sea[1] * swell, sea[2] * swell]; }
      const frozen = high + (tri(v, 9, 441) - 0.5) * 16 + (tri(v, 34, 445) - 0.5) * 5 - ice; // ragged edge of the ice
      if (frozen > 0) out = mix(out, land ? [236, 241, 244] : [206, 222, 232], clamp(frozen / 3) * (land ? 0.96 : 0.86));
      if (hot > 0) { // a molten surface under a broken dark skin
        const crack = 1 - Math.abs((tri(v, 5 + creep * 0.02, 451) * 0.7 + tri(v, 14, 455) * 0.3) * 2 - 1), heat = clamp((crack - (0.98 - hot * 0.2)) / 0.14), skin: RGB = [54 + fine * 16, 38 + fine * 10, 36 + fine * 8];
        out = mix(out, mix(skin, heat > 0.6 ? [255, 214, 110] : [222, 92, 34], heat), clamp(hot * 1.7));
      }
      pixels[i] = out[0]; pixels[i + 1] = out[1]; pixels[i + 2] = out[2]; pixels[i + 3] = 255;
    }
  }
}
