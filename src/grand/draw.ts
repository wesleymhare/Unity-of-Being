/**
 * The Hearts-of-Iron-like things drawn over the map in Grand strategy: thin province borders, a heavy line where
 * enemies face each other, an arrow for each front that is moving, and army counters. Our own drawing.
 */
import type { Map as MapLibre, GeoJSONSource } from 'maplibre-gl';
import type { Feature, FeatureCollection, Position } from 'geojson';
import { centerLngLat, centerXY, edge, latOf, lngOf, neighbours } from '../hex/grid.ts';
import type { Grand } from './grand.ts';

const SOURCES = ['gs-provinces', 'gs-front', 'gs-arrows', 'gs-counters'];
const LAYERS = ['gs-provinces', 'gs-arrow-fill', 'gs-arrow-line', 'gs-front-case', 'gs-front', 'gs-counter'];
const collection = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features });
const short = (v: number): string => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}K` : `${Math.round(Math.max(0, v))}`);

/** Joins short edges end to end and rounds the corners off, so borders read as lines rather than hex steps. */
export function smoothLines(segments: [number[], number[]][], rounds = 2): Position[][] {
  const key = (p: number[]): string => `${p[0]},${p[1]}`, at = new Map<string, number[]>();
  segments.forEach((s, i) => { for (const p of s) { const k = key(p); (at.get(k) ?? at.set(k, []).get(k)!).push(i); } });
  const used = new Uint8Array(segments.length), lines: Position[][] = [];
  const walk = (from: number[]): number[][] => {
    const out: number[][] = [];
    for (let p = from; ;) {
      const next = at.get(key(p))?.find((i) => !used[i]);
      if (next === undefined) return out;
      used[next] = 1;
      const [a, b] = segments[next];
      p = key(a) === key(p) ? b : a;
      out.push(p);
    }
  };
  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const [a, b] = segments[i];
    let line: number[][] = [...walk(a).reverse(), a, b, ...walk(b)];
    for (let r = 0; r < rounds && line.length > 2; r++) {
      const closed = key(line[0]) === key(line[line.length - 1]);
      const cut = line.slice(0, -1).flatMap((p, j) => { const q = line[j + 1]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; });
      line = closed ? [...cut, cut[0]] : [line[0], ...cut, line[line.length - 1]];
    }
    lines.push(line);
  }
  return lines;
}

/** An army counter as strategy games draw them: a box in the nation's colour, a crossed field for infantry, the men. */
function counter(colour: string, label: string, mine: boolean): ImageData {
  const c = document.createElement('canvas');
  c.width = 112; c.height = 48;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(14,18,22,.94)'; g.beginPath(); g.roundRect(2, 2, 108, 44, 5); g.fill();
  g.lineWidth = 3; g.strokeStyle = mine ? '#ffd86b' : '#8d949b'; g.stroke();
  g.fillStyle = colour; g.fillRect(8, 9, 40, 30);
  g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.strokeRect(14, 15, 28, 18); g.beginPath(); g.moveTo(14, 15); g.lineTo(42, 33); g.moveTo(42, 15); g.lineTo(14, 33); g.stroke();
  g.font = '700 19px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = mine ? '#ffe9ae' : '#eef1f3'; g.fillText(label, 79, 25);
  return g.getImageData(0, 0, 112, 48);
}

type XY = [number, number];
/** A broad arrow from one point to another, in Mercator units, as the map's own corners. */
function arrow(from: XY, to: XY): Position[] {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy) || 1e-6, ux = dx / length, uy = dy / length;
  const wide = Math.min(0.0042, Math.max(0.0012, length * 0.13)), head = Math.min(length * 0.45, wide * 3);
  const at = (along: number, side: number): Position => [lngOf(from[0] + ux * along - uy * side), latOf(from[1] + uy * along + ux * side)];
  const neck = length - head;
  const ring = [at(0, wide * 0.45), at(neck, wide), at(neck, wide * 2.2), at(length, 0), at(neck, -wide * 2.2), at(neck, -wide), at(0, -wide * 0.45)];
  return [...ring, ring[0]];
}

export function createGrandDraw(map: MapLibre) {
  let game: Grand | null = null;
  let images = new Set<string>();
  const set = (id: string, features: Feature[]): void => { (map.getSource(id) as GeoJSONSource | undefined)?.setData(collection(features)); };

  function show(next: Grand): void {
    game = next;
    for (const id of SOURCES) if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: collection([]) });
    map.addLayer({ id: 'gs-provinces', type: 'line', source: 'gs-provinces', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#1b1712', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.2, 4, 0.55, 7, 0.7], 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.4, 5, 1, 8, 1.8] } });
    map.addLayer({ id: 'gs-arrow-fill', type: 'fill', source: 'gs-arrows', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.78 } });
    map.addLayer({ id: 'gs-arrow-line', type: 'line', source: 'gs-arrows', layout: { 'line-join': 'round' }, paint: { 'line-color': '#fff6da', 'line-width': 1.6 } });
    map.addLayer({ id: 'gs-front-case', type: 'line', source: 'gs-front', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#1a0c0a', 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 3, 5, 6.5, 8, 10] } });
    map.addLayer({ id: 'gs-front', type: 'line', source: 'gs-front', paint: { 'line-color': '#ff5a3c', 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1.6, 5, 3.6, 8, 6], 'line-dasharray': [1.4, 0.9] } });
    map.addLayer({ id: 'gs-counter', type: 'symbol', source: 'gs-counters', layout: { 'icon-image': ['get', 'img'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.62, 4, 0.85, 7, 1.15], 'symbol-sort-key': ['get', 'rank'] } });
    drawProvinces();
    update(0);
  }

  function drawProvinces(): void {
    const g = game!, segments: [number[], number[]][] = [];
    for (let t = 0; t < g.board.size; t++) {
      const k = g.province[t];
      if (k < 0) continue;
      let d = 0;
      neighbours(g.board.hexes[t], (j) => {
        const u = g.board.slot[j], side = d++;
        // Each edge once; borders between nations are the map's own.
        if (u > t && g.province[u] >= 0 && g.province[u] !== k && g.start[u] === g.start[t]) segments.push(edge(g.board.hexes[t], side));
      });
    }
    set('gs-provinces', [{ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: smoothLines(segments, 1) } }]);
  }

  function image(colour: string, label: string, mine: boolean, used: Set<string>): string {
    const id = `gs:${colour}:${label}:${mine ? 1 : 0}`;
    if (!map.hasImage(id)) map.addImage(id, counter(colour, label, mine), { pixelRatio: 2 });
    used.add(id);
    return id;
  }

  /** Mean of some tiles, in Mercator units. */
  function middle(tiles: number[]): XY {
    let x = 0, y = 0;
    const first = centerXY(game!.board.hexes[tiles[0]])[0];
    for (const t of tiles) { const [a, b] = centerXY(game!.board.hexes[t]); x += a - Math.round(a - first); y += b; }
    return [x / tiles.length, y / tiles.length];
  }

  function update(player: number): void {
    const g = game;
    if (!g || !map.getSource('gs-front')) return;
    const used = new Set<string>(), counters: Feature[] = [], arrows: Feature[] = [], segments: [number[], number[]][] = [];
    // Where enemies face each other.
    for (const n of g.nations) {
      if (!n.alive || !n.war.size) continue;
      for (const t of g.tilesOf(n.id)) {
        let d = 0;
        neighbours(g.board.hexes[t], (j) => {
          const u = g.board.slot[j], side = d++, other = u >= 0 ? g.owner[u] : 0;
          if (other > n.id && n.war.has(other)) segments.push(edge(g.board.hexes[t], side));
        });
      }
    }
    set('gs-front', segments.length ? [{ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: smoothLines(segments) } }] : []);
    // An arrow and a counter for every front on the move.
    for (const wave of g.waves) {
      const front = [...wave.front].filter((t) => g.owner[t] === wave.def);
      if (!front.length) continue;
      const home: number[] = [];
      for (const t of front.slice(0, 40)) neighbours(g.board.hexes[t], (j) => { const u = g.board.slot[j]; if (u >= 0 && g.owner[u] === wave.att) home.push(u); });
      if (!home.length) continue;
      const a = middle(home);
      let b = middle(front);
      if (wave.aim >= 0) { const [x, y] = centerXY(g.board.hexes[wave.aim]); b = [(b[0] + x - Math.round(x - b[0])) / 2, (b[1] + y) / 2]; }
      const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1e-6, reach = Math.min(0.03, Math.max(0.006, length * 1.6));
      const tip: XY = [a[0] + (dx / length) * reach, a[1] + (dy / length) * reach], tail: XY = [a[0] - (dx / length) * reach * 0.35, a[1] - (dy / length) * reach * 0.35];
      const colour = g.nation(wave.att).colour;
      arrows.push({ type: 'Feature', properties: { c: colour }, geometry: { type: 'Polygon', coordinates: [arrow(tail, tip)] } });
      counters.push({ type: 'Feature', properties: { img: image(colour, short(wave.troops), wave.att === player, used), rank: -wave.troops * 2 }, geometry: { type: 'Point', coordinates: [lngOf(a[0]), latOf(a[1])] } });
    }
    // Each nation's reserve at the heart of its land.
    for (const n of g.nations) {
      if (!n.alive) continue;
      const tiles = g.tilesOf(n.id);
      if (!tiles.length || (tiles.length < 4 && !n.war.size && n.id !== player)) continue;
      let best = tiles[0];
      for (const t of tiles) if (g.people[t] > g.people[best]) best = t;
      counters.push({ type: 'Feature', properties: { img: image(n.colour, short(n.troops), n.id === player, used), rank: n.id === player ? -1e12 : -n.troops }, geometry: { type: 'Point', coordinates: centerLngLat(g.board.hexes[best]) } });
    }
    set('gs-arrows', arrows);
    set('gs-counters', counters);
    for (const id of images) if (!used.has(id) && map.hasImage(id)) map.removeImage(id);
    images = used;
    for (const id of LAYERS) if (map.getLayer(id)) map.moveLayer(id);
  }

  function remove(): void {
    game = null;
    for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of SOURCES) if (map.getSource(id)) map.removeSource(id);
    for (const id of images) if (map.hasImage(id)) map.removeImage(id);
    images = new Set();
  }

  return { show, update, remove };
}
