/**
 * Tile mode's game (owner, 24 Dec 2026: "can u change tile mode attack to be more like civ moving troops";
 * docs/TILES.md, "Tile mode: moving troops"). Turns, armies standing on tiles, a few tiles of movement a turn
 * and fights between neighbouring armies. Our own rules and numbers. No DOM, so data/test-march.mjs runs it
 * under Node. The front game of the other modes (src/hex/conquest.ts) keeps the shared parts: who holds what,
 * war and peace, puppets and annexing.
 *
 * - Marching onto a tile takes it. Taking a town takes the land round it. A nation with no town left falls.
 * - One army a tile. Moving onto your own army joins the two.
 * - Next to an enemy army a march stops. Attacking uses the rest of the army's moves.
 */
import { Campaign, TAKEN_CORE, type Nation, type NationSeed } from './conquest.ts';
import { hexDistance, neighbours } from './grid.ts';
import type { Board } from './board-data.ts';

export interface Army {
  id: number; nation: number;
  /** Listed tile it stands on; while at sea, the tile it sailed from. */
  tile: number;
  troops: number;
  /** Full strength: a resting army fills up to this from the reserve. */
  size: number;
  moves: number;
  /** A far tile it is marching to over several turns (-1 none). */
  order: number;
  fortified: boolean;
  /** At sea: the way over (grid hexes), the turns left and the landing tile. */
  voyage?: { path: number[]; left: number; turns: number; to: number };
}
export interface Town { tile: number; name: string; owner: number; capital: boolean; rank: number }
export interface TownSeed { h: number; name: string; great: boolean }

export const CORE_PER_TURN = 0.2;
export const MOVES = 4;
/** An attack this far in the attacker's favour (0 to 1) breaks the defender. */
export const ROUT = 0.66;
export const MAX_ARMIES = 10;
/** Before these turns computer nations start no war on anyone, or on the player. */
export const WAR_FROM = 8, WAR_ON_PLAYER_FROM = 20;
/** A turn pays a quarter of a year's wealth. */
const INCOME_PER_TURN = 0.25;
const SEA_PER_TURN = 8;

export class March extends Campaign {
  armies: Army[] = [];
  towns: Town[] = [];
  /** Which town each tile belongs to (-1 none): taking the town takes these. */
  readonly townOf: Int32Array;
  turn = 1;
  private armyId = 0;
  private standing = new Map<number, Army>();

  constructor(board: Board, owners: Int32Array, seeds: NationSeed[], people: Float64Array, wealth: Float64Array, cities: TownSeed[], seed = 1) {
    super(board, owners, seeds, people, wealth, seed);
    this.townOf = new Int32Array(board.size).fill(-1);
    this.time = 1;
    this.foundTowns(cities);
    this.muster();
  }

  settle(t: number, id: number): void {
    super.settle(t, id);
    const town = this.towns.find((x) => x.tile === t);
    if (town) town.owner = this.owner[t];
  }

  // ---- Setting out -----------------------------------------------------------------------------------
  private foundTowns(cities: TownSeed[]): void {
    for (const c of cities) {
      const t = this.board.slot[c.h];
      if (t < 0 || !this.board.isLand(t) || !this.owner[t] || this.towns.some((x) => x.tile === t)) continue;
      this.towns.push({ tile: t, name: c.name, owner: this.owner[t], capital: false, rank: (c.great ? 1e12 : 0) + this.people[t] });
    }
    for (const n of this.nations) {
      if (!n.alive) continue;
      const land = this.tilesOf(n.id);
      let mine = this.towns.filter((x) => x.owner === n.id);
      if (!mine.length) {
        const best = land.reduce((a, t) => (this.people[t] > this.people[a] ? t : a));
        const seat = { tile: best, name: `Seat of ${n.name}`, owner: n.id, capital: false, rank: this.people[best] };
        this.towns.push(seat);
        mine = [seat];
      }
      [...mine].sort((a, b) => b.rank - a.rank)[0].capital = true;
      // Each tile to the nearest of its nation's towns, walking its own land; cut-off parts to the nearest as the crow flies.
      const queue: number[] = [];
      for (const town of mine) { this.townOf[town.tile] = this.towns.indexOf(town); queue.push(town.tile); }
      for (let q = 0; q < queue.length; q++) this.eachLand(queue[q], (u) => {
        if (this.owner[u] === n.id && this.townOf[u] < 0) { this.townOf[u] = this.townOf[queue[q]]; queue.push(u); }
      });
      for (const t of land) {
        if (this.townOf[t] >= 0) continue;
        let near = mine[0], far = Infinity;
        for (const town of mine) { const d = this.distance(t, town.tile); if (d < far) { far = d; near = town; } }
        this.townOf[t] = this.towns.indexOf(near);
      }
    }
  }

