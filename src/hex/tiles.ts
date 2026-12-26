/**
 * The Tiles view: the regular map's year shown as a hex board built from real data (docs/TILES.md).
 * Terrain from Köppen climate, ecoregions and elevation; borders from the polity shapes of the slider
 * year; cities from Reba et al. 2016; wonders by a published Wikidata rule; food, production and wealth
 * yields from land, rivers, coasts and Maddison GDP. Toggled by the Tiles button in the top bar.
 * The look follows the owner's reference video (painterly strategy-map style); all art is our own.
 */
import { pulledTiles } from '../pulls.ts';
import { inside, layTiles, recordsById } from '../shared-world.ts';
import { realRecords } from '../world-records.ts';
import type { Map as MapLibre, MapMouseEvent, GeoJSONSource, ExpressionSpecification } from 'maplibre-gl';
import type { FeatureCollection, Feature } from 'geojson';
import { BiomeModel, CLASSES, type EcoMeta } from '../biomes';
import { eraAt } from '../history-eras';
import { centerLngLat, COLS, edge, hexAt, neighbours, ring, rowKm2, mercX, mercY, ROW_STEP, Y0, HEX_W, ROWS } from './grid.ts';
import { BASE, BASE_OF, Board, USD_PER_GOLD, FEATURE, LAKE, RELIEF, blendPopulation, bracket, cityPopulation, decodePopulation, landYields, wonderStands, type City, type MaddisonCountry, type Meta, type PolityRecord, type Wonder } from './board-data.ts';
import { citiesWith, type CityTiles } from './cities.ts';
import type { StreetTown } from '../edit.ts';
import { layTowns, townsAt } from '../shared-world.ts';
import { visitButton, wireVisits } from '../street/link.ts';
import { DEPOSITS, depositsAt, layDeposits, type Found } from './deposits.ts';
import { depositImage } from './deposit-art.ts';
import { iconSwitch, onIconStyle } from './icon-switch.ts';
import { CITY_TIERS, cityTier, fmtYield, tileYields, type HolderTotals, type TileYields } from './yields.ts';
import { sheetFigures } from './armies.ts';
import { ART_PX, bannerImage, patternImage, terrainImage, wonderImage, yieldImage, type BannerSpec, type Img } from './art.ts';
import { loadHex, populationFor, populationNow } from './store.ts';
import { world } from './world.ts';
import { artKey, bareKey, groundPattern, hash } from './ground.ts';
import { cityImage, quarterImage } from './detail.ts';
import { cityTierOf, mannerAt, ageOf, cityKey, guessedTown, quarterKey, quarterName, quartersOf, quarterWhy, roadsOf, type QuarterKind } from './sprawl.ts';
import { ARMS, tileEconomy, type PolityTotals, type Research, type ResearchedEconomy } from './research.ts';
import { overlords } from './puppets.ts';
import { addOccupationLayers, occupationPatches, shapeLoader, withDrawn, type Change } from './occupation.ts';
import { NOBODY, polityId, type Branch } from '../edit';
import { BASE_HAPPINESS, happinessBar, tileHappiness, type HappinessIndex } from './happiness.ts';
import { tbdHtml } from '../tbd.ts';
import { liftCover, liftWhenDrawn, showCover } from '../view-cover.ts';
import { statStripHtml, type Stat } from '../stat-strip.ts';
import { resourceAt, resourceLabel, resourceTitle } from '../resource-values.ts';
import { RISE, createBoard3d, tiltAt, type Board3D } from './board3d.ts';
import { MANNERS, TOWN, packTown } from './board3d-build.ts';
import './tiles.css';

export interface TilesHost {
  map: MapLibre;
  base: string;
  year: () => number;
  polities: () => PolityRecord[];
  maddison: () => Promise<Record<string, MaddisonCountry>>;
  openPolity: (k: number) => void;
  /** Records the map should stop drawing: `hidden` borders (redrawn merged), `gone` names too. */
  merged: (hidden: number[], gone: number[]) => void;
  polityLens: () => boolean;
  /** The banners have settled: the names around them can choose their places. */
  named?: () => void;
  onToggle?: (on: boolean) => void;
  /** Edit mode: whether it is on, the current alt-history branch, and a way to change its tile edits. */
  edit?: { active(): boolean; branch(): Branch | null; change(fn: (branch: Branch) => void): Promise<void> };
}

// ---- Lenses ---------------------------------------------------------------------------------------
type LensKey = 'owners' | 'terrain' | 'population' | 'wealth' | 'food' | 'production' | 'gold' | 'resources' | 'luxuries' | 'influence' | 'troops';
interface Lens { key: LensKey; label: string; title: string; sub: string; ramp?: string[]; lo?: string; hi?: string; glyph: string }
const INFERNO = ['#1b0c41', '#4a0c6b', '#781c6d', '#a52c60', '#cf4446', '#ed6925', '#fb9b06', '#f7d13d', '#fcffa4'];
const BLUES = ['#0b1f3a', '#12386b', '#1f5a9e', '#3f83c9', '#76aee0', '#b9d8f2', '#eef6fc'];
const GREENS = ['#1a2410', '#2f4a17', '#4c7322', '#73a22f', '#a1cb4a', '#d2ec86', '#f4fbd2'];
const AMBERS = ['#22140a', '#4a2a10', '#7a4415', '#b0611c', '#e08a3c', '#f5b979', '#fde3c4'];
const VIOLETS = ['#170f26', '#33204f', '#573486', '#8250bd', '#ab7fe0', '#d3b7f5', '#f5ecff'];
const REDS = ['#200c0c', '#4a1614', '#7d231d', '#b23a2c', '#dd6a4f', '#f3a58a', '#fde2d6'];
const GOLDS = ['#1c1608', '#3f3110', '#6b5316', '#9c7a1c', '#cba43a', '#ead070', '#fff3bf'];
const LENSES: Lens[] = [
  { key: 'owners', label: 'Polities', title: 'Polities', sub: 'Who held each tile this year', glyph: '♜' },
  { key: 'terrain', label: 'Terrain', title: 'Terrain', sub: 'Climate, vegetation and relief', glyph: '▲' },
  { key: 'population', label: 'Population', title: 'Population', sub: 'People per km² (estimate)', ramp: INFERNO, lo: '≤ 0.1 /km²', hi: '≥ 1,000 /km²', glyph: '☻' },
  { key: 'wealth', label: 'Per person', title: 'Wealth per person', sub: 'Wealth per person a year (grams of gold, estimate)', ramp: BLUES, lo: '≤ 10 g', hi: '≥ 1.2 kg', glyph: '◈' },
  { key: 'food', label: 'Food', title: 'Food', sub: 'Land, rivers and resources, by era and nearby cities (game estimate)', ramp: GREENS, lo: '0', hi: '8+', glyph: '❦' },
  { key: 'production', label: 'Production', title: 'Production', sub: 'Land and resources worked by the people there, by era and nearby cities (game estimate)', ramp: AMBERS, lo: '0', hi: '8+', glyph: '⚒' },
  { key: 'gold', label: 'Wealth', title: 'Wealth', sub: 'Wealth a year: the tile\'s output (1 = 1 kg of gold)', ramp: GOLDS, lo: '≤ 1', hi: '≥ 1M', glyph: '◉' },
  { key: 'resources', label: 'Resources', title: 'Resources', sub: 'Green food, red strategic, violet luxury; each from the year it was worked (approximate)', glyph: '◆' },
  { key: 'luxuries', label: 'Luxuries', title: 'Luxuries', sub: 'City trade and luxury resources (game estimate)', ramp: VIOLETS, lo: '0', hi: '4+', glyph: '✦' },
  { key: 'influence', label: 'Influence', title: 'Influence', sub: 'How far each holder\'s cities reach over its land (game estimate)', ramp: BLUES, lo: '0%', hi: '100%', glyph: '★' },
  { key: 'troops', label: 'Troops', title: 'Troops', sub: 'Soldiers stationed on each tile (known totals where recorded, else a game estimate)', ramp: REDS, lo: '≤ 1', hi: '≥ 50K', glyph: '⚔' },
];

const LAYERS = ['hex-sea', 'hex-ocean', 'hex-ocean-line', 'hex-terrain', 'hex-tint', 'hex-grid', 'hex-coast', 'hex-river', 'hex-art', 'hex-road-edge', 'hex-road', 'hex-sel-glow',
  'hex-puppet-line', 'hex-border-band', 'hex-border', 'hex-city-art', 'hex-district', 'hex-3d', 'hex-resource', 'hex-wonder', 'hex-yield', 'hex-city-banner', 'hex-sel'];
