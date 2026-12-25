# Mockups waiting for the owner's pick

Owner, 24 Dec 2026: "im not huge on the UoB curreent UI so make some mockups of prospective new ones" and "make mockups of
ways we could reskin each of the learn modes to look better". **Nothing here is built into the site.** Tile mode's
interface stays as it is ("UI is perfect"). Build only what the owner picks.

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

Biomes B shows invented looks (hand-placed marks, autumn woods), so it breaks "Learn must be historical" unless the
climate classes stay visible. Biomes A keeps them. The Holy Roman Empire is recoloured gold here; its own blue is too close to the sea.

Made with `data/lens-mockups.mjs` (all six lenses take about a minute) and then `data/ui-mockups.mjs`.
