/**
 * Special ground the climate map does not know: marsh, salt, lava, sand seas, heath and more, and four invented
 * ones for made-up worlds. A ground is a climate code that starts with "x", so the painter treats it like any
 * other climate (src/painted/render.ts). `SPOTS` puts some where they are found in the world, as rough ovals
 * typed in by hand; people paint the rest with the Worldbuild brushes (src/painted/marks.ts).
 */
import type { Skin } from './stamps.ts';
import { fbm, type RGB } from './noise.ts';

export interface Ground {
  name: string;
  tones: [RGB, RGB]; patch: [RGB, number];
  /** Woods: added to how thickly trees stand, and which trees (`plant` or `wild` in variety.ts), by share. */
  wood: number; trees: [string, number][];
  /** Small things on open ground and how often. */
  small: [string, number][];
  peak?: Skin; hill?: Skin;
  /** 1 is a real one; 0 invented. */
  real: 0 | 1;
}
const skin = (lit: RGB, mid: RGB, dark: RGB, foot: RGB): Skin => ({ lit, mid, dark, foot, snow: 2 });
const g = (name: string, a: RGB, b: RGB, patch: [RGB, number], wood: number, trees: [string, number][], small: [string, number][], peak?: Skin, hill?: Skin, real: 0 | 1 = 1): Ground => ({ name, tones: [a, b], patch, wood, trees, small, peak, hill, real });

