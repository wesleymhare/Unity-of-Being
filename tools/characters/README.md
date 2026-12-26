# Character editor

One editor and one library for Unity of Being (`public/rooms/looks`), After Hours (`public/editor`) and Third Place
(`burner/editor`, copied there with the After Hours build).

- `lib.js`: every piece, and which game has it: `base`, a pack's key, or nothing. Add a piece here once and each game that names it gets it.
- `main.js`: the body, clothes and drawing styles. `ui.js`: the page. `body.js`: the body's shapes (from MakeHuman, CC0).
- Opened as `index.html?game=uob`, `tp` or `ah`.
- Build: `rolldown ui.js -f iife --minify -o ../../public/editor/maker.js`, with `three` installed.
- The photo booth posts `looks:picture` to the page around it (`src/screens/Look.tsx`); Third Place gets `looks:figure`.
- Portraits of the game's own people stay the drawn neon ones in `docs/art/_drop`. The booth is only for the player.