  /** Each nation's troops take the field: one army in each big town, the rest spread along the frontier. */
  private muster(): void {
    for (const n of this.nations) {
      if (!n.alive) continue;
      const land = this.tilesOf(n.id);
      const want = Math.max(1, Math.min(MAX_ARMIES, Math.round(Math.sqrt(land.length) / 2.5)));
      const spots: number[] = this.towns.filter((x) => x.owner === n.id).sort((a, b) => Number(b.capital) - Number(a.capital) || b.rank - a.rank).slice(0, want).map((x) => x.tile);
      const frontier = land.filter((t) => this.borders(t, n.id));
      while (spots.length < want) {
        let best = -1, far = 1;
        for (const t of frontier) {
          let near = Infinity;
          for (const s of spots) near = Math.min(near, this.distance(s, t));
          if (near > far) { far = near; best = t; }
        }
        if (best < 0) break;
        spots.push(best);
      }
      const troops = n.troops, parts = spots.length + 1;
      n.troops = 0;
      spots.forEach((tile, i) => this.place(n.id, tile, (troops * (i ? 1 : 2)) / parts));
    }
  }

  // ---- Reading the board -----------------------------------------------------------------------------
  distance(a: number, b: number): number { return hexDistance(this.board.hexes[a], this.board.hexes[b]); }
  private eachLand(t: number, visit: (u: number) => void): void {
    neighbours(this.board.hexes[t], (j) => { const u = this.board.slot[j]; if (u >= 0 && this.board.isLand(u)) visit(u); });
  }
  adjacent(a: number, b: number): boolean { let yes = false; neighbours(this.board.hexes[a], (j) => { if (this.board.slot[j] === b) yes = true; }); return yes; }
  private borders(t: number, id: number): boolean { let yes = false; this.eachLand(t, (u) => { if (this.owner[u] !== id) yes = true; }); return yes; }
  friendly(a: number, b: number): boolean { return this.headOf(a) === this.headOf(b); }
  atWar(a: number, b: number): boolean { return !!a && !!b && this.nation(a).war.has(b); }
  armyAt(t: number): Army | undefined { return this.standing.get(t); }
  armiesOf(id: number): Army[] { return this.armies.filter((a) => a.nation === id); }
  townAt(t: number): Town | undefined { return this.towns.find((x) => x.tile === t); }
  movesOf(id: number): number { const m = this.nation(id).mult; return m >= 36 ? 8 : m >= 20 ? 6 : MOVES; }
  /** Every soldier a nation has: the reserve and the armies. */
  total(id: number): number { return this.armies.reduce((sum, a) => sum + (a.nation === id ? a.troops : 0), this.nation(id).troops); }
  strength(id: number): number { return this.total(id) * this.nation(id).mult; }
  /** Moves it costs to enter a tile. */
  stepCost(t: number): number {
    const b = this.board, relief = b.relief[t];
    return (relief === 2 ? 3 : relief === 1 || b.feature(t) ? 2 : 1) + (b.river(t) ? 1 : 0);
  }
  /** Land of another nation this army is not at war with: walking in starts the war. */
  private closed(t: number, id: number): boolean { const o = this.owner[t]; return !!o && !this.friendly(o, id) && !this.atWar(id, o); }
  /** Beside an enemy army, where a march stops. */
  private watched(t: number, id: number): boolean {
    let yes = false;
    this.eachLand(t, (u) => { const a = this.standing.get(u); if (a && this.atWar(id, a.nation)) yes = true; });
    return yes;
  }
  /** The nation a march onto `t` would start a war with (0 none). */
  wouldDeclare(army: Army, t: number): number {
    const a = this.standing.get(t);
    if (a && !this.friendly(a.nation, army.nation)) return this.atWar(army.nation, a.nation) ? 0 : a.nation;
    return this.closed(t, army.nation) ? this.owner[t] : 0;
  }

