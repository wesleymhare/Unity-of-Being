// Checks of src/descent.ts and the inferred lineages in src/haplogroups.ts, against the peoples on the map.
// Run from the repo root:   node data/test-descent.mjs   (npm run test:descent)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const repo = process.cwd();
const Dn = await import(pathToFileURL(`${repo}/src/descent.ts`).href);
const H = await import(pathToFileURL(`${repo}/src/haplogroups.ts`).href);
const peoples = new Map();
for (const f of JSON.parse(readFileSync(`${repo}/public/data/civilizations.geojson`, 'utf8')).features) {
  const p = f.properties, e = peoples.get(p.n) ?? { s: p.s, e: p.e };
  e.s = Math.min(e.s, p.s); e.e = Math.max(e.e, p.e); peoples.set(p.n, e);
}
let failures = 0;
const check = (ok, what, extra = '') => { if (!ok) { failures++; console.log('FAIL', what, extra); } else console.log('ok  ', what); };
const names = [...peoples.keys()], all = Dn.allDescent();
const missing = names.filter((n) => !all.has(n));
check(!missing.length, `every people has a descent line (${names.length})`, missing.join(' | '));
const stray = [...all.keys()].filter((n) => !peoples.has(n));
check(!stray.length, 'no line for a people that is not on the map', stray.join(' | '));
const unknown = [...all].flatMap(([n, ps]) => ps.filter((p) => !p.startsWith('~') && !peoples.has(p)).map((p) => `${n} < ${p}`));
check(!unknown.length, 'every parent is a people on the map or marked ~', unknown.join(' | '));
// No one is their own ancestor.
const up = (n, seen = new Set()) => { for (const p of all.get(n) ?? []) if (!p.startsWith('~') && !seen.has(p)) { seen.add(p); up(p, seen); } return seen; };
const loops = names.filter((n) => up(n).has(n));
check(!loops.length, 'no one is their own ancestor', loops.join(' | '));
// A people should not stem from one that only began long after it did.
const late = [...all].flatMap(([n, ps]) => ps.filter((p) => peoples.has(p) && peoples.get(p).s > peoples.get(n).e).map((p) => `${n} (${peoples.get(n).s}..${peoples.get(n).e}) < ${p} (${peoples.get(p).s}..)`));
check(!late.length, 'no parent begins after its child has ended', late.join('\n   '));
const rootless = names.filter((n) => !all.get(n)?.length);
check(!rootless.length, 'every line names at least one parent', rootless.join(' | '));
const external = new Set([...all.values()].flat().filter((p) => p.startsWith('~')));
console.log(`${all.size} lines; ${external.size} off-map ancestral populations; ${[...all.values()].flat().filter((p) => !p.startsWith('~')).length} links between peoples`);
// Lineages: every people has some, and the ones that are borrowed say so.
const none = names.filter((n) => !H.lineagesOf(n));
check(!none.length, 'every people has lineage tags', none.join(' | '));
const inferred = names.filter((n) => H.lineagesOf(n)?.basis === "inferred");
const badKin = [...H.inferredNames()].flatMap(([n, ks]) => ks.filter((k) => !H.LINEAGES[k]).map((k) => `${n} < ${k}`));
check(!badKin.length, "every relative named has a study of its own", badKin.join(" | "));
console.log(`${names.length - inferred.length} tagged from studies, ${inferred.length} inferred`);
check(inferred.every((n) => H.lineagesOf(n).src?.startsWith('Inferred from') && H.lineagesOf(n).y.length && H.lineagesOf(n).mt.length), 'inferred tags name their relatives and have both lines');
check(inferred.every((n) => !H.LINEAGES[n]), 'a people with a study keeps the study');
if (failures) { console.log(`${failures} failed`); process.exit(1); }
console.log('all descent checks passed');
