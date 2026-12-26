/**
 * What the ground looks like for every pair of climate and ecoregion (docs/BIOMES.md, "The ground, pair by pair"). No DOM here.
 *
 * A look is chosen from three things: the ecoregion's own name and biome (what grows there: larch, mopane, spinifex, peat swamp),
 * its realm (whose plants they are: a cactus belongs in the Americas, a candelabra euphorbia in Africa) and the Köppen class (how
 * dry, how cold). Then every ecoregion gets its own small, fixed turn of colour. If the climate of a year does not fit the
 * ecoregion's own plants, as in the green Sahara, the climate decides and the realm says which plants.
 */
import { hash, mix, type RGB } from '../painted/noise.ts';

export type Mark = 'crown' | 'emergent' | 'palm' | 'spire' | 'pine' | 'larch' | 'birch' | 'umbrella' | 'gum' | 'baobab' | 'cactus' | 'euphorbia' | 'bush' | 'sage' | 'tuft' | 'hummock' | 'cushion' | 'reed' | 'mangrove'
  | 'bamboo' | 'araucaria' | 'cypress' | 'rosette' | 'heather' | 'stones' | 'flower' | 'fern' | 'scaletree' | 'cycad' | 'horsetail' | 'mat' | 'crevasse' | 'vent' | 'crater';