  // ---- Marching --------------------------------------------------------------------------------------
  /** Tiles the army can walk to this turn, each with what it costs and the tile before it. */
  reach(army: Army): Map<number, { cost: number; prev: number }> {
    const out = new Map([[army.tile, { cost: 0, prev: -1 }]]), open: [number, number][] = [[0, army.tile]], full = this.movesOf(army.nation);
    if (army.moves <= 0 || army.voyage) return out;
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [cost, t] = open.shift()!;
      if (cost > out.get(t)!.cost || (t !== army.tile && (this.watched(t, army.nation) || this.closed(t, army.nation)))) continue;
      this.eachLand(t, (u) => {
        const other = this.standing.get(u);
        if (other && !this.friendly(other.nation, army.nation)) return;
        let next = cost + this.stepCost(u);
        // A fresh army can always take one step, however hard the ground.
        if (next > army.moves) { if (t !== army.tile || army.moves < full) return; next = army.moves; }
        const seen = out.get(u);
        if (!seen || next < seen.cost) { out.set(u, { cost: next, prev: t }); open.push([next, u]); }
      });
    }
    return out;
  }

  /** The way from an army to a tile, over any number of turns: the tiles to step on, or [] if there is none by land. */
  path(army: Army, target: number): number[] {
    if (target === army.tile) return [];
    const prev = new Map<number, number>([[army.tile, -1]]), cost = new Map<number, number>([[army.tile, 0]]);
    const open: [number, number][] = [[0, army.tile]];
    const push = (f: number, t: number): void => {
      let i = open.push([f, t]) - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (open[p][0] <= f) break; open[i] = open[p]; i = p; }
      open[i] = [f, t];
    };
    const pop = (): [number, number] => {
      const top = open[0], last = open.pop()!;
      if (open.length) {
        let i = 0;
        for (;;) { let c = i * 2 + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= last[0]) break; open[i] = open[c]; i = c; }
        open[i] = last;
      }
      return top;
    };
    while (open.length && prev.size < 4000) {
      const [, t] = pop();
      if (t === target) {
        const way: number[] = [];
        for (let at = t; at !== army.tile; at = prev.get(at)!) way.push(at);
        return way.reverse();
      }
      this.eachLand(t, (u) => {
        if (u !== target) {
          const other = this.standing.get(u);
          if ((other && !this.friendly(other.nation, army.nation)) || this.closed(u, army.nation)) return;
        }
        const next = cost.get(t)! + this.stepCost(u);
        if (next >= (cost.get(u) ?? Infinity)) return;
        cost.set(u, next); prev.set(u, t); push(next + this.distance(u, target), u);
      });
    }
    return [];
  }

  /** Send an army towards a tile: as far as its moves go now, the rest on later turns. False if there is no way. */
  moveTo(army: Army, target: number): boolean {
    let way = this.path(army, target);
    if (!way.length) return false;
    // Within this turn's reach, keep to the way the reach found: it minds the armies and the frontiers.
    const near = this.reach(army);
    if (near.has(target)) { way = []; for (let at = target; at !== army.tile; at = near.get(at)!.prev) way.unshift(at); }
    army.order = target;
    this.walk(army, way);
    return true;
  }

  private walk(army: Army, way: number[]): void {
    let passed = 0;
    for (let i = 0; i < way.length && army.moves > 0; i++) {
      const u = way[i], other = this.standing.get(u);
      if (other && !this.friendly(other.nation, army.nation)) { army.order = -1; return; }
      const price = this.stepCost(u);
      if (price + passed > army.moves && army.moves < this.movesOf(army.nation)) return;
      // Passing an army of your own side: go through, do not stop there.
      if (other && i < way.length - 1) { passed += price; continue; }
      army.moves = Math.max(0, army.moves - price - passed);
      passed = 0;
      const owner = this.owner[u];
      if (owner && !this.friendly(owner, army.nation) && !this.atWar(army.nation, owner)) this.declare(army.nation, owner);
      if (other) {
        if (other.nation !== army.nation) { army.order = -1; return; }
        other.troops += army.troops; other.size += army.size; other.moves = Math.min(other.moves, army.moves); other.fortified = false;
        this.remove(army);
        return;
      }
      this.step(army, u);
      if (army.order === u) army.order = -1;
      if (this.watched(u, army.nation)) { army.moves = 0; army.order = -1; return; }
    }
  }
  private step(army: Army, t: number): void {
    if (this.standing.get(army.tile) === army) this.standing.delete(army.tile);
    army.tile = t; army.fortified = false;
    this.standing.set(t, army);
    this.occupy(army.nation, t);
  }

  /** An army of `id` is on tile `t`: it is theirs now, and a town there brings its land with it. */
  private occupy(id: number, t: number): void {
    const was = this.owner[t];
    if (was && this.friendly(was, id)) return;
    this.give(t, id, TAKEN_CORE);
    const k = this.towns.findIndex((x) => x.tile === t);
    if (k >= 0 && this.towns[k].owner !== id) this.seize(k, id);
    if (was && this.nation(was).alive && !this.countOf(was)) this.annex(id, was);
  }

  private seize(k: number, by: number): void {
    const town = this.towns[k], was = town.owner, capital = town.capital;
    town.owner = by; town.capital = false;
    if (!was || !this.nation(was).alive || this.friendly(was, by)) return;
    for (const t of this.tilesOf(was)) if (this.townOf[t] === k && !this.standing.has(t)) this.give(t, by, TAKEN_CORE);
    this.log.push(`${this.nation(by).name} took ${town.name} from ${this.nation(was).name}`);
    const left = this.towns.filter((x) => x.owner === was).sort((a, b) => b.rank - a.rank);
    if (!left.length) {
      for (const t of this.tilesOf(was)) this.give(t, by, TAKEN_CORE);
      this.annex(by, was);
    } else if (capital) { left[0].capital = true; this.log.push(`${this.nation(was).name} moved its capital to ${left[0].name}`); }
  }

  protected annex(att: number, def: number): void {
    if (!this.nation(def).alive) return;
    super.annex(att, def);
    for (const a of this.armiesOf(def)) this.remove(a);
    for (const town of this.towns) if (town.owner === def) { town.owner = att; town.capital = false; }
  }

  // ---- Armies ----------------------------------------------------------------------------------------
  private place(nation: number, tile: number, troops: number): Army {
    const army: Army = { id: ++this.armyId, nation, tile, troops, size: troops, moves: this.movesOf(nation), order: -1, fortified: false };
    this.armies.push(army);
    this.standing.set(tile, army);
    return army;
  }
  private remove(army: Army): void {
    if (this.standing.get(army.tile) === army && !army.voyage) this.standing.delete(army.tile);
    const at = this.armies.indexOf(army);
    if (at >= 0) this.armies.splice(at, 1);
  }
  /** Half of an army steps onto a free tile beside it. */
  split(army: Army): boolean {
    if (army.voyage || army.troops < 2 || this.armiesOf(army.nation).length >= MAX_ARMIES) return false;
    let free = -1;
    this.eachLand(army.tile, (u) => { if (free < 0 && !this.standing.has(u) && (!this.owner[u] || this.friendly(this.owner[u], army.nation))) free = u; });
    if (free < 0) return false;
    army.troops /= 2; army.size /= 2;
    const half = this.place(army.nation, free, army.troops);
    half.size = army.size; half.moves = 0;
    this.occupy(army.nation, free);
    return true;
  }
  disband(army: Army): void { this.nation(army.nation).troops += army.troops; this.remove(army); }
  /** Put reserve troops into the field at a town: a new army there, or more for the one standing on it. */
  raise(id: number, t: number): number {
    const n = this.nation(id);
    if (this.owner[t] !== id || !this.townAt(t)) return 0;
    const there = this.standing.get(t), amount = Math.min(n.troops, this.ceiling(id) * 0.12);
    if (amount < 1 || (there ? there.nation !== id : this.armiesOf(id).length >= MAX_ARMIES)) return 0;
    n.troops -= amount;
    if (there) { there.troops += amount; there.size += amount; }
    else this.place(id, t, amount).moves = 0;
    return amount;
  }

  // ---- Fighting --------------------------------------------------------------------------------------
  /** The district on a tile, when the board shows one: a garrison is hard to storm, streets a little. */
  quarter: (tile: number) => string | undefined = () => undefined;
  /** How much harder an army is to shift where it stands. */
  defence(army: Army): number {
    const town = this.townAt(army.tile);
    const quarter = town ? undefined : this.quarter(army.tile);
    return (quarter === 'camp' ? 1.5 : quarter && quarter !== 'farms' ? 1.2 : 1) * this.ground(army.tile) * (army.fortified ? 1.25 : 1) * (town && town.owner === army.nation ? 1.5 : 1);
  }
  /** The attacker's share of the fight, 0 to 1, before luck. */
  odds(a: Army, d: Army, handicap = 1): number {
    const A = a.troops * this.nation(a.nation).mult * handicap, D = d.troops * this.nation(d.nation).mult * this.defence(d);
    return A / Math.max(1e-9, A + D);
  }
  /** Attack the army on a neighbouring tile. A broken defender is destroyed and the attacker marches in. */
  strike(a: Army, d: Army): boolean {
    if (a.moves <= 0 || a.voyage || this.friendly(a.nation, d.nation) || !this.adjacent(a.tile, d.tile)) return false;
    this.clash(a, d, 1);
    return true;
  }
  private clash(a: Army, d: Army, handicap: number): boolean {
    if (!this.atWar(a.nation, d.nation)) this.declare(a.nation, d.nation);
    const share = this.odds(a, d, handicap), swing = 0.85 + this.random() * 0.3;
    const r = Math.min(0.95, Math.max(0.05, (share * swing) / (share * swing + (1 - share))));
    const lost = a.troops * 0.45 * (1 - r), killed = d.troops * 0.7 * r, where = d.tile;
    a.troops -= lost; d.troops -= killed; a.moves = 0; a.fortified = false; a.order = -1;
    const broken = r >= ROUT || d.troops < 1;
    if (this.player && (a.nation === this.player || d.nation === this.player))
      this.log.push(`${this.nation(a.nation).name} attacked ${this.nation(d.nation).name}: ${Math.round(lost).toLocaleString('en-US')} lost against ${Math.round(killed).toLocaleString('en-US')}${broken ? ', and the defenders broke' : ''}`);
    if (broken) this.remove(d);
    if (a.troops < 1) { this.remove(a); return false; }
    if (broken && !a.voyage) this.step(a, where);
    return broken;
  }

  // ---- By sea ----------------------------------------------------------------------------------------
  /** The way over water from one coastal tile to another, as grid hexes, or [] if there is none. */
  private water(from: number, to: number): number[] {
    const board = this.board, start = board.hexes[from], end = board.hexes[to];
    const back = new Map<number, number>([[end, -1]]), queue = [end];
    for (let q = 0; q < queue.length && queue.length < 30000; q++) {
      const h = queue[q];
      let home = false;
      neighbours(h, (j) => {
        const u = board.slot[j];
        if (j === start && h !== end) home = true;
        else if (!back.has(j) && (u < 0 || !board.isLand(u))) { back.set(j, h); queue.push(j); }
      });
      if (home) {
        const way = [start];
        for (let at = h; at >= 0; at = back.get(at)!) way.push(at);
        return way;
      }
    }
    return [];
  }
  embark(army: Army, to: number): { ok: boolean; reason?: string } {
    const b = this.board;
    if (army.voyage || army.moves <= 0) return { ok: false, reason: 'That army has no moves left' };
    if (!b.isLand(to) || !b.coastal[to] || !b.coastal[army.tile]) return { ok: false, reason: 'A voyage needs a coast at both ends' };
    const path = this.water(army.tile, to);
    if (!path.length) return { ok: false, reason: 'No way there by water' };
    const enemy = this.owner[to];
    if (enemy && !this.friendly(enemy, army.nation) && !this.atWar(army.nation, enemy)) this.declare(army.nation, enemy);
    const turns = Math.max(1, Math.ceil((path.length - 1) / SEA_PER_TURN));
    if (this.standing.get(army.tile) === army) this.standing.delete(army.tile);
    army.voyage = { path, left: turns, turns, to }; army.moves = 0; army.order = -1; army.fortified = false;
    return { ok: true };
  }
  /** Fleets move on a turn, and those that arrive go ashore. */
  private sailOn(): void {
    for (const a of this.armies.filter((x) => x.voyage)) {
      if (!this.armies.includes(a) || --a.voyage!.left > 0) continue;
      const { to } = a.voyage!, there = this.standing.get(to);
      if (there && !this.friendly(there.nation, a.nation)) {
        // Fighting up a beach: half strength, and a failed landing sails home with what is left.
        const broke = this.clash(a, there, 0.5);
        if (!this.armies.includes(a)) continue;
        if (!broke) { this.nation(a.nation).troops += a.troops; this.remove(a); continue; }
      } else if (there) {
        there.troops += a.troops; there.size += a.size;
        this.remove(a);
        continue;
      } else if (this.closed(to, a.nation)) {
        this.nation(a.nation).troops += a.troops; this.remove(a);
        continue;
      }
      a.voyage = undefined;
      this.step(a, to);
    }
  }

  // ---- War and peace ---------------------------------------------------------------------------------
  peace(a: number, b: number): void {
    super.peace(a, b);
    // Armies left standing in the other's land go home.
    for (const army of [...this.armies]) {
      if (army.voyage || !this.closed(army.tile, army.nation)) continue;
      let best = -1, far = Infinity;
      for (const t of this.tilesOf(army.nation)) { if (this.standing.has(t)) continue; const d = this.distance(t, army.tile); if (d < far) { far = d; best = t; } }
      if (best < 0) { this.disband(army); continue; }
      this.standing.delete(army.tile);
      army.tile = best; army.order = -1;
      this.standing.set(best, army);
    }
  }

  // ---- The turn --------------------------------------------------------------------------------------
  /** Finish the player's marches, let every other nation move, then the land and the troops recover. */
  endTurn(): void {
    for (const a of this.armiesOf(this.player)) if (a.order >= 0 && a.moves > 0 && !a.voyage && this.armies.includes(a)) this.moveTo(a, a.order);
    for (const n of this.nations) if (n.alive && n.ai && n.id !== this.player) this.command(n);
    this.sailOn();
    for (const t of [...this.rising]) {
      const id = this.owner[t], was = this.core[t], more = Math.min(1 - was, CORE_PER_TURN);
      this.core[t] = was + more >= 0.999 ? 1 : was + more;
      this.effPeople[id] += this.people[t] * (this.core[t] - was); this.effWealth[id] += this.wealth[t] * (this.core[t] - was);
      if (this.core[t] === 1) this.rising.delete(t);
    }
    for (const n of this.nations) {
      if (!n.alive) continue;
      n.treasury += this.income(n.id) * INCOME_PER_TURN;
      const cap = this.ceiling(n.id), total = this.total(n.id);
      if (total < cap) n.troops += Math.min(cap - total, cap * 0.04);
      const full = this.movesOf(n.id);
      for (const a of this.armiesOf(n.id)) {
        if (a.voyage || a.moves < full || this.owner[a.tile] !== n.id || a.troops >= a.size) continue;
        const more = Math.min(a.size - a.troops, a.size * 0.2, n.troops);
        a.troops += more; n.troops -= more;
      }
    }
    this.turn++;
    this.time = this.turn;
    for (const a of this.armies) if (!a.voyage) a.moves = this.movesOf(a.nation);
  }

  // ---- Computer nations ------------------------------------------------------------------------------
  /** The nearest enemy army or town an army can walk to, or -1. */
  private quarry(army: Army): number {
    const seen = new Set<number>([army.tile]), queue = [army.tile];
    for (let q = 0; q < queue.length && queue.length < 1500; q++) {
      let found = -1;
      this.eachLand(queue[q], (u) => {
        if (found >= 0 || seen.has(u)) return;
        seen.add(u);
        const other = this.standing.get(u), town = this.townAt(u);
        if ((other && this.atWar(army.nation, other.nation)) || (town && this.atWar(army.nation, town.owner))) { found = u; return; }
        if (!other && !this.closed(u, army.nation)) queue.push(u);
      });
      if (found >= 0) return found;
    }
    return -1;
  }
  private attackBeside(army: Army): boolean {
    let best: Army | undefined, share = 0.5;
    this.eachLand(army.tile, (u) => {
      const d = this.standing.get(u);
      if (d && this.atWar(army.nation, d.nation) && this.odds(army, d) >= share) { share = this.odds(army, d); best = d; }
    });
    return !!best && this.strike(army, best);
  }

  private command(n: Nation): void {
    for (const id of [...n.war]) {
      if (!this.nation(id).alive) { n.war.delete(id); continue; }
      if (!n.overlord && this.turn > n.calm && this.headOf(id) !== this.player && this.strength(n.id) < 0.4 * this.strength(id)) this.peace(n.id, id);
    }
    if (n.troops > this.ceiling(n.id) * 0.12) {
      const town = this.towns.find((x) => x.owner === n.id && this.owner[x.tile] === n.id && !this.standing.has(x.tile));
      if (town) this.raise(n.id, town.tile);
    }
    const mine = this.armiesOf(n.id).filter((a) => !a.voyage);
    if (n.war.size) {
      for (const a of mine) {
        if (!this.armies.includes(a) || this.attackBeside(a) || a.moves <= 0) continue;
        const goal = this.quarry(a);
        if (goal >= 0) {
          this.moveTo(a, goal);
          a.order = -1;
          if (this.armies.includes(a) && a.moves > 0) this.attackBeside(a);
          if (this.armies.includes(a) && a.moves === this.movesOf(n.id)) a.fortified = true;
        } else if (this.board.coastal[a.tile] && this.random() < 0.2) {
          const shore = this.towns.find((x) => this.atWar(n.id, x.owner) && this.board.coastal[x.tile]);
          if (shore) this.embark(a, shore.tile);
        }
      }
      return;
    }
    // At peace: one army may walk into empty land, and now and then a nation turns on a much weaker neighbour.
    if (mine.length && this.random() < 0.4) {
      const a = mine[Math.floor(this.random() * mine.length)];
      let free = -1;
      this.eachLand(a.tile, (u) => { if (free < 0 && !this.owner[u] && !this.standing.has(u)) free = u; });
      if (free >= 0) this.moveTo(a, free);
    }
    if (n.overlord || this.turn < WAR_FROM || this.random() > 0.03) return;
    const targets = [...this.neighboursOf(n.id)].filter((id) => this.nation(id).alive && !this.friendly(id, n.id) && this.strength(this.headOf(id)) < 0.6 * this.strength(n.id));
    if (!targets.length) return;
    const target = targets[Math.floor(this.random() * targets.length)];
    if (this.headOf(target) === this.player && this.turn < WAR_ON_PLAYER_FROM) return;
    this.declare(n.id, target);
  }
}
