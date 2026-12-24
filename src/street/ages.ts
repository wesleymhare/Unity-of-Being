/**
 * The ages a town can belong to. An age is a style, like a pack's, and free: it sets what the zones grow, which
 * landmarks fill the bottom bar, how the streets are laid, who walks in them and what they drive. The dates are
 * rough and the mix is invented: Street is a toy, not a record (docs/STREET.md).
 */
export interface Age {
  id: string; name: string; when: string; note: string;
  /** How its streets are laid. */ street: 'asphalt' | 'flags' | 'dirt' | 'cobble' | 'setts';
  /** What lights them, '' for nothing. */ lamp: string;
  /** What stands in for electricity. */ power: string;
  /** What the finished sample town is called. */ town: string;
  /** What each zone is called, and how many looks it has: small, then four-tile. */
  zones: Record<string, { name: string; note: string; small: number; big?: number }>;
  /** Today's thing it stands in for: its figures are the same. */
  things: Record<string, { id: string; name: string; note: string; group?: string }>;
}
const zones = (names: Record<string, [string, string, number, number?]>): Age['zones'] => Object.fromEntries(Object.entries(names).map(([k, [name, note, small, big]]) => [k, { name, note, small, big }]));
const things = (names: Record<string, [string, string, string, string?]>): Age['things'] => Object.fromEntries(Object.entries(names).map(([k, [id, name, note, group]]) => [k, { id, name, note, group }]));