/** How the bare ground is shaped. */
export type Grain = 'soil' | 'dunes' | 'ridges' | 'pools' | 'polygons' | 'salt' | 'stripes' | 'stone' | 'ice' | 'lava';
export interface Look {
  /** What it is, in a few plain words, for the card. */
  words: string;
  soil: RGB; leaf: RGB;
  /** Share of the ground that plants hide, 0 to 1. */
  cover: number;
  grain: Grain;
  /** Marks with their weights; `full` is how many of the places for a mark are taken, 0 to 1. */
  marks: [Mark, number][]; full: number;
}
const c = (hex: string): RGB => [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
const L = (words: string, soil: string, leaf: string, cover: number, full: number, marks: [Mark, number][], grain: Grain = 'soil'): Look => ({ words, soil: c(soil), leaf: c(leaf), cover, full, marks, grain });

export const LOOKS = {
  // Wet tropics
  rainforest: L('Tall evergreen rainforest with giants above the roof', '6d5134', '2c5f35', 0.97, 0.95, [['emergent', 3], ['crown', 5], ['palm', 1]]),
  asianRain: L('Rainforest of tall dipterocarps', '7a5638', '2a5b3a', 0.97, 0.95, [['emergent', 5], ['crown', 5]]),
  cloud: L('Mossy mountain cloud forest', '5e5138', '3b6847', 0.95, 0.85, [['crown', 6], ['fern', 2]]),
  peatSwamp: L('Swamp forest standing in dark water', '3d3a2c', '345b3c', 0.86, 0.8, [['crown', 6], ['palm', 3]], 'pools'),
  mangrove: L('Mangroves on tidal mud', '6c6a52', '45693f', 0.7, 0.8, [['mangrove', 1]], 'pools'),
  monsoon: L('Monsoon forest that thins in the dry season', '8a6a43', '4f7a3b', 0.86, 0.75, [['crown', 6], ['bamboo', 1]]),
  dryForest: L('Dry forest, leafless for part of the year', 'a07a4c', '7f8b48', 0.66, 0.6, [['crown', 4], ['bush', 2]]),
  caatinga: L('Thorny grey woods with tall cacti', 'b28f66', '8d9068', 0.5, 0.55, [['bush', 4], ['cactus', 2], ['crown', 1]]),
  spiny: L('Spiny thicket and baobabs on red earth', 'b5714a', '8b8a57', 0.5, 0.5, [['euphorbia', 4], ['baobab', 1], ['bush', 3]]),
  tropicPine: L('Open tropical pine and oak woods', '9b7a4f', '5c7a4a', 0.68, 0.6, [['pine', 4], ['crown', 2]]),
  bamboo: L('Bamboo and broadleaf forest', '7a6444', '5c8446', 0.86, 0.75, [['bamboo', 4], ['crown', 3]]),
  // Savanna
  acacia: L('Umbrella acacias over dry grass', 'b98f58', 'b3a552', 0.62, 0.3, [['umbrella', 3], ['tuft', 4]]),
  bushland: L('Acacia and myrrh thornbush', 'bb8557', '9c9455', 0.46, 0.45, [['bush', 4], ['umbrella', 2], ['euphorbia', 1]]),
  miombo: L('Miombo woodland, copper when new leaves open', 'a3673f', '8f8a40', 0.74, 0.55, [['crown', 4], ['umbrella', 2]]),
  mopane: L('Butterfly-leaved mopane and baobabs', 'b0764c', '94934c', 0.6, 0.42, [['crown', 4], ['baobab', 1], ['tuft', 2]]),
  forestSavanna: L('Fingers of forest in tall wet grass', '99683d', '7d9443', 0.82, 0.4, [['crown', 3], ['tuft', 3], ['palm', 1]]),
  cerrado: L('Twisted low trees over wet-season grass', 'ab6a3f', '97994d', 0.72, 0.42, [['crown', 3], ['bush', 2], ['tuft', 3]]),
  llanos: L('Open flat grass with palms, flooded in the rains', '9c8450', '98a455', 0.85, 0.24, [['tuft', 4], ['palm', 2]]),
  chaco: L('Quebracho and thorn forest', 'a98a5d', '7f8850', 0.68, 0.5, [['crown', 3], ['bush', 3], ['cactus', 1]]),
  gumSavanna: L('Eucalypts over tall spear grass', 'a95d38', '99944e', 0.68, 0.36, [['gum', 3], ['tuft', 4]]),
  downs: L('Treeless Mitchell grass on cracking clay', '96734c', 'b8a964', 0.75, 0.24, [['tuft', 1]], 'polygons'),
  terai: L('Head-high grass and sal forest', '8d7447', '88984a', 0.85, 0.45, [['reed', 3], ['crown', 3]]),
  // Dry lands
  erg: L('Sea of sand dunes', 'deb774', 'c3a970', 0.03, 0.02, [['tuft', 1]], 'dunes'),
  redDunes: L('Long red sand ridges with spinifex', 'bf6638', 'b09a56', 0.28, 0.26, [['hummock', 5], ['gum', 1]], 'ridges'),
  spinifex: L('Spinifex domes on red stone', 'b3603a', 'aa9a58', 0.36, 0.38, [['hummock', 5], ['gum', 1]], 'stone'),
  mulga: L('Mulga scrub in bands on red earth', 'b2653e', '87885a', 0.4, 0.4, [['bush', 4], ['gum', 1], ['tuft', 2]], 'stripes'),
  hamada: L('Bare stone and gravel desert', 'c2a27a', 'a49a72', 0.05, 0.07, [['stones', 3], ['tuft', 1]], 'stone'),
  coastDesert: L('Fog desert, almost bare', 'c99a6c', '9a9573', 0.05, 0.05, [['stones', 1]], 'dunes'),
  gravel: L('Cold gravel plain with low shrubs', 'b0a084', '94906c', 0.15, 0.2, [['sage', 3], ['stones', 2]], 'stone'),
  saxaul: L('Cold sand desert with saxaul', 'c9b083', '97946a', 0.16, 0.18, [['bush', 1], ['sage', 2]], 'dunes'),
  sagebrush: L('Silver sagebrush steppe', 'ab9a78', '9aa07f', 0.52, 0.48, [['sage', 5], ['tuft', 2]]),
  cactusDesert: L('Tall cacti and creosote bush', 'c09367', '8f9462', 0.3, 0.36, [['cactus', 3], ['bush', 4]]),
  karoo: L('Low succulent shrubs, a carpet of flowers in spring', 'b58a66', '949572', 0.42, 0.45, [['cushion', 4], ['bush', 2], ['flower', 2]]),
  thorn: L('Dry thorn scrub', 'c1a06b', '9a9556', 0.38, 0.38, [['bush', 4], ['umbrella', 1], ['tuft', 2]]),
  semidesert: L('Thin shrubs and spring grass', 'c1a87c', 'a39d6b', 0.26, 0.28, [['sage', 3], ['tuft', 3]]),
  matorral: L('Agave, yucca and prickly scrub', 'b39168', '8b9163', 0.42, 0.42, [['cactus', 2], ['rosette', 2], ['bush', 3]]),
  salt: L('Salt flats rimmed with reeds', 'ded5bf', 'a2a272', 0.12, 0.1, [['reed', 1]], 'salt'),
  // Grass
  tallgrass: L('Tallgrass prairie', '6f5a3e', 'a0a34f', 0.92, 0.3, [['tuft', 5], ['flower', 1]]),
  shortgrass: L('Short dry prairie', '9b8258', 'b5aa68', 0.78, 0.24, [['tuft', 1]]),
  steppe: L('Feather grass steppe', '7e6a49', 'b3ad68', 0.84, 0.26, [['tuft', 6], ['flower', 1]]),
  drySteppe: L('Dry steppe of grass and wormwood', 'a8926a', 'b1a772', 0.62, 0.28, [['tuft', 3], ['sage', 2]]),
  forestSteppe: L('Birch and oak groves in meadow steppe', '6d5b41', '98a358', 0.9, 0.34, [['birch', 3], ['crown', 2], ['tuft', 3]]),
  pampas: L('Endless grass on deep soil', '75603f', '9fae5a', 0.94, 0.26, [['tuft', 1]]),
  tussock: L('Golden tussock grass', '8f7a52', 'c0ab62', 0.86, 0.42, [['hummock', 1]]),
  floodgrass: L('Flooded grassland of reeds and channels', '5e6a55', '7f9a50', 0.76, 0.42, [['reed', 4], ['palm', 1]], 'pools'),
  parkland: L('Oaks scattered over grass', '8b7450', 'a3a558', 0.86, 0.3, [['crown', 3], ['tuft', 3]]),
  // High ground
  puna: L('High bunch grass and cushion plants', '9d8867', 'b3a470', 0.6, 0.34, [['tuft', 3], ['cushion', 2]], 'stone'),
  dryPuna: L('Cold high desert with salt pans', 'b39b78', 'aa9f73', 0.24, 0.2, [['cushion', 2], ['tuft', 1], ['stones', 2]], 'salt'),
  paramo: L('Wet high moor of giant rosettes', '6f6a48', '8a9458', 0.88, 0.42, [['rosette', 3], ['tuft', 3]]),
  alpine: L('Short alpine meadow and rock', '8a8575', '8e9c62', 0.66, 0.3, [['cushion', 3], ['flower', 2], ['stones', 2]], 'stone'),
  tibet: L('Thin alpine steppe on frozen ground', 'a3957a', 'a3a072', 0.46, 0.22, [['cushion', 2], ['tuft', 2], ['stones', 1]], 'stone'),
  highGrass: L('Cool upland grass with forest in the folds', '8a7148', '9ca157', 0.88, 0.28, [['tuft', 4], ['crown', 1]]),
  // Summer-dry lands
  maquis: L('Evergreen oak, olive and maquis', 'b59a6c', '71804c', 0.66, 0.6, [['crown', 3], ['bush', 4], ['cypress', 1]]),
  medPine: L('Pines and cedars on dry slopes', 'a99067', '5f774d', 0.72, 0.6, [['pine', 4], ['crown', 2]]),
  chaparral: L('Dense chaparral and live oak', 'b1945f', '7f8650', 0.7, 0.6, [['bush', 5], ['crown', 2]]),
  matorralChile: L('Spiny matorral and palms', 'b39468', '7f8954', 0.6, 0.55, [['bush', 5], ['palm', 1], ['cactus', 1]]),
  fynbos: L('Fynbos of proteas and reeds', 'a79673', '7f8f62', 0.78, 0.6, [['heather', 4], ['flower', 2], ['reed', 2]]),
  mallee: L('Many-stemmed mallee gums', 'b9895a', '868a56', 0.62, 0.52, [['gum', 5], ['bush', 2]]),
  jarrah: L('Tall jarrah and karri gums', '9c6a45', '5f7a48', 0.84, 0.75, [['gum', 1]]),
  argan: L('Argan trees and succulent thicket', 'bd9560', '8f9058', 0.42, 0.42, [['crown', 2], ['euphorbia', 3]]),
  // Temperate woods
  oakBeech: L('Oak, beech and ash', '75613f', '64873f', 0.9, 0.78, [['crown', 1]]),
  mixed: L('Broadleaf trees mixed with pine and spruce', '6d5c42', '587a45', 0.9, 0.78, [['crown', 4], ['spire', 3]]),
  maple: L('Maple, birch and hemlock', '6f5a40', '668343', 0.91, 0.78, [['crown', 4], ['spire', 2], ['birch', 1]]),
  hardwood: L('Rich woods of many hardwoods', '705a3b', '557f3f', 0.93, 0.85, [['crown', 6], ['emergent', 1]]),
  laurel: L('Evergreen laurel and oak forest', '7d6040', '45703c', 0.93, 0.85, [['crown', 6], ['bamboo', 1]]),
  temperateRain: L('Temperate rainforest thick with moss', '55503a', '2f5f45', 0.97, 0.92, [['spire', 5], ['fern', 2], ['crown', 1]]),
  southernBeech: L('Southern beech and tree ferns', '5e5539', '3f6c45', 0.95, 0.86, [['crown', 5], ['fern', 2]]),
  valdivia: L('Southern beech and monkey puzzle trees', '5d5439', '426c46', 0.94, 0.85, [['crown', 5], ['araucaria', 2], ['bamboo', 1]]),
  araucaria: L('Araucaria forest over grass', '8d6440', '54794a', 0.88, 0.62, [['araucaria', 4], ['crown', 2]]),
  gumForest: L('Tall eucalypt forest', '7f6745', '5e7a4e', 0.88, 0.75, [['gum', 5], ['fern', 1]]),
  flooded: L('Bottomland forest on river soil', '5d5238', '587c43', 0.88, 0.7, [['crown', 5], ['cypress', 1]], 'pools'),
  // Conifers and the north
  mountainConifer: L('Fir, spruce and pine on steep ground', '776a51', '3f6549', 0.86, 0.75, [['spire', 5], ['pine', 2]]),
  dryPine: L('Open ponderosa and juniper', 'a1845a', '667f55', 0.6, 0.5, [['pine', 5], ['bush', 1], ['tuft', 1]]),
  pineSand: L('Pine woods on sand', 'b59f70', '66804d', 0.72, 0.66, [['pine', 5], ['bush', 1]]),
  taiga: L('Spruce, pine and fir taiga', '5f5c46', '41604a', 0.88, 0.78, [['spire', 6], ['birch', 1]]),
  boggyTaiga: L('Taiga broken by endless bogs', '5a5a42', '56694a', 0.78, 0.55, [['spire', 5], ['birch', 1], ['reed', 1]], 'pools'),
  larchTaiga: L('Open larch forest on frozen soil', '6f6a4c', '7a8950', 0.72, 0.6, [['larch', 1]]),
  woodlandTundra: L('Lichen ground with stunted spruce', '827f68', '87906a', 0.72, 0.34, [['spire', 3], ['heather', 3]], 'pools'),
  birch: L('Low twisted birch woods', '6b684f', '86955a', 0.8, 0.55, [['birch', 4], ['heather', 2]]),
  heath: L('Wet heath, bog and grass', '625b46', '7f8a58', 0.88, 0.42, [['heather', 4], ['tuft', 2]], 'pools'),
  tundra: L('Moss, sedge and dwarf willow', '7f7964', '8f976c', 0.74, 0.32, [['heather', 3], ['tuft', 3]], 'polygons'),
  highArctic: L('Stony ground with patches of moss', '9a9384', '949b7c', 0.24, 0.16, [['stones', 3], ['cushion', 2]], 'polygons'),
  mammoth: L('Dry cold steppe of grass and herbs', 'a59670', 'b3ab74', 0.7, 0.3, [['tuft', 4], ['cushion', 1], ['flower', 1]]),
  nunatak: L('Bare rock standing out of the ice', '8f8a84', '8a9078', 0.03, 0.1, [['stones', 1]], 'ice'),
  ice: L('Ice sheet', 'eaf1f5', 'eaf1f5', 0, 0.05, [['crevasse', 1]], 'ice'),
  volcanic: L('Lava and first plants', '4f4a48', '6c7f4c', 0.36, 0.3, [['bush', 2], ['fern', 2], ['stones', 2]], 'stone'),
  islandScrub: L('Salt-blown island scrub', '9c8a68', '83925a', 0.66, 0.42, [['bush', 3], ['tuft', 2]]),
  // Before the living world (src/wild/ages.ts)
  magma: L('Molten rock under a broken skin', '3b2b28', '3b2b28', 0, 0.12, [['vent', 2], ['crater', 1]], 'lava'),
  firstCrust: L('Dark first crust, struck from above', '4b4849', '4b4849', 0, 0.22, [['crater', 3], ['vent', 1]], 'stone'),
  greyLand: L('Bare grey rock with microbe mats on the shore', '77777a', '5f7568', 0.12, 0.1, [['mat', 3], ['vent', 1], ['stones', 2]], 'stone'),
  redLand: L('Bare rust-red rock and sand', 'ab6246', '8d6a4c', 0.05, 0.1, [['stones', 3], ['mat', 1]], 'stone'),
  crustLand: L('Bare rock with a thin living crust', 'aa8161', '86835c', 0.16, 0.12, [['stones', 3], ['mat', 2]], 'stone'),
  liverwort: L('Green film of small plants on wet ground', '9c7f5c', '6f9152', 0.6, 0.3, [['mat', 3], ['cushion', 3]], 'pools'),
  firstForest: L('First forests of fern-leaved trees', '76603f', '4f7a44', 0.82, 0.68, [['fern', 4], ['horsetail', 2]]),
  coalSwamp: L('Coal swamp of scale trees and giant horsetails', '39382a', '3b663f', 0.86, 0.86, [['scaletree', 5], ['horsetail', 3], ['fern', 2]], 'pools'),
  seedFern: L('Cool woods of tongue-leaved seed trees', '7a6a48', '75874b', 0.74, 0.55, [['larch', 3], ['fern', 2]]),
  oldConifer: L('Early conifers and seed ferns on dry ground', 'a87b50', '6f8050', 0.56, 0.45, [['araucaria', 3], ['cycad', 2], ['fern', 2]]),
  fernPrairie: L('Fern plains with cycads', '94744a', '7f9450', 0.8, 0.46, [['fern', 5], ['cycad', 2]]),
  jurassicWood: L('Conifers, ginkgos and tree ferns', '6f5b3c', '46723f', 0.9, 0.78, [['araucaria', 4], ['fern', 3], ['cycad', 2]]),
  polarWood: L('Polar forest that lives through months of dark', '61593f', '557a4c', 0.88, 0.7, [['larch', 4], ['fern', 2], ['crown', 1]]),
  redBed: L('Red desert in the middle of the land', 'bd6c43', 'a08355', 0.08, 0.08, [['stones', 2], ['horsetail', 1]], 'dunes'),
} satisfies Record<string, Look>;
export type LookId = keyof typeof LOOKS;

/** First rule that fits an ecoregion's name wins. `realm` limits a rule to one part of the world. */
const NAMES: [RegExp, LookId, string?][] = [
  [/rock and ice|icefields/i, 'ice'], [/mangroves/i, 'mangrove'], [/peat swamp|swamp forests/i, 'peatSwamp'], [/halophytics|saline|salt marsh/i, 'salt'],
  [/sudd|okavango|pantanal|everglades|flooded|wetlands|orinoco delta|marsh/i, 'floodgrass'], [/delta/i, 'floodgrass'],
  [/miombo|zambezian evergreen dry/i, 'miombo'], [/mopane|baikiaea|limpopo/i, 'mopane'], [/forest-savanna|forest-grassland|victoria basin/i, 'forestSavanna'],
  [/spiny|succulent woodlands/i, 'spiny'], [/thickets|bushlands|xeric bush|somali|masai|hobyo|djibouti/i, 'bushland', 'Afrotropic'], [/ericoid|moorland/i, 'paramo'],
  [/acacia|bushveld|sahel|serengeti|sudanian|kalahari|namibian savanna|lowveld/i, 'acacia', 'Afrotropic'],
  [/kaokoveld|namib desert/i, 'coastDesert'], [/karoo|namaqualand|renosterveld/i, 'karoo'], [/fynbos/i, 'fynbos'], [/drakensberg|highveld/i, 'highGrass'], [/argania/i, 'argan'],
  [/caatinga/i, 'caatinga'], [/cerrado|campos rupestres/i, 'cerrado'], [/llanos|beni savanna|guianan savanna/i, 'llanos'], [/chaco|espinal/i, 'chaco'], [/humid pampas|uruguayan savanna|mesopotamian savanna/i, 'pampas'],
  [/araucaria/i, 'araucaria'], [/valdivian|magellanic/i, 'valdivia'], [/chilean matorral/i, 'matorralChile'], [/atacama|sechura/i, 'coastDesert'], [/dry puna|high monte/i, 'dryPuna'], [/puna|southern andean steppe/i, 'puna'], [/páramo|paramo/i, 'paramo'],
  [/patagonian steppe|low monte/i, 'drySteppe'], [/yungas|cloud|montane rain|montane forests/i, 'cloud', 'Neotropic'],
  [/sonoran|baja|san lucan|gulf of california/i, 'cactusDesert'], [/chihuahuan|meseta|matorral|mojave|tehuac/i, 'matorral'], [/tamaulipan/i, 'thorn'], [/great basin shrub|snake-columbia|wyoming|colorado plateau/i, 'sagebrush'],
  [/tallgrass|blackland|gulf coastal grass/i, 'tallgrass'], [/shortgrass|sand hills|mixed grass|montana valley|palouse/i, 'shortgrass'], [/aspen|cross-timbers|oak savanna|edwards|forest-grasslands|forest-savanna/i, 'parkland', 'Nearctic'], [/central valley/i, 'parkland'],
  [/chaparral/i, 'chaparral'], [/pine barrens|piney|conifer savannas|pineyards|coastal savannas|mixed woodlands and savannas/i, 'pineSand'], [/arizona|eastern cascades|okanogan|great basin montane|blue mountains/i, 'dryPine'],
  [/pacific northwest coastal|northern california coastal|puget|queen charlotte|pacific alaskan|british columbia coastal/i, 'temperateRain'], [/mississippi lowland/i, 'flooded'],
  [/mesophytic|appalachian|interior plateau|ozark|piedmont/i, 'hardwood'], [/new england|great lakes|acadian|lawrence|allegheny|forest-boreal/i, 'maple'],
  [/pine-oak|tropical pine|pine forests|pine savannas/i, 'tropicPine'],
  [/simpson|great sandy|great victoria|tirari/i, 'redDunes'], [/gibson|pilbara|central ranges|carnarvon/i, 'spinifex'], [/mulga|brigalow/i, 'mulga'], [/nullarbor|hampton/i, 'semidesert', 'Australasia'], [/mitchell/i, 'downs'], [/mallee|coolgardie|murray|naracoorte|flinders/i, 'mallee'],
  [/jarrah|southwest australia/i, 'jarrah'], [/tropical savanna|einasleigh|trans fly/i, 'gumSavanna'], [/kauri|fiordland|westland|nelson|rakiura|richmond|new zealand (north|south) island temperate|tasmanian temperate rain/i, 'southernBeech'],
  [/eastern australian temperate|southeast australia temperate|tasmanian/i, 'gumForest'], [/tussock|new zealand south island montane|canterbury/i, 'tussock'],
  [/sand desert|taklimakan|rub|registan|thar desert/i, 'erg'], [/taklamakan/i, 'erg'], [/sahara desert|south sahara|west sahara/i, 'erg'], [/gobi|alashan|junggar|qaidam|great lakes basin/i, 'gravel'], [/central asian (northern|southern) desert|caspian lowland|kazakh semi/i, 'saxaul'],
  [/persian desert|dasht/i, 'salt'], [/arabian desert|sinai|red sea|north arabian desert|coastal desert/i, 'hamada'], [/tibet|kunlun|pamir|changtang|karakoram/i, 'tibet'],
  [/daurian forest|forest steppe|selenge/i, 'forestSteppe'], [/pontic|kazakh steppe|mongolian-manchurian|kazakh upland|nenjiang|amur meadow/i, 'steppe'], [/ordos|tian shan foothill|emin|steppe/i, 'drySteppe'],
  [/peat|west siberian taiga|hudson bay taiga/i, 'boggyTaiga'], [/northeast siberian taiga|east siberian taiga|trans-baikal conifer/i, 'larchTaiga'], [/birch/i, 'birch'], [/canadian shield taiga|northwest territories|interior alaska/i, 'woodlandTundra'],
  [/faroe|caledon|celtic/i, 'heath'], [/atlantic mixed|english|cantabrian|appenine|dinaric|pannonian|po basin/i, 'oakBeech'], [/hyrcanian|euxine|caucasus/i, 'hardwood'],
  [/laur|madeira|azores|canary|taiheiyo evergreen|nihonkai evergreen|changjiang|sichuan|daba|jian nan|southern korea evergreen|ryukyu/i, 'laurel'],
  [/cedar|conifer and|iberian conifer|lebanon|montane conifer and deciduous/i, 'medPine', 'Palearctic'], [/qinling|qin ling|qionglai|hengduan|minshan/i, 'bamboo'],
  [/bamboo/i, 'bamboo'], [/terai/i, 'terai'], [/thorn/i, 'thorn'], [/arctic desert|high arctic/i, 'highArctic'], [/antarctic|land tundra|mountains tundra/i, 'nunatak', 'Antarctica'],
  [/alpine|sub-alpine|páramo/i, 'alpine'], [/hawai|galápagos|aleutian|krakatau/i, 'volcanic'], [/desert/i, 'hamada'],
];
/** What an ecoregion's biome looks like when its name says nothing more. */
function byBiome(biome: number, realm: string): LookId {
  switch (biome) {
    case 0: return realm === 'Indomalayan' || realm === 'Australasia' ? 'asianRain' : 'rainforest';
    case 1: return 'dryForest'; case 2: return realm === 'Afrotropic' ? 'acacia' : 'cerrado'; case 3: return realm === 'Palearctic' ? 'steppe' : 'tallgrass'; case 4: return 'floodgrass';
    case 5: return realm === 'Afrotropic' ? 'highGrass' : 'alpine'; case 6: return 'maquis'; case 7: return realm === 'Palearctic' ? 'semidesert' : 'thorn'; case 8: return 'mangrove';
    case 9: return realm === 'Antarctica' ? 'nunatak' : 'tundra'; case 10: return 'mixed'; case 11: return 'tropicPine'; case 12: return 'mountainConifer'; case 13: return 'taiga'; default: return 'ice';
  }
}
type Kind = 'wet' | 'savanna' | 'dry' | 'desert' | 'woods' | 'scrub' | 'north' | 'tundra' | 'ice';
/** What a climate class allows. */
export const kindOf = (code: string): Kind => code === 'EF' ? 'ice' : code === 'ET' ? 'tundra' : code.startsWith('BW') ? 'desert' : code.startsWith('BS') ? 'dry' : code === 'Af' || code === 'Am' ? 'wet' : code[0] === 'A' ? 'savanna' : code.startsWith('Cs') || code === 'Dsa' ? 'scrub' : /^D.[cd]$/.test(code) || code === 'Cfc' ? 'north' : 'woods';
/** Biomes that can stand under a kind of climate: outside these the climate decides. */
const FITS: Record<Kind, number[]> = {
  wet: [0, 1, 2, 4, 5, 8, 11], savanna: [0, 1, 2, 4, 5, 7, 8, 11], dry: [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 10], desert: [3, 4, 5, 7, 8], woods: [0, 1, 2, 3, 4, 5, 6, 8, 10, 11, 12, 13],
  scrub: [1, 3, 4, 5, 6, 7, 10, 12], north: [3, 5, 9, 10, 12, 13, 14], tundra: [3, 5, 7, 9, 12, 13, 14], ice: [14],
};
/** What stands under a climate where the ecoregion's own plants cannot, by realm. */
function instead(kind: Kind, realm: string, code: string): LookId {
  const africa = realm === 'Afrotropic', south = realm === 'Neotropic', oz = realm === 'Australasia';
  switch (kind) {
    case 'ice': return 'ice'; case 'tundra': return 'tundra'; case 'wet': return realm === 'Indomalayan' || oz ? 'asianRain' : 'rainforest';
    case 'savanna': return oz ? 'gumSavanna' : south ? 'cerrado' : 'acacia';
    case 'dry': return code === 'BSk' ? (oz ? 'mallee' : 'drySteppe') : oz ? 'mulga' : africa || realm === 'Palearctic' ? 'acacia' : south ? 'chaco' : 'thorn';
    case 'desert': return code === 'BWk' ? 'gravel' : oz ? 'redDunes' : 'hamada';
    case 'scrub': return oz ? 'mallee' : south ? 'matorralChile' : realm === 'Nearctic' ? 'chaparral' : africa ? 'fynbos' : 'maquis';
    case 'north': return code.endsWith('d') ? 'larchTaiga' : code === 'Cfc' ? 'heath' : 'taiga';
    default: return oz ? 'gumForest' : south ? 'valdivia' : code === 'Cfa' || code === 'Cwa' ? 'laurel' : africa ? 'highGrass' : 'mixed';
  }
}
export function lookIdOf(code: string, name: string, biome: number, realm: string): LookId {
  const kind = kindOf(code);
  if (!name) return instead(kind, realm, code);
  if (kind === 'ice' && biome !== 14) return biome === 9 || biome === 5 || biome === 12 ? 'nunatak' : 'ice';
  if (!FITS[kind].includes(biome)) return instead(kind, realm, code);
  for (const [rule, id, only] of NAMES) if ((!only || only === realm) && rule.test(name)) return id;
  if (biome === 0 && /montane|highland|mountain/i.test(name)) return 'cloud';
  if (biome === 0 && /deciduous|monsoon|subhumid/i.test(name)) return 'monsoon';
  if (biome === 0 && /atoll|island.*tropical|isles/i.test(name)) return 'rainforest';
  return byBiome(biome, realm);
}

const shift = (a: RGB, by: RGB): RGB => [a[0] + by[0], a[1] + by[1], a[2] + by[2]];
/** The look of one pair. `id` is the ecoregion's number: it gives each its own small, lasting turn of colour. */
export function lookOf(code: string, name: string, biome: number, realm: string, id: number): Look {
  return tuned(LOOKS[lookIdOf(code, name, biome, realm)], code, id);
}
export function tuned(base: Look, code: string, id: number): Look {
  const warm = (hash(id, 3, 71) - 0.5) * 20, light = (hash(id, 5, 73) - 0.5) * 16, green = (hash(id, 9, 79) - 0.5) * 12;
  let { cover, full } = base, leaf = base.leaf, soil = base.soil;
  if (base.grain !== 'ice') {
    // The same plants are thinner and paler where it is dry, darker where it rains all year, duller where it is very cold.
    if (code[1] === 'W' || code[1] === 'S') { cover *= 0.86; leaf = mix(leaf, [186, 172, 116], 0.16); soil = mix(soil, [222, 194, 148], 0.1); }
    else if (code[1] === 'f' || code === 'Am') { cover = Math.min(1, cover * 1.05); leaf = mix(leaf, [38, 88, 52], 0.1); soil = mix(soil, [92, 72, 50], 0.12); }
    else if (code[1] === 'w') leaf = mix(leaf, [160, 158, 84], 0.12);
    else if (code[1] === 's') leaf = mix(leaf, [150, 146, 92], 0.12);
    if (/[cd]$/.test(code) || code === 'ET') { leaf = mix(leaf, [104, 116, 104], 0.12); full *= 0.95; }
  }
  const k = base.grain === 'ice' ? 0.25 : 1;
  return { ...base, cover, full, leaf: shift(leaf, [(warm + light) * k, (light + green) * k, (light - warm * 0.7) * k]), soil: shift(soil, [(light + warm * 0.6) * k, light * 0.8 * k, (light * 0.6 - warm * 0.4) * k]) };
}
