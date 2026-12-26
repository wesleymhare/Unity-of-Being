// A game written down and watched back (src/plays.ts).   node data/test-plays.mjs
import { pathToFileURL } from 'node:url';
const P = await import(pathToFileURL(`${process.cwd()}/src/plays.ts`).href);
let failures = 0;
const check = (ok, what) => { if (!ok) failures++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const game = { owner: Int32Array.from([1, 1, 2, 2, 0]), board: { hexes: [10, 11, 12, 13, 14] }, nations: [{ id: 1, key: 'QA', name: 'A', colour: '#aa0000' }, { id: 2, key: 'QB', name: 'B', colour: 'hsl(10 20% 30%)' }] };
const film = P.recorder(game, 'A', 1188, 7), world = { tiles: {} };
film.see(1188.5); check(!film.play.log.length, 'nothing won, nothing written');
game.owner[2] = 1; film.see(1190); game.owner[4] = 1; film.see(1190.4); game.owner[2] = 2; film.see(1230);
check(JSON.stringify(film.play.log) === JSON.stringify([[1190, 0, [12, 14]], [1230, 1, [12]]]), 'each year once, with who took what');
P.putPlay(world, film.play); P.putPlay(world, film.play);
check(world.plays.length === 1, 'saved again, it takes its own place');
const y = P.yearsPlayed(world.plays); check(y.years === 42 && y.from === 1188 && y.to === 1230, '42 years played (1188 to 1230)');
check(P.heldAt(film.play, 1200).get(12) === 0 && P.heldAt(film.play, 1230).get(12) === 1 && P.heldAt(film.play, 1189).size === 0, 'watched back, land goes back and forth');
world.tiles = { 12: { o: 'QB', y: 1188 }, 14: { o: 'QA', y: 1188 }, 99: { o: 'QA', y: 1188 } };
check(P.editedTiles(world) === 1, 'land won in play is no edit');
game.owner[0] = 2; film.skip(); film.see(1231); check(film.play.log.length === 2, 'an edit made while the game waited is no conquest');
check(JSON.stringify(P.cleanPlays(JSON.parse(JSON.stringify(world.plays)))) === JSON.stringify(world.plays), 'a file brings it back whole');
check(P.cleanPlays([{ id: 1, n: 'x', from: 1, to: 2, who: [{ k: 'a', n: 'b', c: 'url(x)' }], log: [] }]) === undefined && P.cleanPlays('x') === undefined, 'bad files are left out');
if (failures) { console.error(`${failures} failed`); process.exit(1); }
