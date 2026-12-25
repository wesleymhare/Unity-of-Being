// The parts of polity outlines that run over land. The shapes follow the coast only roughly (about 25 km),
// so a line drawn round a whole shape cuts across bays and capes; the Painted view draws these instead.
// Used by data/build-tiles.mjs.
import { readFileSync } from 'node:fs';

/** Land as cells of 1/CELL degree, filled row by row. */
const CELL = 12, WIDE = 360 * CELL, HIGH = 180 * CELL;
function landCells(file) {
  const cells = new Uint8Array(WIDE * HIGH), polygons = JSON.parse(readFileSync(file, 'utf8')).features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  for (const rings of polygons) {
    const crossings = new Map();
    for (const ring of rings) for (let i = 1; i < ring.length; i++) {
      let [ax, ay] = ring[i - 1], [bx, by] = ring[i];
      if (ay === by) continue;
      if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay];
      for (let row = Math.max(0, Math.ceil((ay + 90) * CELL - 0.5)); row < Math.min(HIGH, (by + 90) * CELL - 0.5); row++) {
        const y = (row + 0.5) / CELL - 90, x = (ax + ((bx - ax) * (y - ay)) / (by - ay) + 180) * CELL;
        if (crossings.has(row)) crossings.get(row).push(x); else crossings.set(row, [x]);
      }
    }
    for (const [row, xs] of crossings) {
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) cells[row * WIDE + (((x % WIDE) + WIDE) % WIDE)] = 1; // Eurasia is stored a whole turn west.
    }
  }
  return (x, y) => cells[Math.max(0, Math.min(HIGH - 1, Math.floor((y + 90) * CELL))) * WIDE + (((Math.floor((x + 180) * CELL) % WIDE) + WIDE) % WIDE)] === 1;
}

/** How far outside a shape, in degrees, the sea is looked for. */
const LOOK = [0.12, 0.25, 0.4, 0.55, 0.7];
/** Shorter stretches between two bays are coast too. */
const SHORTEST = 0.8;

const area = (ring) => { let sum = 0; for (let i = 1; i < ring.length; i++) sum += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1]; return sum; };
const long = (line) => { let sum = 0; for (let i = 1; i < line.length; i++) sum += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); return sum; };
/** Corners cut, by no more than a set length, so that both neighbours draw the same soft line. */
function soften(line) {
  for (const most of [0.16]) {
    const out = [line[0]];
    for (let i = 1; i < line.length - 1; i++) for (const to of [line[i - 1], line[i + 1]]) {
      const dx = to[0] - line[i][0], dy = to[1] - line[i][1], part = Math.min(0.3, most / (Math.hypot(dx, dy) || 1));
      out.push([line[i][0] + dx * part, line[i][1] + dy * part]);
    }
    out.push(line.at(-1)); line = out;
  }
  return line.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
}

/** One line feature per shape that has a border on land; properties are kept. */
export function inlandBorders(features, landFile = 'public/data/land.geojson') {
  const land = landCells(landFile), kept = [];
  for (const f of features) {
    const lines = [];
    for (const rings of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) rings.forEach((ring, hole) => {
      const count = ring.length - 1, side = (area(ring) > 0 ? 1 : -1) * (hole ? -1 : 1);
      if (count < 3) return;
      const inland = Array.from({ length: count }, (_, i) => {
        const [ax, ay] = ring[i], [bx, by] = ring[i + 1], size = Math.hypot(bx - ax, by - ay) || 1, x = (ax + bx) / 2, y = (ay + by) / 2, ox = ((by - ay) / size) * side, oy = (-(bx - ax) / size) * side;
        return Math.abs(x) < 179.8 && land(x, y) && LOOK.every((d) => land(x + ox * d, y + oy * d));
      });
      const start = inland.indexOf(false);
      if (start < 0) { lines.push(soften([...ring])); return; }
      let line = null;
      for (let n = 1; n <= count; n++) {
        const i = (start + n) % count;
        if (inland[i]) (line ??= [ring[i]]).push(ring[i + 1]);
        else if (line) { if (long(line) >= SHORTEST) lines.push(soften(line)); line = null; }
      }
    });
    if (lines.length) kept.push({ type: 'Feature', properties: f.properties, geometry: { type: 'MultiLineString', coordinates: lines } });
  }
  return kept;
}
