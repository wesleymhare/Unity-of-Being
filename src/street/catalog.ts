/** What can be built in Street mode: groups along the bottom bar, and the figures behind each thing. All invented. */
import { AGES, ageOf, grown } from './ages.ts';
import { PACKS } from './packs.ts';
export type Lot = 'lawn' | 'pave' | 'concrete' | 'none';
export type Need = 'learning' | 'health' | 'safety' | 'fun';
export interface Item {
  id: string; name: string; group: Group; note: string; cost: number;
  /** Models to choose from; `big` are the four-tile ones a zone can grow. */
  models: string[]; big?: string[];
  size: 1 | 2; lot: Lot;
  /** Set for zones: painted land that builds itself. */
  zone?: number; colour?: string;
  homes?: number; jobs?: number; power?: number; water?: number; upkeep?: number;
  serves?: Need; reach?: number;
  /** Paints an area that lays itself out and builds itself (plan.ts, `STATS`), or turns an area into a style. */
  plan?: string; theme?: string;
  /** The model in its picture, for things that are not one. */
  shown?: string;
  /** Pack it comes with (packs.ts), and what a zone grows in that pack's style. */
  pack?: string; styled?: Record<string, { models: string[]; big?: string[]; name?: string; note?: string }>;
  /** The older age it belongs to (ages.ts), and the thing of today it stands in for. */
  age?: string; of?: string;
}
export const GROUPS = ['Zoning', 'Themes', 'Roads', 'Homes', 'Commercial', 'Industry', 'Services', 'Utilities', 'Parks', 'City art', 'Farm', 'Nature', 'Terrain', 'Bulldoze'] as const;
export type Group = (typeof GROUPS)[number];
/** The categories that are painted land: they build themselves, and take the town's age. */
export const ZONED: readonly Group[] = ['Homes', 'Commercial', 'Industry'];

const zone = (group: Group, n: number, id: string, name: string, colour: string, note: string, models: string[], rest: Partial<Item>): Item =>
  ({ id, name, group, note, cost: 20, models, size: 1, lot: 'lawn', zone: n, colour, ...rest });
const thing = (group: Group, id: string, name: string, cost: number, note: string, models: string[], size: 1 | 2, lot: Lot, rest: Partial<Item> = {}): Item =>
  ({ id, name, group, note, cost, models, size, lot, ...rest });
const three = (name: string): string[] => [0, 1, 2].map((n) => name + n);

/** Areas that build themselves: streets, buildings, services, power and water. */
const plan = (id: string, name: string, shown: string, note: string): Item => thing('Zoning', `plan-${id}`, name, 0, note, [], 1, 'none', { plan: id, shown });
/** What an area looks like once a style is painted over it. */
const theme = (id: string, name: string, shown: string, note: string, pack?: string): Item => thing('Themes', `theme-${id || 'modern'}`, name, 0, note, [], 1, 'none', { theme: id, shown, pack });

