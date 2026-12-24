/**
 * Which of the many town looks, layouts and wayside buildings goes where. `cityLook` starts from the broad rules of
 * `cityStyle` (variety.ts) and gives a share of a region's towns one of the newer looks, so the first ones stay on
 * the map among them. A town keeps its look from year to year until the rules for its region change.
 */
import { cityStyle, steady, type ShapeName, type SizeName, type StyleName } from './variety.ts';
import type { LandmarkName } from './landmarks.ts';

const within = (v: number, a: number, b: number): boolean => v >= a && v <= b;

export function cityLook(lng: number, lat: number, year: number, pop: number): StyleName {
  const base = cityStyle(lng, lat, year, pop), v = steady(lng / 360, lat / 180, 23);
  /** The first look in the list whose share covers this town. */
  const pick = (...shares: [StyleName, number][]): StyleName => { let at = 0; for (const [look, share] of shares) { at += share; if (v < at) return look; } return base; };
  const namerica = within(lng, -170, -52) && lat > 25;
  if (base === 'modern') {
    if (year < 1965 && (namerica || (lng < 30 && lat > 36))) return pick(['deco', 0.75]);
    if (within(lng, 46, 60) && within(lat, 21, 30) && year >= 1985) return pick(['gulf', 0.8]);
    if ((lng > 13 && lat > 44) || (within(lng, 40, 80) && lat > 37) || (within(lng, 98, 131) && lat > 30 && year < 2000)) return pick(['blocks', year < 1995 ? 0.7 : 0.45]);
    if (Math.abs(lat) < 27 || (lng < -30 && lat < 32)) return pick(['sunbelt', 0.6]);
    return base;
  }
  const italy = within(lng, 7, 18.6) && within(lat, 36.5, 46) && !(lng > 13.6 && lat > 43.6), balkans = within(lng, 18.8, 30) && within(lat, 35, 45), turkey = within(lng, 25.8, 44) && within(lat, 35.8, 42);
  if (base === 'west' || base === 'classical') {
    if (namerica) return pick(['frontier', 0.72]);
    if (lng > 110 && lat < 0) return pick(['frontier', 0.6]);
    if ((balkans && year >= 1420 && year < 1880) || (turkey && year >= 1380)) return pick(['ottoman', 0.72]);
    if ((balkans || turkey) && within(year, 480, 1453)) return pick(['byzantine', 0.74]);
    if (base === 'classical') return italy && year > 500 ? pick(['byzantine', 0.4]) : base;
    if (lng < 5 && lat < 39.6) return within(year, 1200, 1600) ? pick(['moorish', 0.45]) : pick(['colonial', 0.4]);
    if (italy) return year >= 950 && year < 1920 ? pick(['italian', 0.76]) : base;
    if (within(lng, 5.8, 15.6) && within(lat, 45.8, 47.9) && year >= 1100) return pick(['alpine', 0.45], ['baroque', year >= 1660 ? 0.3 : 0]);
    if (within(lng, 2.4, 29) && lat > 50.6 && lat < 58.5 && year >= 1200) return pick(['hanse', 0.5], [year >= 1660 ? 'baroque' : 'gothic', 0.25]);
    if (year >= 1660 && lng > 1 && lat > 43) return pick(['baroque', 0.5]);
    return year >= 1150 ? pick(['gothic', 0.55]) : base;
  }
  if (base === 'roundhouse') {
    if (within(lng, 19.5, 28.5) && within(lat, 34.5, 40) && year < -1050) return pick(['minoan', 0.85]);
    if (lng > -30) return base;
    if (lng < -118 && lat > 42) return pick(['totem', 0.85]);
    if (within(lng, -98, -77) && lat < 41 && year >= 800) return pick(['mounds', 0.85]);
    return within(lng, -95, -58) && lat > 38 && lat < 52 ? pick(['longhouse', 0.85]) : base;
  }
  if (base === 'islamic') {
    if (lng < 12) return pick(['moorish', 0.8]);
    if (turkey && year >= 1100 || balkans) return year >= 1350 ? pick(['ottoman', 0.8]) : base;
    if (lng >= 46 && !(lat < 28 && lng < 57) || (lng > 44 && lat > 36)) return pick(['persian', 0.76]);
    return year >= 1517 && lng > 24 && lat > 29 ? pick(['ottoman', 0.35]) : base;
  }
  if (base === 'mud') {
    if (lng < -100) return pick(['pueblo', 0.85]);
    return lng > 46.5 && within(year, -600, 650) ? pick(['achaemenid', 0.72]) : base;
  }
  if (base === 'meso') return lng > -92.6 ? pick(['maya', 0.85]) : base;
  if (base === 'african') {
    if (within(lng, 35.5, 44) && within(lat, 6, 16.5)) return pick(['ethiopian', 0.8]);
    if (lng > 38.4 && lat < 5 && year >= 800) return pick(['swahili', 0.85]);
    return lat < -9 ? pick(['zimbabwe', 0.75]) : base;
  }
  if (within(lng, 80.4, 102) && within(lat, 28.8, 37) && year >= 600) return pick(['tibet', 0.8]);
  if (base === 'southasia') return lat < 17.2 && lng > 73 ? pick(['dravidian', 0.8]) : base;
  if (base === 'eastasia') return within(lng, 129.35, 146) && lat > 29 ? pick(['japan', 0.85]) : base;
  return base === 'seasia' && lat < 7 && lng > 95 ? pick(['java', 0.72]) : base;
}

