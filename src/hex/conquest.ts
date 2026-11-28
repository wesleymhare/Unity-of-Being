/**
 * Conquest rules on the hex board (owner design, 27 Nov 2026; docs/TILES.md, "Conquest"). No DOM, so
 * data/test-conquest.mjs runs it under Node.
 *
 * - Nations are the polities alive in the start year; tiles are the board's hexes.
 * - War must be declared before attacking. An attack commits some of your troops against the
 *   defender's TOTAL troops; each side's troops are multiplied by its tech era's flat multiplier.
 * - Attacks go over a shared border or, by sea, onto a coastal tile when both sides have a coast. A sea
 *   attack is a fleet that takes time to cross; it is resolved when it lands.
 * - R = (committed × your multiplier) / (their troops × their multiplier). R ≤ 1 fails. Otherwise
 *   whole tiles change hands: share = min(1, (R − 1) / 2), at least one tile, at 51% + 49% × share
 *   core; R ≥ 3 annexes every tile at 100% core. Tiles nearest the front fall first.
 * - Puppets (src/hex/puppets.ts) join their overlord's wars and peace, start none, and go free when the
 *   overlord is annexed.
 * - Core rises 1% a second towards 100%; a tile pays out (people for troops, wealth) by its core.
 */
import { centerLngLat, neighbours } from './grid.ts';
import type { Board } from './board-data.ts';

/** Flat troop multiplier by history era (owner-approved table, ×1.35 per era). */
export const TECH_MULT: Record<string, number> = {
  'Copper age': 1, 'Bronze Age': 1.35, 'Iron Age': 1.8, 'High axial age': 2.5, 'Cosmopolitan empires': 3.3,
  'The Iron Century': 4.5, 'High Middle Ages': 6, 'Renaissance': 8, 'Early modern and Enlightenment': 11,
  'Revolutionary Era': 15, 'The Long 19th Century': 20, 'Roaring 20s': 27, 'Depression and World War II': 36,
  'Between eras': 36, 'Postwar era': 50, 'Era of optimism': 66, 'Digital globalization and now': 90,
};
export const techMult = (era: string): number => TECH_MULT[era] ?? 1;
export const ANNEX_RATIO = 3;
export const CORE_PER_SECOND = 0.01;
/** Game seconds per year of income (wealth is per year). */
export const SECONDS_PER_YEAR = 60;

export interface NationSeed { key: string; name: string; colour: string; troops?: number; tech: string; records: number[]; overlord?: string }
export interface Nation {
  id: number; key: string; name: string; colour: string; tech: string; mult: number;
  troops: number; treasury: number; alive: boolean; ai: boolean;
  /** The nation this one is a puppet of (0 = independent). */
  overlord: number;
  /** Troops per effective person at the start: sets the troop ceiling as land changes. */
  ratio: number;
  war: Set<number>;
  /** Game time before which this nation will not take or offer peace. */
  calm: number;
  next: number;
}
export interface AttackResult { ok: boolean; reason?: string; ratio?: number; taken: number[]; core?: number; lossA: number; lossD: number; annexed?: boolean }

/** A force at sea: it lands (and the attack is resolved) at game time `end`. */
export interface Fleet { id: number; att: number; def: number; troops: number; landing: number; path: number[]; start: number; end: number; /** What happened on arrival (a log line). */ report?: string }
/** Game seconds per hex of water, and the shortest and longest voyage. */
export const SAIL_SECONDS = 0.25, SAIL_MIN = 2, SAIL_MAX = 14;

export class Campaign {
  readonly board: Board;
  readonly owner: Int32Array;
  readonly core: Float32Array;
  readonly start: Int32Array;
  readonly people: Float64Array;
  readonly wealth: Float64Array;
  readonly nations: Nation[] = [];
  time = 0;
  player = 0;
  log: string[] = [];
  fleets: Fleet[] = [];
  private fleetId = 0;
  private random: () => number;
  /** Per-nation totals, rebuilt in one pass whenever ownership or core changed (see refresh). */
  private byNation: number[][] = [];
  private effPeople = new Float64Array(0);
  private effWealth = new Float64Array(0);
  private dirty = true;

