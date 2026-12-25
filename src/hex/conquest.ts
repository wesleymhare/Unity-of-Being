/**
 * Conquest rules on the hex board (owner design, 27 Nov 2026; attacking redone 23 Dec 2026 to play like
 * Territorial.io and OpenFront, in our own code; docs/TILES.md, "Conquest"). No DOM, so
 * data/test-conquest.mjs runs it under Node.
 *
 * - Nations are the polities alive in the start year; tiles are the board's hexes. Real time.
 * - An attack sends some of your troops as a front that spreads tile by tile from the shared border,
 *   leaning towards the tile aimed at. Each tile costs troops: more for hills, mountains, rivers and a
 *   better defended or more advanced enemy. The front stops when its troops run out. No declaration:
 *   attacking is war. Land nobody holds can be taken the same way, cheaply.
 * - Opposing fronts cancel each other. A front can be called back (a quarter is lost).
 * - By sea, a fleet crosses to a coastal tile and the front starts from the beach.
 * - A nation with no tiles left is annexed. Puppets (src/hex/puppets.ts) join their overlord's wars and
 *   peace, start none, and go free when the overlord is annexed.
 * - A taken tile starts at 51% core and rises 1 point a second; it pays out by its core.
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
/** Core of a tile just taken. */
export const TAKEN_CORE = 0.51;
/** How many times an equally advanced defender's troops on a tile it costs to take it. */
export const DEFENCE = 2;
/** Troops come back from a called-off attack. */
export const RETREAT_KEEPS = 0.75;
export const MAX_FLEETS = 3;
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
export interface AttackResult { ok: boolean; reason?: string; wave?: Wave }

