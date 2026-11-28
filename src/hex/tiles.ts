/**
 * The Tiles view: the regular map's year shown as a hex board built from real data (docs/TILES.md).
 * Terrain from Köppen climate, ecoregions and elevation; borders from the polity shapes of the slider
 * year; cities from Reba et al. 2016; wonders by a published Wikidata rule; food, production and gold
 * yields from land, rivers, coasts and Maddison GDP. Toggled by the Tiles button in the top bar.
 * The look follows the owner's reference video (painterly strategy-map style); all art is our own.
 */
import type { Map as MapLibre, MapMouseEvent, GeoJSONSource, ExpressionSpecification } from 'maplibre-gl';
import type { FeatureCollection, Feature } from 'geojson';
import { BiomeModel, CLASSES, type EcoMeta } from '../biomes';
import { eraAt } from '../history-eras';
import { centerLngLat, COLS, edge, hexAt, neighbours, ring, rowKm2, mercX, mercY, ROW_STEP, Y0, HEX_W, ROWS } from './grid.ts';
import { BASE, BASE_OF, Board, FEATURE, LAKE, RELIEF, blendPopulation, bracket, cityPopulation, decodePopulation, economyAt, landYields, wonderStands, type City, type Economy, type MaddisonCountry, type Meta, type PolityRecord, type Wonder } from './board-data.ts';
import { ART_PX, bannerImage, cityImage, districtImage, patternImage, terrainImage, wonderImage, yieldImage, type BannerSpec, type Img } from './art.ts';
import './tiles.css';

export interface TilesHost {
  map: MapLibre;
  base: string;
  year: () => number;
  polities: () => PolityRecord[];
  maddison: () => Promise<Record<string, MaddisonCountry>>;
  openPolity: (k: number) => void;
  onToggle?: (on: boolean) => void;
}

// ---- Lenses ---------------------------------------------------------------------------------------
type LensKey = 'owners' | 'terrain' | 'population' | 'wealth' | 'food' | 'production' | 'gold';
interface Lens { key: LensKey; label: string; title: string; sub: string; ramp?: string[]; lo?: string; hi?: string; glyph: string }
const INFERNO = ['#1b0c41', '#4a0c6b', '#781c6d', '#a52c60', '#cf4446', '#ed6925', '#fb9b06', '#f7d13d', '#fcffa4'];
const BLUES = ['#0b1f3a', '#12386b', '#1f5a9e', '#3f83c9', '#76aee0', '#b9d8f2', '#eef6fc'];
const GREENS = ['#1a2410', '#2f4a17', '#4c7322', '#73a22f', '#a1cb4a', '#d2ec86', '#f4fbd2'];
const AMBERS = ['#22140a', '#4a2a10', '#7a4415', '#b0611c', '#e08a3c', '#f5b979', '#fde3c4'];
const GOLDS = ['#1c1608', '#3f3110', '#6b5316', '#9c7a1c', '#cba43a', '#ead070', '#fff3bf'];
const LENSES: Lens[] = [
  { key: 'owners', label: 'Owners', title: 'Owners', sub: 'Who held each tile this year', glyph: '♜' },
  { key: 'terrain', label: 'Terrain', title: 'Terrain', sub: 'Climate, vegetation and relief', glyph: '▲' },
  { key: 'population', label: 'Population', title: 'Population', sub: 'People per km² (estimate)', ramp: INFERNO, lo: '≤ 0.1 /km²', hi: '≥ 1,000 /km²', glyph: '☻' },
  { key: 'wealth', label: 'Wealth', title: 'Wealth', sub: 'Gold per person a year (estimate)', ramp: BLUES, lo: '≤ 10 g', hi: '≥ 1.2 kg', glyph: '◈' },
  { key: 'food', label: 'Food', title: 'Food', sub: 'Food yield of each tile', ramp: GREENS, lo: '0', hi: '6', glyph: '❦' },
  { key: 'production', label: 'Production', title: 'Production', sub: 'Production yield of each tile', ramp: AMBERS, lo: '0', hi: '4', glyph: '⚒' },
  { key: 'gold', label: 'Gold', title: 'Gold', sub: 'Tile GDP against the median tile', ramp: GOLDS, lo: '0', hi: '8', glyph: '◉' },
];

const LAYERS = ['hex-sea', 'hex-ocean', 'hex-ocean-line', 'hex-terrain', 'hex-tint', 'hex-grid', 'hex-coast', 'hex-city-ground', 'hex-art', 'hex-sel-glow',
  'hex-border-band', 'hex-border', 'hex-city-art', 'hex-district', 'hex-wonder', 'hex-yield', 'hex-city-banner', 'hex-sel'];
const ART_LAYERS = ['hex-art', 'hex-city-ground', 'hex-city-art', 'hex-district', 'hex-wonder', 'hex-city-banner', 'hex-coast'];
const empty = (): FeatureCollection => ({ type: 'FeatureCollection', features: [] });

const hash = (n: number): number => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const fmtYear = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);
const fmtPeople = (v: number): string => (v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : `${Math.round(v)}`);
/** Output is shown as gold. Maddison's GDP is in constant 2011 prices, so one rate converts every era:
 *  the 2011 LBMA average gold price, US$1,571.52 per troy ounce, × 32,150.75 oz per tonne. */
const USD_PER_TONNE = 1571.52 * 32150.75;
const fmtGold = (usd: number): string => {
  const t = usd / USD_PER_TONNE;
  return t >= 100 ? `${Math.round(t).toLocaleString()} t` : t >= 1 ? `${t.toFixed(1)} t` : `${Math.max(1, Math.round(t * 1000)).toLocaleString()} kg`;
};
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Ground texture of a listed hex. */
function groundPattern(b: Board, s: number): string {
  const base = b.base(s), feature = b.feature(s), relief = b.relief[s];
  if (base === LAKE) return 'pat:lake';
  const k = CLASSES[b.koppen[s]]?.code ?? '';
  if (relief === 2) return base === 5 ? 'pat:snow' : base === 3 || base === 4 ? 'pat:rock' : feature === 2 ? 'pat:taiga' : 'pat:grass';
  if (feature === 1) return 'pat:woods';
  if (feature === 2) return 'pat:taiga';
  if (feature === 3) return 'pat:jungle';
  if (feature === 4) return 'pat:marsh';
  if (base === 1) return k.startsWith('A') || k === 'Cfa' || k === 'Cwa' ? 'pat:lush' : 'pat:grass';
  if (base === 2) return k.startsWith('BS') ? 'pat:steppe' : 'pat:plains';
  return ['', 'pat:grass', 'pat:plains', 'pat:desert', 'pat:tundra', 'pat:snow'][base];
}

