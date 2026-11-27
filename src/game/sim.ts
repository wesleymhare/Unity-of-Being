/**
 * The strategy game's rules, with no DOM so they can be run and tested headless (docs/GAME.md).
 * Real time: call `step()` for every TICK seconds of game time.
 *
 * Only type-erasable TypeScript here (no enums or parameter properties): Node runs this file directly.
 */

export const TICK = 0.1;
/** Share of the world's land the player has to hold, unless the setup screen picks another. */
export const DEFAULT_GOAL = 0.25;
/** Troop room grows more slowly than land and people, so large states do not run away with the game. */
const SIZE_DAMPING = 0.75;
/** How many times a defender's troops an attacker has to spend to take their land. */
const DEFENCE = 1.8;
/** Troops a nation can keep per head of population. */
const MOBILISATION = 0.02;
/** Logistic growth rate of the troop pool, per second. */
const GROWTH = 0.07;
/** Seconds of game time that bring in one year's wealth. */
const SECONDS_PER_YEAR = 60;
const FORT_RADIUS = 5;
const FORT_STRENGTH = 3;
const BOAT_SPEED = 8; // tiles per second
const MAX_BOATS = 3;
/** A nation left with this few tiles surrenders them to whoever is attacking it. */
const ANNEX_AT = 3;

export interface GridData {
  width: number; height: number; cellKm2: number; years: number[]; runs: number[];
  /** Latitude of each row and degrees of longitude per tile in it. */
  rowLat?: number[]; rowLngPerTile?: number[];
}
export interface ScenarioData {
  year: number;
  /** Use the regular polity sheet's starting numbers without game estimates or balancing. */
  historical?: boolean;
  nations: { n: string; c: string }[];
  parts: { n: string; q: string; nation: number }[];
  runs: number[];
}
export interface Figure { y: number; v: string; n?: number; by?: string }
export type Stats = Record<string, Partial<Record<'population' | 'army' | 'wealth' | 'tech', Figure[]>>>;
export type Difficulty = 'easy' | 'normal' | 'hard';

export const TECH_STRENGTH: Record<string, number> = {
  Stone: 0.7, Bronze: 0.85, Iron: 1, Steel: 1.15, Gunpowder: 1.35, Industrial: 1.7, Nuclear: 2,
};

const LEVELS: Record<Difficulty, { growth: number; boldness: number; grace: number; onPlayer: number }> = {
  easy: { growth: 0.75, boldness: 1.5, grace: 90, onPlayer: 1 },
  normal: { growth: 0.95, boldness: 1.15, grace: 45, onPlayer: 2 },
  hard: { growth: 1.15, boldness: 0.9, grace: 15, onPlayer: 4 },
};

export interface Nation {
  id: number; // 1-based; 0 means unclaimed land
  name: string;
  colour: string;
  alive: boolean;
  troops: number;
  gold: number;
  tech: string;
  strength: number;
  tiles: Set<number>;
  border: Set<number>;
  population: number;
  /** Tonnes of gold a year. */
  wealth: number;
  /** Extra troop room for a nation whose researched standing army exceeds what its people would give. */
  extraRoom: number;
  /** Which of the four figures came from research rather than the game's estimate. */
  researched: Set<string>;
  think: number;
  /** Seconds before a computer nation will start another war. */
  rest: number;
}

export interface Attack { attacker: number; target: number; troops: number; front: Heap; queued: Set<number>; carry: number }
export interface Boat { owner: number; troops: number; path: number[]; at: number }
export type LaunchResult = 'attack' | 'boat' | 'own' | 'water' | 'no-troops' | 'unreachable' | 'boats-busy' | 'missing-stats';

/** Smallest key first. */
export class Heap {
  private keys: number[] = [];
  private values: number[] = [];
  get size(): number { return this.keys.length; }
  push(key: number, value: number): void {
    let i = this.keys.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.keys[up] <= key) break;
      this.keys[i] = this.keys[up];
      this.values[i] = this.values[up];
      i = up;
    }
    this.keys[i] = key;
    this.values[i] = value;
  }
  pop(): number {
    const top = this.values[0];
    const key = this.keys.pop() as number;
    const value = this.values.pop() as number;
    const n = this.keys.length;
    if (n) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= n) break;
        if (child + 1 < n && this.keys[child + 1] < this.keys[child]) child++;
        if (this.keys[child] >= key) break;
        this.keys[i] = this.keys[child];
        this.values[i] = this.values[child];
        i = child;
      }
      this.keys[i] = key;
      this.values[i] = value;
    }
    return top;
  }
}

