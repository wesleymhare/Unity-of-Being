/** The strategy game's page: setup screen, real-time loop, controls (docs/GAME.md). */
import './game.css';
import { DEFAULT_GOAL, TICK, World } from './sim';
import type { Difficulty, GridData, LaunchResult, ScenarioData, Stats } from './sim';
import { View, short } from './view';

const BASE = import.meta.env.BASE_URL;
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = el<HTMLCanvasElement>('map');
const view = new View(canvas);

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE}data/${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json() as Promise<T>;
}

let grid: GridData;
let stats: Stats = {};
let scenario: ScenarioData;
let world: World;
let year = 1444;
let goal = DEFAULT_GOAL;
let difficulty: Difficulty = 'normal';
let playing = false;
let paused = false;
let speed = 1;
let placingFort = false;
let pickedName = '';

const yearText = (y: number) => (y < 0 ? `${-y} BCE` : y < 1000 ? `${y} CE` : String(y));
const gold = (t: number) => (t >= 1000 ? short(t) : t >= 10 ? t.toFixed(0) : t.toFixed(1));
const percent = (share: number) => `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`;
const share = () => Number(el<HTMLInputElement>('share').value) / 100;
/** The goal, raised for a nation that starts close to or past it. */
const goalFor = (id: number) => Math.min(0.8, Math.max(goal, (world.nation(id).tiles.size / world.landTiles) * 1.5));

function say(text: string): void {
  const line = document.createElement('p');
  line.textContent = text;
  const news = el('news');
  news.append(line);
  while (news.children.length > 4) news.firstElementChild?.remove();
  window.setTimeout(() => line.remove(), 6000);
}

// ---- Setup screen -----------------------------------------------------------

function choices<T>(id: string, options: [string, T][], current: () => T, choose: (value: T) => void): void {
  const box = el(id);
  const mark = () => [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][1] === current())));
  box.replaceChildren(...options.map(([text, value]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', () => { choose(value); mark(); });
    return button;
  }));
  mark();
}

const scenarios = new Map<number, Promise<ScenarioData>>();
async function loadYear(next: number): Promise<void> {
  year = next;
  let loading = scenarios.get(next);
  if (!loading) {
    loading = getJson<ScenarioData>(`game/${next}.json`);
    scenarios.set(next, loading);
    loading.catch(() => scenarios.delete(next));
  }
  const data = await loading;
  if (year !== next || playing) return;
  scenario = data;
  const first = !world;
  world = new World(grid, scenario, stats);
  view.show(world, !first);
  const list = el('nation-list');
  list.replaceChildren(...world.nations.filter((n) => n.alive).sort((a, b) => a.name.localeCompare(b.name)).map((n) => {
    const option = document.createElement('option');
    option.value = n.name;
    return option;
  }));
  const again = world.nations.find((n) => n.alive && n.name === pickedName);
  pick(again?.id ?? 0, false);
}

function pick(id: number, move: boolean): void {
  view.picked = id;
  const card = el('nation-card');
  const start = el<HTMLButtonElement>('start');
  card.hidden = !id;
  start.disabled = !id;
  if (!id) {
    start.textContent = 'Choose a nation';
    view.paintAll();
    return;
  }
  const n = world.nation(id);
  pickedName = n.name;
  el<HTMLInputElement>('pick').value = n.name;
  const row = (label: string, value: string, key?: string) => {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    if (key && !n.researched.has(key)) {
      const note = document.createElement('small');
      note.textContent = ' estimate';
      dd.append(note);
    }
    return [dt, dd];
  };
  card.replaceChildren(
    ...row('Land', percent(n.tiles.size / world.landTiles)),
    ...row('People', short(n.population), 'population'),
    ...row('Army', short(n.troops), 'army'),
    ...row('Wealth', `${gold(n.wealth)} t gold a year`, 'wealth'),
    ...row('Tech', n.tech, 'tech'),
    ...row('To win', `hold ${percent(goalFor(id))} of the land`),
  );
  start.textContent = `Play as ${n.name}`;
  view.paintAll();
  if (move) view.centreOn(id, 3);
}