export interface Ground { /** Metres above the sea. */ height: number; /** Water just below the town on the picture. */ water: boolean }
const PLANNED: Partial<Record<StyleName, number>> = { classical: 0.5, eastasia: 0.62, japan: 0.25, colonial: 0.4, achaemenid: 0.4, mud: 0.25, andes: 0.3, modern: 0.3, deco: 0.4, frontier: 0.4, blocks: 0.4 };
const FORTIFIED = new Set<StyleName>(['west', 'gothic', 'hanse', 'baroque', 'italian', 'colonial', 'alpine', 'ottoman']);
const LARGE = new Set<SizeName>(['burg', 'city', 'great', 'mega', 'giga']);

/** How a town is laid out. `v` is steady for the town. */
export function cityShape(look: StyleName, size: SizeName, year: number, v: number, at: Ground): ShapeName {
  if (size === 'post' || size === 'hamlet' || size === 'village') return 'round';
  if (at.water && v < 0.7) return 'port';
  if (LARGE.has(size) && FORTIFIED.has(look) && year >= 1560 && year < 1860 && v < 0.5) return 'star';
  if (at.height > 420 && size !== 'mega' && size !== 'giga' && v > 0.45 && look !== 'steppe' && look !== 'modern') return 'hill';
  return v < (PLANNED[look] ?? 0) ? 'square' : 'round';
}

/** A small building beside the roads near a town of this look; null leaves the spot empty. */
export function wayside(look: StyleName, year: number, height: number, v: number, w: number): LandmarkName | null {
  const from = (...list: LandmarkName[]): LandmarkName => list[Math.floor(w * list.length) % list.length];
  if (year >= 1960) return v < 0.3 ? from('windTurbines', 'factory', 'airport', 'powerStation') : v < 0.6 && year < 2100 ? 'farm' : null;
  if (year >= 1830 && (look === 'industrial' || look === 'deco')) return from('factory', 'mine', 'farm', 'church');
  if (height > 700 && v < 0.35) return from('mine', 'quarry', 'watchtower');
  switch (look) {
    case 'west': case 'gothic': case 'hanse': case 'alpine': case 'baroque': case 'italian':
      if (year < 1000) return from('farm', 'church', 'watchtower', 'monastery');
      return year < 1650 ? from('castle', 'farm', look === 'italian' ? 'monastery' : 'windmill', 'church', 'keep', 'monastery', 'inn', 'watermill') : from('farm', 'windmill', 'church', 'inn', 'watermill', 'ruinTower');
    case 'byzantine': return from('monastery', 'church', 'farm', 'keep', 'ruinTower');
    case 'rus': return from('farm', 'monastery', 'palisade', 'watchtower', 'watermill');
    case 'classical': return from('temple', 'farm', 'aqueduct', 'arch', 'watchtower', 'quarry');
    case 'islamic': case 'persian': case 'moorish': case 'ottoman': return from('caravan', 'mosque', 'keep', 'farm', 'market', 'oasisPalms');
    case 'eastasia': return from('pagoda', 'farm', 'shrine', 'watchtower', 'inn');
    case 'japan': return from('shrine', 'pagoda', 'farm', 'tenshu', 'inn');
    case 'southasia': case 'dravidian': return from('hindu', 'stupa', 'farm', 'market', 'keep');
    case 'seasia': case 'java': return from('stupa', 'farm', 'khmer', 'market');
    case 'tibet': return from('stupa', 'monastery', 'yurts');
    case 'steppe': return from('yurts', 'camp', 'yurts', 'caravan');
    case 'nile': return from('obelisk', 'farm', 'sphinx', 'farm');
    case 'mud': case 'achaemenid': return from('farm', 'ziggurat', 'farm', 'watchtower', 'caravan');
    case 'nordic': return from('farm', 'dolmen', 'palisade', 'graves');
    case 'roundhouse': return from('stoneCircle', 'farm', 'dolmen', 'palisade', 'mound');
    case 'maya': case 'meso': return from('stepPyramid', 'farm', 'market', 'farm');
    case 'andes': return from('terraces', 'farm', 'quarry');
    case 'colonial': return from('church', 'farm', 'mine', 'starFort', 'monastery');
    case 'frontier': return from('farm', 'church', 'palisade', 'mine', 'inn', 'camp');
    case 'african': case 'swahili': case 'zimbabwe': case 'ethiopian': return from('farm', 'market', 'caravan', look === 'ethiopian' ? 'lalibela' : 'camp');
    case 'mounds': return from('mound', 'farm', 'camp');
    case 'longhouse': case 'totem': case 'pueblo': return from('camp', 'farm', look === 'pueblo' ? 'cliffHouse' : 'graves');
    default: return v < 0.5 ? 'farm' : null;
  }
}
