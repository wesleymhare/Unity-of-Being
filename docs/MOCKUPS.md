# Mockups waiting for the owner's pick

Owner, 24 Dec 2026: "im not huge on the UoB curreent UI so make some mockups of prospective new ones" and "make mockups of
ways we could reskin each of the learn modes to look better". **Nothing here is built into the site.** Tile mode's
interface stays as it is ("UI is perfect"). Build only what the owner picks.

## Round 4 (owner, 25 Dec 2026, latest; pictures only)

- **Resource icons for Tiles** ("alt of the tiles resources so we arent overtly copying civ, keep game colors per resource"): A cargo tags,
  B goods standing on the land (Claude's pick: no badge at all), C merchant's stamps. All 48 resources in each.
- **Biomes: climate and life** (`data/biomes-mockup.mjs`): relief with both layers at once. The soil's colour is the Koeppen class, what grows on
  it is the ecoregion, a dark groove parts ecoregions and a pale line parts climates. Real data, India.
- **Dynasties** (a possible new mode): a family on the painted map, its lives as bars on the time line, and one choice at a time. Real people, 1180.
- Shelved for later (owner: "rest of styles we can hold for now"): every style in round 3 except the 3D Tiles, which is built.

## The interface (`docs/mockups/ui-*.jpg`, each shown wide and on a phone)

| Name | Idea | Good for | Cost |
| :-- | :-- | :-- | :-- |
| Plate | A printed atlas: the map is framed, everything else sits in the margins, time is a ruled scale | Learn; reading | Less map on screen |
| Dock | Street's white cards and round buttons for the whole site, all along the bottom | One look for every mode; phones | Playful for a history tool |
| Command | A strategy game: the year in a medallion, modes as orbs, dark panels close to Tile mode's | Matches the part the owner likes most | Heaviest on screen |
| Quiet | One question box, the year on the edge, modes as words | Speed; biggest map | Least to look at |

Recommendation: **Command**, since it extends the Tile mode interface the owner already likes, with Dock's phone layout.

### Mixes of Command and Dock (owner, 24 Dec 2026)

Owner: "UI wise can u do some that are a mix of command and dock without editing the maps themselves ... keep command mode's
topbar but make it the modes (learn, etc) instead up there and keep its bottom bar." All three keep Command's top bar (modes
instead of lenses, the year in its medallion) and its bottom ages bar, and differ in where the lenses and the map styles go.
`data/ui-mockups.mjs` draws them; the maps in them are not redrawn.

| Name | File | Lenses and styles |
| :-- | :-- | :-- |
| A, column | `ui-mix-column.jpg` | Dock's round buttons down the left edge; style cards beside the panel |
| B, shelf | `ui-mix-shelf.jpg` | A shelf of lens cards above the ages bar, a style chip on each |
| C, drawer | `ui-mix-drawer.jpg` | One round button opens a drawer of lenses with their styles; the most map |

Not built. The style chooser that is built (`src/skins.ts`) is a small bar under the top bar, which works with any of them.

The owner then said "set UI back to the OG" and asked what "UI" covered; the answer was that nothing was to be built from those
three: the site keeps its original interface. They also disliked white cards on a dark-blue bar ("dont mix dark blue and
white like that again"), so the three above are **dropped**.

### Second round: four layouts, one colour family each (owner, 24 Dec 2026)

Owner: "can u spring a few options based off the command / dock styles merged again ... just make a few new cool sleek UoB
layouts". Lenses are round crops of their own map styles; the lit lens has its style choices beside it. Styles use the owner's
picks (Worldviews as Printed). Not built; the site's interface is unchanged. `data/ui-mockups.mjs`, themes in `THEMES`.

| Name | File | Colours | Layout |
| :-- | :-- | :-- | :-- |
| D, Ember | `ui-mix-ember.jpg` | warm charcoal, copper and gold | Command's bar; a rail of round lenses down the left, its styles opening beside the lit one |
| E, Parchment | `ui-mix-parchment.jpg` | cream paper, brown bar, terracotta | one dock pill above the ages bar holding the lenses and the style chips; place card at the left |
| F, Moss | `ui-mix-moss.jpg` | deep green and brass | one slim ribbon: modes left, year in the middle, lenses right; style tab under it; place sheet at the bottom |
| G, Graphite | `ui-mix-graphite.jpg` | graphite glass and teal | modes in a dock down the left, lens bar across the top with styles under it, year top-left, thin ages bar |

### Third round: the merged pick, H (owner, 24 Dec 2026)

Owner: "command's colors, the last one's top bar (but keep the top center circle, make that circle track changes made instead of
the year), and then the OG bottom bar. first one's lefthand bar. and make rest of UI elements shaped like the last one." Then:
"original footer ie the one we had before we changed any UI stuff. with all the ticks and stuff and the year etc". `ui-mix-final.jpg`.