function startGame(): void {
  const id = view.picked;
  if (!id) return;
  world = new World(grid, scenario, stats, Date.now() | 0);
  world.player = id;
  world.difficulty = difficulty;
  playing = true;
  paused = false;
  speed = 1;
  placingFort = false;
  world.goal = goalFor(id);
  view.show(world, true);
  view.centreOn(id, 4);
  for (const name of ['hud', 'controls', 'board']) el(name).hidden = false;
  el('setup').hidden = true;
  el('end').hidden = true;
  el('news').replaceChildren();
  el('swatch').style.background = world.nation(id).colour;
  el('me-name').textContent = `${world.nation(id).name}, ${yearText(year)}`;
  say(`Hold ${percent(world.goal)} of the land. Click a neighbour to attack.`);
  updateHud();
}

function quit(): void {
  playing = false;
  for (const name of ['hud', 'controls', 'board', 'end', 'tip']) el(name).hidden = true;
  el('setup').hidden = false;
  el('news').replaceChildren();
  void loadYear(year);
}

// ---- In game ----------------------------------------------------------------

const REFUSALS: Partial<Record<LaunchResult, string>> = {
  'no-troops': 'Not enough troops to send.',
  unreachable: 'No sea route there.',
  'boats-busy': 'All three fleets are at sea.',
};

function updateHud(): void {
  const me = world.nation(world.player);
  const cap = world.capacity(me);
  el('me-troops').textContent = `${short(me.troops)} / ${short(cap)}`;
  el('me-meter').style.width = `${Math.min(100, (me.troops / cap) * 100)}%`;
  el('me-gold').textContent = `${gold(me.gold)} t (+${gold(world.income(me) * 10)} per 10s)`;
  el('me-land').textContent = `${percent(me.tiles.size / world.landTiles)} of ${percent(world.goal)}`;
  const seconds = Math.floor(world.time);
  el('clock').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  el('share-label').textContent = `Send ${Math.round(share() * 100)}% (${short(me.troops * share())})`;
  const hire = el<HTMLButtonElement>('hire');
  const size = world.hireSize(me);
  hire.textContent = `Hire ${short(size)} · ${gold(size * world.pricePerTroop)} t`;
  hire.disabled = me.gold < Math.min(size, cap - me.troops) * world.pricePerTroop || me.troops >= cap - 1;
  const fort = el<HTMLButtonElement>('fort');
  fort.textContent = placingFort ? 'Click your land…' : `Fort · ${gold(world.fortCost)} t`;
  fort.disabled = !placingFort && me.gold < world.fortCost;
  fort.setAttribute('aria-pressed', String(placingFort));
  el('pause').textContent = paused ? 'Resume' : 'Pause';
  document.querySelectorAll<HTMLElement>('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === speed)));

  const mine = world.attacks.filter((a) => a.attacker === world.player || a.target === world.player);
  const wars = el('wars');
  // Buttons are reused so that a click is not lost to a redraw.
  while (wars.children.length > mine.length) wars.lastElementChild?.remove();
  mine.forEach((attack, i) => {
    let chip = wars.children[i] as HTMLButtonElement | undefined;
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button';
      wars.append(chip);
    }
    const outgoing = attack.attacker === world.player;
    const other = outgoing ? attack.target : attack.attacker;
    const name = other ? world.nation(other).name : 'unclaimed land';
    chip.textContent = outgoing ? `→ ${name} ${short(attack.troops)}  ✕` : `⚠ ${name} ${short(attack.troops)}`;
    chip.className = outgoing ? 'war' : 'war incoming';
    chip.title = outgoing ? 'Call this attack off (a quarter of the troops are lost)' : 'Show the attacker';
    chip.onclick = () => (outgoing ? world.retreat(attack) : view.centreOn(other, view.zoom));
  });

  const ranked = world.nations.filter((n) => n.alive).sort((a, b) => b.tiles.size - a.tiles.size);
  const top = ranked.slice(0, 5);
  if (me.alive && !top.includes(me)) top.push(me);
  el('board').replaceChildren(...top.map((n) => {
    const li = document.createElement('li');
    li.value = ranked.indexOf(n) + 1;
    li.textContent = `${n.name} · ${percent(n.tiles.size / world.landTiles)}`;
    if (n === me) li.className = 'me';
    li.onclick = () => view.centreOn(n.id, view.zoom);
    return li;
  }));
}