/** An attack in progress: troops spreading from `att`'s border into `def`'s land (def 0 = nobody's). */
export interface Wave { att: number; def: number; troops: number; aim: number; taken: number; budget: number; front: Set<number>; scanned: number; /** The one province it was sent to take (src/grand/grand.ts). */ goal?: number }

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
  waves: Wave[] = [];
  private fleetId = 0;
  protected random: () => number;
  /** Per-nation tiles and totals, kept up to date as tiles change hands (see give). */
  protected held: Set<number>[] = [];
  protected effPeople: Float64Array;
  protected effWealth: Float64Array;
  /** Tiles whose core is still rising. */
  protected rising = new Set<number>();
  /** Troops it takes each nation to walk into a tile nobody defends. */
  private wild: number[] = [0];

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
    this.effPeople = new Float64Array(seeds.length + 1); this.effWealth = new Float64Array(seeds.length + 1);
    this.held = Array.from({ length: seeds.length + 1 }, () => new Set<number>());
    const idOfRecord = new Map<number, number>();
    seeds.forEach((seedNation, i) => { for (const k of seedNation.records) idOfRecord.set(k, i + 1); });
    for (let t = 0; t < board.size; t++) {
      const id = owners[t] >= 0 && board.isLand(t) ? idOfRecord.get(owners[t]) ?? 0 : 0;
      if (id) this.give(t, id, 1);
    }
    this.start = this.owner.slice();
    seeds.forEach((seedNation, i) => {
      const id = i + 1, pop = this.effectivePeople(id), tiles = this.held[id].size;
      const troops = seedNation.troops !== undefined && seedNation.troops >= 0 ? seedNation.troops : pop * 0.01;
      this.wild.push(Math.max(3, (troops / Math.max(1, tiles)) * 0.3));
      this.nations.push({ id, key: seedNation.key, name: seedNation.name, colour: seedNation.colour, tech: seedNation.tech, mult: techMult(seedNation.tech),
        troops, treasury: 0, overlord: 0, alive: tiles > 0, ai: true, ratio: pop > 0 ? Math.max(0.001, Math.min(0.05, troops / pop)) : 0.01,
        war: new Set(), calm: 0, next: this.random() * 4 });
    });
    const idOfKey = new Map(this.nations.map((n) => [n.key, n.id]));
    seeds.forEach((seedNation, i) => {
      const head = seedNation.overlord ? idOfKey.get(seedNation.overlord) ?? 0 : 0;
      if (head && head !== i + 1 && this.nation(head).alive) this.nations[i].overlord = head;
    });
  }

  /** Hand tile `t` to nation `id` at a core share, keeping the totals right. */
  protected give(t: number, id: number, core: number): void {
    const was = this.owner[t];
    if (was) { this.held[was].delete(t); this.effPeople[was] -= this.people[t] * this.core[t]; this.effWealth[was] -= this.wealth[t] * this.core[t]; }
    this.owner[t] = id; this.core[t] = id ? core : 0;
    if (id) { this.held[id].add(t); this.effPeople[id] += this.people[t] * this.core[t]; this.effWealth[id] += this.wealth[t] * this.core[t]; }
    if (id && core < 1) this.rising.add(t); else this.rising.delete(t);
  }

  /** A city was built up (or pulled down) in Street: the tile's people and wealth change, and its holder's with them. */
  grow(t: number, by: number): void {
    const id = this.owner[t], more = by - 1;
    if (id) { this.effPeople[id] += this.people[t] * more * this.core[t]; this.effWealth[id] += this.wealth[t] * more * this.core[t]; }
    this.people[t] *= by; this.wealth[t] *= by;
  }

  /** Hand a tile over outside the fighting (a change made to the world in another mode, src/shared-world.ts). */
  settle(t: number, id: number): void {
    const was = this.owner[t];
    if (!id || was === id || !this.board.isLand(t)) return;
    this.give(t, id, 1);
    this.nation(id).alive = true;
    if (was && !this.countOf(was)) this.annex(id, was);
    for (const w of this.waves) w.scanned = -Infinity;
  }

  /** A nation's head: its overlord, or itself. */
  headOf(id: number): number { return this.nations[id - 1]?.overlord || id; }
  /** The living members of a nation's family: the head and its puppets. */
  family(id: number): Nation[] { const head = this.headOf(id); return this.nations.filter((n) => n.alive && (n.id === head || n.overlord === head)); }

  nation(id: number): Nation { return this.nations[id - 1]; }
  tilesOf(id: number): number[] { return [...(this.held[id] ?? [])]; }
  countOf(id: number): number { return this.held[id]?.size ?? 0; }
  effectivePeople(id: number): number { return Math.max(0, this.effPeople[id] ?? 0); }
  /** Wealth a year (kg of gold) from the nation's tiles, weighted by core. */
  income(id: number): number { return Math.max(0, this.effWealth[id] ?? 0); }
  ceiling(id: number): number { return this.nation(id).ratio * this.effectivePeople(id) * 1.5; }
  strength(id: number): number { const n = this.nation(id); return n.troops * n.mult; }

  /** Land of `def` (0 = nobody) that touches `att`'s land. */
  front(att: number, def: number): number[] {
    const out = new Set<number>();
    for (const t of this.held[att] ?? []) {
      neighbours(this.board.hexes[t], (j) => { const u = this.board.slot[j]; if (u >= 0 && this.owner[u] === def && this.board.isLand(u)) out.add(u); });
    }
    return [...out];
  }
  hasCoast(id: number): boolean { for (const t of this.held[id] ?? []) if (this.board.coastal[t] === 1) return true; return false; }
  neighboursOf(id: number): Set<number> {
    const out = new Set<number>();
    for (const t of this.held[id] ?? []) {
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
    for (const x of this.family(a)) for (const y of this.family(b)) {
      x.war.delete(y.id); y.war.delete(x.id);
      for (const w of this.waves.filter((v) => (v.att === x.id && v.def === y.id) || (v.att === y.id && v.def === x.id))) this.stop(w, 1);
    }
    this.log.push(`${this.nation(this.headOf(a)).name} and ${this.nation(this.headOf(b)).name} made peace`);
  }

  /** Why `att` cannot send `committed` troops at `def` (0 = unclaimed land), or ''. */
  private refusal(att: number, def: number, committed: number): string {
    const A = this.nation(att);
    if (!A?.alive || att === def || (def && !this.nation(def)?.alive)) return 'No such enemy';
    if (def && this.headOf(att) === this.headOf(def)) return 'They are your own side';
    if (Math.min(committed, A.troops) < 1) return 'No troops committed';
    return '';
  }

  /** Whether tile `t` of `def` can be walked to from `att`'s land through `def`'s land. */
  reaches(att: number, def: number, t: number): boolean {
    const board = this.board, seen = new Set<number>([t]), queue = [t];
    for (let q = 0; q < queue.length; q++) {
      let home = false;
      neighbours(board.hexes[queue[q]], (j) => {
        const u = board.slot[j];
        if (u < 0 || !board.isLand(u)) return;
        if (this.owner[u] === att) home = true;
        else if (this.owner[u] === def && !seen.has(u)) { seen.add(u); queue.push(u); }
      });
      if (home) return true;
    }
    return false;
  }

  /** Send a front from the shared border into `def`'s land, leaning towards listed tile `aim`. */
  attack(att: number, def: number, committed: number, aim = -1): AttackResult {
    const reason = this.refusal(att, def, committed);
    if (reason) return { ok: false, reason };
    if (!this.front(att, def).length) return { ok: false, reason: 'No shared border; pick a coastal tile to send a fleet' };
    const A = this.nation(att);
    committed = Math.min(committed, A.troops);
    A.troops -= committed;
    return { ok: true, wave: this.march(att, def, committed, aim) };
  }

  /** Put troops already taken from the pool on the march: they meet any front coming the other way. */
  private march(att: number, def: number, troops: number, aim: number): Wave | undefined {
    if (def) {
      if (!this.nation(att).war.has(def)) this.declare(att, def);
      const other = this.waves.find((w) => w.att === def && w.def === att);
      if (other) {
        const mine = troops * this.nation(att).mult, theirs = other.troops * this.nation(def).mult, both = Math.min(mine, theirs);
        troops -= both / this.nation(att).mult; other.troops -= both / this.nation(def).mult;
        if (other.troops < 1) this.stop(other, 1);
        if (troops < 1) return undefined;
      }
    }
    let wave = this.waves.find((w) => w.att === att && w.def === def);
    if (!wave) this.waves.push((wave = { att, def, troops: 0, aim, taken: 0, budget: 0, front: new Set(), scanned: -Infinity }));
    wave.troops += troops;
    if (aim >= 0) wave.aim = aim;
    wave.scanned = -Infinity;
    return wave;
  }

  /** End a front, sending `share` of its troops home. */
  protected stop(wave: Wave, share: number): void {
    const at = this.waves.indexOf(wave);
    if (at < 0) return;
    this.waves.splice(at, 1);
    const A = this.nation(wave.att);
    if (A.alive) A.troops += Math.max(0, wave.troops) * share;
    wave.troops = 0;
  }
  retreat(att: number, def: number): void {
    const wave = this.waves.find((w) => w.att === att && w.def === def);
    if (wave) this.stop(wave, RETREAT_KEEPS);
  }

  /** How much harder than open flat land a tile is to take. */
  protected ground(t: number): number {
    const b = this.board, relief = b.relief[t], feature = b.feature(t);
    return (relief === 2 ? 2 : relief === 1 ? 1.4 : 1) * (feature === 3 || feature === 4 ? 1.3 : 1) * (b.river(t) ? 1.2 : 1) * (b.base(t) === 3 || b.base(t) === 5 ? 1.2 : 1);
  }
  /** Troops the defender has on each of its tiles. */
  private density(def: number): number { return def ? this.nation(def).troops / Math.max(1, this.countOf(def)) : 0; }
  /** Troops `att` pays to take tile `t` of `def`. */
  cost(att: number, def: number, t: number): number {
    const guard = def ? (this.density(def) * DEFENCE * this.nation(def).mult) / this.nation(att).mult : 0;
    return (this.wild[att] + guard) * this.ground(t);
  }

  protected take(att: number, def: number, t: number): void {
    if (def) this.nation(def).troops = Math.max(0, this.nation(def).troops - this.density(def));
    this.give(t, att, TAKEN_CORE);
    if (def && !this.countOf(def)) this.annex(att, def);
  }

  protected annex(att: number, def: number): void {
    const D = this.nation(def);
    this.log.push(`${this.nation(att).name} annexed ${D.name}`);
    D.alive = false; D.troops = 0; D.overlord = 0;
    for (const n of this.nations) n.war.delete(def);
    D.war.clear();
    for (const w of this.waves.filter((v) => v.att === def || v.def === def)) this.stop(w, 1);
    // An annexed overlord's puppets go free, out of every war they were in.
    for (const p of this.nations) {
      if (p.overlord !== def) continue;
      p.overlord = 0;
      for (const enemy of p.war) this.nation(enemy).war.delete(p.id);
      p.war.clear();
      if (p.alive) this.log.push(`${p.name} is independent`);
    }
  }

  /** A mode's own leaning among the tiles of a front (src/grand/grand.ts). */
  protected bias(_wave: Wave, _t: number): number { return 0; }
  /** A mode's own rule once a front has taken a tile. */
  protected after(_wave: Wave, _t: number): void {}

  /** Move one front on by dt seconds: a few tiles, the most surrounded and nearest the aim first. */
  private advance(wave: Wave, dt: number): void {
    const { att, def } = wave, board = this.board;
    const touches = (t: number): number => { let n = 0; neighbours(board.hexes[t], (j) => { const u = board.slot[j]; if (u >= 0 && this.owner[u] === att) n++; }); return n; };
    if (this.time - wave.scanned >= 1 || !wave.front.size) { wave.front = new Set(this.front(att, def)); wave.scanned = this.time; }
    const enemy = def ? this.nation(def).troops * this.nation(def).mult : 0;
    const edge = enemy > 0 ? (wave.troops * this.nation(att).mult) / enemy : Infinity;
    // Tiles a second for each tile of front: a bigger army rolls faster, within limits.
    const speed = Math.max(0.04, Math.min(0.25, 0.08 * Math.sqrt(edge)));
    wave.budget += Math.max(1.5, wave.front.size * speed) * dt;
    const aim = wave.aim >= 0 ? centerLngLat(board.hexes[wave.aim]) : null;
    while (wave.budget >= 1) {
      let best = -1, score = -Infinity;
      for (const t of wave.front) {
        const near = this.owner[t] === def ? touches(t) : 0;
        if (!near) { wave.front.delete(t); continue; }
        let value = near + this.random() * 1.5 - this.ground(t) + this.bias(wave, t);
        if (aim) {
          const [x, y] = centerLngLat(board.hexes[t]);
          value -= Math.min(6, Math.hypot(x - aim[0] - 360 * Math.round((x - aim[0]) / 360), y - aim[1]) * 0.4);
        }
        if (value > score) { score = value; best = t; }
      }
      if (best < 0) break;
      const price = this.cost(att, def, best);
      if (wave.troops < price) {
        if (att === this.player) this.log.push(`${this.nation(att).name}'s attack on ${def ? this.nation(def).name : 'open land'} ran out after ${wave.taken} tile${wave.taken === 1 ? '' : 's'}`);
        this.stop(wave, 1);
        return;
      }
      wave.troops -= price; wave.budget -= 1; wave.taken++;
      wave.front.delete(best);
      this.take(att, def, best);
      if (!this.waves.includes(wave)) return;
      this.after(wave, best);
      if (!this.waves.includes(wave)) return;
      neighbours(board.hexes[best], (j) => { const u = board.slot[j]; if (u >= 0 && this.owner[u] === def && board.isLand(u)) wave.front.add(u); });
    }
    if (!wave.front.size && !this.front(att, def).length) this.stop(wave, 1);
  }

  /** Send troops by sea to a coastal tile of `def` (0 = unclaimed): they leave now and land when they arrive. */
  sail(att: number, def: number, committed: number, landing: number): { ok: boolean; reason?: string; fleet?: Fleet } {
    const reason = this.refusal(att, def, committed);
    if (reason) return { ok: false, reason };
    if (this.owner[landing] !== def || !this.board.isLand(landing) || !this.board.coastal[landing] || !this.hasCoast(att)) return { ok: false, reason: 'A sea landing needs a coast on both sides' };
    if (this.fleets.filter((f) => f.att === att).length >= MAX_FLEETS) return { ok: false, reason: `No more than ${MAX_FLEETS} fleets at sea` };
    const A = this.nation(att);
    committed = Math.min(committed, A.troops);
    if (def && !A.war.has(def)) this.declare(att, def);
    const path = this.route(att, landing);
    const time = Math.max(SAIL_MIN, Math.min(SAIL_MAX, (path.length - 1) * SAIL_SECONDS));
    const fleet: Fleet = { id: ++this.fleetId, att, def, troops: committed, landing, path, start: this.time, end: this.time + time };
    A.troops -= committed;
    this.fleets.push(fleet);
    this.log.push(`${A.name} sailed for ${def ? this.nation(def).name : 'open land'}`);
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
    const { att, def, landing } = fleet, A = this.nation(att);
    if (!A.alive) return;
    const D = def ? this.nation(def) : null;
    const report = (line: string): void => { fleet.report = line; this.log.push(line); };
    if ((D && (!D.alive || !A.war.has(def))) || this.owner[landing] !== def) { A.troops += fleet.troops; report(`${A.name}'s fleet turned back`); return; }
    const price = this.cost(att, def, landing), who = D ? D.name : 'open land';
    if (fleet.troops < price) {
      if (D) D.troops = Math.max(0, D.troops - (fleet.troops * A.mult) / D.mult);
      report(`${A.name}'s landing on ${who} was driven off`);
      return;
    }
    report(`${A.name} landed on ${who}`);
    this.take(att, def, landing);
    if (def && !this.nation(def).alive) A.troops += fleet.troops - price;
    else this.march(att, def, fleet.troops - price, landing);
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
    for (const t of this.rising) {
      const id = this.owner[t], more = Math.min(1 - this.core[t], CORE_PER_SECOND * dt), was = this.core[t];
      this.core[t] = was + more >= 0.999 ? 1 : was + more;
      this.effPeople[id] += this.people[t] * (this.core[t] - was); this.effWealth[id] += this.wealth[t] * (this.core[t] - was);
      if (this.core[t] === 1) this.rising.delete(t);
    }
    for (const wave of [...this.waves]) if (this.waves.includes(wave)) this.advance(wave, dt);
    for (const n of this.nations) {
      if (!n.alive) continue;
      const cap = this.ceiling(n.id);
      // Troops come back fastest at about half the ceiling, so a full army is wasted growth.
      if (n.troops < cap) { const x = n.troops / cap; n.troops = Math.min(cap, n.troops + cap * 0.05 * (0.1 + x) * (1 - x) * dt); }
      n.treasury += (this.income(n.id) * dt) / SECONDS_PER_YEAR;
      if (n.ai && n.id !== this.player && this.time >= n.next) { n.next = this.time + 4 + this.random() * 4; this.think(n); }
    }
  }

  /** Computer nations: fight their wars, spread into open land, sometimes turn on a much weaker neighbour. */
  private think(n: Nation): void {
    const busy = this.waves.some((w) => w.att === n.id);
    for (const enemy of [...n.war]) {
      const e = this.nation(enemy);
      if (!e.alive) { n.war.delete(enemy); continue; }
      if (!busy && n.troops > 0.55 * this.ceiling(n.id) && n.troops * n.mult >= 1.1 * this.strength(enemy)) {
        const commit = n.troops * 0.3;
        if (this.attack(n.id, enemy, commit).ok) return;
        const landing = this.tilesOf(enemy).find((t) => this.board.coastal[t]);
        if (landing !== undefined && this.sail(n.id, enemy, commit, landing).ok) return;
      }
      if (!n.overlord && this.time > n.calm && this.strength(n.id) < 0.5 * this.strength(enemy) && this.headOf(enemy) !== this.player) { this.peace(n.id, enemy); return; }
    }
    if (busy || n.war.size || n.troops < 0.6 * this.ceiling(n.id)) return;
    if (this.random() < 0.5 && this.attack(n.id, 0, n.troops * 0.15).ok) return;
    // Puppets fight their overlord's wars but never start one.
    if (n.overlord || this.time < 30 || this.random() > 0.04) return;
    const targets = [...this.neighboursOf(n.id)].filter((id) => this.nation(id).alive && this.headOf(id) !== n.id && this.strength(this.headOf(id)) < 0.6 * this.strength(n.id));
    if (!targets.length) return;
    const target = targets[Math.floor(this.random() * targets.length)];
    if (this.headOf(target) === this.player && this.time < 90) return;
    this.attack(n.id, target, n.troops * 0.3);
  }
}
