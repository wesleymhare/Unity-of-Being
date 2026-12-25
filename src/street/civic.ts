/**
 * The town hall (docs/STREET.md, "The town hall"): what a town calls itself as it grows, its taxes and by-laws, what people ask
 * for, what happens to it, its diary, and the seasons. Rules only: no drawing, no page. All figures are invented.
 */
import { item, role } from './catalog.ts';
import type { Town } from './town.ts';

export const RANKS: [people: number, name: string][] = [[0, 'Hamlet'], [60, 'Village'], [180, 'Small town'], [400, 'Town'], [900, 'Large town'], [1800, 'City'], [3500, 'Great city']];
export const TAXES = [{ name: 'Low', share: 0.7, mood: 5 }, { name: 'Fair', share: 1, mood: 0 }, { name: 'High', share: 1.35, mood: -9 }];
export interface Law { id: string; name: string; note: string; /** A day, for each person. */ cost: number; mood: number }
export const LAWS: Law[] = [
  { id: 'lessons', name: 'Free lessons', note: 'Mood +4', cost: 0.14, mood: 4 },
  { id: 'watch', name: 'Lamps and a night watch', note: 'Mood +3', cost: 0.1, mood: 3 },
  { id: 'market', name: 'Market days', note: 'More shops want to open', cost: 0.05, mood: 1 },
  { id: 'grants', name: 'Help with a first home', note: 'More people move in', cost: 0.12, mood: 0 },
  { id: 'smoke', name: 'Smoke rules', note: 'Smoke bothers people half as much', cost: 0.12, mood: 0 },
  { id: 'thrift', name: 'Waste nothing', note: 'Uses 15% less power and water', cost: 0, mood: -3 },
];
export const SEASON_DAYS = 30;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
export type Season = (typeof SEASONS)[number];

export interface Plea { kind: string; who: string; goal: number; from: number; due: number; reward: number }
export interface Choice { label: string; says: string; money?: number; mood?: number; days?: number }
export interface Event { id: string; name: string; text: string; /** Ages it can happen in ('' is today); all when left out. */ ages?: string[]; when?: (t: Town) => boolean; choices: [Choice, Choice] }

const share = (t: Town, need: string): number => { const s = t.survey(need as 'fun'); let near = 0, all = 0; for (const b of t.buildings.values()) if (b.left <= 0 && item(b.item).homes) { all++; if (s[b.y * 64 + b.x] > 0) near++; } return all ? near / all : 1; };
const count = (t: Town, test: (id: string) => boolean): number => { let n = 0; for (const b of t.buildings.values()) if (b.left <= 0 && test(b.item)) n++; return n; };
/** What people ask for: when, how much of it there is now, how much more they want, and how they put it. */
const PLEAS: Record<string, { who: string[]; when: (t: Town) => boolean; now: (t: Town) => number; more: (t: Town) => number; text: (goal: number) => string }> = {
  learning: { who: ['A teacher', 'A bookbinder'], when: (t) => share(t, 'learning') < 0.7, now: (t) => Math.round(share(t, 'learning') * 100), more: () => 20, text: (g) => `Too few of us live near a place to learn. Bring it to ${g}% of homes.` },
  health: { who: ['A midwife', 'A pharmacist'], when: (t) => share(t, 'health') < 0.7, now: (t) => Math.round(share(t, 'health') * 100), more: () => 20, text: (g) => `It is a long way to go when you are ill. Bring care near ${g}% of homes.` },
  safety: { who: ['A night porter', 'A shopkeeper'], when: (t) => share(t, 'safety') < 0.7, now: (t) => Math.round(share(t, 'safety') * 100), more: () => 20, text: (g) => `Who comes when there is a fire? Bring safety to ${g}% of homes.` },
  fun: { who: ['A fiddler', 'A retired sailor'], when: (t) => share(t, 'fun') < 0.8, now: (t) => Math.round(share(t, 'fun') * 100), more: () => 20, text: (g) => `Nothing to do of an evening. Bring some fun near ${g}% of homes.` },
  trees: { who: ['A gardener', 'A painter'], when: () => true, now: (t) => t.trees.size, more: () => 15, text: () => 'Plant 15 more trees. Anywhere will do, but by the streets is best.' },
  shops: { who: ['A cook', 'A tailor'], when: (t) => t.people() > 60, now: (t) => count(t, (id) => id === 'shops'), more: () => 3, text: () => 'We could do with three more shops.' },
  homes: { who: ['A carpenter', 'A newcomer'], when: (t) => t.totals().want.homes > 0.4, now: (t) => t.totals().homes, more: (t) => Math.max(20, Math.round(t.totals().homes * 0.15)), text: (g) => `My cousins want to move here. Make room for ${g} people.` },
  work: { who: ['A mason', 'A clerk'], when: (t) => t.totals().jobs < t.totals().homes * 0.6, now: (t) => t.totals().jobs, more: (t) => Math.max(10, Math.round(t.totals().jobs * 0.2)), text: (g) => `There is not enough work. The town needs ${g} jobs.` },
  square: { who: ['A flower seller', 'A storyteller'], when: (t) => t.people() > 120, now: (t) => count(t, (id) => role(item(id)) === 'plaza'), more: () => 1, text: () => 'A town needs a square to stand about in. Build another.' },
  mood: { who: ['The town crier', 'A letter writer'], when: (t) => t.totals().approval < 75, now: (t) => t.totals().approval, more: () => 6, text: (g) => `People grumble at my window all day. Get the mood to ${g}%.` },
};
export const PLEA_KINDS = Object.keys(PLEAS);
export const pleaText = (p: Plea): string => PLEAS[p.kind].text(p.goal);
export const pleaNow = (p: Plea, t: Town): number => PLEAS[p.kind].now(t);

