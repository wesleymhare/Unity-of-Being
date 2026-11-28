/**
 * Puppets (owner request, 27 Nov 2026; docs/TILES.md, "Puppets"): a member state of a realm that has a
 * clear head is that head's puppet. Realms come from the records' `m` field (Cliopatria member states).
 * A realm with no head (Taifas, Spring and Autumn states, Five Dynasties...) is a league of equals and
 * its members stay independent. No DOM, so the headless checks import it.
 */
import type { PolityRecord } from './board-data.ts';

/** Home states of realms, preferred over a record that carries the realm's own name. */
const HEADS: Record<string, string[]> = {
  'British Empire': ['Kingdom of Great Britain', 'United Kingdom of Great Britain and Ireland', 'United Kingdom'],
  'Spanish Empire': ['Kingdom of Spain'],
  'Portuguese Empire': ['Kingdom of Portugal'],
};

/** Polity identity: the Wikidata id, else the name (as src/edit.ts `polityId`). */
const idOf = (p: PolityRecord): string => p.q || p.n;

/** For a year: puppet polity id -> overlord polity id. */
export function overlords(year: number, records: PolityRecord[]): Map<string, string> {
  const byName = new Map<string, PolityRecord>(), active: PolityRecord[] = [];
  for (const p of records) {
    if (p.g || p.s > year || p.e < year) continue;
    active.push(p);
    const best = byName.get(p.n);
    if (!best || best.sz < p.sz) byName.set(p.n, p);
  }
  const out = new Map<string, string>();
  for (const p of active) {
    // A record can sit in several realms: "A);(B".
    for (const realm of p.m ? p.m.split(');(') : []) {
      // The home state heads the realm even where a record carries the empire's name (its colonies).
      const head = HEADS[realm]?.map((n) => byName.get(n)).find((x) => !!x) ?? byName.get(realm);
      if (!head || idOf(head) === idOf(p) || out.has(idOf(p))) continue;
      out.set(idOf(p), idOf(head));
    }
  }
  // One level only: a puppet of a puppet answers to the top head. A loop leaves both independent.
  for (const [puppet, first] of [...out]) {
    let head = first;
    const seen = new Set([puppet]);
    while (out.has(head) && !seen.has(head)) { seen.add(head); head = out.get(head)!; }
    if (head === puppet) out.delete(puppet); else out.set(puppet, head);
  }
  return out;
}
