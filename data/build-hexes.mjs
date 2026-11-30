/**
 * Bakes the Tiles view's hex board (docs/TILES.md) from the map's own data and data/raw downloads.
 *
 *   public/data/hex/board.bin    land and lake hexes: terrain, relief, river, Köppen class, ecoregion,
 *                                modern country and mean elevation (format in src/hex/board-data.ts)
 *   public/data/hex/owners.bin   for every polity record, which hexes its shape covers (centre inside;
 *                                a polity too small to cover a centre gets the hex at its label point)
 *   public/data/hex/meta.json    country codes, cities (Reba et al. 2016) and wonders (Wikidata rule)
 *
 * Run from the repo root:   node data/download-hex-sources.mjs   then   node --max-old-space-size=6000 data/build-hexes.mjs
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { updateResearchCities } from './add-research-cities.mjs';
import { execFileSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import * as topojson from 'topojson-client';

const G = await import(pathToFileURL(`${process.cwd()}/src/hex/grid.ts`).href);
const { COLS, ROWS, CELLS, hexAt, hexAtXY, centerLngLat, centerXY, neighbours, fillPolygon, mercY, LAT_N, LAT_S } = G;
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const OUT = 'public/data/hex';
mkdirSync(OUT, { recursive: true });

// ---- Köppen classes and ecoregions (1/12 degree grids, rows from 90°N) -----------------------------
function decodeRuns(path, wide) {
  const raw = readFileSync(path);
  const width = raw.readUInt16LE(0), height = raw.readUInt16LE(2);
  const data = wide ? new Uint16Array(width * height) : new Uint8Array(width * height);
  const step = wide ? 4 : 3;
  for (let o = 4, at = 0; o + step <= raw.length && at < data.length; o += step) {
    const value = wide ? raw.readUInt16LE(o) : raw[o];
    const run = wide ? raw.readUInt16LE(o + 2) : raw.readUInt16LE(o + 1);
    data.fill(value, at, at + run);
    at += run;
  }
  return { width, height, data };
}
const koppen = decodeRuns('public/data/koppen.bin', false);
const ecoGrid = decodeRuns('public/data/ecoregions.bin', true);
const ecoMeta = read('public/data/ecoregions.json');
const KOPPEN = ['', 'Af', 'Am', 'As', 'Aw', 'BSh', 'BSk', 'BWh', 'BWk', 'Cfa', 'Cfb', 'Cfc', 'Csa', 'Csb', 'Csc',
  'Cwa', 'Cwb', 'Cwc', 'Dfa', 'Dfb', 'Dfc', 'Dfd', 'Dsa', 'Dsb', 'Dsc', 'Dsd', 'Dwa', 'Dwb', 'Dwc', 'Dwd', 'EF', 'ET'];
const PER_DEG = 12;
const samples = new Uint16Array(CELLS), landSamples = new Uint16Array(CELLS);
const classHist = new Uint16Array(CELLS * 32);
const biomeHist = new Uint16Array(CELLS * 16);
const ecoBest = new Uint16Array(CELLS), ecoDist = new Float32Array(CELLS).fill(Infinity);
const NB = ecoMeta.biomes.length;
const ecoOf = (id) => (id > 0 ? ecoMeta.eco[id - 1] : null); // [name, biome, realm]
// The Köppen grid paints climate over nearby seas (the Biomes lens hides that under its ocean mask), so
// land itself comes from the map's Natural Earth land.geojson, rasterised onto the same 1/12 degree grid.
// land.geojson keeps Afro-Eurasia in a frame shifted by -360 degrees; columns wrap, which undoes it.
const landMask = new Uint8Array(koppen.width * koppen.height);
{
  const polys = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : (g?.geometries ?? []).flatMap(polys));
  for (const f of read('public/data/land.geojson').features) for (const rings of polys(f.geometry)) {
    const edges = [];
    let top = Infinity, bottom = -Infinity;
    for (const r of rings) for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      if (a[1] === b[1]) continue;
      edges.push(a[1] < b[1] ? [a, b] : [b, a]);
      top = Math.min(top, a[1], b[1]); bottom = Math.max(bottom, a[1], b[1]);
    }
    const rowFirst = Math.max(0, Math.floor((90 - bottom) * PER_DEG)), rowLast = Math.min(koppen.height - 1, Math.ceil((90 - top) * PER_DEG));
    for (let row = rowFirst; row <= rowLast; row++) {
      const lat = 90 - (row + 0.5) / PER_DEG, xs = [];
      for (const [a, b] of edges) if (lat >= a[1] && lat < b[1]) xs.push(a[0] + ((lat - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let col = Math.ceil((xs[i] + 180) * PER_DEG - 0.5); col < (xs[i + 1] + 180) * PER_DEG - 0.5; col++) {
          landMask[row * koppen.width + (((col % koppen.width) + koppen.width) % koppen.width)] = 1;
        }
      }
    }
  }
}
{
  const rowTop = Math.floor((90 - (LAT_N + 1)) * PER_DEG), rowBottom = Math.ceil((90 - (LAT_S - 1)) * PER_DEG);
  for (let row = rowTop; row < Math.min(koppen.height, rowBottom); row++) {
    const lat = 90 - (row + 0.5) / PER_DEG, y = mercY(lat);
    for (let col = 0; col < koppen.width; col++) {
      const x = (col + 0.5) / PER_DEG / 360;
      const h = hexAtXY(x, y);
      if (h < 0) continue;
      samples[h]++;
      if (!landMask[row * koppen.width + col]) continue;
      const k = koppen.data[row * koppen.width + col];
      landSamples[h]++;
      if (k) classHist[h * 32 + k]++;
      const id = ecoGrid.data[row * koppen.width + col];
      const meta = ecoOf(id);
      if (meta) {
        biomeHist[h * 16 + Math.min(15, meta[1])]++;
        const [cx, cy] = centerXY(h);
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        if (d < ecoDist[h]) { ecoDist[h] = d; ecoBest[h] = id; }
      }
    }
  }
}

// ---- Elevation: AWS Terrain Tiles, terrarium encoding, zoom 4 (4096 x 4096 Mercator pixels) --------
function decodePng(buffer) {
  let o = 8, width = 0, height = 0, type = 0;
  const idat = [];
  while (o < buffer.length) {
    const length = buffer.readUInt32BE(o), kind = buffer.toString('ascii', o + 4, o + 8);
    const body = buffer.subarray(o + 8, o + 8 + length);
    if (kind === 'IHDR') {
      width = body.readUInt32BE(0); height = body.readUInt32BE(4); type = body[9];
      if (body[8] !== 8 || body[12] !== 0) throw new Error('only 8-bit, non-interlaced PNGs');
    } else if (kind === 'IDAT') idat.push(body);
    else if (kind === 'IEND') break;
    o += 12 + length;
  }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : (() => { throw new Error(`PNG colour type ${type}`); })();
  const raw = inflateSync(Buffer.concat(idat)), stride = width * bpp, out = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[dst + x - bpp] : 0, b = y ? out[dst - stride + x] : 0, c = x >= bpp && y ? out[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[dst + x] = v & 255;
    }
  }
  return { width, height, bpp, data: out };
}
const elevSum = new Float64Array(CELLS), elevSq = new Float64Array(CELLS), elevN = new Uint16Array(CELLS);
const elevMin = new Float32Array(CELLS).fill(Infinity), elevMax = new Float32Array(CELLS).fill(-Infinity);
{
  const Z = 4, size = 256, world = size * 2 ** Z;
  for (const x of readdirSync(`data/raw/terrarium/${Z}`)) for (const file of readdirSync(`data/raw/terrarium/${Z}/${x}`)) {
    const y = Number(file.replace('.png', ''));
    const png = decodePng(readFileSync(`data/raw/terrarium/${Z}/${x}/${file}`));
    for (let py = 0; py < size; py++) {
      const my = (y * size + py + 0.5) / world;
      for (let px = 0; px < size; px++) {
        const h = hexAtXY((Number(x) * size + px + 0.5) / world, my);
        if (h < 0) continue;
        const at = (py * size + px) * png.bpp;
        const e = png.data[at] * 256 + png.data[at + 1] + png.data[at + 2] / 256 - 32768;
        if (e < -30) continue;
        elevSum[h] += e; elevSq[h] += e * e; elevN[h]++;
        if (e < elevMin[h]) elevMin[h] = e;
        if (e > elevMax[h]) elevMax[h] = e;
      }
    }
  }
}

// ---- Land, lakes, rivers ------------------------------------------------------------------------
const LAND = 1, LAKE = 2;
const kind = new Uint8Array(CELLS);
for (let h = 0; h < CELLS; h++) if (samples[h] && landSamples[h] / samples[h] >= 0.4) kind[h] = LAND;

const pointInRings = (rings, lng, lat) => {
  let inside = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const polygonsOf = (g) => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : (g?.geometries ?? []).flatMap(polygonsOf));

for (const lake of read('public/data/lakes.geojson').features) {
  if (lake.properties?.e !== undefined && lake.properties.e < 2000) continue; // drained lakes stay land
  for (const rings of polygonsOf(lake.geometry)) fillPolygon(rings, (h) => { kind[h] = LAKE; });
}
const river = new Uint8Array(CELLS);
for (const feature of read('public/data/rivers.geojson').features) {
  if (!feature.geometry) continue;
  const lines = feature.geometry.type === 'LineString' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  for (const line of lines) for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04));
    for (let s = 0; s <= steps; s++) {
      const h = hexAt(a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps);
      if (h >= 0) river[h] = 1;
    }
  }
}

// ---- Cities: Reba, Reitsma & Seto 2016 (Chandler + Modelski) ---------------------------------------
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false; else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.length > 1);
}
const cityList = [];
const km = (a, b) => {
  const R = Math.PI / 180, dLat = (b.lat - a.lat) * R, dLng = (b.lng - a.lng) * R;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(dLng / 2) ** 2));
};
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
for (const file of ['chandlerV2.csv', 'modelskiAncientV2.csv', 'modelskiModernV2.csv']) {
  const [head, ...rows] = parseCsv(readFileSync(`data/raw/reba/${file}`, 'latin1'));
  const years = head.map((h) => { const m = /^(BC|AD)_(\d+)$/.exec(h.trim()); return m ? (m[1] === 'BC' ? -Number(m[2]) : Number(m[2])) : null; });
  for (const r of rows) {
    const lat = Number(r[3]), lng = Number(r[4]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !r[0]) continue;
    const series = [];
    years.forEach((y, c) => { const v = Number(r[c]); if (y !== null && r[c] !== '' && v > 0) series.push([y, v]); });
    if (!series.length) continue;
    const names = [r[0], r[1]].filter(Boolean).map(norm);
    const same = cityList.find((c) => km(c, { lat, lng }) < 60 && c.names.some((n) => names.includes(n)));
    if (same) {
      for (const [y, v] of series) if (!same.series.some(([sy]) => sy === y)) same.series.push([y, v]);
      same.names.push(...names);
    } else cityList.push({ name: r[0].trim(), other: r[1]?.trim() || undefined, country: r[2]?.trim(), lat, lng, certainty: Number(r[5]) || 0, names, series });
  }
}
// Source error: chandlerV2 files the 1975 figure for Memphis, Tennessee (846,000) under Memphis, Egypt, which
// drew the ancient city as a great city for 2,000 years (interpolated from 300 BCE) and hid Cairo.
for (const c of cityList) if (c.name === 'Memphis' && c.country === 'Egypt') c.series = c.series.filter(([y]) => y !== 1975);
for (const c of cityList) {
  c.series.sort((a, b) => a[0] - b[0]);
  c.hex = hexAt(c.lng, c.lat);
  if (c.hex >= 0 && kind[c.hex] !== LAND) kind[c.hex] = LAND; // a city on a small island or a lake shore keeps its tile
}

// Owner corrections override coarse city-forced land. Keep real coastal cities on remaining land.
const seaOverrides = new Set(read('data/hex-sea-overrides.json').hexes);
for (const h of seaOverrides) kind[h] = 0;
for (const c of cityList) if (seaOverrides.has(c.hex)) {
  const near = []; neighbours(c.hex, (h) => { if (kind[h] === LAND) near.push(h); });
  const distance = (h) => { const [lng, lat] = centerLngLat(h); return ((lng - c.lng) * Math.cos(c.lat * Math.PI / 180)) ** 2 + (lat - c.lat) ** 2; };
  if (!near.length) throw new Error(`No coastal land for ${c.name}`);
  c.hex = near.sort((a, b) => distance(a) - distance(b))[0];
}

// ---- Terrain classes --------------------------------------------------------------------------------
// base: 1 grassland, 2 plains, 3 desert, 4 tundra, 5 snow, 6 lake   feature: 0 none, 1 woods, 2 taiga, 3 jungle, 4 marsh
// relief: 0 flat, 1 hills, 2 mountains
const BASE_OF = { Af: 1, Am: 1, As: 2, Aw: 2, BSh: 2, BSk: 2, BWh: 3, BWk: 3, Cfa: 1, Cfb: 1, Cfc: 1, Csa: 2, Csb: 2, Csc: 2,
  Cwa: 1, Cwb: 1, Cwc: 1, Dfa: 1, Dfb: 2, Dfc: 2, Dfd: 2, Dsa: 2, Dsb: 2, Dsc: 2, Dsd: 2, Dwa: 1, Dwb: 2, Dwc: 2, Dwd: 2, EF: 5, ET: 4 };
const biomeIndex = (pattern) => ecoMeta.biomes.findIndex((b) => pattern.test(b));
const B = {
  tropMoist: biomeIndex(/Tropical & Subtropical Moist/), tropDry: biomeIndex(/Tropical & Subtropical Dry/),
  tropConifer: biomeIndex(/Tropical & Subtropical Coniferous/), tempBroad: biomeIndex(/Temperate Broadleaf/),
  tempConifer: biomeIndex(/Temperate Conifer/), boreal: biomeIndex(/Boreal/), flooded: biomeIndex(/Flooded/),
  mangrove: biomeIndex(/Mangrove/),
};
if (Object.values(B).some((v) => v < 0)) throw new Error(`biome names changed: ${JSON.stringify(B)}`);
const listed = [];
const base = new Uint8Array(CELLS), feature = new Uint8Array(CELLS), relief = new Uint8Array(CELLS), cls = new Uint8Array(CELLS), elev = new Int16Array(CELLS);
const reliefStats = [0, 0, 0];
for (let h = 0; h < CELLS; h++) {
  if (!kind[h]) continue;
  listed.push(h);
  if (kind[h] === LAKE) { base[h] = 6; continue; }
  let bestClass = 0;
  for (let k = 1; k < 32; k++) if (classHist[h * 32 + k] > classHist[h * 32 + bestClass]) bestClass = k;
  cls[h] = bestClass;
  base[h] = BASE_OF[KOPPEN[bestClass]] ?? 2;
  let bestBiome = 0, land = Math.max(1, landSamples[h]);
  for (let b = 1; b < NB; b++) if (biomeHist[h * 16 + b] > biomeHist[h * 16 + bestBiome]) bestBiome = b;
  if (biomeHist[h * 16 + bestBiome] / land >= 0.45) {
    if (bestBiome === B.tropMoist) feature[h] = KOPPEN[bestClass][0] === 'A' ? 3 : 1;
    else if (bestBiome === B.tropDry || bestBiome === B.tempBroad) feature[h] = 1;
    else if (bestBiome === B.tropConifer || bestBiome === B.tempConifer || bestBiome === B.boreal) feature[h] = 2;
    else if (bestBiome === B.flooded || bestBiome === B.mangrove) feature[h] = 4;
  }
  if (base[h] === 3 || base[h] === 5) feature[h] = 0;
  const n = elevN[h];
  const mean = n ? elevSum[h] / n : 0, sd = n ? Math.sqrt(Math.max(0, elevSq[h] / n - mean * mean)) : 0, range = n ? elevMax[h] - elevMin[h] : 0;
  elev[h] = Math.round(mean);
  relief[h] = range >= 1400 || sd >= 330 ? 2 : range >= 450 || sd >= 110 || mean >= 1500 ? 1 : 0;
  if (relief[h] === 2 && feature[h] === 4) feature[h] = 0;
  reliefStats[relief[h]]++;
}

// ---- Modern country (for Maddison GDP per person) -----------------------------------------------
const maddison = read('public/data/maddison.json');
const atlas = read('node_modules/world-atlas/countries-50m.json');
const countries = topojson.feature(atlas, atlas.objects.countries).features;
const madByName = new Map(Object.entries(maddison).map(([iso, v]) => [norm(v.n), iso]));
const ALIAS = {
  'United States of America': 'USA', Russia: 'RUS', 'Dem. Rep. Congo': 'COD', Congo: 'COG', 'Central African Rep.': 'CAF',
  'S. Sudan': 'SSD', 'Eq. Guinea': 'GNQ', "Côte d'Ivoire": 'CIV', Tanzania: 'TZA', 'Bosnia and Herz.': 'BIH', 'Czechia': 'CZE',
  'Dominican Rep.': 'DOM', 'North Korea': 'PRK', 'South Korea': 'KOR', Laos: 'LAO', Vietnam: 'VNM', Iran: 'IRN', Syria: 'SYR',
  Bolivia: 'BOL', Venezuela: 'VEN', Moldova: 'MDA', Macedonia: 'MKD', 'North Macedonia': 'MKD', Taiwan: 'TWN', eSwatini: 'SWZ',
  'W. Sahara': 'MAR', Sudan: 'SDN', 'S. Sudan': 'SDN', Kosovo: 'SRB', 'N. Cyprus': 'CYP', Somaliland: 'SOM', Palestine: 'PSE', 'Solomon Is.': 'SLB',
  Turkey: 'TUR', 'Kyrgyzstan': 'KGZ', 'Cabo Verde': 'CPV', 'Hong Kong': 'HKG', 'Puerto Rico': 'PRI', Brunei: 'BRN',
  'Timor-Leste': 'TLS', 'Fr. S. Antarctic Lands': null, Greenland: 'DNK', 'Falkland Is.': 'GBR', 'New Caledonia': 'FRA',
};
const countryCodes = [''];
const codeIndex = new Map();
const countryOfFeature = countries.map((f) => {
  const name = f.properties.name;
  const iso = name in ALIAS ? ALIAS[name] : madByName.get(norm(name)) ?? null;
  if (!iso || !maddison[iso]) return 0;
  if (!codeIndex.has(iso)) { codeIndex.set(iso, countryCodes.length); countryCodes.push(iso); }
  return codeIndex.get(iso);
});
const unmatched = countries.filter((_, i) => !countryOfFeature[i]).map((f) => f.properties.name);
const country = new Uint8Array(CELLS);
countries.forEach((f, ci) => {
  if (!countryOfFeature[ci]) return;
  for (const rings of polygonsOf(f.geometry)) fillPolygon(rings, (h) => { if (kind[h] === LAND) country[h] = countryOfFeature[ci]; });
});
// Coastal hexes whose centre falls in the sea take a neighbour's country.
for (let pass = 0; pass < 3; pass++) for (const h of listed) {
  if (country[h] || kind[h] !== LAND) continue;
  neighbours(h, (j) => { if (!country[h] && country[j]) country[h] = country[j]; });
}

// ---- Board file -----------------------------------------------------------------------------------
// Header: "HEX1", cols u16, rows u16, count u32; then count x u32 hex index (ascending); then per hex:
// u8 terrain (base | feature << 3 | river << 6), u8 relief, u8 Köppen class, u8 country, u16 ecoregion, i16 elevation.
{
  const n = listed.length, buf = Buffer.alloc(12 + n * 4 + n * 8);
  buf.write('HEX1', 0, 'ascii'); buf.writeUInt16LE(COLS, 4); buf.writeUInt16LE(ROWS, 6); buf.writeUInt32LE(n, 8);
  let o = 12;
  for (const h of listed) { buf.writeUInt32LE(h, o); o += 4; }
  for (const h of listed) {
    buf[o] = base[h] | (feature[h] << 3) | (river[h] << 6); buf[o + 1] = relief[h]; buf[o + 2] = cls[h]; buf[o + 3] = country[h];
    buf.writeUInt16LE(ecoBest[h], o + 4); buf.writeInt16LE(elev[h], o + 6); o += 8;
  }
  writeFileSync(`${OUT}/board.bin`, buf);
  console.log(`board: ${n} hexes (${listed.filter((h) => kind[h] === LAND).length} land), ${(buf.length / 1e6).toFixed(2)} MB; relief flat/hills/mountains ${reliefStats.join('/')}`);
  console.log(`countries matched ${countryCodes.length - 1}; unmatched atlas names: ${unmatched.join(', ')}`);
}

// ---- Population per hex through time (Stadestér grids built on HYDE) -------------------------------
// Each grid cell (1/12 degree) adds its people to the listed land hex containing it, or to a listed
// neighbour when the centre falls in the sea. Output per year: "POP1", year i32, count u32, then one u16
// per listed hex (board order): code = round(log2(1 + people) * 2600), decode 2^(code / 2600) - 1.
const POP_YEARS = [-4000, -3000, -2000, -1000, 0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300,
  1400, 1500, 1600, 1700, 1750, 1800, 1850, 1900, 1920, 1940, 1950, 1975, 2000, 2025];
const popYears = [];
{
  const slotOf = new Int32Array(CELLS).fill(-1);
  listed.forEach((h, i) => { if (kind[h] === LAND) slotOf[h] = i; });
  const target = (h) => { if (slotOf[h] >= 0) return slotOf[h]; let t = -1; neighbours(h, (j) => { if (t < 0 && slotOf[j] >= 0) t = slotOf[j]; }); return t; };
  let cellSlot = null;
  mkdirSync(`${OUT}/pop`, { recursive: true });
  for (const year of POP_YEARS) {
    const file = `data/raw/stadester-pop/stadester_population_${year}.png`;
    let png;
    try { png = decodePng(readFileSync(file)); } catch { console.log(`population: missing ${file}, skipped`); continue; }
    if (png.bpp !== 4) throw new Error(`${file}: expected RGBA`);
    const W = png.width, H = png.height, perDeg = W / 360;
    if (!cellSlot) {
      cellSlot = new Int32Array(W * H).fill(-1);
      for (let y = 0; y < H; y++) {
        const lat = 90 - (y + 0.5) / perDeg;
        if (lat > LAT_N + 1 || lat < LAT_S - 1) continue;
        const my = mercY(lat);
        for (let x = 0; x < W; x++) { const h = hexAtXY((x + 0.5) / W, my); if (h >= 0) cellSlot[y * W + x] = target(h); }
      }
    }
    const people = new Float64Array(listed.length);
    let total = 0, kept = 0;
    const d = png.data;
    for (let c = 0, o = 0; c < W * H; c++, o += 4) {
      const v = ((d[o] << 24) | (d[o + 1] << 16) | (d[o + 2] << 8) | d[o + 3]) >>> 0;
      if (!v) continue;
      total += v;
      const s = cellSlot[c];
      if (s >= 0) { people[s] += v; kept += v; }
    }
    const buf = Buffer.alloc(12 + listed.length * 2);
    buf.write('POP1', 0, 'ascii'); buf.writeInt32LE(year, 4); buf.writeUInt32LE(listed.length, 8);
    for (let i = 0; i < listed.length; i++) buf.writeUInt16LE(Math.min(65535, Math.round(Math.log2(1 + people[i]) * 2600)), 12 + i * 2);
    writeFileSync(`${OUT}/pop/${year}.bin`, buf);
    popYears.push(year);
    if (year % 500 === 0 || year >= 1900) console.log(`population ${year}: world ${(total / 1e6).toFixed(0)}M, on hexes ${(100 * kept / total).toFixed(1)}%`);
  }
}

// ---- Polity coverage ------------------------------------------------------------------------------
{
  const props = read('public/data/polities-props.json');
  const shapes = read('public/data/polities.geojson').features;
  const byKey = new Map(shapes.map((f, i) => [Number(f.properties?.k ?? i), f]));
  const lists = [], listIndex = new Map(), ofShape = new Int32Array(props.length).fill(-1);
  let tiny = 0;
  for (const p of props) {
    if (p.g) continue;
    const set = new Set();
    for (const rings of polygonsOf(byKey.get(p.k)?.geometry)) fillPolygon(rings, (h) => { if (kind[h] === LAND) set.add(h); });
    if (!set.size && Number.isFinite(p.lx)) {
      const h = hexAt(p.lx, p.ly);
      if (h >= 0 && kind[h] === LAND) { set.add(h); tiny++; }
    }
    if (!set.size) continue;
    const sorted = [...set].sort((a, b) => a - b);
    // Runs: varint(gap from the previous run's end), varint(length).
    const bytes = [];
    const varint = (v) => { while (v >= 128) { bytes.push((v & 127) | 128); v >>>= 7; } bytes.push(v); };
    let prev = 0;
    for (let i = 0; i < sorted.length;) {
      let j = i + 1;
      while (j < sorted.length && sorted[j] === sorted[j - 1] + 1) j++;
      varint(sorted[i] - prev); varint(j - i); prev = sorted[j - 1] + 1; i = j;
    }
    const key = Buffer.from(bytes).toString('base64');
    if (!listIndex.has(key)) { listIndex.set(key, lists.length); lists.push(Buffer.from(bytes)); }
    ofShape[p.k] = listIndex.get(key);
  }
  // Header: "OWN1", shapes u32, lists u32; then shapes x i32 list id (-1 = none); then lists x (u32 byte length, bytes).
  const total = lists.reduce((s, b) => s + 4 + b.length, 0);
  const buf = Buffer.alloc(12 + props.length * 4 + total);
  buf.write('OWN1', 0, 'ascii'); buf.writeUInt32LE(props.length, 4); buf.writeUInt32LE(lists.length, 8);
  let o = 12;
  for (const id of ofShape) { buf.writeInt32LE(id, o); o += 4; }
  for (const b of lists) { buf.writeUInt32LE(b.length, o); b.copy(buf, o + 4); o += 4 + b.length; }
  writeFileSync(`${OUT}/owners.bin`, buf);
  console.log(`owners: ${props.length} records, ${lists.length} distinct hex sets (${tiny} placed by label point), ${(buf.length / 1e6).toFixed(2)} MB`);
}

// ---- Wonders (Wikidata, by published rule) --------------------------------------------------------
const yearOf = (v) => { if (!v) return undefined; const m = /^(-?)(\d+)-/.exec(v); return m ? (m[1] ? -Number(m[2]) : Number(m[2])) : undefined; };
const coordOf = (v) => { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(v); return m ? [Number(m[1]), Number(m[2])] : null; };
const qid = (uri) => uri.split('/').pop();
const grouped = new Map();
for (const r of read('data/raw/wonders/heritage.json').results.bindings) {
  const id = qid(r.item.value);
  const w = grouped.get(id) ?? { q: id, n: r.itemLabel?.value ?? id, links: Number(r.links.value), crit: new Set(), coord: coordOf(r.coord.value) };
  if (r.critLabel) w.crit.add(r.critLabel.value);
  const s = yearOf(r.inception?.value), e = yearOf(r.dissolved?.value);
  if (s !== undefined) w.s = w.s === undefined ? s : Math.min(w.s, s);
  if (e !== undefined) w.e = w.e === undefined ? e : Math.max(w.e, e);
  if (r.article) w.a = decodeURIComponent(r.article.value.split('/wiki/')[1]);
  grouped.set(id, w);
}
const CULTURAL = ['(i)', '(ii)', '(iii)', '(iv)', '(v)', '(vi)'], NATURAL = ['(vii)', '(viii)', '(ix)', '(x)'];
const all = [...grouped.values()].filter((w) => w.coord && !/^Q\d+$/.test(w.n));
const cultural = all.filter((w) => CULTURAL.some((c) => w.crit.has(c)) && w.s !== undefined).sort((a, b) => b.links - a.links).slice(0, 120).map((w) => ({ ...w, kind: 'c' }));
const natural = all.filter((w) => NATURAL.some((c) => w.crit.has(c)) && !CULTURAL.some((c) => w.crit.has(c))).sort((a, b) => b.links - a.links).slice(0, 40).map((w) => ({ ...w, kind: 'n', s: undefined, e: undefined }));
// Destruction dates Wikidata lacks (Wikipedia articles of each): earthquake 226 BCE; burned and closed by 401 CE.
const ANCIENT_END = { Q41553: -226, Q43018: 401 };
const ancient = read('data/raw/wonders/ancient.json').results.bindings.map((r) => ({
  q: qid(r.item.value), n: r.itemLabel.value, links: Number(r.links.value), coord: coordOf(r.coord.value), kind: 'a',
  s: yearOf(r.inception?.value), e: yearOf(r.dissolved?.value) ?? ANCIENT_END[qid(r.item.value)],
  a: r.article ? decodeURIComponent(r.article.value.split('/wiki/')[1]) : undefined,
}));
const wonders = [...ancient, ...cultural.filter((w) => !ancient.some((a) => a.q === w.q)), ...natural].map((w) => ({
  n: w.n, q: w.q, k: w.kind, lng: w.coord[0], lat: w.coord[1], h: hexAt(w.coord[0], w.coord[1]), s: w.s, e: w.e, l: w.links, a: w.a,
}));
for (const w of wonders) if (w.h >= 0 && !kind[w.h]) {
  // A coastal or island wonder sits on the nearest listed hex.
  let best = -1; neighbours(w.h, (j) => { if (best < 0 && kind[j] === LAND) best = j; }); if (best >= 0) w.h = best;
}

// ---- Meta file ---------------------------------------------------------------------------------------
const cities = cityList.filter((c) => c.hex >= 0).map((c) => ({ n: c.name, o: c.other, c: c.country, lng: c.lng, lat: c.lat, h: c.hex,
  p: c.series.flatMap(([y, v]) => [y, Math.round(v / 1000)]) }));
const meta = {
  version: 1, cols: COLS, rows: ROWS, popYears,
  koppen: KOPPEN, countries: countryCodes, cities, wonders,
  sources: {
    cities: 'Reba, Reitsma & Seto (2016), Spatializing 6,000 years of global urbanization, Scientific Data 3:160034 (Chandler and Modelski)',
    elevation: 'AWS Terrain Tiles (Mapzen; SRTM, GMTED2010, ETOPO1 and others)',
    wonders: 'Wikidata (CC0): World Heritage properties and the Seven Wonders of the Ancient World',
    population: 'Stadestér population rasters (MIT), built on HYDE 3.x (Klein Goldewijk et al., CC BY 4.0)',
  },
};
writeFileSync(`${OUT}/meta.json`, JSON.stringify(meta));
updateResearchCities();
execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['data/build-city-ownership.py'], { stdio: 'inherit' });
console.log(`cities: ${cities.length}; wonders: ${wonders.length} (${ancient.length} ancient, ${cultural.length} cultural, ${natural.length} natural); meta ${(JSON.stringify(meta).length / 1e6).toFixed(2)} MB`);
