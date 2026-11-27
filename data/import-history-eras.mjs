/** Import the owner's tab 03 data as literals. Parses source; never executes the HTML's scripts. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';

const path = '../tpf GITHUB/lonesome-road.html';
const html = readFileSync(path, 'utf8');
const additions = JSON.parse(readFileSync('data/history-era-additions.json', 'utf8'));
const wanted = new Set(['HS_STAGES', 'HS_ENV', 'HS_EVX', 'HS_IM', 'HS_PAST', 'HS_STR', 'HS_UR']);
const data = {};
function literal(node) {
  if (node.type === 'Literal') return node.value;
  if (node.type === 'ArrayExpression') return node.elements.map((x) => x ? literal(x) : null);
  if (node.type === 'ObjectExpression') return Object.fromEntries(node.properties.map((p) => {
    if (p.type !== 'Property' || p.computed || p.method) throw Error('Expected static property');
    return [p.key.name ?? p.key.value, literal(p.value)];
  }));
  if (node.type === 'UnaryExpression' && node.operator === '-') return -literal(node.argument);
  if (node.type === 'UnaryExpression' && node.operator === '+') return +literal(node.argument);
  throw Error(`Non-literal source data: ${node.type}`);
}
function visit(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'VariableDeclarator' && wanted.has(node.id?.name)) data[node.id.name] = literal(node.init);
  for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === 'object') visit(value);
}
for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  if (match[1].includes('var HS_STAGES=')) visit(parseAst(match[1]));
}
for (const key of wanted) if (!data[key]) throw Error(`Missing ${key}`);

// Calendar dates from each entry's e text, NOT the approximate years-ago drawing anchors.
const boundaries = [
  ['Hunter-gatherer bands', -300000, -115000, .7],
  ['Language and symbols', -115000, -10000, .7],
  ['Farming villages', -10000, -5000, .7],
  ['Metal, wheels and the first cities', -5000, -3300, .8],
  ['Early states and empires', -3300, -1200, .85],
  ['Collapse, iron and alphabets', -1200, -600, 1],
  ['Axial age', -600, -336, 1],
  ['Cosmopolitan empires', -336, 843, 1],
  ['Raiders, castles and the first lords', 843, 1024, 1.15],
  ['Feudal humans', 1024, 1350, 1.15],
  ['Plague, learning and the ships', 1350, 1572, 1.35],
  ['Printing, science and reason against rank', 1573, 1776, 1.35],
  ['Enlightenment and revolutions', 1776, 1848, 1.35],
  ['Industry, empire and the first total war', 1848, 1917, 1.7],
  ['Roaring 20s', 1918, 1928, 1.7, 'owner'],
  ['Depression and total war', 1929, 1945, 1.7],
  ['Cold War, decolonization and the welfare state', 1947, 1994, 2],
  ['Era of optimism', 1995, 2000, 2, 'owner'],
  ['Digital globalization and now', 2001, 2026, 2],
];
const eras = boundaries.map(([name, start, end, strength, owner], i) => {
  const index = data.HS_STAGES.findIndex((s) => s.n === name);
  if (index < 0 && !owner) throw Error(`Missing source stage ${name}`);
  const stage = owner ? additions[start].stage : { ...data.HS_STAGES[index], ...data.HS_STR[name] };
  if (data.HS_UR[index]) stage.ur = data.HS_UR[index];
  if (data.HS_EVX[index]) stage.ev = data.HS_EVX[index];
  return { id: owner ? `owner-${start}` : `history-${index}`, sourceIndex: index, origin: owner ? 'owner' : 'tab03', label: stage.p || stage.n, start,
    end: Math.min(end, (boundaries[i + 1]?.[1] ?? Infinity) - 1), strength,
    stage, environmental: owner ? additions[start].environmental : data.HS_ENV[index], progress: data.HS_PAST[index] ?? null, intermediate: data.HS_IM[index] ?? null };
});
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/history-eras.json', JSON.stringify({ source: path, sourceHash: createHash('sha256').update(html).digest('hex'), eras }, null, 2) + '\n');
console.log(`Imported ${eras.length} human-history eras from tab 03 (including pre-map eras).`);
await import('./copy-history-page.mjs');