| Part | Taken from |
| :-- | :-- |
| Colours | Command: navy, gold, cream |
| Top bar | Graphite's floating glass pills: title pill, a modes pill split round the centre circle, Play/Edit pill |
| Centre circle | Command's medallion, but showing the **count of changes made** (7 in the picture) with the word CHANGES, not the year |
| Left bar | Ember's rail of round lenses; the lit lens opens its styles beside it |
| Bottom bar | The site's own footer from before any of the UI work: play, speed, go to year, the −100 to +100 steps, the era scrubber with ticks every 100 years and labels, and the big year at the right |
| Other panels | Graphite's rounded glass shapes (place card, style card, mini map, Play/Edit pill) |

The footer in every picture of this round and the next is drawn from `src/timeline-bar.ts` and its stylesheet, with the
site's own era list: every era since 3400 BCE as a colour band, the current era's name under the year, and the 500-year
strip with its ticks. (The first drawing of H showed only five ages, which was wrong.)

### Fourth round: H with less of a generic look (owner, 24 Dec 2026)

Owner: "make a few more mockups of changes u can make to make it look less vibe coded like fonts, elements, etc." Same layout
as H, same footer, no pills, glows or gradient cards.

| Name | File | Type | Elements |
| :-- | :-- | :-- | :-- |
| I, Engraved | `ui-mix-engraved.jpg` | Palatino, small capitals | square panels with a double hairline, map plates for lenses, a ticked dial for the changes circle |
| J, Instrument | `ui-mix-instrument.jpg` | Bahnschrift | flat panels, 3px corners, numbered lens rows, solid gold only on what is selected |
| K, Editorial | `ui-mix-editorial.jpg` | Sitka headings, Corbel text | cream paper, docked to the edges, lenses as an index list, styles as radio buttons, no mini map |

The pictures use Windows fonts. A build would ship free web fonts of the same character.

### Fifth round: three more (owner, 24 Dec 2026)

Owner: "A few more anti vibe code mockups." Same layout and footer as H; Biomes stands where Text was, and there is one Edit button since
Play is gone. Side by side: [ui-round5.jpg](mockups/ui-round5.jpg). Not built.

| Name | File | Type | Elements |
| :-- | :-- | :-- | :-- |
| L, Bare | `ui-mix-bare.jpg` | Sitka | no boxes at all: type and hairlines on a darkened map edge, the lit lens simply larger |
| M, Map drawers | `ui-mix-drawers.jpg` | Palatino | lenses as labelled drawer fronts, the open drawer holds its styles, places on a pinned card |
| N, Board | `ui-mix-board.jpg` | Franklin Gothic | black and signal yellow, everything on one grid, each lens row names its own style |

**Picked and built (owner, 24 Dec 2026: "use the top UI look"): L, Bare**, in `src/bare.css`. The footer is the original. Edit, painting, tile and conquest cards keep their old boxes.