function finish(): void {
  playing = false;
  const me = world.nation(world.player);
  const minutes = Math.max(1, Math.round(world.time / 60));
  el('end-title').textContent = world.winner === 'won' ? 'Victory' : 'Defeat';
  el('end-text').textContent = world.winner === 'won'
    ? `${me.name} holds ${percent(me.tiles.size / world.landTiles)} of the world after ${minutes} min.`
    : `${me.name} is no more, after ${minutes} min.`;
  el('end').hidden = false;
}

function buildFort(tile: number): void {
  if (world.buildFort(world.player, tile)) {
    placingFort = false;
    view.invalidate();
  } else if (world.owner[tile] !== world.player) say('Forts go on your own land.');
  else if (world.fortNear(world.player, tile)) say('There is already a fort nearby.');
  else say('Not enough gold.');
}

/** A click on water just off a coast counts as a click on that coast. */
function nearestLand(tile: number): number {
  if (tile < 0 || world.terrain[tile] > 0) return tile;
  let found = -1;
  world.neighbours(tile, (j) => {
    if (world.terrain[j] > 0) found = j;
    else world.neighbours(j, (k) => { if (found < 0 && world.terrain[k] > 0) found = k; });
  });
  return found;
}

function click(sx: number, sy: number): void {
  if (!world) return;
  const tile = nearestLand(view.tileAt(sx, sy));
  if (tile < 0) return;
  if (!el('setup').hidden) {
    if (world.owner[tile]) pick(world.owner[tile], false);
    return;
  }
  if (!playing) return;
  if (placingFort) buildFort(tile);
  else {
    const result = world.launch(world.player, tile, share());
    const refusal = REFUSALS[result];
    if (refusal) say(refusal);
  }
  view.applyChanges();
  view.invalidate();
  updateHud();
}

function hover(sx: number, sy: number): void {
  const tip = el('tip');
  const tile = world ? view.tileAt(sx, sy) : -1;
  if (tile < 0 || world.terrain[tile] <= 0) { tip.hidden = true; return; }
  const id = world.owner[tile];
  const lines = id ? (() => {
    const n = world.nation(id);
    const known = [...n.researched];
    return [n.name, `${short(n.troops)} troops · ${n.tech}`, `${percent(n.tiles.size / world.landTiles)} of the land`,
      known.length ? `Researched: ${known.join(', ')}` : 'All figures estimated'];
  })() : ['Unclaimed land'];
  tip.replaceChildren(...lines.map((text, i) => {
    const line = document.createElement(i ? 'span' : 'strong');
    line.textContent = text;
    return line;
  }));
  tip.hidden = false;
  tip.style.left = `${Math.min(sx + 14, window.innerWidth - tip.offsetWidth - 8)}px`;
  tip.style.top = `${Math.min(sy + 14, window.innerHeight - tip.offsetHeight - 8)}px`;
}

// ---- Input ------------------------------------------------------------------

const pointers = new Map<number, { x: number; y: number }>();
let moved = 0;
canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  if (!pointers.size) moved = 0;
  pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
});
canvas.addEventListener('pointermove', (event) => {
  const last = pointers.get(event.pointerId);
  if (!last) {
    if (event.pointerType === 'mouse') hover(event.offsetX, event.offsetY);
    return;
  }
  const next = { x: event.offsetX, y: event.offsetY };
  const others = [...pointers].filter(([id]) => id !== event.pointerId).map(([, p]) => p);
  if (others.length) {
    // Pinch: zoom about the other finger.
    const before = Math.hypot(last.x - others[0].x, last.y - others[0].y);
    const after = Math.hypot(next.x - others[0].x, next.y - others[0].y);
    if (before > 0) view.zoomAt((next.x + others[0].x) / 2, (next.y + others[0].y) / 2, after / before);
    moved += 100;
  } else {
    moved += Math.abs(next.x - last.x) + Math.abs(next.y - last.y);
    if (moved > 5) {
      view.pan(next.x - last.x, next.y - last.y);
      el('tip').hidden = true;
    }
  }
  pointers.set(event.pointerId, next);
});
canvas.addEventListener('pointerup', (event) => {
  if (pointers.delete(event.pointerId) && !pointers.size && moved <= 5) click(event.offsetX, event.offsetY);
});
canvas.addEventListener('pointercancel', (event) => pointers.delete(event.pointerId));
canvas.addEventListener('pointerleave', () => { el('tip').hidden = true; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (world) view.zoomAt(event.offsetX, event.offsetY, Math.exp(-event.deltaY * 0.0015));
}, { passive: false });
window.addEventListener('resize', () => view.invalidate());