  /**
   * owners: polity record k per listed hex for the start year (-1 none). seeds: one per nation, with the
   * records it groups. people / wealth: per listed hex for the start year (wealth in kg of gold a year).
   */
  constructor(board: Board, owners: Int32Array, seeds: NationSeed[], people: Float64Array, wealth: Float64Array, seed = 1) {
    this.board = board;
    this.people = people; this.wealth = wealth;
    this.owner = new Int32Array(board.size);
    this.core = new Float32Array(board.size);
    let s = seed >>> 0 || 1;
    this.random = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
    const idOfRecord = new Map<number, number>();
    seeds.forEach((seedNation, i) => { for (const k of seedNation.records) idOfRecord.set(k, i + 1); });
    for (let t = 0; t < board.size; t++) {
      const id = owners[t] >= 0 && board.isLand(t) ? idOfRecord.get(owners[t]) ?? 0 : 0;
      this.owner[t] = id; this.core[t] = id ? 1 : 0;
    }
    this.start = this.owner.slice();
    this.effPeople = new Float64Array(seeds.length + 1); this.effWealth = new Float64Array(seeds.length + 1);
    seeds.forEach((seedNation, i) => {
      const id = i + 1, pop = this.effectivePeople(id);
      const troops = seedNation.troops !== undefined && seedNation.troops >= 0 ? seedNation.troops : pop * 0.01;
      this.nations.push({ id, key: seedNation.key, name: seedNation.name, colour: seedNation.colour, tech: seedNation.tech, mult: techMult(seedNation.tech),
        troops, treasury: 0, overlord: 0, alive: pop > 0 || this.tilesOf(id).length > 0, ai: true, ratio: pop > 0 ? Math.max(0.001, Math.min(0.05, troops / pop)) : 0.01,
        war: new Set(), calm: 0, next: this.random() * 4 });
    });
    const idOfKey = new Map(this.nations.map((n) => [n.key, n.id]));
    seeds.forEach((seedNation, i) => {
      const head = seedNation.overlord ? idOfKey.get(seedNation.overlord) ?? 0 : 0;
      if (head && head !== i + 1 && this.nation(head).alive) this.nations[i].overlord = head;
    });
  }

  /** A nation's head: its overlord, or itself. */
  headOf(id: number): number { return this.nations[id - 1]?.overlord || id; }
  /** The living members of a nation's family: the head and its puppets. */
  family(id: number): Nation[] { const head = this.headOf(id); return this.nations.filter((n) => n.alive && (n.id === head || n.overlord === head)); }

  nation(id: number): Nation { return this.nations[id - 1]; }
  private refresh(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const count = this.effPeople.length;
    this.byNation = Array.from({ length: count }, () => []);
    this.effPeople.fill(0); this.effWealth.fill(0);
    for (let t = 0; t < this.owner.length; t++) {
      const id = this.owner[t];
      if (!id) continue;
      this.byNation[id].push(t);
      this.effPeople[id] += this.people[t] * this.core[t];
      this.effWealth[id] += this.wealth[t] * this.core[t];
    }
  }
  tilesOf(id: number): number[] { this.refresh(); return this.byNation[id] ?? []; }
  effectivePeople(id: number): number { this.refresh(); return this.effPeople[id] ?? 0; }
  /** Wealth a year (kg of gold) from the nation's tiles, weighted by core. */
  income(id: number): number { this.refresh(); return this.effWealth[id] ?? 0; }
  ceiling(id: number): number { return this.nation(id).ratio * this.effectivePeople(id) * 1.5; }
  strength(id: number): number { const n = this.nation(id); return n.troops * n.mult; }

