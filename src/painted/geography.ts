/**
 * Loads what the Painted view paints from, all of it already published with the app: coast, lakes,
 * rivers, elevation (data/build-painted.py), climate and the historical city list.
 */
import { cityPopulation, type Meta } from '../hex/board-data.ts';
import { citiesAt, type CityTiles } from '../hex/cities.ts';
import type { Geography, Line, Town } from './render.ts';
import { spotAt } from './grounds.ts';
import { afterwards, WONDERS } from './landmarks.ts';
import { townsWith, withMarks, type Mark } from './marks.ts';
import { cityLook } from './places.ts';

export const mercX = (lng: number): number => (lng + 180) / 360;
export const mercY = (lat: number): number => (1 - Math.log(Math.tan(Math.PI / 4 + (Math.max(-85.05, Math.min(85.05, lat)) * Math.PI) / 360)) / Math.PI) / 2;
const latitude = (y: number): number => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

/** Etna, Vesuvius and a few other great volcanoes, typed in by hand (longitude, latitude, size). */
const VOLCANOES: [number, number, number][] = [
  [14.99, 37.75, 1], [14.43, 40.82, 0.7], [138.73, 35.36, 1], [37.35, -3.07, 1.05], [120.35, 15.13, 0.8], [105.42, -6.1, 0.75],
  [118.0, -8.25, 0.9], [-98.62, 19.02, 1], [-78.44, -0.68, 0.9], [-19.67, 63.98, 0.9], [44.3, 39.7, 1], [52.11, 35.95, 0.9],
];

/** More of them, typed in the same way, at rest: the last figure is 0 for a snowy cone and 1 for a bare one. */
const QUIET: [number, number, number, number][] = [
  [-121.76, 46.85, 0.95, 0], [-122.19, 41.41, 0.9, 0], [-97.3, 19.03, 0.95, 0], [-71.4, -16.29, 0.9, 1], [-72.5, -41.1, 0.8, 0], [-68.54, -27.11, 0.95, 0], [-78.0, 1.0, 0.7, 1],
  [36.76, -3.25, 0.75, 1], [37.31, -0.15, 0.95, 0], [9.17, 4.2, 0.85, 1], [-16.64, 28.27, 0.8, 1], [42.44, 43.35, 1, 0], [160.64, 56.06, 1, 0], [128.06, 41.99, 0.8, 0], [175.57, -39.28, 0.85, 0],
  [174.06, -39.3, 0.75, 0], [115.51, -8.34, 0.65, 1], [112.92, -8.11, 0.8, 1], [101.26, -1.7, 0.75, 1], [123.69, 13.26, 0.75, 1], [-155.47, 19.82, 0.9, 1], [-91.55, 14.76, 0.7, 1], [18.3, 20.98, 0.8, 1],
];

type Geo = { type: string; coordinates?: unknown; geometries?: Geo[] } | null;
type Ring = [number, number][];
interface Collection { features: { geometry: Geo; properties?: { e?: number } | null }[] }

const rings = (g: Geo): Ring[] => (!g ? [] : g.type === 'Polygon' ? (g.coordinates as Ring[]) : g.type === 'MultiPolygon' ? (g.coordinates as Ring[][]).flat() : (g.geometries ?? []).flatMap(rings));
const strands = (g: Geo): Ring[] => (g?.type === 'LineString' ? [g.coordinates as Ring] : g?.type === 'MultiLineString' ? (g.coordinates as Ring[]) : []);

export function toLine(ring: Ring): Line {
  // Afro-Eurasia is stored a full turn west in land.geojson (it crosses the date line); bring it back.
  const turn = ring.some(([x]) => x < -180) ? 360 : 0;
  const pts = new Float64Array(ring.length * 2);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const x = mercX(ring[i][0] + turn), y = mercY(ring[i][1]);
    pts[i * 2] = x; pts[i * 2 + 1] = y;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return { pts, x0, y0, x1, y1 };
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

async function elevation(url: string): Promise<Geography['height']> {
  const bitmap = await createImageBitmap(await (await fetchOk(url)).blob(), { colorSpaceConversion: 'none' });
  const size = bitmap.width, c = new OffscreenCanvas(size, size), g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bitmap, 0, 0);
  const rgba = g.getImageData(0, 0, size, size).data;
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = (rgba[i * 4] / 255) ** 2 * 9000;
  return (x, y) => {
    const px = ((x - Math.floor(x)) * size - 0.5 + size) % size, py = Math.max(0, Math.min(size - 1.001, y * size - 0.5));
    const i = px | 0, j = py | 0, fx = px - i, fy = py - j, i2 = (i + 1) % size;
    return (grid[j * size + i] * (1 - fx) + grid[j * size + i2] * fx) * (1 - fy) + (grid[(j + 1) * size + i] * (1 - fx) + grid[(j + 1) * size + i2] * fx) * fy;
  };
}