const ART_LAYERS = ['hex-resource', 'hex-art', 'hex-river', 'hex-road-edge', 'hex-road', 'hex-city-art', 'hex-district', 'hex-wonder', 'hex-city-banner', 'hex-coast'];
/** From this zoom the board's pictures are the sharp, detailed ones. */
const CLOSE_UP = 6;
/** The flat pictures the 3D board replaces; they fade from view a little after it rises. */
const FLAT_ONLY = ['hex-art', 'hex-road-edge', 'hex-road', 'hex-city-art', 'hex-district'];
/** A road through tile centres, its corners rounded. */
function bend(line: number[]): number[][] {
  let pts = line.map((h) => centerLngLat(h) as number[]);
  if (pts.some((p, i) => i && Math.abs(p[0] - pts[i - 1][0]) > 180)) pts = pts.map(([x, y]) => [x < 0 ? x + 360 : x, y]);
  for (let round = 0; round < 3 && pts.length > 2; round++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) { const [a, z] = [pts[i], pts[i + 1]]; next.push([a[0] * 0.75 + z[0] * 0.25, a[1] * 0.75 + z[1] * 0.25], [a[0] * 0.25 + z[0] * 0.75, a[1] * 0.25 + z[1] * 0.75]); }
    next.push(pts[pts.length - 1]); pts = next;
  }
  return pts;
}
const empty = (): FeatureCollection => ({ type: 'FeatureCollection', features: [] });

const fmtYear = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);
const fmtPeople = (v: number): string => (v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : `${Math.round(v)}`);
/** Wealth amounts (1 wealth = 1 kg of gold a year, see USD_PER_GOLD): 840, 21.7K, 1.4M. */
const fmtGold = (kg: number): string => (kg >= 1e6 ? `${(kg / 1e6).toFixed(kg >= 1e7 ? 0 : 1)}M` : kg >= 1e3 ? `${(kg / 1e3).toFixed(kg >= 1e4 ? 0 : 1)}K` : `${Math.round(kg)}`);
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** `pop` is the recorded city figure where there is one, else the tile's estimated people (`estimate`). */
interface CityState { city: City; pop: number; held: boolean; estimate: boolean; great: boolean; slot: number; growth?: number; rank: number }
interface District { h: number; kind: QuarterKind; title: string; detail: string; city: string }