  /** Tiles of `def` that touch `att`'s land. */
  front(att: number, def: number): number[] {
    const out: number[] = [];
    for (const t of this.tilesOf(def)) {
      let touches = false;
      neighbours(this.board.hexes[t], (j) => { const u = this.board.slot[j]; if (u >= 0 && this.owner[u] === att) touches = true; });
      if (touches) out.push(t);
    }
    return out;
  }
  hasCoast(id: number): boolean { return this.tilesOf(id).some((t) => this.board.coastal[t] === 1); }
  neighboursOf(id: number): Set<number> {
    const out = new Set<number>();
    for (const t of this.tilesOf(id)) {
      neighbours(this.board.hexes[t], (j) => { const u = this.board.slot[j]; if (u >= 0 && this.owner[u] && this.owner[u] !== id) out.add(this.owner[u]); });
    }
    return out;
  }

  /** War is between families: an overlord and its puppets declare, fight and make peace together. */
  declare(att: number, def: number): void {
    if (!def || !att || this.headOf(att) === this.headOf(def)) return;
    for (const a of this.family(att)) for (const d of this.family(def)) {
      a.war.add(d.id); d.war.add(a.id);
      a.calm = d.calm = this.time + 20;
    }
    this.log.push(`${this.nation(this.headOf(att)).name} declared war on ${this.nation(this.headOf(def)).name}`);
  }
  peace(a: number, b: number): void {
    for (const x of this.family(a)) for (const y of this.family(b)) { x.war.delete(y.id); y.war.delete(x.id); }
    this.log.push(`${this.nation(this.headOf(a)).name} and ${this.nation(this.headOf(b)).name} made peace`);
  }

  /** Attack `def` with `committed` troops, over the border or (with `landing`, a coastal tile of def's) by sea. */
  attack(att: number, def: number, committed: number, landing?: number): AttackResult {
    const A = this.nation(att), D = this.nation(def), none: AttackResult = { ok: false, taken: [], lossA: 0, lossD: 0 };
    if (!A?.alive || !D?.alive || att === def) return { ...none, reason: 'No such enemy' };
    if (!A.war.has(def)) return { ...none, reason: 'Declare war first' };
    committed = Math.max(0, Math.min(committed, A.troops));
    if (committed < 1) return { ...none, reason: 'No troops committed' };
    let frontier = this.front(att, def);
    if (landing !== undefined && !frontier.includes(landing)) {
      if (this.owner[landing] !== def || !this.board.coastal[landing] || !this.hasCoast(att)) return { ...none, reason: 'A sea landing needs a coast on both sides' };
      frontier = [landing];
    }
    if (!frontier.length) return { ...none, reason: 'No shared border; pick a coastal tile for a sea landing' };
    const theirs = this.tilesOf(def);
    const ratio = D.troops * D.mult > 0 ? (committed * A.mult) / (D.troops * D.mult) : Infinity;
    if (ratio <= 1) {
      const lossD = Math.min(D.troops, (committed * A.mult) / D.mult);
      A.troops -= committed; D.troops -= lossD;
      this.log.push(`${A.name} attacked ${D.name} and was repulsed`);
      return { ok: false, reason: 'Repulsed', ratio, taken: [], lossA: committed, lossD };
    }
    const share = Math.min(1, (ratio - 1) / (ANNEX_RATIO - 1));
    const count = share >= 1 ? theirs.length : Math.max(1, Math.round(share * theirs.length));
    const core = share >= 1 ? 1 : 0.51 + 0.49 * share;
    const taken = this.nearest(def, frontier, count);
    for (const t of taken) { this.owner[t] = att; this.core[t] = core; }
    this.dirty = true;
    const lossA = Math.min(committed, committed / ratio);
    const lossD = share >= 1 ? D.troops : Math.min(D.troops, D.troops * Math.max(0.1, taken.length / theirs.length));
    A.troops -= lossA; D.troops -= lossD;
    const annexed = taken.length >= theirs.length;
    this.log.push(annexed ? `${A.name} annexed ${D.name}` : `${A.name} took ${taken.length} tile${taken.length > 1 ? 's' : ''} from ${D.name}`);
    if (annexed) {
      D.alive = false; D.troops = 0; D.overlord = 0;
      for (const n of this.nations) n.war.delete(def);
      // An annexed overlord's puppets go free, out of every war they were in.
      for (const p of this.nations) {
        if (p.overlord !== def) continue;
        p.overlord = 0;
        for (const enemy of p.war) this.nation(enemy).war.delete(p.id);
        p.war.clear();
        if (p.alive) this.log.push(`${p.name} is independent`);
      }
    }
    return { ok: true, ratio, taken, core, lossA, lossD, annexed };
  }