/** Köppen classes on the Biomes lens's 1/12 degree grid (present-day climate). */
async function climate(url: string, codes: string[]): Promise<Geography['climate']> {
  const buf = await (await fetchOk(url)).arrayBuffer(), view = new DataView(buf);
  const width = view.getUint16(0, true), height = view.getUint16(2, true), data = new Uint8Array(width * height);
  for (let o = 4, at = 0; o + 3 <= buf.byteLength && at < data.length; o += 3) {
    const run = view.getUint16(o + 1, true);
    data.fill(view.getUint8(o), at, at + run);
    at += run;
  }
  return (x, y) => {
    const spot = spotAt((x - Math.floor(x)) * 360 - 180, latitude(y));
    if (spot) return spot;
    const col = Math.floor((x - Math.floor(x)) * width), row = Math.floor(((90 - latitude(y)) / 180) * height);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [3, 0], [-3, 0]]) {
      const v = data[(row + dy) * width + col + dx];
      if (v) return codes[v] ?? '';
    }
    return '';
  };
}

export interface Atlas {
  /** The geography as it was in a year: only lakes that had not yet drained. */
  at: (year: number, marks?: Mark[]) => Geography;
  /** Cities with a population figure for the year, then the wonders that stood in it. */
  towns: (year: number, marks?: Mark[]) => Town[];
  /**
   * Where the app's polity names will roughly sit when the world is `screen` pixels wide (Mercator centre,
   * then half width and half height in screen pixels), so that painted town names can keep clear of them.
   */
  realmNames: (year: number, screen: number) => [number, number, number, number][];
}

/** `base` is the app's base address, absolute when called from a worker. */
export async function loadAtlas(base: string): Promise<Atlas> {
  const json = async <T>(path: string): Promise<T> => (await fetchOk(base + path)).json() as Promise<T>;
  const [meta, cityTiles] = await Promise.all([json<Meta>('data/hex/meta.json'), json<CityTiles>('data/hex/city-tiles.json')]);
  const [land, lakes, rivers, height, climateAt, polities] = await Promise.all([
    json<Collection>('data/land.geojson'), json<Collection>('data/lakes.geojson'), json<Collection>('data/rivers.geojson'),
    elevation(`${base}data/painted/height.png`), climate(`${base}data/koppen.bin`, meta.koppen),
    json<{ n: string; s: number; e: number; g?: number; lx: number; ly: number; sz: number }[]>('data/polities-props.json'),
  ]);
  const common = {
    land: land.features.flatMap((f) => rings(f.geometry)).map(toLine),
    rivers: rivers.features.flatMap((f) => strands(f.geometry)).map(toLine),
    height, climate: climateAt, latitude,
    volcanoes: VOLCANOES.map(([lng, lat, size]) => ({ x: mercX(lng), y: mercY(lat), size } as Geography['volcanoes'][number])).concat(QUIET.map(([lng, lat, size, look]) => ({ x: mercX(lng), y: mercY(lat), size, look }))),
  };
  const water = lakes.features.map((f) => ({ drained: f.properties?.e, lines: rings(f.geometry).map(toLine) }));
  /** The last few worlds asked for, so that a painted coast is worked out once and not for every tile. */
  const kept: { marks: Mark[]; year: number; geo: Geography }[] = [];
  const atYear = (year: number, marks: Mark[] = []): Geography => {
    const real = (): Geography => ({ ...common, lakes: water.filter((l) => l.drained === undefined || l.drained >= year).flatMap((l) => l.lines) });
    if (!marks.length) return real();
    let found = kept.find((k) => k.marks === marks && k.year === year);
    if (!found) { found = { marks, year, geo: withMarks(real(), marks, year) }; kept.unshift(found); kept.length = Math.min(kept.length, 3); }
    return found.geo;
  };
  return {
    at: atYear,
    // The same city tiles as the Tiles view, drawn at their own positions. A place with no recorded figure gets a
    // nominal drawing size (never shown as a number): larger when it was a great city of the era.
    towns: (year, marks = []) => townsWith([...citiesAt(cityTiles, year).map((c): Town => {
      const record = c.record === undefined ? undefined : meta.cities[c.record];
      const pop = record ? cityPopulation(record, year)?.value : undefined;
      const size = Math.max(pop ?? 15000, c.great ? 130000 : 0);
      return { name: c.name, x: mercX(c.lng), y: mercY(c.lat), pop: size, style: cityLook(c.lng, c.lat, year, size) };
    }), ...WONDERS.flatMap(([name, picture, lng, lat, from, until]): Town[] => { const now = from <= year ? afterwards(picture, year, until) : null; return now ? [{ name, x: mercX(lng), y: mercY(lat), pop: 0, picture: now }] : []; })], atYear(year, marks), marks, year),
    realmNames: (year, screen) => polities.flatMap((p): [number, number, number, number][] => {
      // The same cut as src/labels.ts: a shape under 26 pixels gets no name.
      if (p.s > year || p.e < year || !Number.isFinite(p.lx) || p.sz * (screen / 360) < 26) return [];
      const wide = Math.min(75, p.n.length * 3.8);
      return [[mercX(p.lx), mercY(p.ly), wide, p.n.length > 16 ? 17 : 10]];
    }),
  };
}