export function expandRuns(runs: number[], out: Int8Array | Int16Array): void {
  for (let i = 0, at = 0; i < runs.length; i += 2) {
    out.fill(runs[i], at, at + runs[i + 1]);
    at += runs[i + 1];
  }
}

/** Straight-line interpolation in a [year, value] table. */
function byYear(table: [number, number][], year: number): number {
  if (year <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [y1, v1] = table[i];
    if (year <= y1) {
      const [y0, v0] = table[i - 1];
      return v0 + ((year - y0) / (y1 - y0)) * (v1 - v0);
    }
  }
  return table[table.length - 1][1];
}
// Rough world totals, only used where there is no researched figure.
const WORLD_PEOPLE: [number, number][] = [[-500, 150e6], [1, 250e6], [400, 200e6], [800, 240e6], [1200, 400e6],
  [1444, 400e6], [1648, 550e6], [1815, 1e9], [1914, 1.8e9], [1950, 2.5e9], [2000, 6.1e9]];
const GOLD_GRAMS_PER_HEAD: [number, number][] = [[-500, 15], [1, 22], [1444, 25], [1815, 45], [1914, 120], [2000, 150]];

export function estimatedTech(year: number): string {
  if (year < -1200) return 'Bronze';
  if (year < 500) return 'Iron';
  if (year < 1500) return 'Steel';
  if (year < 1830) return 'Gunpowder';
  return 'Industrial';
}

/** Rough population density of a part of the world against the average, for estimates only. */
export function regionDensity(lng: number, lat: number, year: number): number {
  const inside = (w: number, e: number, s: number, n: number) => lng >= w && lng <= e && lat >= s && lat <= n;
  if (lng < -30) return year < 1800 ? 0.25 : year < 1900 ? 0.5 : 0.9;
  if (inside(110, 180, -50, -10)) return year < 1850 ? 0.05 : 0.4;
  if (inside(100, 146, 18, 45)) return 3;
  if (inside(66, 95, 6, 34)) return 3;
  if (inside(-11, 30, 36, 60)) return 2.5;
  if (inside(95, 130, -10, 23)) return 1.4;
  if (lng >= 30 && lat > 45) return 0.4;
  if (inside(-18, 52, -36, 15)) return 0.6;
  return 1;
}

/** The researched figure nearest the start year, if there is one within 150 years. */
function figure(stats: Stats, qid: string, key: 'population' | 'army' | 'wealth' | 'tech', year: number): Figure | undefined {
  let best: Figure | undefined;
  for (const entry of stats[qid]?.[key] ?? []) {
    if (Math.abs(entry.y - year) <= 150 && (!best || Math.abs(entry.y - year) < Math.abs(best.y - year))) best = entry;
  }
  return best;
}

export class World {
  readonly historical: boolean;
  readonly width: number;
  readonly height: number;
  readonly year: number;
  /** -1 outside the globe, 0 water, 1..11 land (climate fertility). */
  readonly terrain: Int8Array;
  readonly owner: Int16Array;
  private readonly people: Float32Array;
  private readonly money: Float32Array;
  /** How many forts cover each tile; only those of the tile's owner count. */
  readonly forts = new Map<number, number>(); // tile -> nation that built it
  readonly nations: Nation[] = [];
  attacks: Attack[] = [];
  boats: Boat[] = [];
  readonly landTiles: number;
  player = 0;
  difficulty: Difficulty = 'normal';
  time = 0;
  winner: 'won' | 'lost' | null = null;
  /** Tiles whose owner changed since the renderer last looked. */
  changed: number[] = [];
  /** Messages for the player, oldest first. */
  news: string[] = [];
  goal = DEFAULT_GOAL;
  readonly pricePerTroop: number;
  readonly fortCost: number;
  private roomUnit = 0;
  private wealthUnit = 0;
  private readonly neutralCost: number;
  private seed: number;