export const GROUNDS: Record<string, Ground> = {
  xmarsh: g('Marsh', [86, 108, 66], [126, 136, 74], [[78, 112, 102], 0.6], -0.12, [['bogTree', 0.6], ['birch', 1]], [['pool', 0.16], ['reeds', 0.3], ['sedge', 0.42]]),
  xmangrove: g('Mangrove', [62, 96, 58], [96, 124, 66], [[70, 116, 108], 0.6], 0.16, [['mangrove', 1]], [['pool', 0.14], ['reeds', 0.22]]),
  xsalt: g('Salt flat', [222, 216, 202], [242, 240, 232], [[206, 208, 206], 0.6], -0.9, [], [['saltCrack', 0.16]], skin([232, 214, 190], [176, 156, 138], [104, 88, 82], [218, 208, 190])),
  xbadlands: g('Badlands', [196, 132, 84], [222, 172, 116], [[172, 96, 64], 0.65], -0.7, [], [['hoodoo', 0.075], ['steppeGrass', 0.12], ['bare', 0.13]], skin([232, 164, 104], [180, 104, 66], [96, 48, 36], [204, 148, 96]), skin([236, 180, 122], [188, 118, 76], [112, 62, 44], [208, 154, 102])),
  xlava: g('Lava field', [70, 64, 62], [100, 92, 84], [[118, 122, 72], 0.55], -0.8, [], [['lavaCrack', 0.06], ['rock', 0.13], ['moss', 0.24]], skin([124, 112, 106], [76, 66, 64], [32, 28, 30], [92, 84, 78]), skin([116, 106, 100], [76, 68, 64], [38, 34, 34], [92, 86, 78])),
  xheath: g('Heath', [118, 104, 86], [150, 126, 116], [[142, 98, 128], 0.7], -0.22, [['scrub', 0.5], ['birch', 1]], [['heather', 0.34], ['rock', 0.36]], skin([178, 154, 150], [122, 102, 106], [62, 52, 60], [130, 118, 94])),
  xmeadow: g('Flower meadow', [122, 158, 66], [172, 188, 88], [[196, 186, 104], 0.5], -0.16, [['leaf', 0.6], ['birch', 1]], [['flowers', 0.4]]),
  xlavender: g('Lavender', [144, 132, 142], [176, 160, 122], [[136, 112, 172], 0.8], -0.2, [['cypress', 0.4], ['olive', 1]], [['lavender', 0.46]]),
  xerg: g('Sand sea', [222, 178, 108], [246, 214, 146], [[232, 166, 98], 0.55], -0.9, [], [['dune', 0.2], ['bigDune', 0.235]], skin([250, 218, 150], [212, 164, 100], [140, 96, 60], [230, 190, 122]), skin([252, 222, 156], [214, 168, 104], [146, 102, 64], [230, 190, 122])),
  xautumn: g('Autumn woods', [142, 122, 58], [186, 148, 70], [[196, 118, 62], 0.5], 0.14, [['autumn', 0.8], ['goldBirch', 1]], [['flowers', 0.03]]),
  xblossom: g('Blossom vale', [128, 160, 84], [178, 192, 112], [[222, 176, 176], 0.5], 0.06, [['blossom', 0.75], ['leaf', 1]], [['flowers', 0.12]]),
  xbamboo: g('Bamboo', [96, 132, 58], [140, 162, 78], [[82, 122, 62], 0.5], 0.16, [['bamboo', 0.85], ['leaf', 1]], []),
  xredwood: g('Giant forest', [76, 98, 52], [112, 122, 66], [[62, 88, 58], 0.5], 0.2, [['giant', 0.85], ['pine', 1]], [['fern', 0.14]]),
  xpine: g('Dark pine woods', [66, 88, 54], [98, 114, 62], [[54, 78, 62], 0.5], 0.22, [['spruce', 0.7], ['pine', 1]], [['fern', 0.06]]),
  xglacier: g('Glacier', [206, 224, 234], [240, 246, 248], [[176, 208, 226], 0.7], -0.9, [], [['crevasse', 0.13]], skin([248, 252, 253], [196, 216, 230], [110, 142, 172], [218, 230, 236]), skin([248, 252, 253], [204, 222, 234], [132, 164, 192], [218, 230, 236])),
  xmoss: g('Moss lands', [104, 124, 62], [146, 156, 80], [[84, 80, 72], 0.6], -0.5, [['birch', 1]], [['moss', 0.22], ['rock', 0.28]], skin([150, 148, 118], [90, 92, 74], [42, 44, 42], [116, 128, 70]), skin([150, 164, 84], [96, 116, 56], [48, 62, 36], [118, 134, 66])),
  // Invented.
  xmushroom: g('Mushroom woods', [92, 92, 104], [126, 118, 122], [[112, 82, 122], 0.7], 0.12, [['mushroom', 1]], [['toadstool', 0.22], ['fern', 0.28]], skin([170, 150, 180], [110, 92, 126], [54, 44, 68], [116, 108, 116]), skin([166, 152, 170], [110, 98, 120], [60, 52, 70], [116, 108, 116]), 0),
  xcrystal: g('Crystal fields', [122, 146, 164], [168, 188, 196], [[150, 132, 186], 0.6], -0.24, [['crystal', 1]], [['shard', 0.16]], skin([222, 236, 248], [140, 160, 204], [70, 74, 134], [152, 170, 184]), skin([214, 230, 244], [142, 162, 200], [80, 88, 142], [152, 170, 184]), 0),
  xblight: g('Blighted land', [84, 78, 72], [112, 102, 88], [[96, 72, 96], 0.6], -0.06, [['deadTree', 1]], [['bones', 0.02], ['toadstool', 0.05], ['bare', 0.12]], skin([128, 118, 116], [76, 68, 72], [32, 28, 36], [96, 88, 82]), skin([124, 114, 108], [78, 70, 70], [38, 34, 40], [96, 88, 82]), 0),
  xfey: g('Enchanted woods', [74, 124, 104], [118, 160, 128], [[104, 118, 166], 0.6], 0.18, [['glowTree', 0.8], ['blossom', 1]], [['toadstool', 0.05], ['flowers', 0.24], ['fern', 0.3]], skin([170, 200, 190], [100, 136, 138], [44, 66, 84], [106, 146, 122]), skin([158, 196, 160], [98, 140, 116], [46, 76, 74], [106, 146, 122]), 0),
};
export type GroundCode = keyof typeof GROUNDS;