**25 Dec 2026: H's panels built under L's top bar** (owner: "can we go back to the UI jsut before this but keep the topb ar the
transparentish black and keep the bottom bar the same", then "left hand thumbnails of each style per lens and also a big bottom
right view of the map"). Bare's top bar stays (`src/bare.css`, now the bar only); the rail, style pictures, mini map and navy
cards are in `src/shell.css` and `src/overview.ts`. Thumbnails in `public/ui/styles/` are pictures of the live map (one per lens
and style, 440 px square from the default view, saved at 144 px); take them again if a style changes. The mini map shows in
Learn and Strategy, not on phones.

Recommendation: **L** for the site (most map, least decoration, fastest to build). N is the clearest on a phone.

## Street mode's bars (owner, 24 Dec 2026)

Owner: "can u make the streets mode UI look more like the sims 4 / cityrt / cities skylines bottom bars? do a lil reserach and make a few
lil mockups", then "i emant sims 4 lol not simcity". **Picked and built, 24 Dec 2026:** B for watching, and C in white with A's picture tiles, blue i and hover card for building ([STREET.md](STREET.md), "Two bars"). All three: [street-ui.jpg](mockups/street-ui.jpg).

| | File | What it borrows |
| :-- | :-- | :-- |
| A | `mockups/street/sims-build.jpg` | **The Sims 4 build mode:** categories set on a drawing of a house, white item tiles with an "i", a price card over the tile, hand tools hanging from the top |
| B | `mockups/street/sims-watch.jpg` | **The Sims 4 live mode:** the town where a Sim's picture sits, in its mood's colour; clock and speeds in the middle; needs bars with round tabs; requests where goals go |
| C | `mockups/street/skylines.jpg` | **Cities: Skylines II:** a thin charcoal tool row over a figures row, tabbed item panel with its tool options beside it |

None is dark blue with white. The Sims 4 is by Maxis and EA; Cities: Skylines II by Colossal Order and Paradox: credit the
one used in the site's Sources when it is built. Every icon and picture in the mockups is ours. Looked at for layout: image search
results for both games' screens, viewed only, nothing saved. Draw again with `node data/street-ui-mockups.mjs`.

Readings to confirm: "the last one" taken as Graphite (it has no centre circle, so Command's circle is added); modes sit in the top
pill because the left side is now the lenses; "changes made" taken as edits and moves made this session (the count is a stand-in).
Not built.

## Learn's lenses (`docs/mockups/learn/`, side by side in `learn-1.jpg` and `learn-2.jpg`)

Drawn from the site's own shapes and classes for 1250 CE. "Now" is a redrawing of today's look, not a screenshot.

Owner's picks (24 Dec 2026, built as map styles: [MODES.md](MODES.md), "Grand strategy and map styles"): Polities, Command
style map (B) with now and A as alternatives; Peoples B; Societies B with smoother curves and faint area paints; Ideologies as
Worldviews A; Worldviews as Societies now, **then changed the same day to Ideologies A (printed marks)**, so `worldviews-c.jpg` (faint washes) is the dropped one. Renders of the new ones: `docs/mockups/learn/{ideologies,worldviews,societies}-c.jpg`.

| Lens | A | B |
| :-- | :-- | :-- |
| Polities | Engraved atlas, coloured edges | Colour over painted land (pick) |
| Peoples | Woven stripes, so overlaps show both (pick) | Watercolour |
| Societies | Routes glowing at night (pick) | Transit map |
| Ideologies | Printed patterns, readable without colour (pick) | Board-game pieces |
| Worldviews | Stained glass (pick) | Illuminated manuscript |
| Biomes | True climate colours over painted land (pick) | The Painted map itself |

### Second round: two more styles for each lens (owner, 24 Dec 2026)

Owner: "Propose more styles for each lens." All twelve: [learn-3.jpg](mockups/learn-3.jpg), one file each in `mockups/learn/<lens>-d.jpg`
and `-e.jpg`. They use the lens's own shapes and classes and add no data. **Not built; waiting for the owner's pick.**

| Lens | D | E |
| :-- | :-- | :-- |
| Polities | **Wall map**: flat ink a little out of register (pick) | Cut paper |
| Peoples | **Seeds**: dots of each people mixed where they shared land (pick) | Needlework (hides overlaps) |
| Societies | **Sea chart**: compass lines, dashed ink, small towers (pick) | Thread and pins |
| Ideologies | Newsprint: two inks, dot size tells the class | **Enamel**: poured colour in gold lines (pick) |
| Worldviews | **Mosaic**: set stones with a sign for each faith (pick) | Lino cut |
| Biomes | **Field notebook**: small drawn plants for each climate (pick) | Felt |

Seeds and plants are spread evenly inside a shape: they say nothing about where in it people lived. If Seeds is built, its key must say so.
Draw them again with `node data/lens-mockups.mjs docs/mockups/learn - de`.

Biomes B shows invented looks (hand-placed marks, autumn woods), so it breaks "Learn must be historical" unless the
climate classes stay visible. Biomes A keeps them. The Holy Roman Empire is recoloured gold here; its own blue is too close to the sea.

Made with `data/lens-mockups.mjs` (all six lenses take about a minute) and then `data/ui-mockups.mjs`.

## Third round: grand strategy looks, and arts of their own (owner, 25 Dec 2026)

Owner: "propose some mockups of new styles for each mode / lens. tiles i really want one more 3d like civ and less drawn like paint. learn
mode ones use grand strategy games with borders for inspo ... idoelogies and worldviews i need ones that stysitcally represent those
ideologies and worldviews. just mockups for now". All in `mockups/round3/` (`all.jpg` side by side, `tiles-3d-board.jpg` apart).
**Not built; waiting for the owner's pick.** Names and effort: the ideas doc, https://claude.ai/artifact/UTJDQbmBVtnYcSDqQVT89y.

Real borders, cities, heights and classes. Invented: the war and armies in `strategy-war-room.jpg`, buildings and fields on the 3D board,
and Trade's arrows (drawing order, not known direction). Heraldry is only decorative except for a few well-known realms.

Draw again: `ROUND3=1 VIEW=year,west,east,north node data/lens-mockups.mjs <folder> <lens> f` (`data/lens-mockups-3.mjs`; fonts from
`FONT_DIR`: Cinzel, EB Garamond, UnifrakturCook, Oswald, Barlow Condensed). The 3D board is `data/tile-3d.html`, with three.js and
`d.json` from `data/tile-3d-data.mjs` beside it.