interface CityState { city: City; pop: number; held: boolean; slot: number; growth?: number; rank: number }
interface District { h: number; kind: string; title: string; label: string; detail: string }

export function initTiles(host: TilesHost) {
  const { map } = host;
  const button = document.getElementById('tiles-btn') as HTMLButtonElement;

  // ---- DOM: controls (top left), legend card (top right), detail panel (right) ----
  const box = document.createElement('section');
  box.id = 'tiles'; box.hidden = true; box.setAttribute('aria-label', 'Tiles lenses');
  box.innerHTML = `<div class="tl-head"><span class="tl-title">Tiles</span><button type="button" class="tl-close" aria-label="Close tiles">×</button></div>
    <p class="tl-status" role="status" aria-live="polite">Loading the board…</p>
    <div class="tl-modes" role="group" aria-label="Lens"></div>
    <label class="tl-check"><input type="checkbox" class="tl-yields"> Yield numbers when zoomed in</label>`;
  const legend = document.createElement('aside');
  legend.id = 'tiles-legend'; legend.hidden = true;
  const panel = document.createElement('aside');
  panel.id = 'tiles-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Tile details');
  document.body.append(box, legend, panel);
  const status = box.querySelector('.tl-status') as HTMLElement;
  const yieldsCheck = box.querySelector('.tl-yields') as HTMLInputElement;
  const modeBox = box.querySelector('.tl-modes') as HTMLElement;

  let active = false, loading: Promise<void> | null = null, board: Board | null = null;
  let maddison: Record<string, MaddisonCountry> = {};
  let ecoNames: { eco: [string, number, number][]; biomes: string[] } | null = null;
  let lens: Lens = LENSES[0];
  let owners: Int32Array | null = null, ownerYear = NaN;
  let food = new Uint8Array(0), production = new Uint8Array(0);
  let economy: Economy | null = null, economyYear = NaN, economyGrid = false;
  const popCache = new Map<number, Float64Array>(), popLoading = new Set<number>();
  let climate: BiomeModel | null = null, modernClass: Uint8Array | null = null, climateYear = NaN;
  let terrainFeatures: Feature[] = [], artBySlot: (Feature | null)[] = [];
  let selected = -1;
  let stateLens: LensKey | null = null;
  let tintState: (string | null)[] = [];
  let valueState = new Float32Array(0);
  const banners = new Map<string, BannerSpec>();
  const images = new Map<string, () => Img | null>();
  let cities = new Map<number, CityState[]>();
  let districts = new Map<number, District[]>();
  let worldUrban = 0, worldPeople = 1, worldGdp = 0, cityCount = 0;

  for (const l of LENSES) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.lens = l.key; b.textContent = l.label; b.title = l.sub;
    b.setAttribute('aria-pressed', String(l.key === lens.key));
    b.addEventListener('click', () => setLens(l.key));
    modeBox.append(b);
  }
  box.querySelector('.tl-close')!.addEventListener('click', () => void toggle(false));
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => void toggle(!active));
  yieldsCheck.addEventListener('change', () => { updateYieldPlates(); });
  panel.addEventListener('click', (event) => {
    const t = (event.target as HTMLElement).closest<HTMLElement>('[data-k],[data-close]');
    if (!t) return;
    if (t.dataset.close !== undefined) { select(-1); return; }
    host.openPolity(Number(t.dataset.k));
  });

  // ---- Loading --------------------------------------------------------------------------------------
  async function load(): Promise<void> {
    const get = async (file: string): Promise<Response> => {
      const r = await fetch(`${host.base}data/${file}`);
      if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
      return r;
    };
    const [b, o, m, mad, eco] = await Promise.all([
      get('hex/board.bin').then((r) => r.arrayBuffer()), get('hex/owners.bin').then((r) => r.arrayBuffer()),
      get('hex/meta.json').then((r) => r.json() as Promise<Meta>), host.maddison(),
      get('ecoregions.json').then((r) => r.json()).catch(() => null),
    ]);
    board = new Board(b, o, m);
    maddison = mad;
    ecoNames = eco;
    // The Biomes lens's climate model, so tile terrain follows the history era (see applyClimate).
    try {
      const [kb, eb] = await Promise.all([get('koppen.bin').then((r) => r.arrayBuffer()), get('ecoregions.bin').then((r) => r.arrayBuffer())]);
      climate = new BiomeModel(kb, eb, eco as EcoMeta);
      climate.update(2026);
      modernClass = new Uint8Array(board.size);
      for (let s = 0; s < board.size; s++) if (board.isLand(s)) { const [lng, lat] = centerLngLat(board.hexes[s]); modernClass[s] = climate.classAt(lng, lat); }
    } catch (error) { console.error('Tiles: climate model unavailable', error); climate = null; }
    food = new Uint8Array(board.size); production = new Uint8Array(board.size);
    for (let s = 0; s < board.size; s++) { const y = landYields(board, s); food[s] = y.food; production[s] = y.production; }
    valueState = new Float32Array(board.size).fill(-1);
    tintState = new Array(board.size).fill(null);
    addLayers(board);
  }

  function addLayers(b: Board): void {
    // Images are drawn from their key the first time a layer asks for them.
    map.setMissingStyleImageResolver((id) => {
      if (map.hasImage(id)) return;
      let img: Img | null = null;
      if (id.startsWith('t:')) img = terrainImage(id);
      else if (id.startsWith('pat:')) img = patternImage(id);
      else if (id.startsWith('city:')) img = cityImage(id);
      else if (id.startsWith('w:')) img = wonderImage(id);
      else if (id.startsWith('d:')) img = districtImage(id);
      else if (id.startsWith('y:')) img = yieldImage(id);
      else if (id.startsWith('cb')) { const spec = banners.get(id); if (spec) img = bannerImage(spec, id.startsWith('cbf:')); }
      else img = images.get(id)?.() ?? null;
      map.addImage(id, img ?? { width: 1, height: 1, data: new Uint8Array(4) }, { pixelRatio: 2 });
    });
    const coast: number[][][] = [];
    terrainFeatures = []; artBySlot = [];
    for (let s = 0; s < b.size; s++) {
      const h = b.hexes[s];
      terrainFeatures.push({ type: 'Feature', id: s, properties: { p: groundPattern(b, s) }, geometry: { type: 'Polygon', coordinates: [ring(h)] } });
      artBySlot.push(artFeature(b, s));
      if (b.base(s) === LAKE) continue;
      let d = 0;
      neighbours(h, (j) => { const t = b.slot[j]; if (t < 0 || !b.isLand(t)) coast.push(edge(h, dirOf(h, j, d))); d++; });
    }
    const terrain = terrainFeatures, art = artBySlot.filter((f): f is Feature => !!f);
    // Offshore water in steps: shallow band, then darker rings out to four hexes.
    const ocean: Feature[] = [];
    const depth = new Map<number, number>();
    let frontier = b.shore.slice();
    for (const h of frontier) depth.set(h, 1);
    for (let d = 2; d <= 4; d++) {
      const next: number[] = [];
      for (const h of frontier) neighbours(h, (j) => { if (b.slot[j] < 0 && !depth.has(j)) { depth.set(j, d); next.push(j); } });
      frontier = next;
    }
    const OCEAN = ['', '#3f8ba5', '#2c6c8d', '#245c7e', '#1f5273'];
    for (const [h, d] of depth) ocean.push({ type: 'Feature', properties: { c: OCEAN[d], d }, geometry: { type: 'Polygon', coordinates: [ring(h)] } });

    const size = ['interpolate', ['exponential', 2], ['zoom'], 3, (0.8 * 8 * 0.98) / ART_PX, 9, (0.8 * 512 * 0.98) / ART_PX] as unknown as number;
    const add = (id: string, data: FeatureCollection | Feature): void => { map.addSource(id, { type: 'geojson', data, maxzoom: 9 } as never); };
    add('hex-sea', { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]] } });
    add('hex-ocean', { type: 'FeatureCollection', features: ocean });
    map.addSource('hex-board', { type: 'geojson', data: { type: 'FeatureCollection', features: terrain }, maxzoom: 9, tolerance: 0 });
    add('hex-coast', { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: coast } });
    add('hex-art', { type: 'FeatureCollection', features: art });
    for (const id of ['hex-borders', 'hex-cities', 'hex-cityhex', 'hex-districts', 'hex-wonders', 'hex-yields', 'hex-sel', 'hex-selarea']) add(id, empty());

    map.addLayer({ id: 'hex-sea', type: 'fill', source: 'hex-sea', paint: { 'fill-color': '#173d5a' } });
    map.addLayer({ id: 'hex-ocean', type: 'fill', source: 'hex-ocean', paint: { 'fill-color': ['get', 'c'], 'fill-antialias': false } });
    map.addLayer({ id: 'hex-ocean-line', type: 'line', source: 'hex-ocean', minzoom: 3.5, filter: ['>=', ['get', 'd'], 2],
      paint: { 'line-color': '#163a55', 'line-width': ['interpolate', ['linear'], ['zoom'], 3.5, 0.3, 7, 1.2], 'line-opacity': 0.7 } });
    map.addLayer({ id: 'hex-terrain', type: 'fill', source: 'hex-board', paint: { 'fill-pattern': ['get', 'p'], 'fill-antialias': false } });
    map.addLayer({ id: 'hex-tint', type: 'fill', source: 'hex-board', paint: { 'fill-color': '#000', 'fill-opacity': 0, 'fill-antialias': false } });
    map.addLayer({ id: 'hex-grid', type: 'line', source: 'hex-board', minzoom: 3.6,
      paint: { 'line-color': 'rgba(30,40,22,.5)', 'line-width': ['interpolate', ['linear'], ['zoom'], 3.6, 0.15, 6, 0.5, 9, 0.9], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 3.6, 0, 4.4, 0.35] } });
    map.addLayer({ id: 'hex-coast', type: 'line', source: 'hex-coast', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#efe3b6', 'line-opacity': 0.8, 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 2, 0.5, 6, 1.6, 9, 4] } });
    map.addLayer({ id: 'hex-city-ground', type: 'fill', source: 'hex-cityhex', paint: { 'fill-pattern': 'pat:city', 'fill-opacity': 0.9 } });
    map.addLayer({ id: 'hex-art', type: 'symbol', source: 'hex-art', minzoom: 4,
      layout: { 'icon-image': ['get', 'i'], 'icon-size': size, 'icon-allow-overlap': true, 'icon-ignore-placement': true },
      paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0, 4.6, 1] } });
    map.addLayer({ id: 'hex-sel-glow', type: 'fill', source: 'hex-selarea', paint: { 'fill-color': '#b8ea6a', 'fill-opacity': 0.32 } });
    map.addLayer({ id: 'hex-border-band', type: 'line', source: 'hex-borders', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'c'], 'line-opacity': 0.42, 'line-blur': 2, 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 3, 2, 9, 18],
        'line-offset': ['interpolate', ['exponential', 2], ['zoom'], 3, 1, 9, 9] } });
    map.addLayer({ id: 'hex-border', type: 'line', source: 'hex-borders', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1, 6, 2.8, 9, 4.5] } });
    map.addLayer({ id: 'hex-city-art', type: 'symbol', source: 'hex-cities', minzoom: 3.6,
      layout: { 'icon-image': ['get', 'i'], 'icon-size': size, 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
    map.addLayer({ id: 'hex-district', type: 'symbol', source: 'hex-districts', minzoom: 5.2,
      layout: { 'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 5.2, 0.7, 8, 1.15] } });
    map.addLayer({ id: 'hex-wonder', type: 'symbol', source: 'hex-wonders', minzoom: 3.5,
      layout: { 'icon-image': ['get', 'i'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 3.5, 0.55, 7, 1], 'icon-allow-overlap': true, 'icon-offset': [14, 12], 'symbol-sort-key': ['-', 0, ['get', 'l']] } });
    map.addLayer({ id: 'hex-yield', type: 'symbol', source: 'hex-yields', minzoom: 5.6,
      layout: { 'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'top', 'icon-offset': [0, 6], 'icon-size': ['interpolate', ['linear'], ['zoom'], 5.6, 0.8, 8, 1.1] } });
    map.addLayer({ id: 'hex-city-banner', type: 'symbol', source: 'hex-cities', minzoom: 2.6,
      layout: { 'icon-image': ['step', ['zoom'], ['get', 'b'], 5.6, ['get', 'bf']] as ExpressionSpecification, 'icon-anchor': 'bottom', 'icon-offset': [0, -8], 'icon-size': ['interpolate', ['linear'], ['zoom'], 3, 0.95, 7, 1.25], 'symbol-sort-key': ['get', 'rank'], 'icon-padding': 2 } });
    map.addLayer({ id: 'hex-sel', type: 'line', source: 'hex-sel', paint: { 'line-color': '#e3f7a8', 'line-width': 2.6, 'line-blur': 0.6 } });
    map.on('moveend', () => { if (active) updateYieldPlates(); });
  }

  // ---- Year -----------------------------------------------------------------------------------------
  let timer = 0, lastApply = 0;
  function schedule(): void {
    if (!active || !board || timer) return;
    const wait = Math.max(0, 160 - (performance.now() - lastApply));
    timer = window.setTimeout(() => requestAnimationFrame(() => { timer = 0; lastApply = performance.now(); apply(); }), wait);
  }
  /** Terrain mark of a land hex, or null for plain ground that gets none. */
  function artFeature(b: Board, s: number): Feature | null {
    if (b.base(s) === LAKE) return null;
    const h = b.hexes[s], relief = b.relief[s], feature = b.feature(s), base = b.base(s);
    const plain = !relief && !feature;
    const farm = plain && (base === 1 || base === 2) && food[s] >= 2 && hash(h * 5) < 0.55;
    if (plain && !farm && !(base === 3 || base === 4 || base === 5)) return null;
    if (plain && !farm && hash(h * 3) < 0.5) return null;
    const snow = base === 5 || b.elevation[s] > 3000 || (relief === 2 && Math.abs(centerLngLat(h)[1]) > 52) ? 1 : 0;
    return { type: 'Feature', properties: { i: `t:${relief}:${feature}:${base}:${Math.floor(hash(h * 7) * 3)}:${snow}${farm ? ':farm' : ''}` }, geometry: { type: 'Point', coordinates: centerLngLat(h) } };
  }

  /** The year whose climate a slider year's terrain uses: the middle of its history era (owner request:
   *  terrain matches the era, not the exact year); outside any era, the year itself. */
  function climateYearFor(year: number): number {
    const era = eraAt(year);
    if (!era) return year;
    return Math.round((Math.max(era.start, -3400) + Math.min(era.end, 2026)) / 2);
  }

  /** Moves tile terrain to the Biomes lens's climate for the year's history era: a hex whose centre has a
   *  different Köppen class than today takes that class's land type (with its yields, texture and marks).
   *  Recomputed only when the era changes. */
  function applyClimate(b: Board, year: number): void {
    if (!climate || !modernClass) return;
    const target = climateYearFor(year);
    if (target === climateYear) return;
    climateYear = target;
    climate.update(target);
    const changed: number[] = [];
    for (let s = 0; s < b.size; s++) {
      if (!modernClass[s]) continue;
      const [lng, lat] = centerLngLat(b.hexes[s]);
      const c = climate.classAt(lng, lat);
      const code = CLASSES[c]?.code;
      let want = c && c !== modernClass[s] && code ? BASE_OF[code] ?? 0 : 0;
      if (want === (b.terrain[s] & 7)) want = 0;
      if (b.baseOverride[s] !== want) { b.baseOverride[s] = want; changed.push(s); }
    }
    if (!changed.length) return;
    for (const s of changed) {
      const y = landYields(b, s); food[s] = y.food; production[s] = y.production;
      terrainFeatures[s].properties = { p: groundPattern(b, s) };
      artBySlot[s] = artFeature(b, s);
    }
    (map.getSource('hex-board') as GeoJSONSource).setData({ type: 'FeatureCollection', features: terrainFeatures });
    (map.getSource('hex-art') as GeoJSONSource).setData({ type: 'FeatureCollection', features: artBySlot.filter((f): f is Feature => !!f) });
    economyYear = NaN;
  }

  function apply(): void {
    const b = board;
    if (!b || !active) return;
    const year = host.year(), records = host.polities();
    applyClimate(b, year);
    if (year !== ownerYear || !owners) {
      owners = b.ownersAt(year, records, owners ?? undefined);
      ownerYear = year;
      drawBorders(b, records);
    }
    ensureEconomy(year);
    paintStates(b, records);
    drawCities(b, records, year);
    drawWonders(b, year);
    updateYieldPlates();
    if (selected >= 0) select(selected);
  }
  /** People per hex for a year from the two nearest population grids, or null while they load. */
  function gridFor(year: number): Float64Array | null {
    const years = board?.meta.popYears;
    if (!board || !years?.length) return null;
    const [y0, y1, t] = bracket(years, year);
    const missing = [y0, y1].filter((y) => !popCache.has(y));
    if (!missing.length) return blendPopulation(popCache.get(y0)!, popCache.get(y1)!, t);
    for (const y of missing) {
      if (popLoading.has(y)) continue;
      popLoading.add(y);
      fetch(`${host.base}data/hex/pop/${y}.bin`).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
        .then((buf) => { popCache.set(y, decodePopulation(buf, board!.size)); popLoading.delete(y); economyYear = NaN; schedule(); })
        .catch((error) => { console.error(`population grid ${y}`, error); });
    }
    return null;
  }
  function ensureEconomy(year: number): void {
    if (!board) return;
    if (economy && economyYear === year && economyGrid) return;
    const grid = gridFor(year);
    if (economy && economyYear === year && !grid) return;
    economy = economyAt(board, year, maddison, food, grid);
    economyYear = year;
    economyGrid = !!grid;
    worldPeople = economy.people.reduce((a, v) => a + v, 0) || 1;
    worldGdp = economy.gdp.reduce((a, v) => a + v, 0);
  }

  /** 0..1 value of a lens on a listed hex, or -1 for none. */
  function lensValue(b: Board, s: number): number {
    if (!b.isLand(s)) return -1;
    switch (lens.key) {
      case 'population': { const d = (economy?.people[s] ?? 0) / rowKm2[Math.floor(b.hexes[s] / COLS)]; return Math.max(0, Math.min(1, (Math.log10(Math.max(0.1, d)) + 1) / 4)); }
      case 'wealth': { const p = economy?.people[s] ?? 0, g = p > 0 ? (economy!.gdp[s] / p) : 0; return g > 0 ? Math.max(0, Math.min(1, (Math.log10(g) - Math.log10(500)) / (Math.log10(60000) - Math.log10(500)))) : -1; }
      case 'food': return food[s] / 6;
      case 'production': return production[s] / 4;
      case 'gold': return (economy?.gold[s] ?? 0) / 8;
      default: return -1;
    }
  }

  function paintStates(b: Board, records: PolityRecord[]): void {
    const source = 'hex-board', tint = lens.key === 'owners';
    for (let s = 0; s < b.size; s++) {
      const want = tint && owners && owners[s] >= 0 ? records[owners[s]]?.c ?? null : null;
      if (tintState[s] !== want) { map.setFeatureState({ source, id: s }, { o: want }); tintState[s] = want; }
    }
    if (lens.ramp) for (let s = 0; s < b.size; s++) {
      const v = Math.round(lensValue(b, s) * 100) / 100;
      if (valueState[s] !== v) { map.setFeatureState({ source, id: s }, { v }); valueState[s] = v; }
    }
    if (stateLens === lens.key) return;
    stateLens = lens.key;
    const choropleth = !!lens.ramp;
    if (lens.key === 'owners') {
      map.setPaintProperty('hex-tint', 'fill-color', ['coalesce', ['feature-state', 'o'], '#000000']);
      map.setPaintProperty('hex-tint', 'fill-opacity', ['case', ['to-boolean', ['feature-state', 'o']], 0.2, 0]);
    } else if (choropleth) {
      const stops: unknown[] = ['interpolate', ['linear'], ['coalesce', ['feature-state', 'v'], -1], -1, '#1a222a', -0.01, '#1a222a'];
      lens.ramp!.forEach((c, k) => stops.push(k / (lens.ramp!.length - 1), c));
      map.setPaintProperty('hex-tint', 'fill-color', stops as never);
      map.setPaintProperty('hex-tint', 'fill-opacity', 1);
    } else map.setPaintProperty('hex-tint', 'fill-opacity', 0);
    for (const id of ART_LAYERS) map.setLayoutProperty(id, 'visibility', choropleth ? 'none' : 'visible');
    map.setPaintProperty('hex-sea', 'fill-color', choropleth ? '#0f2233' : '#173d5a');
    map.setPaintProperty('hex-ocean', 'fill-opacity', choropleth ? 0.35 : 1);
    map.setPaintProperty('hex-border', 'line-opacity', choropleth ? 0.35 : 1);
    map.setPaintProperty('hex-border-band', 'line-opacity', choropleth ? 0 : 0.42);
    map.setPaintProperty('hex-grid', 'line-color', choropleth ? 'rgba(10,14,20,.6)' : 'rgba(30,40,22,.5)');
    renderLegend();
  }

  function drawBorders(b: Board, records: PolityRecord[]): void {
    const lines = new Map<number, number[][][]>();
    for (let s = 0; s < b.size; s++) {
      const o = owners![s];
      if (o < 0) continue;
      const h = b.hexes[s];
      let d = 0;
      neighbours(h, (j) => {
        const dir = dirOf(h, j, d++), t = b.slot[j];
        if (t < 0 || !b.isLand(t) || owners![t] === o) return;
        let list = lines.get(o);
        if (!list) lines.set(o, (list = []));
        list.push(edge(h, dir));
      });
    }
    const features: Feature[] = [];
    for (const [o, list] of lines) features.push({ type: 'Feature', properties: { c: records[o]?.c ?? '#888' }, geometry: { type: 'MultiLineString', coordinates: list } });
    (map.getSource('hex-borders') as GeoJSONSource).setData({ type: 'FeatureCollection', features });
  }

  // ---- Cities, districts, wonders -------------------------------------------------------------------
  function tagFor(b: Board, c: CityState, year: number): string | undefined {
    const near = new Set([c.city.h]); neighbours(c.city.h, (j) => near.add(j));
    if (b.meta.wonders.some((w) => near.has(w.h) && w.k !== 'n' && wonderStands(w, year))) return 'WONDER CITY';
    if (c.rank <= 5) return 'GREAT CITY';
    if (b.coastal[c.slot]) return 'PORT CITY';
    if (b.river(c.slot)) return 'RIVER CITY';
    return undefined;
  }

  function drawCities(b: Board, records: PolityRecord[], year: number): void {
    const era = year < 1500 ? 0 : year < 1870 ? 1 : 2;
    const list: CityState[] = [];
    for (const city of b.meta.cities) {
      const pop = cityPopulation(city, year), s = b.slot[city.h];
      if (!pop || s < 0) continue;
      const before = cityPopulation(city, year - 50);
      const growth = before && !pop.held && !before.held && before.value > 0 ? (pop.value / before.value) ** (1 / 50) - 1 : undefined;
      list.push({ city, pop: pop.value, held: pop.held, slot: s, growth, rank: 0 });
    }
    list.sort((a, c) => c.pop - a.pop);
    list.forEach((c, k) => { c.rank = k + 1; });
    cityCount = list.length;
    worldUrban = list.reduce((a, c) => a + c.pop, 0);
    cities = new Map();
    for (const c of list) { const at = cities.get(c.city.h) ?? []; at.push(c); cities.set(c.city.h, at); }
    districts = new Map();
    const features: Feature[] = [], ground: Feature[] = [], marks: Feature[] = [];
    const taken = new Set(cities.keys());
    for (const [h, here] of cities) {
      const top = here[0], s = top.slot, owner = owners ? owners[s] : -1;
      const colour = owner >= 0 ? records[owner]?.c ?? '#4b5a78' : '#4b5a78';
      const popText = fmtPeople(top.pop);
      const growth = top.growth === undefined ? undefined : `${top.growth < 0 ? '−' : '+'}${Math.abs(top.growth * 100).toFixed(1)}%`;
      const tag = tagFor(b, top, year);
      const area = [h]; neighbours(h, (j) => { if (b.slot[j] >= 0 && b.isLand(b.slot[j])) area.push(j); });
      const sum = (arr: Uint8Array): number => area.reduce((a, j) => a + arr[b.slot[j]], 0);
      const gdp = economy ? area.reduce((a, j) => a + economy!.gdp[b.slot[j]], 0) : 0;
      const stats: [string, string][] = [['gdp', fmtGold(gdp)], ['food', `${sum(food)} food`], ['prod', `${sum(production)} prod.`], ['rank', `#${top.rank}`]];
      const key = `${top.city.n}|${popText}|${growth ?? ''}|${tag ?? ''}|${colour}`;
      if (!banners.has(`cb:${key}`)) {
        banners.set(`cb:${key}`, { name: top.city.n, pop: popText, colour, growth });
        banners.set(`cbf:${key}|${stats.map((x) => x[1]).join(',')}`, { name: top.city.n, pop: popText, colour, growth, tag, stats });
      }
      const tier = top.pop < 40e3 ? 0 : top.pop < 150e3 ? 1 : top.pop < 600e3 ? 2 : top.pop < 3e6 ? 3 : 4;
      features.push({ type: 'Feature', properties: { i: `city:${tier}:${era}`, b: `cb:${key}`, bf: `cbf:${key}|${stats.map((x) => x[1]).join(',')}`, rank: top.rank, h },
        geometry: { type: 'Point', coordinates: centerLngLat(h) } });
      ground.push({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring(h)] } });
      if (top.rank <= 120 || top.pop >= 100e3) {
        const ds = districtsFor(b, top, area, taken);
        districts.set(h, ds);
        for (const d of ds) marks.push({ type: 'Feature', properties: { i: `d:${d.kind}:${d.label}` }, geometry: { type: 'Point', coordinates: centerLngLat(d.h) } });
      }
    }
    (map.getSource('hex-cities') as GeoJSONSource).setData({ type: 'FeatureCollection', features });
    (map.getSource('hex-cityhex') as GeoJSONSource).setData({ type: 'FeatureCollection', features: ground });
    (map.getSource('hex-districts') as GeoJSONSource).setData({ type: 'FeatureCollection', features: marks });
  }

  /** Districts by data rule (docs/TILES.md): market where GDP per person beats the world average,
   *  harbour on a coast, farms where the land around feeds well above the land average. */
  function districtsFor(b: Board, c: CityState, area: number[], taken: Set<number>): District[] {
    const out: District[] = [];
    const free = area.filter((j) => j !== c.city.h && !taken.has(j));
    const claim = (prefer: (j: number) => boolean): number => {
      const j = free.find(prefer) ?? free[0];
      if (j === undefined) return -1;
      free.splice(free.indexOf(j), 1); taken.add(j);
      return j;
    };
    if (economy && worldGdp > 0) {
      const per = economy.people[c.slot] > 0 ? economy.gdp[c.slot] / economy.people[c.slot] : 0, world = worldGdp / worldPeople;
      const ratio = per / world;
      if (ratio >= 1.2) {
        const h = claim(() => true);
        if (h >= 0) out.push({ h, kind: 'market', title: 'Market quarter', label: `Market ×${ratio.toFixed(1)}`, detail: `${ratio.toFixed(1)}× the world's GDP per person (Maddison, present-day borders)` });
      }
    }
    if (b.coastal[c.slot]) {
      const h = claim((j) => b.coastal[b.slot[j]] === 1);
      if (h >= 0) out.push({ h, kind: 'harbor', title: 'Harbour', label: 'Harbour', detail: 'On a sea or lake shore' });
    }
    const avgFood = 1.2;
    const around = area.filter((j) => j !== c.city.h).map((j) => food[b.slot[j]]);
    const mean = around.length ? around.reduce((a, v) => a + v, 0) / around.length : 0;
    if (mean / avgFood >= 1.3) {
      const h = claim((j) => food[b.slot[j]] >= 2);
      if (h >= 0) out.push({ h, kind: 'farms', title: 'Farmland', label: `Farms ×${(mean / avgFood).toFixed(1)}`, detail: `Surrounding tiles yield ${(mean / avgFood).toFixed(1)}× the average land tile's food` });
    }
    return out;
  }

  let wonderKey = '';
  function drawWonders(b: Board, year: number): void {
    const standing = b.meta.wonders.filter((w) => w.h >= 0 && wonderStands(w, year));
    const key = standing.map((w) => w.q).join();
    if (key === wonderKey) return;
    wonderKey = key;
    const seen = new Set<number>(), features: Feature[] = [];
    for (const w of [...standing].sort((a, c) => c.l - a.l)) {
      if (seen.has(w.h)) continue;
      seen.add(w.h);
      features.push({ type: 'Feature', properties: { i: `w:${w.k}`, l: w.l }, geometry: { type: 'Point', coordinates: centerLngLat(w.h) } });
    }
    (map.getSource('hex-wonders') as GeoJSONSource).setData({ type: 'FeatureCollection', features });
  }

  function updateYieldPlates(): void {
    const b = board, source = map.getSource('hex-yields') as GeoJSONSource | undefined;
    if (!b || !active || !source) return;
    if (!yieldsCheck.checked || map.getZoom() < 5.6 || lens.ramp) { source.setData(empty()); return; }
    const bounds = map.getBounds();
    const top = Math.max(0, Math.floor((mercY(Math.min(84, bounds.getNorth())) - Y0) / ROW_STEP) - 1);
    const bottom = Math.min(ROWS - 1, Math.ceil((mercY(Math.max(-84, bounds.getSouth())) - Y0) / ROW_STEP) + 1);
    const left = Math.floor(mercX(bounds.getWest()) / HEX_W) - 1, right = Math.ceil(mercX(bounds.getEast()) / HEX_W) + 1;
    const features: Feature[] = [];
    for (let row = top; row <= bottom && features.length < 4000; row++) for (let c = left; c <= right; c++) {
      const h = row * COLS + (((c % COLS) + COLS) % COLS), s = b.slot[h];
      if (s < 0 || !b.isLand(s)) continue;
      features.push({ type: 'Feature', properties: { i: `y:${food[s]}:${production[s]}:${economy?.gold[s] ?? 0}` }, geometry: { type: 'Point', coordinates: centerLngLat(h) } });
    }
    source.setData({ type: 'FeatureCollection', features });
  }

  // ---- Legend and panel -------------------------------------------------------------------------------
  function setLens(key: LensKey): void {
    lens = LENSES.find((l) => l.key === key)!;
    for (const b of modeBox.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.lens === key));
    apply();
  }
  function renderLegend(): void {
    legend.hidden = !active;
    const bar = lens.ramp ? `<div class="tg-bar" style="background:linear-gradient(90deg,${lens.ramp.join(',')})"></div><div class="tg-ends"><span>${lens.lo}</span><span>${lens.hi}</span></div>` : '';
    legend.innerHTML = `<div class="tg-row"><span class="tg-medal">${lens.glyph}</span><div><div class="tg-title">${lens.title.toUpperCase()}</div><div class="tg-sub">${esc(lens.sub)}</div></div></div>${bar}`;
  }

  const person = (on: boolean, tone: string): string =>
    `<svg viewBox="0 0 10 14" class="tp-person${on ? ' on' : ''}" style="${on ? `fill:${tone}` : ''}"><circle cx="5" cy="3.2" r="2.6"/><path d="M0.6 14 C0.6 8.5 9.4 8.5 9.4 14 Z"/></svg>`;
  function citizens(label: string, share: number, tone: string): string {
    const n = 20, on = Math.max(share > 0 ? 1 : 0, Math.round(share * n));
    const ratio = share >= 0.095 ? `${Math.max(1, Math.round(share * 10))} in 10` : share > 0 ? `1 in ${Math.round(1 / share)}` : 'none';
    return `<div class="tp-cit"><div class="tp-cit-head"><span>${esc(label)}</span><span>${ratio}</span></div><div class="tp-people">${Array.from({ length: n }, (_, k) => person(k < on, tone)).join('')}</div></div>`;
  }

  function select(s: number): void {
    selected = s;
    const b = board;
    if (!b || s < 0) {
      panel.hidden = true;
      (map.getSource('hex-sel') as GeoJSONSource | undefined)?.setData(empty());
      (map.getSource('hex-selarea') as GeoJSONSource | undefined)?.setData(empty());
      return;
    }
    const year = host.year(), records = host.polities();
    ensureEconomy(year);
    const h = b.hexes[s], [lng, lat] = centerLngLat(h);
    const base = b.base(s), feature = b.feature(s), relief = b.relief[s];
    const owner = owners && owners[s] >= 0 ? records[owners[s]] : null;
    const y = landYields(b, s), gold = economy?.gold[s] ?? 0;
    const here = cities.get(h);
    const city = here?.[0];
    const ds = districts.get(h) ?? [];
    const terrainName = base === LAKE ? 'Lake' : [BASE[base], FEATURE[feature], RELIEF[relief]].filter(Boolean).join(' · ');
    const shifted = climate && b.baseOverride[s] ? climate.classAt(lng, lat) : 0;
    const kc = CLASSES[shifted || b.koppen[s]];
    const eco = ecoNames && b.eco[s] ? ecoNames.eco[b.eco[s] - 1] : null;
    const people = economy?.people[s] ?? 0, gdp = economy?.gdp[s] ?? 0;
    const ownerLine = owner ? `<button type="button" class="tp-owner" data-k="${owner.k}"><i style="background:${owner.c}"></i>${esc(owner.n)}</button>` : 'No polity on record';
    let html = `<button type="button" class="tp-x" data-close aria-label="Close">×</button>`;
    if (city) {
      const tag = tagFor(b, city, year);
      html += `<div class="tp-top"><h2>${esc(city.city.n.toUpperCase())}</h2>${tag ? `<span class="tp-badge">${tag}</span>` : ''}</div>
        <div class="tp-sub">${ownerLine} · ${esc(city.city.c ?? '')} · ${fmtYear(year)}</div>
        <div class="tp-sec">CITIZENS · CITY DWELLERS</div>
        <div class="tp-pop"><b>${fmtPeople(city.pop)}</b><span>${city.held ? `last recorded in ${fmtYear(city.city.p[city.city.p.length - 2])}` : 'people in the city'}${people > city.pop * 1.05 ? ` · ≈ ${fmtPeople(people)} on the whole tile` : ''}</span></div>
        ${citizens(`${city.city.n} tile`, Math.min(1, city.pop / Math.max(city.pop, people)), '#f0c75a')}
        ${citizens('Whole world', worldUrban / worldPeople, '#5fd0b0')}
        <div class="tp-sec">DISTRICTS</div>
        ${ds.length ? ds.map((d) => `<div class="tp-dist"><span class="tp-medal ${d.kind}"></span><div><b>${esc(d.title)}</b><span>${esc(d.detail)}</span></div></div>`).join('') : '<p class="tp-muted">No district rule met this year.</p>'}
        ${sparkline(city.city, year)}`;
      if (here!.length > 1) html += `<p class="tp-muted">Also on this tile: ${here!.slice(1).map((c) => `${esc(c.city.n)} (${fmtPeople(c.pop)})`).join(', ')}</p>`;
    } else {
      html += `<div class="tp-top"><h2>${esc(terrainName.toUpperCase())}</h2></div><div class="tp-sub">${ownerLine} · ${fmtYear(year)}</div>
        ${base !== LAKE ? `<div class="tp-pop"><b>${fmtPeople(people)}</b><span>people on the tile (estimate)</span></div>` : ''}`;
    }
    const wonders = b.meta.wonders.filter((w) => w.h === h);
    if (wonders.length) html += `<div class="tp-sec">WONDERS</div>${wonders.map((w) => wonderHtml(w, year)).join('')}`;
    html += `<div class="tp-sec">THE LAND</div><dl>
      ${base !== LAKE ? `<dt>Yields</dt><dd><span class="tp-y f">${y.food}</span> food <span class="tp-y p">${y.production}</span> production <span class="tp-y g">${gold}</span> gold</dd>` : ''}
      ${base !== LAKE && economy ? `<dt>Output</dt><dd>≈ ${fmtGold(gdp)} of gold a year (estimate)</dd>` : ''}
      ${city ? `<dt>Terrain</dt><dd>${esc(terrainName)}</dd>` : ''}
      ${base !== LAKE ? `<dt>Elevation</dt><dd>≈ ${b.elevation[s].toLocaleString()} m</dd>` : ''}
      ${kc ? `<dt>Climate</dt><dd>${kc.code} · ${esc(kc.name)} (${shifted ? `${eraAt(year)?.label ?? fmtYear(year)}, Biomes lens model` : 'modern'})</dd>` : ''}
      ${eco ? `<dt>Ecoregion</dt><dd>${esc(eco[0])}</dd>` : ''}
      <dt>Water</dt><dd>${[b.river(s) ? 'River' : '', b.coastal[s] ? 'Coast' : ''].filter(Boolean).join(' · ') || 'Inland'}</dd>
      <dt>Area</dt><dd>≈ ${Math.round(rowKm2[Math.floor(h / COLS)]).toLocaleString()} km² · ${lat.toFixed(1)}°, ${lng.toFixed(1)}°</dd></dl>
      ${base !== LAKE ? `<details class="tp-why"><summary>How the yields are worked out</summary><ul>${y.why.map((w) => `<li>${esc(w)}</li>`).join('')}<li>Gold: this tile's estimated output (${economy ? fmtGold(gdp) : '—'} a year) against the median tile this year (${economy ? fmtGold(economy.median) : '—'}); each doubling is +1. Output = people × the modern country's GDP per person (Maddison, 2011 prices), turned into gold at the 2011 price.</li><li>People: ${economyGrid ? 'population grid for this year (Stadestér, built on HYDE), interpolated between grid years; never fewer than the recorded cities on the tile' : 'still loading the population grid; meanwhile the modern country’s population (Maddison) spread over its tiles by food and area'}.</li></ul></details>` : ''}
      <p class="tp-src">Population: Stadestér grids built on HYDE 3.x · Cities: Reba, Reitsma &amp; Seto 2016 · Output: Maddison Project 2023 GDP per person, as gold at the 2011 price · Climate: Köppen–Geiger · Ecoregions: RESOLVE · Elevation: AWS Terrain Tiles · Wonders: Wikidata</p>`;
    panel.innerHTML = html;
    panel.hidden = false;
    const area = [h, ...ds.map((d) => d.h)];
    (map.getSource('hex-sel') as GeoJSONSource).setData({ type: 'FeatureCollection', features: area.map((j) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring(j) } })) });
    (map.getSource('hex-selarea') as GeoJSONSource).setData({ type: 'FeatureCollection', features: city ? area.map((j) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring(j)] } })) : [] });
  }

  function sparkline(city: City, year: number): string {
    const pts: [number, number][] = [];
    for (let i = 0; i < city.p.length; i += 2) pts.push([city.p[i], city.p[i + 1] * 1000]);
    const x1 = 2026, x0 = Math.min(Math.max(-3500, pts[0][0] - Math.max(30, (x1 - pts[0][0]) * 0.08)), year - 20), ymax = Math.max(...pts.map((p) => p[1]));
    const X = (x: number): number => 4 + ((x - x0) / (x1 - x0)) * 292, Y = (v: number): number => 52 - ((Math.log10(Math.max(1e3, v)) - 3) / (Math.log10(Math.max(1e4, ymax)) - 3)) * 46;
    const path = pts.map(([x, v], k) => `${k ? 'L' : 'M'}${X(x).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const nowX = X(Math.min(x1, Math.max(x0, year)));
    return `<div class="tp-sec">POPULATION THROUGH TIME</div><svg class="tp-spark" viewBox="0 0 300 62" role="img" aria-label="Population of ${esc(city.n)} through time, log scale">
      <line x1="${nowX}" x2="${nowX}" y1="2" y2="54" class="now"/><path d="${path}"/>${pts.map(([x, v]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="1.6"/>`).join('')}
      <text x="4" y="61">${fmtYear(x0)}</text><text x="296" y="61" text-anchor="end">2026</text><text x="4" y="9">${fmtPeople(ymax)}</text></svg>`;
  }
  function wonderHtml(w: Wonder, year: number): string {
    const kind = w.k === 'a' ? 'Seven Wonders of the Ancient World' : w.k === 'n' ? 'Natural World Heritage' : 'Cultural World Heritage';
    const when = w.k === 'n' ? '' : ` · built ${w.s !== undefined ? fmtYear(w.s) : '?'}${w.e !== undefined ? `, gone ${fmtYear(w.e)}` : ''}`;
    const standing = wonderStands(w, year) ? '' : ' (not standing this year)';
    const link = w.a ? `<a href="https://en.wikipedia.org/wiki/${encodeURIComponent(w.a)}" target="_blank" rel="noopener">${esc(w.n)}</a>` : esc(w.n);
    return `<div class="tp-dist"><span class="tp-medal wonder"></span><div><b>${link}</b><span>${kind}${when}${standing}</span></div></div>`;
  }

  // ---- Public ---------------------------------------------------------------------------------------
  async function toggle(on: boolean): Promise<void> {
    if (on === active) return;
    active = on;
    button.setAttribute('aria-pressed', String(on));
    box.hidden = !on;
    legend.hidden = !on;
    if (!on) panel.hidden = true;
    host.onToggle?.(on);
    if (on) {
      status.hidden = false;
      status.textContent = 'Loading the board…';
      try {
        loading ??= load();
        await loading;
      } catch (error) {
        console.error(error);
        status.textContent = `Could not load the tiles (${(error as Error).message}).`;
        loading = null;
        return;
      }
      if (!active) return;
      status.hidden = true;
    }
    for (const id of LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    if (on) { stateLens = null; apply(); }
  }

  return {
    active: (): boolean => active,
    toggle,
    setYear: (): void => schedule(),
    /** Handles a map click while the board is shown; returns true when it did. */
    click(event: MapMouseEvent): boolean {
      if (!active || !board) return false;
      const h = hexAt(event.lngLat.lng, event.lngLat.lat);
      select(h >= 0 ? board.slot[h] : -1);
      return true;
    },
  };
}

/** Direction 0..5 (E, W, NE, NW, SE, SW) from hex h to its neighbour j. */
function dirOf(h: number, j: number, fallback: number): number {
  const rh = Math.floor(h / COLS), rj = Math.floor(j / COLS);
  let dc = (j % COLS) - (h % COLS);
  if (dc > 1) dc -= COLS;
  if (dc < -1) dc += COLS;
  const dr = rj - rh, odd = rh & 1;
  if (dr === 0) return dc > 0 ? 0 : 1;
  const right = odd ? dc === 1 : dc === 0;
  if (dr < 0) return right ? 2 : 3;
  if (dr > 0) return right ? 4 : 5;
  return fallback;
}
