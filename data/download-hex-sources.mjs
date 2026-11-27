/**
 * Downloads the outside sources the Tiles view (hex board) is built from, into data/raw/ (not committed):
 *
 *   data/raw/terrarium/4/<x>/<y>.png   elevation, AWS Terrain Tiles ("terrarium" encoding, zoom 4, about
 *                                      10 km per pixel at the equator). Sources: SRTM, GMTED2010, ETOPO1 and
 *                                      others, collected by Mapzen; see https://github.com/tilezen/joerd
 *   data/raw/reba/*.csv                Reba, Reitsma & Seto 2016, "Spatializing 6,000 years of global
 *                                      urbanization" (Chandler and Modelski city populations, geocoded).
 *                                      Copied from the Stadestér repository (MIT), which keeps the original
 *                                      V2 files; the NASA SEDAC original needs an Earthdata login.
 *   data/raw/wonders/*.json            Wikidata (CC0): World Heritage properties and the Seven Wonders of the
 *                                      Ancient World, with coordinates, dates, criteria and sitelink counts.
 *
 * Run from the repo root:   node data/download-hex-sources.mjs        then   node data/build-hexes.mjs
 * Files already present are kept; delete one to fetch it again.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const AGENT = 'unity-of-being-data-build/0.1 (static historical map; one-off download)';

async function get(url, { tries = 4, accept } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': AGENT, ...(accept ? { Accept: accept } : {}) } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt >= tries) throw new Error(`${url}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}

async function save(path, url, options) {
  if (existsSync(path)) return false;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, await get(url, options));
  return true;
}

// ---- Elevation ------------------------------------------------------------------------------------
const Z = 4;
const jobs = [];
for (let x = 0; x < 2 ** Z; x++) for (let y = 0; y < 2 ** Z; y++) {
  jobs.push([`data/raw/terrarium/${Z}/${x}/${y}.png`, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`]);
}
let fetched = 0;
for (let i = 0; i < jobs.length; i += 8) {
  const done = await Promise.all(jobs.slice(i, i + 8).map(([path, url]) => save(path, url)));
  fetched += done.filter(Boolean).length;
}
console.log(`elevation: ${jobs.length} tiles (${fetched} downloaded now)`);

// ---- Cities (Reba et al. 2016) ---------------------------------------------------------------------
const REBA = 'https://raw.githubusercontent.com/ConfoederatioVF/Stadester/main/input';
for (const file of ['chandler/chandlerV2.csv', 'modelski/modelskiAncientV2.csv', 'modelski/modelskiModernV2.csv']) {
  await save(`data/raw/reba/${file.split('/')[1]}`, `${REBA}/${file}`);
}
console.log('cities: Reba et al. 2016 CSVs present');

// ---- Wonders (Wikidata) ----------------------------------------------------------------------------
const sparql = (query) => `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
const HERITAGE = `
SELECT ?item ?itemLabel ?coord ?inception ?dissolved ?links ?crit ?critLabel ?article WHERE {
  ?item wdt:P1435 wd:Q9259 ; wdt:P625 ?coord ; wikibase:sitelinks ?links .
  FILTER(?links >= 12)
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?item wdt:P576 ?dissolved }
  OPTIONAL { ?item wdt:P2614 ?crit }
  OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
const ANCIENT = `
SELECT ?item ?itemLabel ?coord ?inception ?dissolved ?links ?article WHERE {
  wd:Q489772 wdt:P527 ?item . ?item wdt:P625 ?coord ; wikibase:sitelinks ?links .
  OPTIONAL { ?item wdt:P571 ?inception }
  OPTIONAL { ?item wdt:P576 ?dissolved }
  OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
await save('data/raw/wonders/heritage.json', sparql(HERITAGE), { accept: 'application/sparql-results+json' });
await save('data/raw/wonders/ancient.json', sparql(ANCIENT), { accept: 'application/sparql-results+json' });
console.log('wonders: Wikidata query results present');