  /** Send troops by sea to a coastal tile of `def`: they leave now and attack when they arrive. */
  sail(att: number, def: number, committed: number, landing: number): { ok: boolean; reason?: string; fleet?: Fleet } {
    const A = this.nation(att), D = this.nation(def);
    if (!A?.alive || !D?.alive || att === def) return { ok: false, reason: 'No such enemy' };
    if (!A.war.has(def)) return { ok: false, reason: 'Declare war first' };
    committed = Math.max(0, Math.min(committed, A.troops));
    if (committed < 1) return { ok: false, reason: 'No troops committed' };
    if (this.owner[landing] !== def || !this.board.coastal[landing] || !this.hasCoast(att)) return { ok: false, reason: 'A sea landing needs a coast on both sides' };
    if (this.fleets.some((f) => f.att === att && f.def === def)) return { ok: false, reason: 'A fleet is already on its way there' };
    const path = this.route(att, landing);
    const time = Math.max(SAIL_MIN, Math.min(SAIL_MAX, (path.length - 1) * SAIL_SECONDS));
    const fleet: Fleet = { id: ++this.fleetId, att, def, troops: committed, landing, path, start: this.time, end: this.time + time };
    A.troops -= committed;
    this.fleets.push(fleet);
    this.log.push(`${A.name} sailed for ${D.name}`);
    return { ok: true, fleet };
  }

  /** Grid hexes from the attacker's nearest coast over water to the landing tile (straight if no water way). */
  route(att: number, landing: number): number[] {
    const board = this.board, end = board.hexes[landing];
    const water = (j: number): boolean => { const u = board.slot[j]; return u < 0 || !board.isLand(u); };
    const from = new Map<number, number>([[end, -1]]), queue = [end];
    for (let q = 0; q < queue.length && queue.length < 60000; q++) {
      const h = queue[q];
      let home = -1;
      neighbours(h, (j) => {
        const u = board.slot[j];
        if (h !== end && u >= 0 && this.owner[u] === att) home = j;
        else if (!from.has(j) && water(j)) { from.set(j, h); queue.push(j); }
      });
      if (home >= 0) {
        const path = [home];
        for (let at = h; at >= 0; at = from.get(at)!) path.push(at);
        return path;
      }
    }
    const [x, y] = centerLngLat(end);
    let best = end, far = Infinity;
    for (const t of this.tilesOf(att)) {
      if (!board.coastal[t]) continue;
      const [u, v] = centerLngLat(board.hexes[t]), d = (u - x) ** 2 + (v - y) ** 2;
      if (d < far) { far = d; best = board.hexes[t]; }
    }
    return [best, end];
  }

  private land(fleet: Fleet): void {
    const A = this.nation(fleet.att), D = this.nation(fleet.def);
    if (!A.alive) return;
    A.troops += fleet.troops;
    const at = this.log.length;
    if (!D.alive || !A.war.has(fleet.def) || this.owner[fleet.landing] !== fleet.def) this.log.push(`${A.name}'s fleet turned back`);
    else this.attack(fleet.att, fleet.def, fleet.troops, fleet.landing);
    // The first line added is the landing itself; any after it (puppets freed) follow from it.
    fleet.report = this.log[at];
  }

