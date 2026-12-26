# Supporter packs

Owner, 24 Dec 2026: "lets moetize UoB by putting things behind packs. like building styles or more worldbuild map tile styles",
and "i dont wanna stonewall good features behind a paywall but it needs to be like hey u wanna support the team heres some extra
cool shit".

**The rule:** a pack only adds looks. Tools, zones, services, ages, peds, building by hand, time of day, Learn and saving stay free.
Towns that use a pack always open, even for someone who does not have it.

## First pack: Eastern Mediterranean (test)

A building style for houses, rows, apartments and shops; seven landmarks; olive, orange and bougainvillea; pieces to build with by
hand; three peds. `src/street/east.ts`, `packs.ts`. **It is open to everyone until it has a shop page.**

## Second pack: Old Japan (added 26 Dec 2026)

Houses, rows, shops and merchant houses; a castle keep, pagoda, shrine, hot spring inn, tea garden, raked garden, red gate and stone
lantern; cherry, red maple, garden pine and bamboo. `src/street/japan.ts`. Open to everyone. Its clothes and hand-building pieces are
still to come, as are more clothes for the first pack.

## To sell it

1. Owner picks a shop and price, and makes the page (not chosen).
2. Put its address in `shop` and the SHA-256 of each code in `codes` (`packs.ts`). Buyers type the code in the Packs card.

The site has no server, so a code is trust, not a lock: someone technical can open a pack without paying. A real lock needs accounts.

Before the first sale, read the licences of everything the site shows in `DATA-SOURCES.md`. Models and peds are ours or CC0; the
historical data is under other people's terms, so keep packs to art.

## Next

What could be free and what could be a pack, for the whole site: [LAUNCH.md](LAUNCH.md) (proposal, 24 Dec 2026). Painted now has eight looks, all open.

## Character packs

The character editor (`tools/characters`, page in `public/rooms/looks`) is shared with After Hours and Third Place. `lib.js` says, for each piece
and each game, whether it is in the base game or a pack. Unity of Being has two packs, Eastern Mediterranean and Sci-fi, both open for now.