  constructor(grid: GridData, scenario: ScenarioData, stats: Stats = {}, seed = 1) {
    this.historical = !!scenario.historical;
    this.width = grid.width;
    this.height = grid.height;
    this.year = scenario.year;
    this.seed = seed;
    const size = this.width * this.height;
    this.terrain = new Int8Array(size);
    expandRuns(grid.runs, this.terrain);
    const parts = new Int16Array(size);
    expandRuns(scenario.runs, parts);
    this.owner = new Int16Array(size);
    this.people = new Float32Array(size);
    this.money = new Float32Array(size);

    const weight = (i: number) => {
      const row = Math.floor(i / this.width);
      const lng = ((i % this.width) + 0.5 - this.width / 2) * (grid.rowLngPerTile?.[row] ?? 0);
      const region = grid.rowLat ? regionDensity(lng, grid.rowLat[row], scenario.year) : 1;
      return ((this.terrain[i] - 1) / 10 + 0.03) * region;
    };
    let land = 0, totalWeight = 0;
    const partWeight = new Float64Array(scenario.parts.length + 1);
    for (let i = 0; i < size; i++) {
      if (this.terrain[i] <= 0) continue;
      land++;
      totalWeight += weight(i);
      partWeight[parts[i]] += weight(i);
    }
    this.landTiles = land;
    const perWeight = byYear(WORLD_PEOPLE, scenario.year) / totalWeight;
    const goldPerHead = byYear(GOLD_GRAMS_PER_HEAD, scenario.year) / 1e6; // tonnes

    scenario.nations.forEach((n, index) => {
      this.nations.push({
        id: index + 1, name: n.n, colour: n.c, alive: true, troops: 0, gold: 0, tech: estimatedTech(scenario.year),
        strength: 1, tiles: new Set(), border: new Set(), population: 0, wealth: 0, extraRoom: 0,
        researched: new Set(), think: this.random() * 3, rest: 5 + this.random() * 20,
      });
    });

    // Each map polity ("part") brings its own people, money, army and technology.
    const peopleShare = new Float64Array(scenario.parts.length + 1);
    const moneyShare = new Float64Array(scenario.parts.length + 1);
    const army = new Float64Array(this.nations.length + 1);
    const bestTech = new Map<number, string>();
    scenario.parts.forEach((part, index) => {
      const p = index + 1;
      const nation = this.nations[part.nation];
      const w = partWeight[p] || 1;
      const population = figure(stats, part.q, 'population', scenario.year)?.n;
      const people = population ?? (scenario.historical ? 0 : perWeight * 1.6 * w);
      if (population !== undefined) nation.researched.add('population');
      peopleShare[p] = people / w;
      const wealth = figure(stats, part.q, 'wealth', scenario.year);
      let money = scenario.historical ? 0 : people * goldPerHead;
      if (wealth?.n !== undefined) {
        // Put revenue and treasury figures on the same footing as economic output.
        money = wealth.n * (scenario.historical ? 1 : wealth.v.includes('(state revenue)') ? 10 : wealth.v.includes('(treasury)') ? 5 : 1);
        nation.researched.add('wealth');
      }
      moneyShare[p] = money / w;
      const troops = figure(stats, part.q, 'army', scenario.year)?.n;
      if (troops !== undefined) { army[nation.id] += troops; nation.researched.add('army'); }
      const tech = figure(stats, part.q, 'tech', scenario.year)?.v;
      if (tech) {
        for (const name of Object.keys(TECH_STRENGTH)) {
          if (tech.split('·')[0].includes(name) && TECH_STRENGTH[name] > (TECH_STRENGTH[bestTech.get(nation.id) ?? ''] ?? 0)) bestTech.set(nation.id, name);
        }
      }
    });
    for (const nation of this.nations) {
      const researched = bestTech.get(nation.id);
      if (researched) { nation.tech = researched; nation.researched.add('tech'); }
      nation.strength = TECH_STRENGTH[nation.tech];
    }

    for (let i = 0; i < size; i++) {
      if (this.terrain[i] <= 0) continue;
      const p = parts[i];
      this.people[i] = (p ? peopleShare[p] : perWeight * 0.35) * weight(i);
      this.money[i] = p ? moneyShare[p] * weight(i) : this.people[i] * goldPerHead * 0.5;
      if (p) this.claim(i, scenario.parts[p - 1].nation + 1);
    }

    // One unit of "what it costs to take an empty tile", scaled to the era.
    if (this.historical) {
      // Avoid tile-distribution rounding changing the starting figures.
      for (const n of this.nations) { n.population = 0; n.wealth = 0; }
      scenario.parts.forEach((p) => {
        const n = this.nations[p.nation];
        n.population += figure(stats, p.q, 'population', scenario.year)?.n ?? 0;
        n.wealth += figure(stats, p.q, 'wealth', scenario.year)?.n ?? 0;
      });
    }
    this.neutralCost = Math.max(1, perWeight * 0.5 * MOBILISATION * 0.5);
    const sizes = this.nations.map((n) => this.rawRoom(n)).sort((a, b) => a - b);
    this.roomUnit = sizes[sizes.length >> 1] || 1;
    const purses = this.nations.map((n) => n.wealth).sort((a, b) => a - b);
    this.wealthUnit = purses[purses.length >> 1] || 1;
    let room = 0, income = 0;
    for (const nation of this.nations) {
      nation.alive = nation.tiles.size > 0;
      const base = this.capacity(nation);
      if (army[nation.id] * 1.2 > base) nation.extraRoom = army[nation.id] * 1.2 - base;
      const cap = this.capacity(nation);
      nation.troops = scenario.historical ? army[nation.id] : army[nation.id] ? Math.min(cap, Math.max(cap * 0.25, army[nation.id])) : cap * 0.5;
      room += cap;
      income += this.income(nation);
    }
    this.pricePerTroop = (income / Math.max(1, room)) * 200; // all of a typical army's room in 200 s
    this.fortCost = (this.wealthUnit / SECONDS_PER_YEAR) * 60; // a minute of a typical nation's income
    this.changed = [];
  }

