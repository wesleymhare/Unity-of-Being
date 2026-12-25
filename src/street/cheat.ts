/**
 * The level card's cheat sheet: for each bar, how the town stands, what people are asking for there, what raises it
 * and what that is worth. The rules it repeats are town.ts's and civic.ts's. No drawing, so data/test-street.mjs runs it.
 */
import { ageOf } from './ages.ts';
import { ITEMS, dressed, offered, type Group, type Need } from './catalog.ts';
import { RANKS, pleaNow, pleaText } from './civic.ts';
import { owns } from './packs.ts';
import { REACH, type Survey, type Town } from './town.ts';

export const ROWS = ['homes', 'shops', 'work', 'power', 'water', 'mood', 'learning', 'health', 'safety', 'fun'] as const;
export type Row = (typeof ROWS)[number];
/** Which bar each thing people ask for belongs to. */
export const ASKED_AT: Record<string, Row> = { homes: 'homes', shops: 'shops', work: 'work', trees: 'mood', mood: 'mood', learning: 'learning', health: 'health', safety: 'safety', fun: 'fun', square: 'fun' };

export interface Asked { who: string; text: string; have: number; goal: number; /** 0 to 1 of the way from where it started. */ part: number; days: number; reward: number }
export interface Sheet {
  id: Row; name: string; /** 0 to 1: how long the bar is. */ level: number;
  /** A want: a long bar means there is room to build more. */ wanted: boolean;
  tone: 'good' | 'fair' | 'poor' | 'homes' | 'shops' | 'work';
  now: string; asked: Asked[]; how: string[]; why: string;
  /** The category that raises it, and the coloured view that shows where it is missing. */ group: Group; view?: Survey;
}

const count = (n: number): string => Math.round(n).toLocaleString('en');
const part = (v: number): number => Math.max(0, Math.min(1, v));
const listed = (names: string[], most = 4): string => {
  const some = names.slice(0, most), more = names.length > most;
  return some.length > 1 && !more ? `${some.slice(0, -1).join(', ')} or ${some[some.length - 1]}` : `${some.join(', ')}${more ? ' and more' : ''}`;
};
/** What can be built in this town, by the names it goes by here: parks first, packs' things last. */
const builds = (t: Town, test: (i: (typeof ITEMS)[number]) => boolean): string[] => ITEMS.filter((i) => test(i) && offered(i, t.style) && (!i.pack || owns(i.pack)))
  .sort((a, b) => Number(!!a.pack) - Number(!!b.pack) || Number(b.group === 'Parks') - Number(a.group === 'Parks')).map((i) => dressed(i, t.style).name);

