// Authoritative grid/board adapter for name-tiles.py; never writes terrain or ownership.
import { readFileSync } from 'node:fs';
import { Board } from '../src/hex/board-data.ts';
import { centerLngLat, hexAt } from '../src/hex/grid.ts';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const buf = (p) => { const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const board = new Board(buf('public/data/hex/board.bin'), buf('public/data/hex/owners.bin'), read('public/data/hex/meta.json'));
const cities = read('data/raw/low-hanging-fruit/natural-earth-populated-places.geojson').features;
const input = readFileSync(0, 'utf8').trim();
const extraPoints = input ? JSON.parse(input) : [];
console.log(JSON.stringify({
  tiles: Array.from(board.hexes, (h, s) => ({ h, xy: centerLngLat(h), country: board.meta.countries[board.country[s]] })),
  cityHexes: cities.map((f) => hexAt(...f.geometry.coordinates)),
  extraHexes: extraPoints.map((xy) => hexAt(...xy)),
}));