export function initTiles(host: TilesHost) {
  const { map } = host;
  const button = document.getElementById('tiles-btn') as HTMLButtonElement;

  // ---- DOM: lenses (in the top bar's dropdown), legend card (top left), detail panel (right) ----
  const mapButton = document.getElementById('map-btn') as HTMLButtonElement;
  const modeBox = document.getElementById('tile-lenses') as HTMLElement;
  const mapLenses = document.querySelector('.lens-switch') as HTMLElement;
  const legend = document.createElement('aside');
  legend.id = 'tiles-legend'; legend.hidden = true;
  const panel = document.createElement('aside');
  panel.id = 'tiles-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Tile details');
  legend.setAttribute('aria-live', 'polite');
  document.body.append(legend, panel);
  onIconStyle(() => { for (const d of DEPOSITS) if (map.hasImage(`r:${d.id}`)) map.updateImage(`r:${d.id}`, depositImage(`r:${d.id}`)!); map.triggerRepaint(); });
  const yieldsCheck = document.createElement('input');
  yieldsCheck.type = 'checkbox';

  let active = false, loading: Promise<void> | null = null, board: Board | null = null;
  let maddison: Record<string, MaddisonCountry> = {};
  let ecoNames: { eco: [string, number, number][]; biomes: string[] } | null = null;
  let lens: Lens = LENSES[0];
  let owners: Int32Array | null = null, ownerKey = '';
  let food: Uint8Array = new Uint8Array(0), production: Uint8Array = new Uint8Array(0);
  let economy: ResearchedEconomy | null = null, economyYear = NaN, economyGrid = false;
  let research: Research | null = null;
  let geographicNames: Record<string, string> = {};
  let cityTiles: CityTiles | null = null;
  let filledMoods: HappinessIndex = new Map();
  let climate: BiomeModel | null = null, modernClass: Uint8Array | null = null, climateYear = NaN;
  let terrainFeatures: Feature[] = [], artBySlot: (Feature | null)[] = [];
  let selected = -1;
  let stateLens: LensKey | null = null;
  let tintState: (string | null)[] = [];
  let valueState = new Float32Array(0);
  const banners = new Map<string, BannerSpec>();
  const images = new Map<string, () => Img | null>();
  let cities = new Map<number, CityState[]>();
  let districts = new Map<number, District[]>(), districtAt = new Map<number, District>(), covered = new Set<number>();
  /** Districts by city for one year: a game's moving borders must not reshuffle them. */
  let planned = new Map<number, ReturnType<typeof quartersOf>>(), plannedYear = NaN;
  // ---- Yields (docs/YIELDS.md): worked out again when the year, the owners or the population grid change ----
  let laid: ReturnType<typeof layDeposits> = [], deposits = new Map<number, Found>(), depositYear = NaN;
  let yields: TileYields | null = null, yieldsKey = '', yieldsAt = 0, holderOf = new Map<string, number>(), holders: Int32Array | null = null;
  /** Army sizes from the polity sheet's own sources, by polity id, for one year. */
  let sheetTroops = new Map<string, number>(), sheetYear = NaN;
  /** Close up the tiles are real ground (board3d.ts); null where the browser cannot draw it. */
  /** Cities built up in Street, by tile (src/shared-world.ts). */
  let raised = new Map<number, StreetTown>();
  let solid: Board3D | null = null, roadLines: number[][][] = [], roadAge = 0, townOf = new Map<number, number>(), entered = false;
  let worldUrban = 0, worldPeople = 1, worldGdp = 0, cityCount = 0;

  for (const l of LENSES) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.lens = l.key; b.innerHTML = `<img src="${import.meta.env.BASE_URL}ui/styles/tiles-${l.key}.jpg" alt="">${l.label}`; b.title = l.sub;
    b.setAttribute('aria-pressed', String(l.key === lens.key));
    b.addEventListener('click', () => setLens(l.key));
    modeBox.append(b);
  }
  const yieldsLabel = document.createElement('label');
  yieldsLabel.className = 'tl-check';
  yieldsLabel.append(yieldsCheck, 'Yield numbers when zoomed in');
  modeBox.append(yieldsLabel);
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => void toggle(true));
  mapButton.addEventListener('click', () => void toggle(false));
  yieldsCheck.addEventListener('change', () => { updateYieldPlates(); });
  wireVisits(panel);
  panel.addEventListener('click', (event) => {
    const t = (event.target as HTMLElement).closest<HTMLElement>('[data-k],[data-close],[data-edit]');
    if (!t) return;
    if (t.dataset.close !== undefined) { select(-1); return; }
    if (t.dataset.edit) { void editAction(t.dataset.edit); return; }
    host.openPolity(Number(t.dataset.k));
  });

  // ---- Edit mode: painted tiles and capitals (docs/TILES.md, "Edit") ------------------------------
  let editVersion = 0, paintOwner: string | null = null;
  /** Apply the branch's painted tiles to a year's history owners: a tile painted for a polity belongs to it from the
   *  year it was painted on, in every year that polity exists. A world kept to an area has nobody outside it. */
  function applyPaint(b: Board, year: number, records: PolityRecord[], out: Int32Array): Int32Array {
    const branch = host.edit?.branch(), area = branch?.bounds?.area;
    if (area) for (let s = 0; s < out.length; s++) if (out[s] >= 0) { const [x, y] = centerLngLat(b.hexes[s]); if (!inside(area, x, y)) out[s] = -1; }
    return layTiles(b, year, records, branch?.tiles, out);
  }
  /** Land tiles a polity identity holds under the given owners (polity record per tile). */
  function tilesOfPolity(b: Board, records: PolityRecord[], own: Int32Array, id: string): number[] {
    const out: number[] = [];
    for (let s = 0; s < own.length; s++) if (own[s] >= 0 && b.isLand(s) && polityId(records[own[s]]) === id) out.push(s);
    return out;
  }
  const isCapital = (h: number, ownerK: number, records: PolityRecord[]): boolean => {
    const capitals = host.edit?.branch()?.capitals, p = records[ownerK];
    return !!capitals && !!p && capitals[polityId(p)] === h;
  };
  async function editAction(action: string): Promise<void> {
    const b = board, s = selected, edit = host.edit;
    if (!b || s < 0 || !edit) return;
    const h = b.hexes[s], records = host.polities(), year = host.year();
    const chosen = (panel.querySelector('[data-edit-owner]') as HTMLSelectElement | null)?.value ?? '';
    if (action === 'give' && chosen) await edit.change((br) => { (br.tiles ??= {})[String(h)] = { o: chosen, y: year }; });
    if (action === 'reset') await edit.change((br) => { if (br.tiles) delete br.tiles[String(h)]; if (br.happiness) delete br.happiness[String(h)]; });
    if (action === 'mood' || action === 'mood-all') {
      const v = Number((panel.querySelector('[data-edit-mood]') as HTMLInputElement | null)?.value ?? NaN);
      if (!Number.isFinite(v)) return;
      const mine = action === 'mood' || !owners || owners[s] < 0 ? [s] : tilesOfPolity(b, records, owners, polityId(records[owners[s]]));
      await edit.change((br) => { for (const t of mine) (br.happiness ??= {})[String(b.hexes[t])] = { v, y: year }; });
    }
    if (action === 'paint') { paintOwner = paintOwner ? null : chosen || null; select(s); return; }
    if (action === 'capital' && owners && owners[s] >= 0) {
      const id = polityId(records[owners[s]]);
      await edit.change((br) => { (br.capitals ??= {})[id] = h; });
    }
  }
  /** The edit section of the tile panel (edit mode on, no campaign running). */
  function editHtml(b: Board, s: number, year: number, records: PolityRecord[], city: boolean): string {
    if (!host.edit?.active() || world.override) return '';
    const h = b.hexes[s], painted = host.edit.branch()?.tiles?.[String(h)];
    const byId = recordsById(year, records);
    const current = owners && owners[s] >= 0 ? polityId(records[owners[s]]) : '';
    const options = [...byId.entries()].map(([id, k]) => [id, records[k].n] as const).sort((a, c) => a[1].localeCompare(c[1]));
    const pick = paintOwner ?? current;
    const mood = tileHappiness(host.edit.branch()?.happiness, h, year, filledMoods) ?? BASE_HAPPINESS, set = !!host.edit.branch()?.happiness?.[String(h)];
    const holder = owners && owners[s] >= 0 ? records[owners[s]].n : '';
    return `<div class="tp-sec">ALT-HISTORY EDIT</div>
      <label class="tp-edit">Give this tile to <select data-edit-owner>${options.map(([id, n]) => `<option value="${esc(id)}"${id === pick ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <div class="tp-edit-btns"><button type="button" data-edit="give">Give tile</button>
      <button type="button" data-edit="paint">${paintOwner ? 'Stop painting' : 'Paint tiles'}</button>
      ${painted || set ? '<button type="button" data-edit="reset">Reset tile</button>' : ''}
      ${city && owners && owners[s] >= 0 ? `<button type="button" data-edit="capital">Make capital of ${esc(records[owners[s]].n)}</button>` : ''}</div>
      <label class="tp-edit">Happiness <output>${mood}%</output><input type="range" min="0" max="100" step="5" value="${mood}" data-edit-mood oninput="this.previousElementSibling.textContent = this.value + '%'"></label>
      <div class="tp-edit-btns"><button type="button" data-edit="mood">Set this tile</button>
      ${holder ? `<button type="button" data-edit="mood-all">Set all of ${esc(holder)}</button>` : ''}</div>
      <p class="tp-muted">${paintOwner ? `Painting: each tile you click goes to ${esc(records[byId.get(paintOwner) ?? -1]?.n ?? paintOwner)}. ` : ''}A painted tile belongs to that polity from ${fmtYear(year)} on, in every year it exists.${painted ? ` This tile was painted in ${fmtYear(painted.y)}.` : ''}</p>`;
  }
  /** Painted tiles on the regular map, as territory in their new owner's colour (src/hex/occupation.ts). */
  const shapeOf = withDrawn(shapeLoader(host.base), host.polities), shapeCache = new Map();
  let patchTicket = 0;
  async function updateEditPatches(): Promise<void> {
    const ticket = ++patchTicket;
    const tiles = host.edit?.branch()?.tiles;
    if (!tiles && !map.getSource('ed-patch')) return;
    const data = await loadHex(host.base, host.maddison);
    const b = data.board, year = host.year(), records = host.polities();
    addOccupationLayers(map, 'ed-patch', host.polityLens());
    const changes = new Map<number, Change>();
    let before: Int32Array = new Int32Array(0);
    if (tiles && !world.override) {
      const byId = recordsById(year, records);
      before = b.ownersAt(year, records);
      const pulled = pulledTiles(host.edit!.branch()?.pulls, year);
      for (const [hex, e] of Object.entries(tiles)) {
        const k = byId.get(e.o), s = b.slot[Number(hex)];
        if (year < e.y || s < 0 || pulled.get(Number(hex)) === e.o) continue;
        if (e.o === NOBODY) { if (before[s] >= 0) changes.set(s, { key: NOBODY, colour: '#d8cba7', core: 1 }); continue; }
        if (k === undefined || before[s] === k) continue;
        changes.set(s, { key: e.o, colour: records[k].c, core: 1 });
      }
    }
    const home = (id: string): number[] => records.filter((p) => !p.g && p.s <= year && year <= p.e && polityId(p) === id).map((p) => p.k);
    const result = await occupationPatches(b, before, changes, records, shapeOf, home, shapeCache);
    if (ticket !== patchTicket) return;
    (map.getSource('ed-patch') as GeoJSONSource).setData({ type: 'FeatureCollection', features: result.patches });
    host.merged(result.hidden, result.gone);
  }

  /** Owner keys: history uses polity record k (-1 none); a mode override uses its own keys (0 none). */
  const owned = (o: number): boolean => (world.override ? o > 0 : o >= 0);
  const colourOf = (o: number, records: PolityRecord[]): string => world.override?.colour(o) ?? records[headRecord.get(o) ?? o]?.c ?? '#888';
  /** History puppets of the shown year: member record -> its overlord's record. */
  let headRecord = new Map<number, number>(), headYear = NaN;
  function updatePuppets(year: number, records: PolityRecord[]): void {
    if (year === headYear) return;
    headYear = year;
    const heads = overlords(year, records), byId = recordsById(year, records);
    headRecord = new Map();
    for (const p of records) {
      if (p.g || p.s > year || p.e < year) continue;
      const head = heads.get(polityId(p)), k = head === undefined ? undefined : byId.get(head);
      if (k !== undefined) headRecord.set(p.k, k);
    }
  }
  /** The owner a tile's owner answers to: its overlord, or itself. */
  const familyOf = (o: number): number => (world.override ? world.override.overlord?.(o) || o : headRecord.get(o) ?? o);
  world.onChange(() => { ownerKey = ''; schedule(); });

  // ---- Loading --------------------------------------------------------------------------------------
  async function load(): Promise<void> {
    const get = async (file: string): Promise<Response> => {
      const r = await fetch(`${host.base}data/${file}`);
      if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
      return r;
    };
    const data = await loadHex(host.base, host.maddison);
    const b = data.board;
    maddison = data.maddison;
    ecoNames = data.eco;
    research = data.research;
    geographicNames = data.names;
    cityTiles = data.cityTiles;
    filledMoods = data.happiness;
    const eco = data.eco;
    // The Biomes lens's climate model, so tile terrain follows the history era (see applyClimate).
    try {
      const [kb, eb] = await Promise.all([get('koppen.bin').then((r) => r.arrayBuffer()), get('ecoregions.bin').then((r) => r.arrayBuffer())]);
      climate = new BiomeModel(kb, eb, eco as EcoMeta);
      climate.update(2026);
      modernClass = new Uint8Array(b.size);
      for (let s = 0; s < b.size; s++) if (b.isLand(s)) { const [lng, lat] = centerLngLat(b.hexes[s]); modernClass[s] = climate.classAt(lng, lat); }
    } catch (error) { console.error('Tiles: climate model unavailable', error); climate = null; }
    food = data.food; production = data.production;
    valueState = new Float32Array(b.size).fill(-1);
    tintState = new Array(b.size).fill(null);
    laid = layDeposits(b);
    addLayers(b);
    // Only now: a year or border change that comes in while loading must not draw on layers that are not there yet.
    board = b;
  }

  function addLayers(b: Board): void {
    // Images are drawn from their key the first time a layer asks for them.
    map.setMissingStyleImageResolver((id) => {
      if (map.hasImage(id)) return;
      let img: Img | null = null;
      // Close up the same pictures are drawn again at twice the sharpness, with more on the ground.
      const near = id.startsWith('hd:'), key = near ? id.slice(3) : id, sharp = near ? 4 : 2;
      if (key.startsWith('t:')) img = terrainImage(key, sharp);
      else if (id.startsWith('pat:')) img = patternImage(id);
      else if (key.startsWith('city:')) img = cityImage(key, sharp);
      else if (key.startsWith('q:')) img = quarterImage(key, sharp);
      else if (id.startsWith('w:')) img = wonderImage(id);
      else if (id.startsWith('r:')) img = depositImage(id);
      else if (id.startsWith('y:')) img = yieldImage(id);
      else if (id.startsWith('cb')) { const spec = banners.get(id); if (spec) img = bannerImage(spec, id.startsWith('cbf:')); }
      else img = images.get(id)?.() ?? null;
      map.addImage(id, img ?? { width: 1, height: 1, data: new Uint8Array(4) }, { pixelRatio: sharp });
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
    add('hex-roads', empty());
    const drawn = (key: string): ExpressionSpecification => ['step', ['zoom'], ['get', key], CLOSE_UP, ['concat', 'hd:', ['get', key]]] as unknown as ExpressionSpecification;
    for (const id of ['hex-borders', 'hex-puppets', 'hex-cities', 'hex-districts', 'hex-resources', 'hex-wonders', 'hex-yields', 'hex-sel', 'hex-selarea']) add(id, empty());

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
    // The map's own rivers, over the ground and under everything that stands on it.
    if (map.getSource('rivers')) map.addLayer({ id: 'hex-river', type: 'line', source: 'rivers', minzoom: 3.4, layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#4a93ad', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 3.4, 0, 4.2, 0.95], 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 3.4, 0.5, 6, 2.2, 9, 9] } });
    map.addLayer({ id: 'hex-art', type: 'symbol', source: 'hex-art', minzoom: 4,
      layout: { 'icon-image': drawn('i'), 'icon-size': size, 'icon-allow-overlap': true, 'icon-ignore-placement': true },
      // Trees and hills give way to the streets built over them.
      paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0, 4.6, ['case', ['boolean', ['feature-state', 'built'], false], 0, 1]] } });
    const roadWidth = (k: number): ExpressionSpecification => ['interpolate', ['exponential', 2], ['zoom'], 4.6, 0.8 * k, 9, 13 * k];
    for (const [id, colour, k] of [['hex-road-edge', 'rgba(70,56,30,.45)', 1.5], ['hex-road', '#d3bd8c', 1]] as [string, string, number][])
      map.addLayer({ id, type: 'line', source: 'hex-roads', minzoom: 4.6, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colour, 'line-width': roadWidth(k), 'line-opacity': ['interpolate', ['linear'], ['zoom'], 4.6, 0, 5.2, 1] } });
    map.addLayer({ id: 'hex-sel-glow', type: 'fill', source: 'hex-selarea', paint: { 'fill-color': '#b8ea6a', 'fill-opacity': 0.32 } });
    map.addLayer({ id: 'hex-puppet-line', type: 'line', source: 'hex-puppets',
      paint: { 'line-color': 'rgba(250,244,222,.85)', 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.5, 6, 1.4, 9, 2.4], 'line-dasharray': [2, 1.6] } });
    map.addLayer({ id: 'hex-border-band', type: 'line', source: 'hex-borders', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'c'], 'line-opacity': 0.42, 'line-blur': 2, 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 3, 2, 9, 18],
        'line-offset': ['interpolate', ['exponential', 2], ['zoom'], 3, 1, 9, 9] } });
    map.addLayer({ id: 'hex-border', type: 'line', source: 'hex-borders', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1, 6, 2.8, 9, 4.5] } });
    map.addLayer({ id: 'hex-city-art', type: 'symbol', source: 'hex-cities', minzoom: 3.6,
      layout: { 'icon-image': drawn('i'), 'icon-size': size, 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
    map.addLayer({ id: 'hex-district', type: 'symbol', source: 'hex-districts', minzoom: 4.4,
      layout: { 'icon-image': drawn('i'), 'icon-size': size, 'icon-allow-overlap': true, 'icon-ignore-placement': true },
      paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 4.4, 0, 5, 1] } });
    try {
      const rivers = fetch(`${host.base}data/rivers.geojson`).then((r) => (r.ok ? r.json() as Promise<FeatureCollection> : null)).catch(() => null);
      solid = createBoard3d(map, b, rivers, () => map.triggerRepaint());
      map.addLayer(solid.layer);
      for (const id of FLAT_ONLY) map.setLayerZoomRange(id, map.getLayer(id)!.minzoom ?? 0, RISE + 0.7);
    } catch (error) { console.error('Tiles: no 3D board here', error); solid = null; }
    map.addLayer({ id: 'hex-resource', type: 'symbol', source: 'hex-resources', minzoom: 3,
      layout: { 'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-offset': [-20, -14], 'icon-size': ['interpolate', ['linear'], ['zoom'], 3, 0.22, 5, 0.5, 8, 1] },
      paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 4.6, 0, 5.2, 1] } });
    map.addLayer({ id: 'hex-wonder', type: 'symbol', source: 'hex-wonders', minzoom: 3.5,
      layout: { 'icon-image': ['get', 'i'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 3.5, 0.55, 7, 1], 'icon-allow-overlap': true, 'icon-offset': [14, 12], 'symbol-sort-key': ['-', 0, ['get', 'l']] } });
    map.addLayer({ id: 'hex-yield', type: 'symbol', source: 'hex-yields', minzoom: 5.6,
      layout: { 'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'top', 'icon-offset': [0, 6], 'icon-size': ['interpolate', ['linear'], ['zoom'], 5.6, 0.8, 8, 1.1] } });
    map.addLayer({ id: 'hex-city-banner', type: 'symbol', source: 'hex-cities', minzoom: 2.6,
      layout: { 'icon-image': ['step', ['zoom'], ['get', 'b'], 6.9, ['get', 'bf']] as ExpressionSpecification, 'icon-anchor': 'bottom', 'icon-offset': ['interpolate', ['linear'], ['zoom'], 5, ['literal', [0, -8]], 9, ['literal', [0, -44]]], 'icon-size': ['interpolate', ['linear'], ['zoom'], 3, 0.95, 7, 1.25], 'symbol-sort-key': ['get', 'rank'], 'icon-padding': 2 } });
    map.addLayer({ id: 'hex-sel', type: 'line', source: 'hex-sel', paint: { 'line-color': '#e3f7a8', 'line-width': 2.6, 'line-blur': 0.6 } });
    map.on('moveend', () => { if (active) updateYieldPlates(); });
  }

  /** The city banners on screen, in pixels, so realm names can step clear of them (src/labels.ts). Looked up a few times a second. */
  let plated: { at: [number, number]; id: string }[] = [], platedAt = 0;
  map.on('idle', () => { if (active) { platedAt = 0; host.named?.(); } });
  const plates = (): { x: number; y: number; w: number; h: number }[] => {
    if (!active || !map.getLayer('hex-city-banner')) return [];
    const zoom = map.getZoom();
    if (performance.now() - platedAt > 300) {
      platedAt = performance.now();
      plated = map.queryRenderedFeatures({ layers: ['hex-city-banner'] }).map((f) => ({ at: (f.geometry as unknown as { coordinates: [number, number] }).coordinates, id: String(zoom < 6.9 ? f.properties.b : f.properties.bf) }));
    }
    // As the layer draws them: growing from zoom 3 to 7, and lifted off the roofs from 5 to 9.
    const part = (from: number, to: number): number => Math.min(1, Math.max(0, (zoom - from) / (to - from))), size = 0.95 + 0.3 * part(3, 7), lift = 8 + 36 * part(5, 9);
    return plated.flatMap(({ at, id }) => {
      const img = map.getImage(id);
      if (!img) return [];
      const w = (img.data.width / img.pixelRatio) * size, h = (img.data.height / img.pixelRatio) * size, { x, y } = map.project(at);
      return [{ x: x - w / 2, y: y - lift * size - h, w, h }];
    });
  };

  // ---- Year -----------------------------------------------------------------------------------------
  let timer = 0, lastApply = 0;
  function schedule(): void {
    if (!active || !board || timer) return;
    const wait = Math.max(0, 160 - (performance.now() - lastApply));
    timer = window.setTimeout(() => requestAnimationFrame(() => { timer = 0; lastApply = performance.now(); apply(); }), wait);
  }
  function artFeature(b: Board, s: number): Feature | null {
    const key = artKey(b, s, food[s]) ?? bareKey(b, s);
    return key ? { type: 'Feature', id: s, properties: { i: key }, geometry: { type: 'Point', coordinates: centerLngLat(b.hexes[s]) } } : null;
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
    const target = climateYearFor(year), warm = (host.edit?.branch()?.warmer ?? 0) * 1.25, key = target + warm / 1000;
    if (key === climateYear) return;
    climateYear = key;
    climate.update(target, { warm });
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
    solid?.reground();
  }

  function apply(): void {
    const b = board;
    if (!b || !active) return;
    const year = host.year(), records = host.polities();
    applyClimate(b, year);
    updatePuppets(year, records);
    const ov = world.override;
    const key = ov ? `mode:${ov.version}` : `year:${year}:${editVersion}`;
    if (key !== ownerKey || !owners) {
      owners = ov ? ov.owner : applyPaint(b, year, records, b.ownersAt(year, records, owners && !ownerKey.startsWith("mode:") ? owners : undefined));
      ownerKey = key;
      drawBorders(b, records);
    }
    ensureEconomy(year);
    ensureYields(b, year, records);
    paintStates(b, records);
    drawCities(b, records, year);
    drawWonders(b, year);
    raise(b, records);
    updateYieldPlates();
    if (selected >= 0) select(selected);
  }
  /** Hands the year to the 3D board: borders, farmland, towns and roads. Figure lenses stay flat. */
  function raise(b: Board, records: PolityRecord[]): void {
    if (!solid) return;
    solid.show(!lens.ramp);
    if (lens.ramp || !owners) return;
    const own = owners, people = economy?.people;
    solid.dress({
      owner: (s) => (owned(own[s]) ? own[s] : -1), realm: (o) => (o < 0 ? o : familyOf(o)), colour: (o) => colourOf(o, records),
      wash: (s) => (lens.key === 'resources' ? tintState[s] : null),
      farmed: (s) => { const d = (people?.[s] ?? 0) / rowKm2[Math.floor(b.hexes[s] / COLS)]; return Math.min(3, (d > 45 ? 3 : d > 14 ? 2 : d > 3.5 ? 1 : 0) + (d > 3.5 && b.river(s) ? 1 : 0)); },
      towns: townOf, roads: roadLines, age: roadAge,
    });
  }
  /** People per hex for a year from the two nearest population grids, or null while they load. */
  function gridFor(year: number): Float64Array | null {
    if (!board) return null;
    return populationNow(board, year, () => { economyYear = NaN; schedule(); });
  }
  function ensureEconomy(year: number): void {
    if (!board) return;
    if (economy && economyYear === year && economyGrid) return;
    const grid = gridFor(year);
    if (economy && economyYear === year && !grid) return;
    economy = tileEconomy(board, year, realRecords(host.polities()), maddison, food, grid, research);
    raised = townsAt(host.edit?.branch()?.towns, year);
    layTowns(board, year, host.edit?.branch()?.towns, economy.people, economy.gdp, economy.gold);
    economyYear = year;
    economyGrid = !!grid;
    worldPeople = economy.people.reduce((a, v) => a + v, 0) || 1;
    worldGdp = economy.gdp.reduce((a, v) => a + v, 0);
  }

  /** The era's city tiles with their people, for influence and luxuries. */
  function cityPlaces(b: Board, year: number, records: PolityRecord[]): { s: number; people: number; great: boolean; capital: boolean }[] {
    return (cityTiles ? citiesWith(cityTiles, year, host.edit?.branch()?.towns) : []).map((c) => {
      const s = b.slot[c.h], record = c.record === undefined ? undefined : b.meta.cities[c.record];
      const known = record ? cityPopulation(record, year)?.value : undefined;
      return { s, people: c.people ?? (known === undefined ? economy?.people[s] ?? 0 : known * (raised.get(c.h)?.f ?? 1)), great: c.great, capital: !world.override && !!owners && s >= 0 && owners[s] >= 0 && isCapital(c.h, owners[s], records) };
    });
  }
  function ensureYields(b: Board, year: number, records: PolityRecord[]): void {
    if (!economy || !owners) return;
    const key = `${ownerKey}|${year}|${economyGrid}|${climateYear}`, ov = world.override;
    if (key === yieldsKey) return;
    // A campaign moves its borders several times a second; its figures follow every other second.
    if (ov && yields && yieldsKey.startsWith('mode:') && performance.now() - yieldsAt < 2000) return;
    yieldsKey = key; yieldsAt = performance.now();
    if (depositYear !== year) {
      depositYear = year; deposits = depositsAt(laid, year);
      (map.getSource('hex-resources') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [...deposits].filter(([s]) => b.isLand(s)).map(([s, f]) => ({
        type: 'Feature', properties: { i: `r:${DEPOSITS[f.kind].id}` }, geometry: { type: 'Point', coordinates: centerLngLat(b.hexes[s]) } })) });
    }
    if (sheetYear !== year) {
      sheetYear = year; sheetTroops = new Map();
      void sheetFigures(host.base, year, records).then((found) => {
        if (sheetYear !== year) return;
        for (const [q, f] of found) if (f.troops !== undefined) sheetTroops.set(q, f.troops);
        if (sheetTroops.size) { yieldsKey = ''; schedule(); }
      }).catch((error) => console.error('Tiles: polity sheet figures unavailable', error));
    }
    const holder = new Int32Array(b.size), armies = new Map<number, number>(), kept = new Set<number>();
    holderOf = new Map();
    for (let s = 0; s < b.size; s++) {
      if (!owned(owners[s])) continue;
      if (ov) { holder[s] = owners[s]; if (ov.troops && !armies.has(owners[s])) armies.set(owners[s], ov.troops(owners[s])); continue; }
      const id = polityId(records[owners[s]]);
      let k = holderOf.get(id);
      if (k === undefined) {
        holderOf.set(id, (k = holderOf.size + 1));
        const known = economy.research?.polities.get(id);
        if (sheetTroops.has(id)) armies.set(k, sheetTroops.get(id)!);
        else if (known && (known.troopsFrom === 'research' || known.troopsFrom === 'tier') && known.troops > 0) kept.add(k);
      }
      holder[s] = k;
    }
    holders = holder;
    yields = tileYields(b, { year, strength: eraAt(year)?.strength ?? 1, people: economy.people, food, production, holder, cities: cityPlaces(b, year, records), deposits,
      armies, placed: economy.research ? { holders: kept, troops: economy.research.troops } : undefined });
  }

  /** 0..1 value of a lens on a listed hex, or -1 for none. */
  function lensValue(b: Board, s: number): number {
    if (!b.isLand(s)) return -1;
    switch (lens.key) {
      case 'population': { const d = (economy?.people[s] ?? 0) / rowKm2[Math.floor(b.hexes[s] / COLS)]; return Math.max(0, Math.min(1, (Math.log10(Math.max(0.1, d)) + 1) / 4)); }
      case 'wealth': {
        if (!economy || !economy.people[s]) return -1;
        const grams = 1000 * economy.gold[s] / Math.max(1, economy.people[s]);
        return Math.max(0, Math.min(1, Math.log10(Math.max(10, grams) / 10) / Math.log10(120)));
      }
      case 'gold': return economy ? Math.max(0, Math.min(1, Math.log10(Math.max(1, economy.gold[s])) / 6)) : -1;
      case 'food': return Math.min(1, (yields?.food[s] ?? 0) / 8);
      case 'production': return Math.min(1, (yields?.production[s] ?? 0) / 8);
      case 'luxuries': return Math.min(1, (yields?.luxuries[s] ?? 0) / 4);
      case 'influence': return yields?.influence[s] ?? 0;
      case 'troops': return Math.min(1, Math.log10(Math.max(1, yields?.troops[s] ?? 0)) / Math.log10(50e3));
      default: return -1;
    }
  }

  function paintStates(b: Board, records: PolityRecord[]): void {
    const source = 'hex-board', tint = lens.key === 'owners' || lens.key === 'resources';
    for (let s = 0; s < b.size; s++) {
      const found = lens.key === 'resources' ? deposits.get(s) : undefined;
      const want = found ? { food: '#6fae4a', strategic: '#c2503c', luxury: '#9560cf' }[DEPOSITS[found.kind].kind]
        : lens.key === 'owners' && owners && owned(owners[s]) ? colourOf(owners[s], records) : null;
      if (tintState[s] !== want) { map.setFeatureState({ source, id: s }, { o: want }); tintState[s] = want; }
    }
    if (lens.ramp) for (let s = 0; s < b.size; s++) {
      const v = Math.round(lensValue(b, s) * 100) / 100;
      if (valueState[s] !== v) { map.setFeatureState({ source, id: s }, { v }); valueState[s] = v; }
    }
    if (stateLens === lens.key) return;
    stateLens = lens.key;
    const choropleth = !!lens.ramp;
    if (tint) {
      map.setPaintProperty('hex-tint', 'fill-color', ['coalesce', ['feature-state', 'o'], '#000000']);
      map.setPaintProperty('hex-tint', 'fill-opacity', ['case', ['to-boolean', ['feature-state', 'o']], lens.key === 'resources' ? 0.62 : 0.2, 0]);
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
    const lines = new Map<number, number[][][]>(), inner: number[][][] = [];
    for (let s = 0; s < b.size; s++) {
      const o = owners![s];
      if (!owned(o)) continue;
      const h = b.hexes[s];
      let d = 0;
      neighbours(h, (j) => {
        const dir = dirOf(h, j, d++), t = b.slot[j];
        if (t < 0 || !b.isLand(t) || owners![t] === o) return;
        // Inside one family (overlord and puppets) the edge is a thin dashed line, drawn once.
        const u = owners![t];
        if (owned(u) && familyOf(u) === familyOf(o)) { if (o < u) inner.push(edge(h, dir)); return; }
        let list = lines.get(o);
        if (!list) lines.set(o, (list = []));
        list.push(edge(h, dir));
      });
    }
    const features: Feature[] = [];
    for (const [o, list] of lines) features.push({ type: 'Feature', properties: { c: colourOf(o, records) }, geometry: { type: 'MultiLineString', coordinates: list } });
    (map.getSource('hex-borders') as GeoJSONSource).setData({ type: 'FeatureCollection', features });
    (map.getSource('hex-puppets') as GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: inner } });
  }

  // ---- Cities, districts, wonders -------------------------------------------------------------------
  function tagFor(b: Board, c: CityState, year: number): string | undefined {
    if (!world.override && owners && owners[c.slot] >= 0 && isCapital(c.city.h, owners[c.slot], host.polities())) return 'CAPITAL';
    const near = new Set([c.city.h]); neighbours(c.city.h, (j) => near.add(j));
    if (b.meta.wonders.some((w) => near.has(w.h) && w.k !== 'n' && wonderStands(w, year))) return 'WONDER CITY';
    if (c.great || (!c.estimate && c.rank <= 5)) return 'GREAT CITY';
    if (b.coastal[c.slot]) return 'PORT CITY';
    if (b.river(c.slot)) return 'RIVER CITY';
    return undefined;
  }

  /** Townspeople for the picture: the recorded figure, or a share of an unrecorded tile's people. */
  const townSize = (c: CityState, age: number): number => (c.estimate ? guessedTown(c.pop, age) : c.pop);

  function drawCities(b: Board, records: PolityRecord[], year: number): void {
    const age = ageOf(year), list: CityState[] = [];
    // The era's fixed city tiles (docs/TILES.md, "City tiles"); a recorded figure shows where one exists.
    for (const place of cityTiles ? citiesWith(cityTiles, year, host.edit?.branch()?.towns) : []) {
      const s = b.slot[place.h];
      if (s < 0) continue;
      const record = place.record === undefined ? undefined : b.meta.cities[place.record];
      const city: City = { ...(record ?? { p: [] }), n: place.name, h: place.h, lng: place.lng, lat: place.lat };
      const found = cityPopulation(city, year), pop = found && { ...found, value: found.value * (raised.get(place.h)?.f ?? 1) };
      const before = cityPopulation(city, year - 50);
      const growth = pop && before && !raised.has(place.h) && !pop.held && !before.held && before.value > 0 ? (pop.value / before.value) ** (1 / 50) - 1 : undefined;
      list.push({ city, pop: place.people ?? pop?.value ?? economy?.people[s] ?? 0, held: pop?.held ?? false, estimate: !pop && place.people === undefined, great: place.great, slot: s, growth, rank: 0 });
    }
    // Great cities first, then recorded figures, then the busiest tiles.
    list.sort((a, c) => Number(c.great) - Number(a.great) || Number(a.estimate) - Number(c.estimate) || c.pop - a.pop);
    list.forEach((c, k) => { c.rank = k + 1; });
    cityCount = list.length;
    worldUrban = b.meta.cities.reduce((a, c) => a + (cityPopulation(c, year)?.value ?? 0), 0);
    cities = new Map();
    for (const c of list) { const at = cities.get(c.city.h) ?? []; at.push(c); cities.set(c.city.h, at); }
    districts = new Map(); districtAt = new Map();
    const features: Feature[] = [], marks: Feature[] = [], towns: { h: number; quarters: ReturnType<typeof quartersOf> }[] = [];
    const taken = new Set(cities.keys());
    for (const [h, here] of cities) {
      const top = here[0], s = top.slot, owner = owners ? owners[s] : -1;
      const colour = owned(owner) ? colourOf(owner, records) : '#4b5a78';
      const popText = top.estimate ? `≈ ${fmtPeople(top.pop)}` : fmtPeople(top.pop);
      const growth = top.growth === undefined ? undefined : `${top.growth < 0 ? '−' : '+'}${Math.abs(top.growth * 100).toFixed(1)}%`;
      const tag = tagFor(b, top, year);
      const stats: [string, string][] = [['gdp', `${fmtGold(economy?.gold[s] ?? 0)} wealth`], ['food', `${fmtYield(yields?.food[s] ?? 0)} food`], ['prod', `${fmtYield(yields?.production[s] ?? 0)} prod.`], ['rank', `#${top.rank}`]];
      const key = `${top.city.n}|${popText}|${growth ?? ''}|${tag ?? ''}|${colour}`;
      if (!banners.has(`cb:${key}`)) {
        banners.set(`cb:${key}`, { name: top.city.n, pop: popText, colour, growth });
      }
      const fullKey = `cbf:${key}|${stats.map((x) => x[1]).join(',')}`;
      if (!banners.has(fullKey)) banners.set(fullKey, { name: top.city.n, pop: popText, colour, growth, tag, stats });
      features.push({ type: 'Feature', properties: { i: cityKey(h, townSize(top, age), year), b: `cb:${key}`, bf: `cbf:${key}|${stats.map((x) => x[1]).join(',')}`, rank: top.rank, h },
        geometry: { type: 'Point', coordinates: centerLngLat(h) } });
    }
    // Leading cities first: they choose their ground before their neighbours do.
    const leads = (c: CityState): boolean => c.great || (!world.override && !!owners && owners[c.slot] >= 0 && isCapital(c.city.h, owners[c.slot], records));
    const growing = [...cities].map(([h, [top]]) => ({ h, slot: top.slot, name: top.city.n, pop: townSize(top, age), leading: leads(top) })).sort((x, y) => Number(y.leading) - Number(x.leading) || y.pop - x.pop);
    for (const c of growing) {
      const quarters = (world.override && plannedYear === year ? planned.get(c.h) : undefined) ?? quartersOf(b, c, age, food, (j) => taken.has(j), (s) => !!owners && owners[s] === owners[c.slot]);
      towns.push({ h: c.h, quarters });
      const list: District[] = quarters.map((q) => ({ h: q.h, kind: q.kind, title: quarterName(q.kind, age), detail: quarterWhy(q.kind), city: c.name }));
      districts.set(c.h, list);
      list.forEach((d, i) => {
        taken.add(d.h); districtAt.set(d.h, d);
        marks.push({ type: 'Feature', properties: { i: quarterKey(quarters[i], year) }, geometry: { type: 'Point', coordinates: centerLngLat(d.h) } });
      });
    }
    planned = new Map(towns.map((t) => [t.h, t.quarters])); plannedYear = year;
    marks.sort((x, y) => (y.geometry as GeoJSON.Point).coordinates[1] - (x.geometry as GeoJSON.Point).coordinates[1]);
    (map.getSource('hex-cities') as GeoJSONSource).setData({ type: 'FeatureCollection', features });
    /** A city built up in Street wears the age it was built in; its districts follow it. */
    const builtAge = (h: number): number => { const t = raised.get(h); return !t || t.s === undefined ? age : ({ ancient: 1, medieval: 2, early: 3, industrial: 4 } as Record<string, number>)[t.s] ?? age; };
    const mannerOf = (h: number): number => { const [lng, lat] = centerLngLat(h); return MANNERS.indexOf(mannerAt(lng, lat, year)); };
    townOf = new Map(growing.map((c) => [c.h, packTown(1, cityTierOf(c.pop, age), builtAge(c.h), mannerOf(c.h), 0, c.leading)]));
    for (const t of towns) for (const q of t.quarters) townOf.set(q.h, packTown(TOWN.indexOf(q.kind), q.thick, builtAge(t.h), mannerOf(q.h), q.dir, false));
    roadLines = roadsOf(b, towns, (s) => (owners ? owners[s] : -1), age >= 1).map(bend); roadAge = age;
    (map.getSource('hex-roads') as GeoJSONSource).setData({ type: 'FeatureCollection', features: roadLines.map((line) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } })) });
    const built = new Set([...cities.keys(), ...districtAt.keys()].map((h) => b.slot[h]));
    for (const s of covered) if (!built.has(s)) map.setFeatureState({ source: 'hex-art', id: s }, { built: false });
    for (const s of built) if (!covered.has(s)) map.setFeatureState({ source: 'hex-art', id: s }, { built: true });
    covered = built;
    world.quarters = new Map([...districtAt.values()].map((d) => [b.slot[d.h], d.kind]));
    (map.getSource('hex-districts') as GeoJSONSource).setData({ type: 'FeatureCollection', features: marks });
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
      features.push({ type: 'Feature', properties: { i: `y:${fmtYield(yields?.food[s] ?? 0)}:${fmtYield(yields?.production[s] ?? 0)}:${fmtYield(yields?.luxuries[s] ?? 0)}` }, geometry: { type: 'Point', coordinates: centerLngLat(h) } });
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
    legend.innerHTML = `<div class="tg-row"><span class="tg-medal">${lens.glyph}</span><div><div class="tg-title">${lens.title.toUpperCase()}</div><div class="tg-sub">${esc(lens.sub)}</div></div></div>${bar}${iconSwitch()}`;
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
    ensureYields(b, year, records);
    const h = b.hexes[s], [lng, lat] = centerLngLat(h);
    const base = b.base(s), feature = b.feature(s), relief = b.relief[s];
    const ov = world.override, o = owners ? owners[s] : -1;
    const owner = !ov && owners && owned(o) ? records[o] : null;
    const y = landYields(b, s), gold = economy?.gold[s] ?? 0;
    const here = cities.get(h);
    const city = here?.[0];
    const ds = districts.get(h) ?? [];
    const terrainName = base === LAKE ? 'Lake' : [BASE[base], FEATURE[feature], RELIEF[relief]].filter(Boolean).join(' · ');
    const tileName = geographicNames[String(h)] || `${terrainName} · Tile ${h}`;
    const shifted = climate && b.baseOverride[s] ? climate.classAt(lng, lat) : 0;
    const kc = CLASSES[shifted || b.koppen[s]];
    const eco = ecoNames && b.eco[s] ? ecoNames.eco[b.eco[s] - 1] : null;
    const people = economy?.people[s] ?? 0, gdp = economy?.gdp[s] ?? 0;
    const head = owned(o) && familyOf(o) !== o ? familyOf(o) : null;
    const puppetOf = head === null ? '' : ov ? ` · puppet of ${esc(ov.name(head))}` : ` · puppet of <button type="button" class="tp-owner" data-k="${head}">${esc(records[head].n)}</button>`;
    const ownerLine = ov ? (owned(o) ? `<span class="tp-owner" style="text-decoration:none"><i style="background:${ov.colour(o)}"></i>${esc(ov.name(o))}</span>${puppetOf} · core ${Math.round(ov.core[s] * 100)}%` : 'Unclaimed')
      : owner ? `<button type="button" class="tp-owner" data-k="${owner.k}"><i style="background:${colourOf(o, records)}"></i>${esc(owner.n)}</button>${puppetOf}` : 'No polity on record';
    // Happiness is the tile's alone: no polity shows a figure.
    const town = raised.get(h), mood = base === LAKE ? '' : happinessBar(tileHappiness(host.edit?.branch()?.happiness, h, year, filledMoods) ?? town?.mood ?? null);
    // Research follows who held the tile in history, whatever a campaign or a painted tile says now.
    const found = economy?.research ?? null, historic = found && found.owners[s] >= 0 ? records[found.owners[s]] : null;
    const totals = historic?.q ? found!.polities.get(historic.q) : undefined;
    const resourceOwner = found ? historic : research?.resources ? records[b.ownersAt(year, realRecords(records))[s]] : undefined;
    const resources = resourceAt(research?.resources, resourceOwner?.q, year);
    const soldiers = yields?.troops[s] ?? 0, mine = holders ? yields?.holders.get(holders[s]) : undefined, deposit = deposits.get(s);
    const lines = found?.byKind.get(s) ?? {};
    // Tile mode shows game estimates (owner, 24 Dec 2026); a dated national observation is named on hover.
    const national = (reading: Parameters<typeof resourceTitle>[0]): string => (reading ? `\n${resourceTitle(reading, resourceOwner?.n ?? '')}: ${resourceLabel(reading)}` : '');
    const stats: Stat[] = base === LAKE || !yields ? [] : [
      { icon: 'people', label: 'People', value: fmtPeople(people), title: `${fmtPeople(people)} people on the tile (estimate)` },
      { icon: 'food', label: 'Food', value: fmtYield(yields.food[s]), title: `Food, game estimate${national(resources?.food)}` },
      { icon: 'production', label: 'Production', value: fmtYield(yields.production[s]), title: `Production, game estimate${national(resources?.production)}` },
      { icon: 'wealth', label: 'Wealth', value: fmtGold(gold), title: `Wealth a year in kg of gold: ${found?.wealthSet[s] ? 'sourced output shared by people' : 'people × estimated output per person'}` },
      { icon: 'luxuries', label: 'Luxuries', value: fmtYield(yields.luxuries[s]), title: `Luxuries, game estimate${national(resources?.luxuries)}` },
      { icon: 'influence', label: 'Influence', value: `${Math.round(yields.influence[s] * 100)}%`, title: 'How strongly the holder\'s nearest city reaches here, game estimate' },
      { icon: 'control', label: 'Control', value: owned(o) ? `${ov ? Math.round(ov.core[s] * 100) : 100}%` : '0%', title: 'Share of the tile\'s yields its holder collects' },
      { icon: 'tech', label: 'Tech era', value: totals?.tech ?? eraAt(year)?.label ?? 'Between eras', title: totals?.slot?.techSrc ?? 'The era of the year' },
      { icon: 'troops', label: 'Troops', value: fmtPeople(soldiers), title: (lines.garrisons ?? []).join('; ') || (mine?.estimated ? 'Game estimate' : 'A known army, stationed by people and borders') },
      { icon: 'resources', label: 'Resource', value: deposit ? DEPOSITS[deposit.kind].name : 'None', title: deposit?.place ? `${deposit.place} (approximate place and dates)` : undefined },
    ];
    const strip = statStripHtml(stats, 'Tile stats');
    let html = `<button type="button" class="tp-x" data-close aria-label="Close">×</button>`;
    if (city) {
      const tag = tagFor(b, city, year);
      html += `<div class="tp-top"><h2>${esc((town?.p !== undefined ? town.n : tileName).toUpperCase())}</h2>${tag ? `<span class="tp-badge">${tag}</span>` : ''}</div>
        <div class="tp-sub">${[ownerLine, esc(city.city.c ?? ''), fmtYear(year)].filter(Boolean).join(' · ')}</div>
        ${visitButton({ name: city.city.n, lng: city.city.lng, lat: city.city.lat, year }, esc)}
        ${town ? `<p class="tp-muted">${town.p === undefined ? `Your ${esc(town.n)} in Street gives this city ${town.f.toFixed(1)} times its people and wealth from ${fmtYear(town.y)} on (a game rule).` : `You founded this city in Street in ${fmtYear(town.y)}.`}</p>` : ''}
        <div class="tp-sec">CITIZENS</div>
        <div class="tp-pop"><b>${city.estimate ? fmtPeople(people) : fmtPeople(city.pop)}</b><span>${city.estimate ? `people on the tile (estimate) · ${esc(city.city.n)} has no recorded figure for this year` : `${city.held ? `last recorded in ${fmtYear(city.city.p[city.city.p.length - 2])}` : 'people in the city'}${people > city.pop * 1.05 ? ` · ≈ ${fmtPeople(people)} on the whole tile` : ''}`}</span></div>
        ${city.city.src ? `<p class="tp-muted">${esc(city.city.scope ?? 'Recorded city population')} · ${esc(city.city.src)}</p>` : ''}
        ${city.estimate ? '' : citizens(`${city.city.n} tile`, Math.min(1, city.pop / Math.max(city.pop, people)), '#f0c75a')}
        ${citizens('Whole world', worldUrban / worldPeople, '#5fd0b0')}
        ${mood}
        ${strip}
        <div class="tp-sec">DISTRICTS · DRAWN BY GAME RULES</div>
        ${ds.length ? ds.map((d) => `<div class="tp-dist"><span class="tp-medal ${d.kind}"></span><div><b>${esc(d.title)}</b><span>${esc(d.detail)}</span></div></div>`).join('') : '<p class="tp-muted">Too small this year to spread past its own tile.</p>'}
        ${city.city.p.length ? sparkline(city.city, year) : ''}`;
      if (here!.length > 1) html += `<p class="tp-muted">Also on this tile: ${here!.slice(1).map((c) => esc(c.city.n)).join(', ')}</p>`;
    } else {
      html += `<div class="tp-top"><h2>${esc(tileName.toUpperCase())}</h2></div><div class="tp-sub">${ownerLine} · ${fmtYear(year)}</div>
        ${base !== LAKE && !districtAt.has(h) ? visitButton({ name: '', lng, lat, year, h }, esc) : ''}
        ${base !== LAKE ? `<div class="tp-pop"><b>${fmtPeople(people)}</b><span>people on the tile (estimate)</span></div>` : ''}
        ${mood}
        ${strip}`;
    }
    const quarter = districtAt.get(h);
    if (quarter) html += `<div class="tp-sec">DISTRICT · DRAWN BY GAME RULES</div><div class="tp-dist"><span class="tp-medal ${quarter.kind}"></span><div><b>${esc(quarter.title)} of ${esc(quarter.city)}</b><span>${esc(quarter.detail)}</span></div></div>`;
    if (mine && base !== LAKE) html += holderHtml(mine, ov ? ov.name(o) : records[o].n);
    const wonders = b.meta.wonders.filter((w) => w.h === h);
    if (wonders.length) html += `<div class="tp-sec">WONDERS</div>${wonders.map((w) => wonderHtml(w, year)).join('')}`;
    // The strip holds the amounts; the full researched lines are listed here only when there are some.
    const listed = (['production', 'luxuries', 'influence', 'garrisons'] as const).flatMap((k) => lines[k] ?? []);
    if (listed.length) html += `<div class="tp-sec">PLACES</div><ul class="tp-found">${listed.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
    html += researchHtml(lines.cities ?? [], totals);
    html += `<div class="tp-sec">THE LAND</div><dl>
      ${base === LAKE ? '' : `<dt>Food conditions</dt><dd>${lines.food_notes?.length ? lines.food_notes.map(esc).join('<br>') : totals?.has.includes('food_notes') ? 'None recorded here' : tbdHtml('food_conditions')}</dd>`}
      <dt>Terrain</dt><dd>${esc(terrainName)}</dd>
      ${base !== LAKE ? `<dt>Elevation</dt><dd>≈ ${b.elevation[s].toLocaleString()} m</dd>` : ''}
      ${kc ? `<dt>Climate</dt><dd>${kc.code} · ${esc(kc.name)} (${shifted ? `${eraAt(year)?.label ?? fmtYear(year)}, Biomes lens model` : 'modern'})</dd>` : ''}
      ${eco ? `<dt>Ecoregion</dt><dd>${esc(eco[0])}</dd>` : ''}
      <dt>Water</dt><dd>${[b.river(s) ? 'River' : '', b.coastal[s] ? 'Coast' : ''].filter(Boolean).join(' · ') || 'Inland'}</dd>
      <dt>Area</dt><dd>≈ ${Math.round(rowKm2[Math.floor(h / COLS)]).toLocaleString()} km² · ${lat.toFixed(1)}°, ${lng.toFixed(1)}°</dd></dl>
      ${base !== LAKE ? `<details class="tp-why"><summary>Population and source values</summary><p>${esc(whyText(b, s, y, cityAtTile(h, year)))}</p><p>Population follows the population grid and recorded cities. Food, production, luxuries, influence, resources and most troops are this game\'s estimates, not history. Wealth is people × output per person, from a source where there is one.</p></details>` : ''}
      ${editHtml(b, s, year, records, !!city)}
      <p class="tp-src">Population: Stadestér grids built on HYDE 3.x · Cities: Reba, Reitsma &amp; Seto 2016 + Wikidata (CC0) · Names: <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, selected/disambiguated) + Natural Earth · Wealth: <a href="${esc(host.base)}data/maddison-sources.html" target="_blank" rel="noopener noreferrer">Maddison 2023, 2022 anchor and original citations</a>, allocated gold-equivalent output · Climate: Köppen–Geiger · Ecoregions: RESOLVE · Elevation: AWS Terrain Tiles · Wonders: Wikidata${totals || found?.places.has(s) ? ' · Research: chat-model replies, unverified' : ''}</p>`;
    panel.innerHTML = html;
    panel.hidden = !active;
    const area = [h, ...ds.map((d) => d.h)];
    (map.getSource('hex-sel') as GeoJSONSource).setData({ type: 'FeatureCollection', features: area.map((j) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring(j) } })) });
    (map.getSource('hex-selarea') as GeoJSONSource).setData({ type: 'FeatureCollection', features: city ? area.map((j) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring(j)] } })) : [] });
  }

  /** Everything the holder collects, and the resources in its land. */
  function holderHtml(h: HolderTotals, name: string): string {
    const list = [...h.resources].map(([k, n]) => ({ d: DEPOSITS[k], n })).sort((x, z) => x.d.kind.localeCompare(z.d.kind) * -1 || z.n - x.n);
    const chips = (kind: string): string => list.filter((x) => x.d.kind === kind).map((x) => `<span class="tp-chip" style="--c:${x.d.colour}">${esc(x.d.name)}${x.n > 1 ? ` ${x.n}` : ''}</span>`).join('');
    const row = (label: string, html: string): string => (html ? `<dt>${label}</dt><dd>${html}</dd>` : '');
    return `<div class="tp-sec">ALL OF ${esc(name.toUpperCase())} · GAME ESTIMATES</div><dl>
      ${row('Rank', `${h.tier.name} · ${(h.share * 100).toFixed(1)}% of people under any polity`)}
      ${row('People', fmtPeople(h.people))}${row('Troops', `${fmtPeople(h.troops)}${h.estimated ? '' : ' <span class="tp-from">· known army</span>'}`)}
      ${row('Yields', `${fmtYield(h.food)} food · ${fmtYield(h.production)} production · ${fmtYield(h.luxuries)} luxuries`)}
      ${row('Strategic', chips('strategic'))}${row('Luxuries', chips('luxury'))}${row('Food', chips('food'))}</dl>`;
  }
  function cityAtTile(h: number, year: number): string {
    const c = cities.get(h)?.[0];
    if (!c) return '';
    const t = cityTier(cityPopulation(c.city, year)?.value ?? c.pop, c.great);
    return `${c.city.n} is a tier ${t.tier} of ${CITY_TIERS.length} (${t.name.toLowerCase()}).`;
  }
  function whyText(b: Board, s: number, land: { why: string[] }, city: string): string {
    const found = deposits.get(s), d = found && DEPOSITS[found.kind];
    const gives = d ? `${d.name}${found.place ? ` (${found.place})` : ''}: ${[d.food ? `+${d.food} food` : '', d.production ? `+${d.production} production` : '', d.kind === 'luxury' ? '+1 luxury' : ''].filter(Boolean).join(', ')}` : '';
    return `${[...land.why, gives, city].filter(Boolean).join('. ').replace(/\.\./g, '.')} Then times the era, more near strong cities; production also follows the people working there.`;
  }

  /** What research says about the tile and its holder in history (docs/TILES.md, "Research on tiles"). */
  function researchHtml(here: string[], totals: PolityTotals | undefined): string {
    if (!totals && !here.length) return '';
    let html = '<div class="tp-sec">RESEARCH · AI-FILLED, UNVERIFIED</div>';
    if (here.length) html += `<ul class="tp-found">${here.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>`;
    if (!totals) return html;
    const from = { research: 'researched', tier: `${totals.tier} tier default`, grid: 'population map', estimate: 'Maddison estimate', places: 'garrisons only', none: '' };
    const row = (name: string, value: string, source: string): string => `<dt>${name}</dt><dd>${value} <span class="tp-from">· ${esc(source)}</span></dd>`;
    html += `<p class="tp-muted">All of ${esc(totals.name)} this year, the sum of ${totals.tiles.toLocaleString()} tile${totals.tiles === 1 ? '' : 's'}:</p><dl>
      ${row('People', fmtPeople(totals.people), from[totals.peopleFrom])}
      ${row('Wealth', totals.goldFrom === 'research' ? fmtGold(totals.gold) : 'TBD', totals.goldFrom === 'research' ? from[totals.goldFrom] : 'awaiting review')}
      ${totals.troopsFrom !== 'none' ? row('Troops', fmtPeople(totals.troops), from[totals.troopsFrom]) : ''}
      ${totals.tech ? row('Tech', esc(totals.tech), from[totals.techFrom!]) : ''}
      ${totals.tier ? row('Tier', esc(totals.tier), 'era classification') : ''}</dl>`;
    if (totals.slot) html += `<p class="tp-muted">Researched for ${fmtYear(totals.slot.year)} (${esc(totals.slot.conf)} confidence); other years of the era keep the same figures per person. Source given: ${esc(totals.slot.src)}</p>`;
    return html + totals.warnings.map((w) => `<p class="tp-warn">${esc(w)}</p>`).join('');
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
    mapButton.setAttribute('aria-pressed', String(!on));
    document.body.classList.toggle('tiles', on);
    modeBox.hidden = !on;
    mapLenses.hidden = on;
    legend.hidden = !on;
    if (!on) panel.hidden = true;
    host.onToggle?.(on);
    const show = (visible: boolean): void => { for (const id of LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none'); };
    if (!on) { liftCover(); solid?.show(false); lean(false); }
    if (on) {
      showCover(map, 'Laying out the tiles…');
      if (!board) legend.innerHTML = '<div class="tg-sub">Loading the board…</div>';
      try {
        loading ??= load();
        await loading;
      } catch (error) {
        console.error(error);
        legend.innerHTML = `<div class="tg-sub">Could not load the tiles (${esc((error as Error).message)}). Choose Map, then Tiles to retry.</div>`;
        loading = null;
        liftCover();
        return;
      }
      // Left while the board was loading: its new layers must not stay over the other view.
      if (!active) { show(false); return; }
    }
    show(on);
    if (on) { stateLens = null; lean(true); apply(); liftWhenDrawn(map, () => !solid || !!lens.ramp || map.getZoom() < RISE || solid.ready()); }
  }
  /** Tiles lean with the zoom and open among the tiles; every other view looks straight down. */
  function lean(on: boolean): void {
    if (!solid) return;
    map.setTransformCameraUpdate(on ? ({ zoom }) => ({ pitch: tiltAt(zoom) }) : null);
    if (!on) { if (map.getPitch()) map.easeTo({ pitch: 0, duration: 400 }); return; }
    const near = !entered && !world.override && !map.isMoving() && map.getZoom() < 6.2;
    entered = true;
    if (near) map.jumpTo({ zoom: 6.3 }); else if (!map.isMoving()) map.jumpTo({ pitch: tiltAt(map.getZoom()) });
  }

  return {
    active: (): boolean => active,
    plates,
    toggle,
    /** A polity's totals for the shown year (Tile mode's polity panel), or undefined before they are worked out. */
    totalsOf: (id: string): (HolderTotals & { gold: number }) | undefined => {
      const k = holderOf.get(id), h = k === undefined || world.override ? undefined : yields?.holders.get(k);
      if (!h || !holders || !economy) return undefined;
      let gold = 0;
      for (let s = 0; s < holders.length; s++) if (holders[s] === k) gold += economy.gold[s];
      return { ...h, gold };
    },
    /** Play shows polities only. */
    ownersLens: (): void => setLens('owners'),
    setYear: (): void => { schedule(); if (host.edit?.branch()?.tiles) void updateEditPatches(); },
    /** The alt-history branch changed (edit mode): redraw painted tiles and capitals. */
    setBranch: (): void => { editVersion++; ownerKey = ''; if (raised.size || host.edit?.branch()?.towns) { economy = null; yieldsKey = ''; } schedule(); void updateEditPatches(); if (selected >= 0) select(selected); },
    /** Handles a map click while the board is shown; returns true when it did. */
    click(event: MapMouseEvent): boolean {
      if (!active || !board) return false;
      const h = hexAt(event.lngLat.lng, event.lngLat.lat), s = h >= 0 ? board.slot[h] : -1;
      if (paintOwner && s >= 0 && board.isLand(s) && host.edit?.active() && !world.override) {
        const owner = paintOwner, year = host.year();
        void host.edit.change((br) => { (br.tiles ??= {})[String(h)] = { o: owner, y: year }; });
        return true;
      }
      select(s);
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