export const AGES: Age[] = [{
  id: 'ancient', name: 'Classical', when: 'about 300 BC to AD 300', note: 'Columns, courtyards and red tiles round a forum.', street: 'flags', lamp: 'torch0', power: 'Fuel', town: 'Halira',
  zones: zones({
    houses: ['Courtyard houses', 'Rooms round an open court, blank walls to the street.', 6], rows: ['Terraces', 'Small houses that share their walls.', 3], flats: ['Tenements', 'Shops below, rented rooms above.', 3, 1], shops: ['Taverns and shops', 'Counters open to the street.', 4, 1],
    offices: ['Villas and halls', 'Where the business of the town is done.', 2, 1], industry: ['Workshops', 'Potters, dyers and bakers.', 3, 1],
  }),
  things: things({
    townHall: ['forum', 'Basilica', 'The law court and exchange at the heart of the town.'], church: ['temple', 'Temple', 'Six columns wide, on a tall base.'], school: ['academy', 'Academy', 'A colonnade round a yard, for argument and exercise.'], clinic: ['baths', 'Baths', 'Hot rooms, cold plunge and gossip.'],
    library: ['scrolls', 'Scroll house', 'A smaller place to learn.'], fireHouse: ['vigiles', 'Bucket watch', 'Buckets, hooks and a night watch.'], police: ['guardPost', 'Guard post', 'A squat tower over the street.'], ballpark: ['arena', 'Arena', 'Tiers of seats round the sand.'],
    playground: ['wrestling', 'Wrestling yard', 'Sand, weights and a shady porch.'], court: ['altar', 'Altar', 'Smoke, garlands and a small crowd.'], plaza: ['nymph', 'Fountain house', 'A paved square with a wall of spouts.'], truck: ['fruitStall', 'Fruit stall', 'Figs, grapes and melons under cloth.'], statue: ['column', 'Victory column', 'Someone important, a long way up.'],
    windmill: ['woodYard', 'Wood yard', 'Fuel for about 40 houses.'], powerHouse: ['charcoal', 'Charcoal yard', 'A lot of fuel, and a lot of smoke.'], waterTower: ['cistern', 'Cistern', 'Water for about 80 houses.'], garden: ['herbCourt', 'Pool garden', 'A long pool between clipped hedges.'], farm: ['villaFarm', 'Farm villa', 'A press, a barn and a walled yard.'],
  }),
}, {
  id: 'medieval', name: 'Medieval', when: 'about 1100 to 1450', note: 'Timber frames, thatch and a castle on the rise.', street: 'dirt', lamp: 'torch0', power: 'Fuel', town: 'Wendmere',
  zones: zones({
    houses: ['Cottages', 'Thatch, a hearth and a vegetable patch.', 6], rows: ['Town houses', 'Narrow timber fronts that lean over the lane.', 4], flats: ['Tall houses', 'Four storeys, each a little wider than the last.', 3, 1], shops: ['Shops and inns', 'A shutter let down for a counter.', 4, 1],
    offices: ['Merchants’ houses', 'Stone cellars full of wool.', 2, 1], industry: ['Craft yards', 'Smiths, tanners and weavers.', 3, 1],
  }),
  things: things({
    townHall: ['guildhall', 'Guildhall', 'Every trade has its table here.'], church: ['abbey', 'Great church', 'Buttresses, lancets and a square tower.'], school: ['cloister', 'Cloister school', 'Latin, law and a garden walk.'], clinic: ['infirmary', 'Infirmary', 'Clean straw, broth and prayers.'],
    library: ['scriptorium', 'Scriptorium', 'A smaller place to learn.'], fireHouse: ['bellTower', 'Bell tower', 'Rings for fire and for curfew.'], police: ['gateTower', 'Watch tower', 'Someone is always looking out.'], ballpark: ['castle', 'Castle', 'Four towers, a keep and a flag.'],
    playground: ['archery', 'Archery butts', 'Every Sunday, by law.'], court: ['wellGreen', 'Maypole green', 'Ribbons, a bench and room to dance.'], plaza: ['marketCross', 'Market cross', 'A cobbled square full of stalls.'], truck: ['pieStall', 'Pie stall', 'Best eaten hot and not asked about.'], statue: ['wayCross', 'Wayside cross', 'Worn steps and fresh flowers.'],
    windmill: ['logPile', 'Wood yard', 'Fuel for about 40 houses.'], powerHouse: ['peatWorks', 'Charcoal clamps', 'A lot of fuel, and a lot of smoke.'], waterTower: ['well', 'Well', 'Water for about 80 houses.'], garden: ['physic', 'Herb garden', 'Beds of sage and lavender inside wattle.'], farm: ['titheBarn', 'Barn farm', 'A great barn, geese and a dovecote.'],
  }),
}, {
  id: 'early', name: 'Early modern', when: 'about 1550 to 1750', note: 'Stepped gables, tall sashes and coffee.', street: 'cobble', lamp: 'lantern0', power: 'Fuel', town: 'Osterhaven',
  zones: zones({
    houses: ['Garden houses', 'Brick, shutters and clipped yews.', 6], rows: ['Canal houses', 'Stepped and bell gables, each different.', 4], flats: ['Lodging houses', 'Rooms by the week, five floors of them.', 3, 1], shops: ['Shops and coffee houses', 'Bow windows and painted signs.', 4, 1],
    offices: ['Trading houses', 'Counting rooms over warehouses.', 2, 1], industry: ['Manufactories', 'Looms, kilns and printing presses.', 3, 1],
  }),
  things: things({
    townHall: ['staadhuis', 'City hall', 'A double stair and a carillon.'], church: ['baroque', 'Domed church', 'A green dome over a curling front.'], school: ['college', 'College', 'A quadrangle with a sundial.'], clinic: ['hospital', 'Hospital', 'Long airy wards round a yard.'],
    library: ['printHouse', 'Print shop', 'Pamphlets, maps and arguments.'], fireHouse: ['pumpHouse', 'Pump house', 'Leather hose and a hand pump.'], police: ['guardHouse', 'Guard house', 'Pikes in the rack, a lamp in the window.'], ballpark: ['playhouse', 'Playhouse', 'Round, open to the sky, and loud.'],
    playground: ['bowling', 'Bowling green', 'Clipped turf and a wager or two.'], court: ['pillory', 'Notice pillar', 'News, warrants and one lost cat.'], plaza: ['fishMarket', 'Fish market', 'Trestles, baskets and a fountain.'], truck: ['tulipCart', 'Flower cart', 'Tulips, at a price.'], statue: ['horseman', 'Horseman', 'A bronze rider who never got down.'],
    windmill: ['peatStore', 'Peat store', 'Fuel for about 40 houses.'], powerHouse: ['coalWharf', 'Coal yard', 'A lot of fuel, and a lot of soot.'], waterTower: ['pump', 'Town pump', 'Water for about 80 houses.'], garden: ['parterre', 'Knot garden', 'Box hedges in a pattern.'], farm: ['smockFarm', 'Mill farm', 'A windmill, a barn and cheese.'],
  }),
}, {
  id: 'industrial', name: 'Industrial', when: 'about 1840 to 1910', note: 'Red brick, iron, gaslight and chimneys.', street: 'setts', lamp: 'gaslamp0', power: 'Gas', town: 'Coldmere',
  zones: zones({
    houses: ['Villas', 'Bay windows, gables and a front step to scrub.', 6], rows: ['Back-to-backs', 'Brick terraces, a chimney each.', 4], flats: ['Model dwellings', 'Iron balconies on a brick block.', 3, 1], shops: ['High street', 'Plate glass under striped awnings.', 4, 1],
    offices: ['Banks and offices', 'Stone fronts to look safe behind.', 2, 1], industry: ['Mills and foundries', 'Saw-tooth roofs and tall chimneys.', 3, 1],
  }),
  things: things({
    townHall: ['clockHall', 'Town hall', 'Civic pride, with a clock on top.'], church: ['spire', 'Gothic church', 'Striped brick and a needle of a spire.'], school: ['institute', 'Institute', 'Evening classes for working people.'], clinic: ['ward', 'Cottage hospital', 'Clean sheets and open windows.'],
    library: ['readingRoom', 'Reading room', 'Newspapers on sticks, and silence.'], fireHouse: ['engineHouse', 'Engine house', 'Brass, bells and a steam pump.'], police: ['constables', 'Constabulary', 'A blue lamp over the door.'], ballpark: ['station', 'Railway station', 'An iron roof and a train in.'],
    playground: ['bandstand', 'Bandstand', 'Brass on Sundays.'], court: ['drinking', 'Drinking fountain', 'Cast iron, and the water is clean.'], plaza: ['ironMarket', 'Iron market', 'Glass and iron over a hundred stalls.'], truck: ['chestnuts', 'Chestnut cart', 'Hot, in a paper cone.'], statue: ['queen', 'Monument', 'A founder on a great deal of granite.'],
    windmill: ['gasLamp', 'Gas holder', 'Gas for about 40 houses.'], powerHouse: ['gasworks', 'Gasworks', 'A lot of gas, but nobody wants to live next to it.'], waterTower: ['tankTower', 'Water tower', 'Water for about 80 houses.'], garden: ['palmHouse', 'Glass house', 'Palms and a warm bench in winter.'], farm: ['modelFarm', 'Model farm', 'Brick barns laid out by the book.'],
  }),
}];
export const ageOf = (style: string): Age | undefined => AGES.find((a) => a.id === style);
/** The models a zone grows in an age: `ancientHouses0` and so on. */
export const grown = (age: Age, zone: string, big = false): string[] => { const z = age.zones[zone]; return Array.from({ length: (big ? z.big : z.small) ?? 0 }, (_, n) => `${age.id}${zone[0].toUpperCase()}${zone.slice(1)}${big ? 'Big' : ''}${n}`); };