/** Rough ovals: longitude, latitude, half width and half height in degrees. */
const SPOTS: Record<string, [number, number, number, number][]> = {
  xmarsh: [[28, 51.9, 3, 0.8], [30.5, 7.5, 1.6, 1.8], [-57, -17.8, 1.4, 2], [-80.9, 25.8, 0.6, 0.7], [47, 31, 0.9, 0.5], [22.8, -19.3, 0.9, 0.7], [78, 57, 3.5, 1.4], [29.3, 45.1, 0.6, 0.4], [68, 61.5, 3, 1.8], [-84, 53.3, 4, 1.6], [0.1, 52.6, 0.4, 0.3], [-90.6, 29.9, 1.4, 0.4]],
  xmangrove: [[89.2, 21.9, 1, 0.45], [6, 4.8, 1.3, 0.45], [105.4, 9.4, 0.8, 0.6], [-50.4, 0.4, 0.8, 0.9], [138.6, -7.2, 1, 0.8], [-15.9, 11.9, 0.7, 0.6]],
  xsalt: [[-67.5, -20.2, 0.9, 0.5], [-113.4, 40.7, 0.7, 0.5], [54.5, 34.7, 1.8, 0.6], [16.3, -18.8, 0.9, 0.35], [25.5, -20.8, 1, 0.5], [70, 24, 1.4, 0.4], [137.3, -28.6, 0.8, 0.9], [8.4, 33.7, 0.8, 0.35], [40.4, 14, 0.4, 0.5], [94.5, 37, 1.6, 0.5]],
  xbadlands: [[-102.3, 43.7, 1, 0.5], [-111.3, 37.2, 1.9, 1.1], [34.8, 38.6, 0.6, 0.35], [-112.3, 51, 0.9, 0.6], [-67.9, -30.1, 0.7, 0.6], [-1.5, 42.2, 0.3, 0.2]],
  xlava: [[-19.5, 64.3, 1.6, 0.35], [-22, 63.95, 0.6, 0.2], [-113.5, 43.3, 0.5, 0.3], [40, 25.2, 0.9, 1.1], [-155.3, 19.4, 0.4, 0.3], [40.6, 12.8, 0.6, 0.5]],
  xheath: [[-4.6, 57, 1.3, 0.8], [10, 53.1, 0.5, 0.2], [8.7, 56, 0.4, 0.7], [-3.9, 50.6, 0.3, 0.2], [-1, 54.4, 0.4, 0.2], [19.5, -34, 1.4, 0.4], [-8.9, 53.8, 0.7, 0.6]],
  xlavender: [[5.8, 43.95, 0.5, 0.25]],
  xerg: [[50, 20, 4, 1.6], [7.5, 31, 2, 1.2], [1, 30.6, 1.6, 0.7], [82.5, 38.8, 4.4, 1.1], [15.1, -24.5, 0.4, 1.7], [102.3, 40.2, 1.2, 0.6], [124, -20, 2.8, 1.4], [137, -25, 1.2, 1.2], [59.5, 39.5, 2.8, 0.9], [71, 27, 1.5, 1.1], [25, 26.8, 2.6, 2.2], [-9, 21, 2, 1.6]],
  xautumn: [[-72.5, 43.8, 2, 1.2]],
  xblossom: [[135.9, 34.35, 0.4, 0.25]],
  xbamboo: [[104.6, 28.8, 1.1, 0.6]],
  xredwood: [[-123.9, 40.8, 0.4, 1.4]],
  xpine: [[8.2, 48.1, 0.25, 0.5]],
  xglacier: [[-73.4, -49, 0.5, 1.3], [-16.8, 64.4, 0.9, 0.35], [76, 35.8, 1.1, 0.45], [-140, 60.5, 1.7, 0.45]],
  xmoss: [[-20.2, 65.2, 2.6, 0.7], [-7, 62.1, 0.5, 0.3]],
  xmeadow: [[11.5, 46.5, 0.5, 0.2], [86.5, 49.6, 1.4, 0.6]],
};
const CELL = 6, near = new Map<number, [string, number, number, number, number][]>();
for (const [code, list] of Object.entries(SPOTS)) for (const [lng, lat, rx, ry] of list) {
  for (let j = Math.floor((lat - ry * 1.3) / CELL); j <= Math.floor((lat + ry * 1.3) / CELL); j++) for (let i = Math.floor((lng - rx * 1.3) / CELL); i <= Math.floor((lng + rx * 1.3) / CELL); i++) {
    const key = j * 1000 + i, all = near.get(key); if (all) all.push([code, lng, lat, rx, ry]); else near.set(key, [[code, lng, lat, rx, ry]]);
  }
}
/** The special ground at a place in the real world, '' where there is none. Edges wander. */
export function spotAt(lng: number, lat: number): string {
  const list = near.get(Math.floor(lat / CELL) * 1000 + Math.floor(lng / CELL));
  if (!list) return '';
  for (const [code, x, y, rx, ry] of list) {
    const d = ((lng - x) / rx) ** 2 + ((lat - y) / ry) ** 2;
    if (d < 1.6 && d + (fbm(lng * 2.6, lat * 3.4, 631) - 0.5) * 1.3 < 0.95) return code;
  }
  return '';
}