const OLD = ['ancient', 'medieval', 'early'];
export const EVENTS: Event[] = [
  { id: 'fair', name: 'A fair wants to come', text: 'Wagons at the edge of town: jugglers, a dancing dog and a man who eats fire.', choices: [{ label: 'Let them in', says: 'The fair came to town.', money: -300, mood: 6, days: 20 }, { label: 'Charge for the field', says: 'The fair paid for its field.', money: 400, mood: 2, days: 10 }] },
  { id: 'storm', name: 'Storm damage', text: 'Tiles off, a tree down and somebody’s shed in the river.', choices: [{ label: 'Pay for repairs', says: 'The town mended the storm damage.', money: -500, mood: 3, days: 15 }, { label: 'Leave it to people', says: 'People mended their own roofs, and remember it.', mood: -5, days: 20 }] },
  { id: 'painter', name: 'A painter asks for a wall', text: 'It is a very large wall, and the sketch has a lot of geese in it.', choices: [{ label: 'Give them the wall', says: 'Geese went up on the big wall.', money: -80, mood: 4, days: 25 }, { label: 'Ask for something plainer', says: 'The big wall was painted cream.', mood: -1, days: 5 }] },
  { id: 'harvest', name: 'A fat harvest', text: 'Carts queue to get in. There is more than anyone can store.', when: (t) => t.civic.season(t) === 'Autumn', choices: [{ label: 'Feast', says: 'The whole town sat down to one long table.', mood: 7, days: 15 }, { label: 'Sell it', says: 'The harvest was sold down the river.', money: 700 }] },
  { id: 'cold', name: 'Hard frost', text: 'The river is stiff and fuel is short.', when: (t) => t.civic.season(t) === 'Winter', choices: [{ label: 'Hand out fuel', says: 'Nobody went cold in the hard frost.', money: -450, mood: 6, days: 20 }, { label: 'Skate on the river', says: 'The town skated until the ice gave.', mood: 1, days: 6 }] },
  { id: 'letter', name: 'A letter from a rival town', text: 'They say their bridge is longer than anything you have.', choices: [{ label: 'Challenge them to a race', says: 'The race was lost by a boat’s length, and nobody minded.', money: -120, mood: 4, days: 15 }, { label: 'File it', says: 'A rude letter was filed.' }] },
  { id: 'find', name: 'Something under the road', text: 'The diggers have hit old stones, and they are in rows.', choices: [{ label: 'Dig with care', says: 'Old foundations were found under the road, and kept.', money: -250, mood: 5, days: 30 }, { label: 'Cover them up', says: 'Old stones were covered up again.', money: 100, mood: -2, days: 10 }] },
  { id: 'players', name: 'Travelling players', text: 'Three acts, one death, two pairs of twins. They need a stage by tonight.', ages: OLD, choices: [{ label: 'Build a stage', says: 'The players had their stage.', money: -150, mood: 5, days: 15 }, { label: 'Send them to the next town', says: 'The players went on down the road.' }] },
  { id: 'caravan', name: 'Merchants from far away', text: 'Dyes, pepper, a clock that nearly works. They would trade every year if the welcome is good.', ages: OLD, choices: [{ label: 'Waive the toll', says: 'Far merchants came, and will come again.', money: 250, mood: 3, days: 20 }, { label: 'Take the toll', says: 'Far merchants paid the toll.', money: 600, mood: -2, days: 10 }] },
  { id: 'railway', name: 'A railway company calls', text: 'They want the flat land by the river, and they have brought their own map.', ages: ['industrial'], choices: [{ label: 'Bargain hard', says: 'The railway paid well for its land.', money: 900, mood: -2, days: 15 }, { label: 'Ask for cheap fares', says: 'Everyone rides to the coast for a penny.', mood: 6, days: 25 }] },
  { id: 'film', name: 'A film crew', text: 'They want the high street for two days, and for nobody to look at the camera.', ages: [''], choices: [{ label: 'Close the street', says: 'The high street was in a film.', money: 650, mood: -2, days: 8 }, { label: 'Only if we are in it', says: 'Half the town is in the back of one shot.', money: 150, mood: 5, days: 15 }] },
  { id: 'bikes', name: 'A ride through town', text: 'Four hundred cyclists would like to come through on Sunday.', ages: [''], choices: [{ label: 'Cheer them on', says: 'Four hundred cyclists came through, most of them smiling.', money: -60, mood: 4, days: 12 }, { label: 'Send them round', says: 'The cyclists went round.', mood: -1, days: 5 }] },
];