export function sheets(t: Town): Sheet[] {
  const n = t.totals(), hall = t.civic, street = `within ${REACH} tiles of a street`, fuel = ageOf(t.style)?.power ?? 'Power';
  const asked = (row: Row): Asked[] => hall.pleas.filter((p) => ASKED_AT[p.kind] === row).map((p) => {
    const have = pleaNow(p, t);
    return { who: p.who, text: pleaText(p), have, goal: p.goal, part: part((have - p.from) / Math.max(1, p.goal - p.from)), days: Math.max(0, p.due - t.day), reward: p.reward };
  });
  /** By-laws not yet passed are worth a line. */
  const law = (id: string, line: string): string[] => (hall.law(id) ? [] : [`Town hall by-law: ${line}`]);
  const starved = n.people + n.jobs > 60 && (n.power[0] >= n.power[1] || n.water[0] >= n.water[1]) ? [`First add ${n.power[0] >= n.power[1] ? fuel.toLowerCase() : 'water'}: nothing new grows without it`] : [];
  const want = (id: 'homes' | 'shops' | 'work', name: string, v: number, group: Group, words: [string, string, string], how: string[], why: string): Sheet =>
    ({ id, name, level: v, wanted: true, tone: id, now: v > 0.6 ? words[0] : v > 0.3 ? words[1] : words[2], asked: asked(id), how: [...starved, ...how], why, group });
  const supply = (id: 'power' | 'water', name: string, [used, made]: [number, number]): Sheet => ({
    id, name, level: part(made ? used / made : used ? 1 : 0), wanted: false, tone: used > made ? 'poor' : used > made * 0.85 ? 'fair' : 'good',
    now: `${count(used)} used of ${count(made)} made`, asked: [], group: 'Utilities',
    how: builds(t, (i) => (i[id] ?? 0) < 0).map((what) => { const i = ITEMS.find((x) => dressed(x, t.style).name === what && (x[id] ?? 0) < 0)!; return `${what}: ${count(-i[id]!)} ${name.toLowerCase()}`; }),
    why: 'Short of it, nothing new is built and the mood drops 22 points.',
  });
  const served = (id: Need, name: string): Sheet => ({
    id, name, level: n.served[id], wanted: false, tone: n.served[id] > 0.6 ? 'good' : n.served[id] > 0.35 ? 'fair' : 'poor',
    now: n.people ? `${Math.round(n.served[id] * 100)}% of people live near one` : 'Nobody lives here yet', asked: asked(id), view: id, group: id === 'fun' ? 'Parks' : 'Services',
    how: [`Near homes, build: ${listed(builds(t, (i) => i.serves === id))}`, ...(id === 'fun' ? ['City art and squares count too'] : [])],
    why: 'Adds 12 to the mood of every home it reaches.',
  });
  return [
    want('homes', 'Homes', n.want.homes, 'Homes', ['People are queuing to move in', 'Some want to move in', 'Few want to move in just now'],
      [`Paint Homes ${street}`, 'Add jobs (Commercial and Industry): people follow work', 'Keep the mood over 55%', ...law('grants', 'Help with a first home')], 'Homes are your people, and people raise the town’s level.'),
    want('shops', 'Shops', n.want.shops, 'Commercial', ['The town is short of shops', 'Room for more shops', 'Enough shops for now'],
      [`Paint shops (Commercial) ${street}`, 'More homes bring more shoppers', ...law('market', 'Market days')], 'Shops give jobs, and jobs bring people and money.'),
    want('work', 'Work', n.want.work, 'Industry', ['People need work', 'Room for more work', 'Enough work for now'],
      [`Paint Industry, or offices (Commercial), ${street}`, 'Keep industry more than 4 tiles from homes'], 'Jobs draw people in, and pay into the town until 6 in 10 people have one.'),
    supply('power', fuel, n.power), supply('water', 'Water', n.water),
    { id: 'mood', name: 'Mood', level: n.approval / 100, wanted: false, tone: n.approval >= 75 ? 'good' : n.approval >= 55 ? 'fair' : 'poor', now: n.people ? `${n.approval}% happy` : 'Nobody lives here yet', asked: asked('mood'), view: 'mood', group: 'Parks',
      how: ['Put learning, health, safety and fun near homes', 'Keep industry and power stations 4 tiles from homes', 'Keep power, water and work ahead of people', 'Town hall: lower taxes, free lessons or a night watch'], why: 'Every point over 55% draws more people in.' },
    served('learning', 'Learning'), served('health', 'Health'), served('safety', 'Safety'), served('fun', 'Fun'),
  ];
}

export interface Ladder {
  rank: number; name: string; people: number; /** 0 to 1 of the way to the next. */ part: number;
  next: { name: string; at: number; gift: number } | null; steps: [name: string, people: number][]; /** The one thing to do now. */ todo: string;
}
export function ladder(t: Town): Ladder {
  const n = t.totals(), rank = Math.max(0, t.civic.rank), at = RANKS[rank][0], up = RANKS[rank + 1];
  const fuel = (ageOf(t.style)?.power ?? 'Power').toLowerCase(), pull = ([['Homes', n.want.homes], ['shops', n.want.shops], ['work', n.want.work]] as const).reduce((a, b) => (b[1] > a[1] ? b : a));
  const todo = n.people + n.jobs > 60 && n.power[0] >= n.power[1] ? `Add more ${fuel}` : n.people + n.jobs > 60 && n.water[0] >= n.water[1] ? 'Add more water'
    : n.people < 30 ? 'Lay a street and paint Homes beside it' : pull[1] > 0.4 ? { Homes: 'Paint more Homes', shops: 'Paint more shops', work: 'Paint more Industry or offices' }[pull[0]] : 'Raise the mood: put services and parks near homes';
  return {
    rank, name: t.civic.name(), people: n.people, part: up ? part((n.people - at) / (up[0] - at)) : 1,
    next: up ? { name: up[1], at: up[0], gift: 400 * (rank + 1) * (rank + 1) } : null, steps: RANKS.map(([people, name]) => [name, people]), todo,
  };
}