export const ITEMS: Item[] = [
  plan('mixed', 'A bit of everything', 'arcade', 'Drag over open land. Streets, homes, shops, work, services, power and water, all laid out for you.'),
  plan('homes', 'Homes', 'house0', 'Streets of houses, denser in the middle, with a garden and a corner shop.'),
  plan('shops', 'Shops', 'shophouse0', 'A shopping quarter round a square.'),
  plan('offices', 'Offices', 'tower0', 'Towers, food trucks and somewhere to sit.'),
  plan('industry', 'Industry', 'factory0', 'Workshops and factories. Keep it away from homes.'),
  plan('learning', 'Learning', 'school', 'Colleges and libraries among homes.'),
  plan('health', 'Health', 'clinic', 'Clinics and gardens among homes.'),
  plan('safety', 'Safety', 'fireHouse', 'Police and fire houses among homes.'),
  plan('fun', 'Fun', 'plaza', 'Squares, courts, a ball field and a lot of green.'),
  plan('food', 'Food', 'farm', 'Farmhouses and fields.'),
  theme('', 'Generic Modern', 'shop0', 'Ordinary buildings of today, found anywhere.'),
  ...AGES.map((a) => theme(a.id, a.name, `${a.id}Houses0`, `${a.when[0].toUpperCase()}${a.when.slice(1)}. ${a.note}`)),
  ...PACKS.map((p) => theme(p.id, p.name, p.show[0], p.note, p.id)),
  thing('Roads', 'road', 'Street', 10, 'Drag to lay a street. Homes and shops only grow near one.', [], 1, 'none'),
  zone('Homes', 1, 'houses', 'Houses', '#a9c98a', 'Family houses with gardens.', [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `house${n}`), { homes: 4, power: 1, water: 1, styled: { east: { models: [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `eastHouse${n}`) }, japan: { models: [0, 1, 2, 3].map((n) => `japanHouse${n}`) } } }),
  zone('Homes', 2, 'rows', 'Row houses', '#8fbf9a', 'Narrow town houses, two to a lot.', [0, 1, 2, 3].map((n) => `row${n}`), { homes: 10, power: 2, water: 2, styled: { east: { models: [0, 1, 2, 3].map((n) => `eastRow${n}`) }, japan: { models: [0, 1, 2, 3].map((n) => `japanRow${n}`) } } }),
  zone('Homes', 3, 'flats', 'Apartments', '#7fae9a', 'Brick walk-ups, and long blocks where four lots are free.', [0, 1, 2, 3].map((n) => `flats${n}`), { styled: { east: { models: [0, 1, 2, 3].map((n) => `eastFlats${n}`) }, japan: { models: [0, 1, 2, 3].map((n) => `japanRow${n}`), big: ['springInn'], name: 'Townhouse rows', note: 'Long wooden rows, and an inn where four lots are free.' } }, big: ['slab0', 'slab1'], homes: 28, power: 4, water: 4 }),
  zone('Homes', 7, 'selfbuilt', 'Self-built homes', '#c9a97a', 'Built a room at a time by the people in them: brick, block, tin and paint.', [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `selfbuilt${n}`), { homes: 9, power: 1, water: 1, lot: 'none' }),
  zone('Homes', 8, 'highrise', 'High-rise homes', '#6f9fa8', 'Tower blocks, and whole estates where four lots are free.', three('point'), { big: ['estate0', 'estate1', 'estate2', 'estate3'], homes: 46, power: 7, water: 6, lot: 'pave' }),
  zone('Commercial', 4, 'shops', 'Shops', '#8fb4cc', 'Corner shops and cafés, with an arcade where four lots are free.', [0, 1, 2, 3, 4].map((n) => `shop${n}`), { styled: { east: { models: [0, 1, 2, 3, 4].map((n) => `eastShop${n}`), big: ['bazaar'] }, japan: { models: [0, 1, 2, 3].map((n) => `japanShop${n}`) } }, big: ['arcade'], jobs: 7, power: 2, water: 1, lot: 'pave' }),
  zone('Commercial', 9, 'shophouses', 'Shops with homes above', '#7fa6b8', 'A shutter at street level, signs, and three to six floors of flats.', [0, 1, 2, 3, 4, 5].map((n) => `shophouse${n}`), { jobs: 8, homes: 6, power: 3, water: 2, lot: 'pave' }),
  zone('Commercial', 5, 'offices', 'Offices', '#b3a2cc', 'Office buildings, and towers where four lots are free.', three('office'), { styled: { japan: { models: [0, 1, 2, 3].map((n) => `japanShop${n}`), name: 'Merchant houses', note: 'Trading houses behind blue curtains.' } }, big: ['tower0', 'tower1', 'cityTower0', 'cityTower1', 'cityTower2', 'cityTower3', 'cityTower4'], jobs: 24, power: 5, water: 2, lot: 'pave' }),
  zone('Industry', 6, 'industry', 'Industry', '#d9bf7a', 'Workshops and factories. Keep them away from homes.', [...three('workshop'), 'brickKiln'], { big: ['factory0', 'factory1'], jobs: 14, power: 6, water: 3, lot: 'concrete' }),
  thing('Services', 'townHall', 'Town hall', 4000, 'The heart of the town. Everyone nearby is a little happier.', ['townHall'], 2, 'pave', { jobs: 30, power: 6, water: 3, upkeep: 40, serves: 'fun', reach: 14 }),
  thing('Services', 'school', 'College', 2600, 'Courses for homes nearby.', ['school'], 2, 'lawn', { jobs: 24, power: 5, water: 4, upkeep: 45, serves: 'learning', reach: 13 }),
  thing('Services', 'library', 'Library', 900, 'A smaller place to learn.', ['library'], 1, 'pave', { jobs: 6, power: 2, water: 1, upkeep: 14, serves: 'learning', reach: 8 }),
  thing('Services', 'clinic', 'Clinic', 3000, 'Health for homes nearby.', ['clinic'], 2, 'pave', { jobs: 36, power: 8, water: 6, upkeep: 55, serves: 'health', reach: 15 }),
  thing('Services', 'fireHouse', 'Fire house', 1500, 'Safety for homes nearby.', ['fireHouse'], 1, 'concrete', { jobs: 12, power: 3, water: 4, upkeep: 26, serves: 'safety', reach: 12 }),
  thing('Services', 'police', 'Police station', 1500, 'Safety for homes nearby.', ['police'], 1, 'concrete', { jobs: 14, power: 3, water: 1, upkeep: 28, serves: 'safety', reach: 12 }),
  thing('Services', 'busStand', 'Minibus stand', 700, 'Leaves when it is full. Goes everywhere.', ['busStand'], 2, 'none', { jobs: 10, power: 1, upkeep: 8, serves: 'fun', reach: 12 }),
  thing('Services', 'openMarket', 'Open-air market', 600, 'Nineteen stalls under bright cloth.', ['openMarket'], 2, 'none', { jobs: 22, upkeep: 6, serves: 'fun', reach: 11 }),
  thing('Services', 'fuel', 'Petrol station', 650, 'Four pumps and a small shop.', ['fuel'], 1, 'concrete', { jobs: 5, power: 2, upkeep: 6 }),
  thing('Services', 'church', 'Church', 1800, 'A quiet landmark with a tall spire.', ['church'], 2, 'lawn', { jobs: 4, power: 2, water: 1, upkeep: 8, serves: 'fun', reach: 9 }),
  thing('Services', 'mosque', 'Mosque', 2200, 'A great dome, a minaret and a shady court.', ['mosque'], 2, 'pave', { pack: 'east', jobs: 6, power: 3, water: 3, upkeep: 12, serves: 'fun', reach: 12 }),
  thing('Services', 'blueChurch', 'Island church', 1100, 'Whitewash, a blue dome and two bells.', ['blueChurch'], 1, 'pave', { pack: 'east', jobs: 2, power: 1, upkeep: 5, serves: 'fun', reach: 9 }),
  thing('Services', 'hammam', 'Bathhouse', 1300, 'Steam under domes set with glass.', ['hammam'], 1, 'pave', { pack: 'east', jobs: 8, power: 3, water: 6, upkeep: 16, serves: 'health', reach: 11 }),
  thing('Services', 'pagoda', 'Pagoda', 1700, 'Five roofs and a gilded spire.', ['pagoda'], 1, 'pave', { pack: 'japan', jobs: 3, power: 1, upkeep: 6, serves: 'fun', reach: 11 }),
  thing('Services', 'shrine', 'Shrine', 1500, 'Red gates, a green roof and a water basin.', ['shrine'], 2, 'pave', { pack: 'japan', jobs: 4, power: 1, water: 1, upkeep: 7, serves: 'fun', reach: 12 }),
  thing('Services', 'castleKeep', 'Castle keep', 4200, 'White walls on a stone base, seen from the whole town.', ['castleKeep'], 2, 'pave', { pack: 'japan', jobs: 20, power: 3, water: 2, upkeep: 30, serves: 'safety', reach: 15 }),
  thing('Services', 'springInn', 'Hot spring inn', 1600, 'Lanterns, steam and a cypress bath.', ['springInn'], 2, 'pave', { pack: 'japan', jobs: 10, power: 3, water: 6, upkeep: 16, serves: 'health', reach: 12 }),
  thing('Utilities', 'windmill', 'Wind turbine', 800, 'Clean power for about 40 houses.', ['windmill'], 1, 'lawn', { power: -40, upkeep: 6 }),
  thing('Utilities', 'powerHouse', 'Power station', 4200, 'A lot of power, but nobody wants to live next to it.', ['powerHouse'], 2, 'concrete', { power: -320, jobs: 20, water: 8, upkeep: 60 }),
  thing('Utilities', 'waterTower', 'Water tower', 700, 'Water for about 80 houses.', ['waterTower'], 1, 'lawn', { water: -80, power: 1, upkeep: 6 }),
  thing('Utilities', 'standpipe', 'Water point', 220, 'Taps, a tank and a queue of cans. Water for about 25 homes.', ['standpipe'], 1, 'none', { water: -25, upkeep: 2, serves: 'health', reach: 5 }),
  thing('Utilities', 'mast', 'Phone mast', 500, 'Signal for everyone, and a red light at night.', ['mast'], 1, 'none', { power: 1, upkeep: 4, serves: 'fun', reach: 10 }),
  thing('Utilities', 'recycling', 'Recycling yard', 900, 'Keeps the streets around it tidy.', ['recycling'], 1, 'concrete', { jobs: 6, power: 2, upkeep: 10, serves: 'health', reach: 9 }),
  thing('Parks', 'garden', 'Garden', 250, 'Flower beds and benches round a birdbath.', ['garden'], 1, 'lawn', { water: 1, upkeep: 3, serves: 'fun', reach: 6 }),
  thing('Parks', 'playground', 'Outdoor gym', 300, 'Bars, a rower and a bench press in the open air.', ['playground'], 1, 'lawn', { upkeep: 3, serves: 'fun', reach: 7 }),
  thing('Parks', 'court', 'Basketball court', 350, 'Two hoops and a bench.', ['court'], 1, 'lawn', { upkeep: 3, serves: 'fun', reach: 7 }),
  thing('Parks', 'pitch', 'Dirt pitch', 200, 'Two goals and beaten earth. Always busy.', ['pitch'], 2, 'none', { upkeep: 1, serves: 'fun', reach: 10 }),
  thing('Parks', 'ballpark', 'Ball field', 1200, 'A diamond with stands and floodlights.', ['ballpark'], 2, 'lawn', { water: 2, power: 2, upkeep: 10, serves: 'fun', reach: 12 }),
  thing('City art', 'plaza', 'Fountain square', 1600, 'A paved square round a tiered fountain.', ['plaza'], 2, 'pave', { water: 4, upkeep: 10, serves: 'fun', reach: 11 }),
  thing('City art', 'truck', 'Food truck', 280, 'Lunch, parasols and painted paving.', ['truck'], 1, 'pave', { jobs: 2, power: 1, upkeep: 2, serves: 'fun', reach: 6 }),
  thing('City art', 'statue', 'Statue', 450, 'A bronze founder among flowers.', ['statue'], 1, 'pave', { upkeep: 2, serves: 'fun', reach: 6 }),
  thing('City art', 'bed', 'Flower bed', 40, 'A strip of colour.', three('bed'), 1, 'lawn', { serves: 'fun', reach: 3 }),
  thing('City art', 'lamp', 'Street lamp', 25, 'Streets also get their own lamps.', three('lamp'), 1, 'pave', { styled: Object.fromEntries(AGES.map((a) => [a.id, { models: [a.lamp], name: { torch0: 'Torch', lantern0: 'Lantern', gaslamp0: 'Gas lamp' }[a.lamp] }])) }),
  thing('City art', 'eastCourt', 'Orange court', 420, 'A star of tiles, a fountain and four orange trees.', ['eastCourt'], 1, 'pave', { pack: 'east', water: 1, upkeep: 3, serves: 'fun', reach: 7 }),
  thing('City art', 'sailMill', 'Sail windmill', 700, 'Canvas sails on a white tower.', ['sailMill'], 1, 'pave', { pack: 'east', jobs: 1, upkeep: 3, serves: 'fun', reach: 9 }),
  thing('City art', 'harbourLight', 'Harbour light', 900, 'Shows ships the way in, and lights up at night.', ['harbourLight'], 1, 'pave', { pack: 'east', jobs: 1, power: 2, upkeep: 4, serves: 'fun', reach: 10 }),
  thing('City art', 'ruins', 'Old temple', 1500, 'Columns that have stood here longer than the town.', ['ruins'], 2, 'pave', { pack: 'east', upkeep: 4, serves: 'fun', reach: 12 }),
  thing('City art', 'teaGarden', 'Tea garden', 900, 'A thatched tea house by a pond with a red bridge.', ['teaGarden'], 2, 'lawn', { pack: 'japan', jobs: 3, water: 2, upkeep: 6, serves: 'fun', reach: 11 }),
  thing('City art', 'rakedGarden', 'Raked garden', 380, 'Gravel combed round standing stones.', ['rakedGarden'], 1, 'pave', { pack: 'japan', upkeep: 3, serves: 'fun', reach: 7 }),
  thing('City art', 'torii', 'Red gate', 260, 'Marks the way to somewhere quiet.', ['torii'], 1, 'pave', { pack: 'japan', upkeep: 1, serves: 'fun', reach: 6 }),
  thing('City art', 'stoneLantern', 'Stone lantern', 60, 'Lit at dusk.', ['stoneLantern'], 1, 'pave', { pack: 'japan', serves: 'fun', reach: 4 }),
  thing('Farm', 'farm', 'Farmhouse', 1400, 'A barn, a silo and a kitchen garden.', ['farm'], 2, 'lawn', { homes: 5, jobs: 6, power: 2, water: 3 }),
  thing('Farm', 'wheat', 'Wheat', 60, 'Drag to sow a field.', ['crops0'], 1, 'none', { jobs: 1 }),
  thing('Farm', 'greens', 'Vegetables', 60, 'Drag to sow a field.', ['crops1'], 1, 'none', { jobs: 1, water: 1 }),
  thing('Farm', 'vines', 'Vines', 60, 'Drag to plant a field.', ['crops2'], 1, 'none', { jobs: 1 }),
  ...([['leaf', 'Shade tree'], ['birch', 'Birch'], ['pine', 'Pine'], ['cypress', 'Cypress'], ['palm', 'Palm'], ['blossom', 'Blossom'], ['autumn', 'Maple'], ['cactus', 'Cactus'], ['bush', 'Bushes'], ['rock', 'Rocks']] as const)
    .map(([id, name]) => thing('Nature', id, name, 8, 'Drag to plant a wood.', three(id), 1, 'none')),
  ...([['olive', 'Olive'], ['orange', 'Orange'], ['bougain', 'Bougainvillea']] as const).map(([id, name]) => thing('Nature', id, name, 8, 'Drag to plant a grove.', three(id), 1, 'none', { pack: 'east' })),
  ...([['cherry', 'Cherry'], ['maple', 'Red maple'], ['gardenPine', 'Garden pine'], ['bamboo', 'Bamboo']] as const).map(([id, name]) => thing('Nature', id, name, 8, 'Drag to plant a grove.', three(id), 1, 'none', { pack: 'japan' })),
  thing('Terrain', 'grass', 'Grass', 5, 'Turns water and sand back into meadow.', [], 1, 'none'),
  thing('Terrain', 'water', 'Water', 30, 'Drag to dig a river or a lake.', [], 1, 'none'),
  thing('Terrain', 'sand', 'Sand', 10, 'Beaches and dry ground.', [], 1, 'none'),
  thing('Bulldoze', 'bulldoze', 'Bulldoze', 2, 'Drag over anything to clear it.', [], 1, 'none'),
];
// Each older age brings its own homes and shops to the zones, and its own landmarks, with today's figures.
for (const age of AGES) {
  for (const [id, z] of Object.entries(age.zones)) { const it = ITEMS.find((i) => i.id === id)!; (it.styled ??= {})[age.id] = { models: grown(age, id), big: z.big ? grown(age, id, true) : undefined, name: z.name, note: z.note }; }
  for (const [of, t] of Object.entries(age.things)) { const it = ITEMS.find((i) => i.id === of)!; ITEMS.push({ ...it, id: t.id, name: t.name, note: t.note, models: [t.id], styled: undefined, age: age.id, of, group: (t.group as Group) ?? it.group }); }
}
/** Generic Modern's extra zones, and the zone each becomes when a town is retold in an older age or a pack's style. */
const LIKE: Record<string, string> = { selfbuilt: 'houses', highrise: 'flats', shophouses: 'shops' };
for (const [id, near] of Object.entries(LIKE)) { const it = ITEMS.find((i) => i.id === id)!, like = ITEMS.find((i) => i.id === near)!; it.styled = Object.fromEntries(Object.entries(like.styled ?? {}).map(([k, v]) => [k, { ...v }])); }
/** Today's things that an older age has no use for and no match of. */
const MODERN = new Set(['recycling', 'standpipe', 'mast', 'busStand', 'openMarket', 'fuel', 'pitch', ...Object.keys(LIKE)]);
/** How a thing looks and what it is called in a style: a pack's or an age's. */
export const dressed = (it: Item, style: string): { models: string[]; big?: string[]; name: string; note: string } => { const s = it.styled?.[style]; return { models: s?.models ?? it.models, big: s ? s.big : it.big, name: s?.name ?? it.name, note: s?.note ?? it.note }; };
/** Whether the bottom bar offers a thing in a style; `all` offers every age's. */
export const offered = (it: Item, style: string, all = false): boolean => { const age = ageOf(style); return all || (it.age ? it.age === style : !age || !(it.id in age.things || MODERN.has(it.id))); };
/** What a thing is for, whichever age it belongs to: today's name for it. */
export const role = (it: Item): string => it.of ?? it.id;
export const item = (id: string): Item => { const found = ITEMS.find((i) => i.id === id); if (!found) throw new Error(`No such thing: ${id}`); return found; };
export const zoneItem = (n: number): Item => ITEMS.find((i) => i.zone === n)!;
/** Where a town can stand: which trees grow wild there, and how green the ground is. */
export const SITES = {
  temperate: { name: 'Temperate', woods: ['leaf', 'leaf', 'pine', 'birch'], cover: 0.5, water: 1 },
  mediterranean: { name: 'Mediterranean', woods: ['cypress', 'leaf', 'bush', 'cypress'], cover: 0.35, water: 1 },
  tropical: { name: 'Tropical', woods: ['palm', 'leaf', 'palm', 'bush'], cover: 0.55, water: 1 },
  desert: { name: 'Desert', woods: ['cactus', 'rock', 'bush', 'palm'], cover: 0.16, water: 0.6 },
  northern: { name: 'Northern', woods: ['snowPine', 'pine', 'snowPine', 'birch'], cover: 0.55, water: 1 },
  autumn: { name: 'Autumn', woods: ['autumn', 'pine', 'autumn', 'birch'], cover: 0.5, water: 1 },
} as const;
export type Site = keyof typeof SITES;