interface Saved { rank: number; tax: number; laws: string[]; pleas: Plea[]; event: string | null; quiet: number; moods: [number, number][]; diary: [number, string][]; seasons: boolean; done: number }
const roll = (t: Town, salt: number): number => { const n = Math.sin((t.day + 1) * 12.9898 + salt * 78.233 + t.seed * 3.71) * 43758.5453; return n - Math.floor(n); };

export class Civic {
  /** −1 until the town has first been counted: a town that is already large gets no prize for it. */
  rank = -1; tax = 1; laws = new Set<string>(); pleas: Plea[] = []; event: string | null = null; seasons = true; done = 0;
  moods: [v: number, until: number][] = []; diary: [day: number, text: string][] = [];
  /** Goes up when something here changes the town's figures. */ version = 0;
  /** What to tell the player since the page last looked. */ news: string[] = [];
  private quiet = 18;

  hasSeasons(t: Town): boolean { return this.seasons && t.site !== 'tropical' && t.site !== 'desert'; }
  season(t: Town): Season { return this.hasSeasons(t) ? SEASONS[Math.floor(t.day / SEASON_DAYS) % 4] : 'Summer'; }
  name(): string { return RANKS[Math.max(0, this.rank)][1]; }
  law(id: string): boolean { return this.laws.has(id); }
  /** What the hall adds to everyone's mood. */
  mood(): number { return TAXES[this.tax].mood + LAWS.reduce((n, l) => n + (this.laws.has(l.id) ? l.mood : 0), 0) + this.moods.reduce((n, [v]) => n + v, 0); }
  takings(): number { return TAXES[this.tax].share; }
  cost(people: number): number { return LAWS.reduce((n, l) => n + (this.laws.has(l.id) ? l.cost * people : 0), 0); }
  setTax(n: number): void { if (TAXES[n]) { this.tax = n; this.version++; } }
  toggle(id: string): void { if (!LAWS.some((l) => l.id === id)) return; if (!this.laws.delete(id)) this.laws.add(id); this.version++; }
  private note(t: Town, text: string): void { this.diary.push([t.day, text]); if (this.diary.length > 80) this.diary.shift(); }
  private tell(t: Town, text: string): void { this.note(t, text); this.news.push(text); }

