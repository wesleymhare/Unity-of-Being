# Era packs

One small Invisible Hand set per era, so every era runs on the same rules and only the words change (owner,
22 Dec 2026: "missions, units, cities etc. super minimalistic tho maybe one written outcome per RM result").

- `frame.json`: the fixed slots: 10 missions, 5 units, 8 buildings, three results. The slot choices are a draft.
- `<year>.json`: one pack. `era` is an id from `src/data/history-eras.json` (the one era list; do not make another).
  Each mission has a name and one line for success, nothingburger and failure. Empty strings are still to write.
- Cities come from the atlas (`public/data/hex/city-tiles.json`), not from the pack. Prices are not decided.
- `2026.json` is empty so far. `invisibleHand` in the frame names the mission in the Invisible Hand repository to
  start the writing from.

The app does not read these yet. Packs are invented game text and never feed Learn.
Check: `node data/test-era-packs.mjs` (also in `data/check.ps1`).
