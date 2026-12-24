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

## Learn's lenses (`docs/mockups/learn/`, side by side in `learn-1.jpg` and `learn-2.jpg`)

Drawn from the site's own shapes and classes for 1250 CE. "Now" is a redrawing of today's look, not a screenshot.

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