  private random(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  neighbours(i: number, visit: (j: number) => void): void {
    const x = i % this.width;
    if (x > 0) visit(i - 1);
    if (x < this.width - 1) visit(i + 1);
    if (i >= this.width) visit(i - this.width);
    if (i < this.owner.length - this.width) visit(i + this.width);
  }

  nation(id: number): Nation { return this.nations[id - 1]; }

  private rawRoom(n: Nation): number {
    return n.population * MOBILISATION + n.tiles.size * this.neutralCost + this.neutralCost * 30;
  }

  /** The most troops a nation can keep. */
  capacity(n: Nation): number {
    if (this.historical) return n.population * MOBILISATION + (n.tiles.size ? n.extraRoom : 0);
    const unit = this.roomUnit || 1;
    return unit * (this.rawRoom(n) / unit) ** SIZE_DAMPING + (n.tiles.size ? n.extraRoom : 0);
  }

  /** Gold per second. Damped like troop room, so wealth matters without letting giants buy the game. */
  income(n: Nation): number {
    if (this.historical) return n.wealth / SECONDS_PER_YEAR;
    const unit = this.wealthUnit || 1;
    return (unit * (n.wealth / unit) ** SIZE_DAMPING) / SECONDS_PER_YEAR;
  }

  private updateBorder(i: number): void {
    const id = this.owner[i];
    if (!id) return;
    let edge = false;
    this.neighbours(i, (j) => { if (this.owner[j] !== id) edge = true; });
    if (edge) this.nation(id).border.add(i); else this.nation(id).border.delete(i);
  }

  private claim(i: number, id: number): void {
    const old = this.owner[i];
    if (old === id) return;
    if (old) {
      const n = this.nation(old);
      n.tiles.delete(i);
      n.border.delete(i);
      n.population -= this.people[i];
      n.wealth -= this.money[i];
    }
    this.owner[i] = id;
    if (id) {
      const n = this.nation(id);
      n.tiles.add(i);
      n.population += this.people[i];
      n.wealth += this.money[i];
    }
    if (this.forts.has(i)) this.forts.delete(i); // a fort falls with its tile
    this.updateBorder(i);
    this.neighbours(i, (j) => this.updateBorder(j));
    this.changed.push(i);
  }

  /** The nations (0 = unclaimed land) that touch a nation by land. */
  bordering(id: number): Set<number> {
    const found = new Set<number>();
    for (const i of this.nation(id).border) {
      this.neighbours(i, (j) => { if (this.owner[j] !== id && this.terrain[j] > 0) found.add(this.owner[j]); });
    }
    return found;
  }

  /** Can `id` walk to this tile through its owner's land? */
  private connected(id: number, tile: number): boolean {
    const target = this.owner[tile];
    const seen = new Set([tile]);
    const queue = [tile];
    for (let q = 0; q < queue.length; q++) {
      let touches = false;
      this.neighbours(queue[q], (j) => {
        if (this.owner[j] === id) touches = true;
        else if (this.terrain[j] > 0 && this.owner[j] === target && !seen.has(j)) { seen.add(j); queue.push(j); }
      });
      if (touches) return true;
    }
    return false;
  }

  /** Water tiles from one of `id`'s coasts to a coast of `tile`'s landmass nearest the tile. */
  private seaRoute(id: number, tile: number): number[] | null {
    // The landing spot: the coastal tile of the same owner closest (over land) to the tile clicked.
    const target = this.owner[tile];
    const landSeen = new Set([tile]);
    const land = [tile];
    let landing = -1;
    for (let q = 0; q < land.length && landing < 0; q++) {
      this.neighbours(land[q], (j) => {
        if (this.terrain[j] === 0) { if (landing < 0) landing = land[q]; }
        else if (this.terrain[j] > 0 && this.owner[j] === target && !landSeen.has(j)) { landSeen.add(j); land.push(j); }
      });
    }
    if (landing < 0) return null;
    const from = new Int32Array(this.owner.length).fill(-1);
    const queue: number[] = [];
    this.neighbours(landing, (j) => { if (this.terrain[j] === 0) { from[j] = j; queue.push(j); } });
    for (let q = 0; q < queue.length; q++) {
      const at = queue[q];
      let home = false;
      this.neighbours(at, (j) => {
        if (this.owner[j] === id) home = true;
        else if (this.terrain[j] === 0 && from[j] < 0) { from[j] = at; queue.push(j); }
      });
      if (home) {
        const path = [at];
        while (from[path[path.length - 1]] !== path[path.length - 1]) path.push(from[path[path.length - 1]]);
        path.push(landing);
        return path;
      }
    }
    return null;
  }

  /** Sends a share of `id`'s troops at whoever holds `tile`: over land if connected, else by boat. */
  launch(id: number, tile: number, share: number): LaunchResult {
    const attacker = this.nation(id);
    if (this.terrain[tile] <= 0) return 'water';
    const target = this.owner[tile];
    if (this.historical && (attacker.researched.size < 4 || (target && this.nation(target).researched.size < 4))) return 'missing-stats';
    if (target === id) return 'own';
    const troops = attacker.troops * Math.min(1, Math.max(0, share));
    if (!attacker.alive || troops < this.neutralCost) return 'no-troops';
    if (this.connected(id, tile)) {
      attacker.troops -= troops;
      this.engage(id, target, troops);
      return 'attack';
    }
    if (this.boats.filter((b) => b.owner === id).length >= MAX_BOATS) return 'boats-busy';
    const path = this.seaRoute(id, tile);
    if (!path) return 'unreachable';
    attacker.troops -= troops;
    this.boats.push({ owner: id, troops, path, at: 0 });
    if (target && target === this.player) this.news.push(`${attacker.name} has sent a fleet against you.`);
    return 'boat';
  }

  private engage(id: number, target: number, troops: number, seeds?: number[]): void {
    // Attacks in opposite directions cancel out first.
    const counter = this.attacks.find((a) => a.attacker === target && a.target === id);
    if (counter && !seeds) {
      const cancelled = Math.min(counter.troops, troops);
      counter.troops -= cancelled;
      troops -= cancelled;
      if (troops <= 0) return;
    }
    let attack = this.attacks.find((a) => a.attacker === id && a.target === target);
    if (!attack) {
      attack = { attacker: id, target, troops: 0, front: new Heap(), queued: new Set(), carry: 0 };
      this.attacks.push(attack);
      if (target && target === this.player) this.news.push(`${this.nation(id).name} is attacking you!`);
    }
    attack.troops += troops;
    for (const i of seeds ?? this.nation(id).border) this.neighbours(i, (j) => this.queue(attack, j));
  }

  private queue(attack: Attack, tile: number): void {
    if (this.terrain[tile] <= 0 || this.owner[tile] !== attack.target || attack.queued.has(tile)) return;
    let mine = 0;
    this.neighbours(tile, (j) => { if (this.owner[j] === attack.attacker) mine++; });
    attack.queued.add(tile);
    // Older frontier first, tiles surrounded on more sides sooner, with some raggedness.
    attack.front.push(this.time * 10 + this.random() * 6 - mine * 2, tile);
  }

  /** Calls an attack off; three quarters of its troops get home. */
  retreat(attack: Attack): void {
    const at = this.attacks.indexOf(attack);
    if (at < 0) return;
    this.attacks.splice(at, 1);
    this.nation(attack.attacker).troops += attack.troops * 0.75;
  }

  hireSize(n: Nation): number { return this.capacity(n) * 0.1; }

  hire(id: number): boolean {
    const n = this.nation(id);
    const troops = Math.min(this.hireSize(n), this.capacity(n) - n.troops);
    const price = troops * this.pricePerTroop;
    if (!n.alive || troops < 1 || n.gold < price) return false;
    n.gold -= price;
    n.troops += troops;
    return true;
  }

  buildFort(id: number, tile: number): boolean {
    const n = this.nation(id);
    if (this.owner[tile] !== id || n.gold < this.fortCost || this.fortNear(id, tile)) return false;
    n.gold -= this.fortCost;
    this.forts.set(tile, id);
    return true;
  }

  fortNear(id: number, tile: number): boolean {
    const x = tile % this.width, y = Math.floor(tile / this.width);
    for (const [at, who] of this.forts) {
      if (who === id && (at % this.width - x) ** 2 + (Math.floor(at / this.width) - y) ** 2 <= FORT_RADIUS ** 2) return true;
    }
    return false;
  }

  private capture(attacker: number, tile: number): void {
    const loser = this.owner[tile];
    this.claim(tile, attacker);
    if (!loser) return;
    const fallen = this.nation(loser);
    if (fallen.tiles.size > ANNEX_AT) return;
    for (const rest of [...fallen.tiles]) this.claim(rest, attacker);
    fallen.alive = false;
    fallen.troops = 0;
    this.attacks = this.attacks.filter((a) => a.attacker !== loser && a.target !== loser);
    this.boats = this.boats.filter((b) => b.owner !== loser);
    if (loser === this.player || attacker === this.player || fallen.population > 0) {
      this.news.push(loser === this.player ? `${this.nation(attacker).name} has conquered you.` : `${fallen.name} has fallen to ${this.nation(attacker).name}.`);
    }
  }

  private fight(attack: Attack): boolean {
    const attacker = this.nation(attack.attacker);
    const defender = attack.target ? this.nation(attack.target) : null;
    if (!attacker.alive || (defender && !defender.alive)) return false;
    const pressure = defender ? Math.min(1.5, Math.max(0.15, (attack.troops / Math.max(1, defender.troops)) * 1.5)) : 1;
    attack.carry += attack.front.size * (defender ? 0.05 : 0.06) * pressure + 0.1;
    while (attack.carry >= 1) {
      if (!attack.front.size) return false;
      const tile = attack.front.pop();
      attack.queued.delete(tile);
      if (this.owner[tile] !== attack.target) continue;
      let touching = false;
      this.neighbours(tile, (j) => { if (this.owner[j] === attack.attacker) touching = true; });
      if (!touching) continue;
      let cost = this.neutralCost * (0.5 + (this.terrain[tile] - 1) / 10);
      let loss = 0;
      if (defender) {
        const density = defender.troops / Math.max(1, defender.tiles.size);
        const wall = this.fortNear(defender.id, tile) ? FORT_STRENGTH : 1;
        cost = cost * 0.3 + density * DEFENCE * (defender.strength / attacker.strength) * wall;
        loss = density * Math.sqrt(attacker.strength / defender.strength);
      }
      if (attack.troops < cost) return false;
      attack.troops -= cost;
      if (defender) defender.troops = Math.max(0, defender.troops - loss);
      attack.carry -= 1;
      this.capture(attack.attacker, tile);
      if (defender && !defender.alive) return false;
      this.neighbours(tile, (j) => this.queue(attack, j));
    }
    return true;
  }

  private sail(boat: Boat): boolean {
    boat.at += BOAT_SPEED * TICK;
    if (boat.at < boat.path.length - 1) return true;
    const n = this.nation(boat.owner);
    const tile = boat.path[boat.path.length - 1];
    const target = this.owner[tile];
    if (!n.alive) return false;
    if (target === boat.owner) { n.troops += boat.troops; return false; }
    const defender = target ? this.nation(target) : null;
    const cost = defender ? (defender.troops / Math.max(1, defender.tiles.size)) * 2 : this.neutralCost;
    if (boat.troops <= cost) {
      if (defender) defender.troops = Math.max(0, defender.troops - boat.troops / 2);
      if (boat.owner === this.player) this.news.push('Your landing was thrown back.');
      return false;
    }
    this.capture(boat.owner, tile);
    if (defender && !defender.alive) n.troops += boat.troops - cost;
    else this.engage(boat.owner, target, boat.troops - cost, [tile]);
    return false;
  }

  private think(n: Nation): void {
    const level = LEVELS[this.difficulty];
    const cap = this.capacity(n);
    if (n.gold >= this.hireSize(n) * this.pricePerTroop && n.troops < cap * 0.5) this.hire(n.id);
    const threat = this.attacks.find((a) => a.target === n.id);
    if (threat && n.gold >= this.fortCost && this.random() < 0.3) {
      for (const tile of n.border) {
        if (this.random() < 0.05 && this.buildFort(n.id, tile)) break;
      }
    }
    if (n.troops < cap * 0.35) return;
    const around = this.bordering(n.id);
    if (around.has(0) && n.troops > cap * 0.5 && !this.attacks.some((a) => a.attacker === n.id) && this.random() < 0.5) {
      const settlers = n.troops * 0.2;
      n.troops -= settlers;
      this.engage(n.id, 0, settlers);
      return;
    }
    if (n.rest > 0 || n.troops < cap * 0.55) return;
    const onPlayer = this.attacks.filter((a) => a.target === this.player).length;
    // Strike the weakest neighbour, preferring one that is already fighting someone else.
    let best = 0, bestScore = Infinity;
    for (const id of around) {
      if (!id || (id === this.player && (this.time < level.grace || onPlayer >= level.onPlayer))) continue;
      const other = this.nation(id);
      const busy = this.attacks.some((a) => a.target === id) ? 0.85 : 1;
      const score = (other.troops * other.strength * busy * (0.8 + this.random() * 0.4)) / n.strength;
      if (score < bestScore) { best = id; bestScore = score; }
    }
    const force = n.troops * (0.35 + this.random() * 0.25);
    if (best && force > bestScore * level.boldness && this.random() < 0.5) {
      n.rest = 12 + this.random() * 20;
      n.troops -= force;
      this.engage(n.id, best, force);
      return;
    }
    if ((!around.size || n.troops > cap * 0.8) && this.random() < 0.08) {
      // Look for a shore across the water, not too far away.
      const home = [...n.border][Math.floor(this.random() * n.border.size)];
      if (home === undefined) return;
      for (let attempt = 0; attempt < 30; attempt++) {
        const x = (home % this.width) + Math.floor((this.random() - 0.5) * 70);
        const y = Math.floor(home / this.width) + Math.floor((this.random() - 0.5) * 50);
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) continue;
        const tile = y * this.width + x;
        const owner = this.owner[tile];
        if (this.terrain[tile] <= 0 || owner === n.id || (owner === this.player && this.time < level.grace)) continue;
        if (owner && this.nation(owner).troops > n.troops) continue;
        this.launch(n.id, tile, 0.3);
        return;
      }
    }
  }

