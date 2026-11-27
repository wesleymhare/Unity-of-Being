/** Build any slider year from the regular map's records, without preset scenarios or merged empires. */
import type { FeatureCollection, Geometry } from 'geojson';
import type { GridData, ScenarioData } from './sim';
export interface Polity { k: number; q: string; n: string; c: string; s: number; e: number; sz: number; g?: number; w: string }

const RAD = Math.PI / 180;
function project(lat: number): { y: number; k: number } {
  const t = Math.asin(Math.sqrt(3) / 2 * Math.sin(lat * RAD)), t2 = t * t, t6 = t2 ** 3;
  return { y: t * (1.340264 - .081106 * t2 + t6 * (.000893 + .003796 * t2)),
    k: Math.cos(t) / (Math.sqrt(3) / 2 * (1.340264 - 3 * .081106 * t2 + t6 * (7 * .000893 + 9 * .003796 * t2))) };
}
export function tileAt(grid: GridData, lng: number, lat: number): number {
  const cell = 2 * Math.PI * project(0).k / grid.width;
  const x = Math.floor(grid.width / 2 + lng * RAD * project(lat).k / cell);
  const y = Math.floor((project(78).y - project(lat).y) / cell);
  return x < 0 || x >= grid.width || y < 0 || y >= grid.height ? -1 : y * grid.width + x;
}
export function tileRing(grid: GridData, col: number, row: number, width = 1): number[][] {
  const cell = 2 * Math.PI * project(0).k / grid.width;
  const at = (x: number, y: number): number[] => {
    const target = project(78).y - y * cell;
    let lo = -90, hi = 90;
    for (let i = 0; i < 32; i++) { const mid = (lo + hi) / 2; if (project(mid).y < target) lo = mid; else hi = mid; }
    return [(x - grid.width / 2) * cell / project(lo).k / RAD, lo];
  };
  return [at(col, row), at(col + width, row), at(col + width, row + 1), at(col, row + 1), at(col, row)];
}
export function runs(values: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let i = 0; i < values.length;) { let j = i + 1; while (j < values.length && values[j] === values[i]) j++; out.push(values[i], j - i); i = j; }
  return out;
}
export function makeScenario(grid: GridData, year: number, records: Polity[], shapes: FeatureCollection): { scenario: ScenarioData; polities: Polity[] } {
  const polities = records.filter((p) => !p.g && p.s <= year && year <= p.e).sort((a, b) => b.sz - a.sz);
  const terrain = new Int8Array(grid.width * grid.height);
  let offset = 0;
  for (let i = 0; i < grid.runs.length; i += 2) { terrain.fill(grid.runs[i], offset, offset + grid.runs[i + 1]); offset += grid.runs[i + 1]; }
  const owners = new Int16Array(terrain.length);
  const groups: Polity[] = [], ids = new Map<string, number>();
  const nationOf = (p: Polity): number => {
    const key = p.q || p.n;
    if (!ids.has(key)) { ids.set(key, groups.length + 1); groups.push(p); }
    return ids.get(key)!;
  };
  const cell = 2 * Math.PI * project(0).k / grid.width;
  const paint = (rings: number[][][], id: number): void => {
    const pts = rings.map((ring) => ring.map(([lng, lat]) => [grid.width / 2 + lng * RAD * project(lat).k / cell, (project(78).y - project(lat).y) / cell]));
    const ys = pts.flat().map((p) => p[1]);
    const top = Math.max(0, Math.ceil(ys.reduce((a, b) => Math.min(a, b), Infinity) - .5)), bottom = Math.min(grid.height, Math.ceil(ys.reduce((a, b) => Math.max(a, b), -Infinity) - .5));
    for (let row = top; row < bottom; row++) {
      const xs: number[] = [], y = row + .5;
      for (const ring of pts) for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let n = 0; n + 1 < xs.length; n += 2) for (let x = Math.max(0, Math.ceil(xs[n] - .5)); x < grid.width && x + .5 < xs[n + 1]; x++) {
        const at = row * grid.width + x;
        if (terrain[at] > 0) owners[at] = id;
      }
    }
  };
  const draw = (g: Geometry, id: number): void => {
    if (g.type === 'Polygon') paint(g.coordinates, id);
    else if (g.type === 'MultiPolygon') g.coordinates.forEach((p) => paint(p, id));
    else if (g.type === 'GeometryCollection') g.geometries.forEach((p) => draw(p, id));
  };
  const byKey = new Map(shapes.features.map((f, i) => [Number(f.properties?.k ?? i), f]));
  for (const p of polities) { const shape = byKey.get(p.k); if (shape?.geometry) draw(shape.geometry, nationOf(p)); }
  return { polities: groups, scenario: { year, historical: true, nations: groups.map((p) => ({ n: p.n, c: p.c })),
    parts: groups.map((p, i) => ({ n: p.n, q: p.q || p.n, nation: i })), runs: runs(owners) } };
}
