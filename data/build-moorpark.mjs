// Writes public/data/moorpark.geojson for src/town.ts from the Street town's own extract (OpenStreetMap, ODbL).
import { readFileSync, writeFileSync } from 'node:fs';

const source = new URL('../../Third-Place-moorpark/osm-data.js', import.meta.url);
const town = new Function(`${readFileSync(source, 'utf8')};return OjaiMap`)();
const round = (ring) => ring.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)]);
const MAJOR = /^(motorway|trunk|primary|secondary|tertiary)/, PATH = /^(footway|path|steps|cycleway|track|pedestrian|platform)$/;
const features = [];
const add = (k, type, coordinates) => features.push({ type: 'Feature', properties: { k }, geometry: { type, coordinates } });
for (const area of Object.values(town)) {
  for (const ring of area.greens) add('green', 'Polygon', [round(ring)]);
  for (const line of area.streams) add('stream', 'LineString', round(line));
  for (const [kind, line] of area.roads) add(MAJOR.test(kind) ? 'major' : PATH.test(kind) ? 'path' : 'road', 'LineString', round(line));
  for (const { geometry: g } of area.buildings) add('building', g.type, g.type === 'Polygon' ? g.coordinates.map(round) : g.coordinates.map((p) => p.map(round)));
}
writeFileSync(new URL('../public/data/moorpark.geojson', import.meta.url), JSON.stringify({ type: 'FeatureCollection', features }));
console.log(`${features.length} features`);