  step(): void {
    if (this.winner) return;
    this.time += TICK;
    const level = LEVELS[this.difficulty];
    for (const n of this.nations) {
      if (!n.alive || (this.historical && n.researched.size < 4)) continue;
      if (!n.tiles.size) { n.alive = false; continue; }
      const cap = this.capacity(n);
      const boost = n.id === this.player ? 1 : level.growth;
      if (n.troops < cap) n.troops = Math.min(cap, n.troops + GROWTH * boost * (n.troops + cap * 0.04) * (1 - n.troops / cap) * TICK);
      else n.troops -= (n.troops - cap) * 0.05 * TICK;
      n.gold += this.income(n) * TICK;
      if (n.id !== this.player) {
        n.think -= TICK;
        n.rest -= TICK;
        if (n.think <= 0) { n.think = 1.5 + this.random() * 3; this.think(n); }
      }
    }
    for (const attack of [...this.attacks]) {
      if (!this.attacks.includes(attack)) continue;
      if (this.fight(attack)) continue;
      const at = this.attacks.indexOf(attack);
      if (at >= 0) this.attacks.splice(at, 1);
      const n = this.nation(attack.attacker);
      if (n.alive) n.troops += attack.troops;
    }
    this.boats = this.boats.filter((boat) => this.sail(boat));
    if (this.player) {
      const me = this.nation(this.player);
      if (!me.alive) this.winner = 'lost';
      else if (me.tiles.size >= this.landTiles * this.goal || this.nations.every((n) => n === me || !n.alive)) this.winner = 'won';
    }
  }
}