window.addEventListener('keydown', (event) => {
  if (!playing || event.target instanceof HTMLInputElement || event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === ' ') paused = !paused;
  else if (key === '1' || key === '2' || key === '3') speed = [1, 2, 4][Number(key) - 1];
  else if (key === 'f') placingFort = !placingFort;
  else if (key === 'h') world.hire(world.player);
  else if (key === 'escape') placingFort = false;
  else if (key === 'q' || key === 'e') {
    const input = el<HTMLInputElement>('share');
    input.value = String(Number(input.value) + (key === 'e' ? 5 : -5));
  } else return;
  event.preventDefault();
  updateHud();
});

el('start').addEventListener('click', startGame);
el('again').addEventListener('click', quit);
el('quit').addEventListener('click', quit);
el('pause').addEventListener('click', () => { paused = !paused; updateHud(); });
el('hire').addEventListener('click', () => { world.hire(world.player); updateHud(); });
el('fort').addEventListener('click', () => { placingFort = !placingFort; updateHud(); });
el('share').addEventListener('input', updateHud);
el<HTMLInputElement>('pick').addEventListener('input', (event) => {
  const name = (event.target as HTMLInputElement).value.trim().toLowerCase();
  const found = world?.nations.find((n) => n.alive && n.name.toLowerCase() === name);
  if (found) pick(found.id, true);
});
document.querySelectorAll<HTMLElement>('[data-speed]').forEach((button) => button.addEventListener('click', () => {
  speed = Number(button.dataset.speed);
  paused = false;
  updateHud();
}));

// ---- Loop -------------------------------------------------------------------

let last = performance.now();
let owed = 0;
let hudAge = 0;
let labelAge = 0;
/** Runs the game for `seconds` of real time. */
function advance(seconds: number): void {
  if (!playing || paused) return;
  owed += seconds * speed;
  for (let steps = 0; owed >= TICK && steps < 20 && !world.winner; steps++, owed -= TICK) world.step();
  owed = Math.min(owed, TICK);
  for (const message of world.news.splice(0)) say(message);
  if (world.winner) { updateHud(); finish(); }
}
function frame(now: number): void {
  // A long gap (a background tab) is not caught up on.
  const seconds = Math.min(0.25, Math.max(0, (now - last) / 1000));
  last = now;
  if (world) {
    advance(seconds);
    view.applyChanges();
    labelAge += seconds;
    if (labelAge > 0.8) { labelAge = 0; if (playing) view.updateLabels(); }
    hudAge += seconds;
    if (hudAge > 0.2) { hudAge = 0; if (playing) updateHud(); }
    view.draw();
  }
  requestAnimationFrame(frame);
}

async function boot(): Promise<void> {
  try {
    grid = await getJson<GridData>('game/grid.json');
    stats = await getJson<Stats>('polity-stats.json').catch(() => ({}));
    choices('years', grid.years.map((y) => [yearText(y), y]), () => year, (y) => void loadYear(y));
    choices<number>('goals', [['15%', 0.15], ['25%', DEFAULT_GOAL], ['50%', 0.5]], () => goal, (value) => {
      goal = value;
      if (view.picked) pick(view.picked, false);
    });
    choices<Difficulty>('levels', [['Easy', 'easy'], ['Normal', 'normal'], ['Hard', 'hard']], () => difficulty, (value) => { difficulty = value; });
    await loadYear(year);
    view.draw(true);
    requestAnimationFrame(frame);
  } catch (error) {
    console.error(error);
    say('The game data could not be loaded.');
  }
}
void boot();

if (import.meta.env.DEV) {
  Object.assign(window, { __game: { get world() { return world; }, view, advance, updateHud, frame } });
}