  /** `count` tiles of `def`, breadth-first from the frontier through def's land, then the rest by distance. */
  private nearest(def: number, frontier: number[], count: number): number[] {
    const out: number[] = [], seen = new Set<number>(frontier);
    const queue = frontier.slice();
    for (let q = 0; q < queue.length && out.length < count; q++) {
      const t = queue[q];
      out.push(t);
      neighbours(this.board.hexes[t], (j) => { const u = this.board.slot[j]; if (u >= 0 && !seen.has(u) && this.owner[u] === def) { seen.add(u); queue.push(u); } });
    }
    if (out.length < count) for (const t of this.tilesOf(def).slice()) { if (out.length >= count) break; if (!seen.has(t)) { seen.add(t); out.push(t); } }
    return out;
  }

  /** Spend a tenth of a year's income on troops (about a tenth of the ceiling, at most what the treasury holds). */
  hire(id: number): number {
    const n = this.nation(id), cap = this.ceiling(id), people = this.effectivePeople(id);
    const perHead = people > 0 ? this.income(id) / people : 0;
    const price = Math.max(1e-6, perHead * 0.5);
    const want = Math.max(0, Math.min(cap * 0.1, n.treasury / price));
    n.troops += want; n.treasury -= want * price;
    return want;
  }

  /** Advance the game by dt seconds. */
  tick(dt: number): void {
    this.time += dt;
    for (const fleet of this.fleets.filter((f) => f.end <= this.time)) {
      this.fleets.splice(this.fleets.indexOf(fleet), 1);
      this.land(fleet);
    }
    for (let t = 0; t < this.owner.length; t++) if (this.owner[t] && this.core[t] < 1) { this.core[t] = Math.min(1, this.core[t] + CORE_PER_SECOND * dt); this.dirty = true; }
    for (const n of this.nations) {
      if (!n.alive) continue;
      const cap = this.ceiling(n.id);
      if (n.troops < cap) n.troops = Math.min(cap, n.troops + (cap - n.troops) * 0.03 * dt);
      n.treasury += (this.income(n.id) * dt) / SECONDS_PER_YEAR;
      if (n.ai && n.id !== this.player && this.time >= n.next) { n.next = this.time + 2 + this.random() * 2; this.think(n); }
    }
  }

  /** Computer nations: attack enemies they can beat, sometimes start wars on much weaker neighbours, take peace when losing. */
  private think(n: Nation): void {
    for (const enemy of [...n.war]) {
      const e = this.nation(enemy);
      if (!e.alive) { n.war.delete(enemy); continue; }
      const commit = n.troops * 0.7;
      if ((commit * n.mult) / Math.max(1, e.troops * e.mult) >= 1.25) {
        const front = this.front(n.id, enemy);
        const landing = front.length ? undefined : this.tilesOf(enemy).find((t) => this.board.coastal[t]);
        if (front.length) { this.attack(n.id, enemy, commit); return; }
        if (landing !== undefined && this.hasCoast(n.id) && this.sail(n.id, enemy, commit, landing).ok) return;
      }
      if (!n.overlord && this.time > n.calm && this.strength(n.id) < 0.5 * this.strength(enemy) && this.headOf(enemy) !== this.player) { this.peace(n.id, enemy); return; }
    }
    // Puppets fight their overlord's wars but never start one.
    if (n.overlord || n.war.size || this.time < 30 || this.random() > 0.08) return;
    if (n.troops < 0.8 * this.ceiling(n.id)) return;
    const targets = [...this.neighboursOf(n.id)].filter((id) => this.nation(id).alive && this.headOf(id) !== n.id && this.strength(this.headOf(id)) < 0.6 * this.strength(n.id));
    if (!targets.length) return;
    const target = targets[Math.floor(this.random() * targets.length)];
    if (this.headOf(target) === this.player && this.time < 90) return;
    this.declare(n.id, target);
  }
}