  /** One day at the hall. True when the season has turned and the trees change. */
  step(t: Town): boolean {
    const people = t.people(), kept = this.moods.filter(([, until]) => until > t.day);
    if (kept.length !== this.moods.length) { this.moods = kept; this.version++; }
    const rank = RANKS.reduce((best, [n], i) => (people >= n ? i : best), 0);
    if (this.rank < 0) { this.rank = rank; this.note(t, `${t.name} was founded.`); }
    else if (rank > this.rank) { this.rank = rank; const gift = 400 * rank * rank; t.money += gift; this.tell(t, `${t.name} is now a ${this.name().toLowerCase()}. A gift of ${gift.toLocaleString('en')} for the town.`); }
    for (const p of [...this.pleas]) {
      if (pleaNow(p, t) >= p.goal) { t.money += p.reward; this.moods.push([2, t.day + 20]); this.done++; this.version++; this.tell(t, `${p.who} is pleased: ${p.reward.toLocaleString('en')} for the town.`); }
      else if (t.day < p.due) continue;
      else this.note(t, `${p.who} gave up asking.`);
      this.pleas.splice(this.pleas.indexOf(p), 1);
    }
    if (people >= 30 && this.pleas.length < 3 && t.day % 6 === 0) this.ask(t);
    if (!this.event && people >= 50 && --this.quiet <= 0) {
      const can = EVENTS.filter((e) => (!e.ages || e.ages.includes(t.style)) && (!e.when || e.when(t)) && !this.diary.slice(-8).some(([, d]) => e.choices.some((c) => c.says === d)));
      if (can.length) { this.event = can[Math.floor(roll(t, 5) * can.length)].id; this.quiet = 24 + Math.floor(roll(t, 6) * 22); this.news.push(`${this.happening()!.name}: see the town hall`); }
    }
    return this.hasSeasons(t) && t.day % SEASON_DAYS === 0;
  }
  private ask(t: Town): void {
    const kinds = PLEA_KINDS.filter((k) => !this.pleas.some((p) => p.kind === k) && PLEAS[k].when(t)); if (!kinds.length) return;
    const kind = kinds[Math.floor(roll(t, 2) * kinds.length)], k = PLEAS[kind], now = k.now(t), goal = now + k.more(t);
    this.pleas.push({ kind, who: k.who[Math.floor(roll(t, 3) * k.who.length)], goal: ['learning', 'health', 'safety', 'fun', 'mood'].includes(kind) ? Math.min(kind === 'mood' ? 85 : 100, goal) : goal, from: now, due: t.day + 60, reward: 300 + 100 * Math.max(0, this.rank) });
  }
  happening(): Event | undefined { return EVENTS.find((e) => e.id === this.event); }
  choose(t: Town, which: 0 | 1): void {
    const e = this.happening(); if (!e) return;
    const c = e.choices[which]; this.event = null; t.money += c.money ?? 0; if (c.mood) this.moods.push([c.mood, t.day + (c.days ?? 10)]);
    this.version++; this.note(t, c.says);
  }

  save(): Saved { return { rank: this.rank, tax: this.tax, laws: [...this.laws], pleas: this.pleas, event: this.event, quiet: this.quiet, moods: this.moods, diary: this.diary, seasons: this.seasons, done: this.done }; }
  /** Reads what a saved town says of its hall, leaving out anything that makes no sense. */
  static load(raw: unknown): Civic {
    const c = new Civic(), s = raw as Partial<Saved> | undefined; if (!s || typeof s !== 'object') return c;
    const whole = (v: unknown, lo: number, hi: number, or: number): number => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v as number))) : or);
    c.rank = whole(s.rank, -1, RANKS.length - 1, -1); c.tax = whole(s.tax, 0, 2, 1); c.quiet = whole(s.quiet, 0, 99, 18); c.done = whole(s.done, 0, 1e6, 0); c.seasons = s.seasons !== false;
    for (const id of Array.isArray(s.laws) ? s.laws : []) if (LAWS.some((l) => l.id === id)) c.laws.add(id);
    for (const p of Array.isArray(s.pleas) ? s.pleas.slice(0, 3) : []) if (p && PLEA_KINDS.includes(p.kind) && PLEAS[p.kind].who.includes(p.who)) c.pleas.push({ kind: p.kind, who: p.who, goal: whole(p.goal, 0, 1e6, 1), from: whole(p.from, 0, 1e6, 0), due: whole(p.due, 0, 1e9, 0), reward: whole(p.reward, 0, 2000, 300) });
    if (EVENTS.some((e) => e.id === s.event)) c.event = s.event!;
    for (const m of Array.isArray(s.moods) ? s.moods.slice(-20) : []) if (Array.isArray(m)) c.moods.push([whole(m[0], -10, 10, 0), whole(m[1], 0, 1e9, 0)]);
    for (const d of Array.isArray(s.diary) ? s.diary.slice(-80) : []) if (Array.isArray(d) && typeof d[1] === 'string') c.diary.push([whole(d[0], 0, 1e9, 0), d[1].slice(0, 160)]);
    return c;
  }
}
