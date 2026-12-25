/** Street mode's page: the bar along the bottom, the cards, the pointer and the clocks around a town (docs/STREET.md). */
import './street.css';
import { AGES, ageOf } from './ages.ts';
import { GROUPS, ITEMS, SITES, ZONED, dressed, item, offered, role, type Group, type Item, type Site } from './catalog.ts';
import { Crowd, NEEDS, looksFor, type Ped, SOCIALS, bondName, type Social } from './crowd.ts';
import { daylight } from './look.ts';
import { CELL, GRID, STOREY, STOREYS, parse, type Edit, type Show } from './made.ts';
import { PACKS, owns, packOf, redeem } from './packs.ts';
import { Peds, type PedPack } from './peds.ts';
import { HAND, HAND_TABS, ROOMS, SWATCHES, handItem, inRoom, paintable, spanOf, type HandItem, type HandTab, type Room } from './pieces.ts';
import { PLANS, copied, keepPlans, laid, ownPlans, packsIn, turned as turnedPlan, type Plan } from './rooms.ts';
import { LAWS, RANKS, TAXES, pleaNow, pleaText } from './civic.ts';
import { ROWS, ladder, sheets, type Row, type Sheet } from './cheat.ts';
import { icon, type IconName } from './icons.ts';
import { placeOf, placesAt, worldPeople, type Place } from './places.ts';
import { cityTown, develop, type Stat } from './plan.ts';
import type { Brief } from '../world-brief.ts';
import { fmtYield } from '../hex/yields.ts';
import { link, placeKey, readPlace, yearText, type Visit } from './link.ts';
import { SIZE, Town, type Before, type Building, type Survey, type Tile } from './town.ts';
import { Traffic } from './traffic.ts';
import { createView, type StreetView } from './view.ts';

/** Towns put away, one key each: `uob-street@Rome`, and `uob-street@` for the one that is set nowhere. */
const PUT = 'uob-street@', MOST = 12;
const KEY = 'uob-street', HOUR = 'uob-street-hour';
/** Milliseconds to a day at each speed. */
const PACE = [0, 1500, 700, 300];
/** Seconds the sun takes to go round while time passes, at normal speed. */
const ROUND = 300;
const HINTS = ['Quickest: pick Zoning and drag over open land. It lays its own streets', 'Pick Themes and drag over part of a town to change its style', 'Or go piece by piece: pick Roads and drag to lay a street', 'Pick Homes and paint houses beside it', 'Add Commercial and Industry for money and jobs', 'Add a wind turbine and a water tower', 'Open By hand to build a house wall by wall, or drop in a whole room', 'Click someone in the street to tell them where to go', 'Pick another age under Zones to send the town back in time', 'Open the town hall for taxes, by-laws and what people ask for'];
const GROUP_ICONS: Record<Group, IconName> = { Zoning: 'map', Themes: 'rooms', Roads: 'road', Homes: 'home', Commercial: 'shop', Industry: 'factory', Services: 'service', Utilities: 'bolt', Parks: 'park', 'City art': 'art', Farm: 'farm', Nature: 'leaf', Terrain: 'hill', Bulldoze: 'dozer' };
const TAB_ICONS: Record<HandTab, IconName> = { Walls: 'walls', Doors: 'door', Floors: 'floor', Roofs: 'roof', Furniture: 'sofa', Garden: 'flower' };
const RING: Record<string, string> = { Move: '#3f7fc4', Zoning: '#23906c', Themes: '#7a5bb0', Roads: '#5b6873', Homes: '#3f9a3a', Commercial: '#1f8fa8', Industry: '#8a7020', Services: '#3f7fc4', Utilities: '#d2920a', Parks: '#23906c', 'City art': '#c25f86', Farm: '#a8762a', Nature: '#5c9a2e', Terrain: '#8a7358', Bulldoze: '#c2503c', Rooms: '#3f7fc4', Walls: '#c96a2c', Doors: '#23906c', Floors: '#a8762a', Roofs: '#c2503c', Furniture: '#7a66c9', Garden: '#5c9a2e', Remove: '#c2503c' };
const DRAWN: Record<string, string> = {
  road: '<path d="M14 40 22 6h12l8 34z" fill="#6b6862" stroke="#44525e" stroke-width="2"/><path d="M28 9v6m0 5v7m0 5v7" stroke="#f3e8c4" stroke-width="2.6"/>',
  bulldoze: '<path d="M8 25h7l3-11h13l4 11h6v7H8z" fill="#e0a63c" stroke="#44525e" stroke-width="2"/><path d="M21 17h8l2 8H19z" fill="#8fb0b4"/><rect x="7" y="31" width="32" height="9" rx="4.5" fill="#4a4640" stroke="#44525e" stroke-width="2"/><path d="M41 21q6 9 8 19h-8z" fill="#b9ad97" stroke="#44525e" stroke-width="2"/>',
  grass: '<rect x="7" y="8" width="42" height="31" rx="8" fill="#93ad5a" stroke="#44525e" stroke-width="2"/><path d="M17 28l3-8 3 8m8 2 3-9 3 9" stroke="#55702f" stroke-width="2.4" fill="none"/>',
  water: '<rect x="7" y="8" width="42" height="31" rx="8" fill="#6fa5b0" stroke="#44525e" stroke-width="2"/><path d="M14 20q5-5 10 0t10 0 9 0M14 29q5-5 10 0t10 0 9 0" stroke="#e3f0ee" stroke-width="2.4" fill="none"/>',
  sand: '<rect x="7" y="8" width="42" height="31" rx="8" fill="#e0c48c" stroke="#44525e" stroke-width="2"/><g fill="#a98548"><circle cx="19" cy="19" r="1.6"/><circle cx="32" cy="17" r="1.6"/><circle cx="26" cy="27" r="1.6"/><circle cx="38" cy="29" r="1.6"/><circle cx="16" cy="31" r="1.6"/></g>',
};
const drawn = (name: string): string => `<svg viewBox="0 0 56 46" aria-hidden="true">${DRAWN[name]}</svg>`;
const thousands = (n: number): string => Math.round(n).toLocaleString('en');
const escape = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const clock12 = (h: number): string => { const m = Math.floor((h % 1) * 4) * 15, q = Math.floor(h) % 24; return `${q % 12 || 12}:${String(m).padStart(2, '0')} ${q < 12 ? 'am' : 'pm'}`; };
type Mode = 'town' | 'hand' | 'people' | 'watch';
/** The blue mark on every tile: hovering a tile, or tapping the mark, says what the thing is. */
const MARK = '<i class="st-i" aria-hidden="true">i</i>';
/** The coloured views: their names, what the two ends mean, and their colours from low to high. */
const VIEWS: Record<Survey, [name: string, low: string, high: string, from: string, to: string]> = {
  mood: ['Mood', 'Unhappy', 'Happy', '#e0503c', '#4fc04a'], learning: ['Learning', 'None', 'Close by', '#e9e4d6', '#8a63d2'], health: ['Health', 'None', 'Close by', '#e9e4d6', '#e0508a'], safety: ['Safety', 'None', 'Close by', '#e9e4d6', '#2f7fe0'],
  fun: ['Fun', 'None', 'Close by', '#e9e4d6', '#f0952a'], smoke: ['Smoke', 'Clear', 'Thick', '#d3ecd9', '#7a5a4a'], streets: ['Room to grow', 'Too far', 'By a street', '#e0705c', '#5fc84a'],
};
const channels = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const NEED_NAMES = { rest: 'Rest', food: 'Food', fun: 'Fun', company: 'Company', wash: 'Freshness' };
const STYLES = [{ id: '', name: 'Generic Modern' }, ...AGES, ...PACKS];

let show: ((on: boolean, way: Way) => void) | null = null;
export function showStreet(on: boolean, way: Way = 'edit'): void {
  if (!show && !on) return;
  (show ??= build())(on, way);
}

/** Edit has every building tool; Play puts them away and leaves the people, the clock and the view. */
export type Way = 'play' | 'edit';

function build(): (on: boolean, way: Way) => void {
  const root = document.createElement('section');
  root.id = 'street'; root.hidden = true; root.setAttribute('aria-label', 'Street: city builder');
  const round = (kind: string, name: string, pic: IconName): string => `<button type="button" data-${kind}="${name}" aria-pressed="false" style="--ring:${RING[name]}" title="${name}" aria-label="${name}">${icon(pic)}</button>`;
  const btn = (id: string, name: string, pic: IconName, more = ''): string => `<button type="button" id="${id}" aria-label="${name}" title="${name}"${more}>${icon(pic)}</button>`;
  const stat = (id: string, value: string, pic: IconName, name: string): string => `<span class="st-stat" id="${id}" title="${name}">${icon(pic)}<b id="${value}"></b></span>`;
  const bar = (id: Row): string => `<button type="button" data-row="${id}" aria-describedby="st-cheat"><span><em></em><b hidden>!</b></span><i><u></u></i></button>`, seat = (id: string, inside = ''): string => `<span class="st-seat" id="${id}">${inside}</span>`;
  /** The town's figures, each under the category that looks after it. */
  const UNDER: Partial<Record<Group, string>> = {
    Homes: seat('st-u-homes', stat('st-folk', 'st-people', 'people', 'People')),
    Commercial: seat('st-u-money', `<button class="st-stat" id="st-money" type="button" title="Money. Click for endless money.">${icon('coin')}<b></b><small></small></button>`),
    Industry: stat('st-working', 'st-jobs', 'work', 'Jobs'),
    Services: stat('st-care', 'st-cared', 'shield', 'Learning, health and safety'),
    Utilities: seat('st-u-supply', stat('st-fuelled', 'st-power', 'bolt', 'Power') + stat('st-watered', 'st-water', 'drop', 'Water')),
    Parks: seat('st-u-mood', stat('st-feel', 'st-mood', 'face', 'How happy people are')),
    'City art': stat('st-joy', 'st-fun', 'park', 'Fun close to home'),
  };
  const category = (g: Group): string => `<div class="st-cat" data-cat="${g}">${round('group', g, GROUP_ICONS[g])}<div class="st-under">${UNDER[g] ?? ''}</div></div>`;
  root.innerHTML = `
    <canvas id="st-canvas" tabindex="0" aria-label="The town. Drag to build with the chosen tool, or to move when none is chosen."></canvas>
    <div id="st-left">
      <div class="st-card" id="st-town">
        <div class="st-name-row"><input id="st-name" maxlength="40" aria-label="Town name" spellcheck="false">${btn('st-fold', 'What the town needs', 'bars', ' aria-expanded="true" aria-controls="st-demands"')}</div>
        <div id="st-world"></div>
        <button type="button" id="st-rank" aria-label="Town hall"><b id="st-level">1</b><span><em><span id="st-rank-name">Hamlet</span><small id="st-climb"></small></em><i class="st-next"><u></u></i></span></button>
        <div id="st-demands">
          <h4>Wanted</h4><div class="st-wanted">${ROWS.slice(0, 3).map(bar).join('')}</div>
          <h4>How it is doing</h4><div class="st-kept">${ROWS.slice(3).map(bar).join('')}</div>
          <button type="button" id="st-news" hidden></button>
        </div>
      </div>
      <div class="st-card" id="st-hints"><button type="button" class="st-close" aria-label="Close first steps">×</button><h3>First steps</h3><ol>${HINTS.map((h) => `<li>${h}</li>`).join('')}</ol><p>Right-drag moves the map, the wheel zooms, Q and E turn it, 1 to 9 pick a tool, H hides the buttons. On a phone use two fingers.</p></div>
      <div class="st-card" id="st-map"><div class="st-chart"><canvas width="${SIZE}" height="${SIZE}" role="img" aria-label="Map of the town. Click to go there."></canvas><i id="st-here"></i></div><div class="st-views" role="group" aria-label="Coloured views"><button type="button" data-view="" aria-pressed="true">Plain</button>${Object.entries(VIEWS).map(([id, v]) => `<button type="button" data-view="${id}" aria-pressed="false">${v[0]}</button>`).join('')}</div><p id="st-key" hidden></p></div>
    </div>
    <div class="st-card" id="st-cheat" role="tooltip" hidden></div>
    <div id="st-advice" role="status" hidden></div>
    <div class="st-card" id="st-info" hidden></div>
    <button type="button" id="st-back" class="st-card" hidden>Show the buttons</button>
    <div id="st-top">
      <div id="st-chips"><button type="button" id="st-now" aria-label="Time and speed" aria-expanded="false" aria-controls="st-clock"></button><button type="button" id="st-more" aria-label="More" title="More" aria-expanded="false">${icon('more')}<sup></sup></button></div>
      <div class="st-card" id="st-clock">
        <div class="st-seat" id="st-clock-a">
          <span id="st-speed" role="group" aria-label="Speed"><button data-speed="0" type="button" aria-label="Pause" title="Pause (space)">${icon('pause')}</button><button data-speed="1" type="button" aria-label="Normal speed" title="Normal speed">${icon('play')}</button><button data-speed="2" type="button" aria-label="Fast" title="Fast">${icon('fast')}</button><button data-speed="3" type="button" aria-label="Fastest" title="Fastest">${icon('faster')}</button></span>
          <span id="st-day"></span>
        </div>
        <div class="st-seat" id="st-clock-b"><span id="st-sun">${icon('sun')}<span id="st-hour"></span><input id="st-time" type="range" min="0" max="24" step="0.25" aria-label="Time of day"><button id="st-pass" type="button" aria-pressed="false" title="Let the time of day pass">Auto</button></span></div>
      </div>
      <div id="st-eye" role="group" aria-label="View"><button type="button" data-face="play" aria-label="Watch the town" title="Watch the town" aria-pressed="false">${icon('eye')}</button><button type="button" data-face="edit" aria-label="Build" title="Build" aria-pressed="true">${icon('hammer')}</button><button type="button" data-eye="left" aria-label="Turn left" title="Turn left (Q)">${icon('left')}</button><button type="button" data-eye="right" aria-label="Turn right" title="Turn right (E)">${icon('right')}</button><button type="button" data-eye="in" aria-label="Zoom in" title="Zoom in">${icon('plus')}</button><button type="button" data-eye="out" aria-label="Zoom out" title="Zoom out">${icon('minus')}</button></div>
      <div id="st-kit" role="toolbar" aria-label="Town">${btn('st-mapped', 'Map and coloured views', 'map', ' aria-pressed="false"')}<button id="st-civic" type="button" aria-label="Town hall" title="Town hall" aria-expanded="false" aria-controls="st-hall">${icon('service')}<sup></sup></button>${btn('st-pack', 'Packs', 'gift', ' aria-expanded="false" aria-controls="st-packs"')}${btn('st-menu', 'Menu', 'menu', ' aria-expanded="false" aria-controls="st-sheet"')}</div>
    </div>
    <div class="st-card" id="st-sheet" hidden>
      <h3>New town</h3>
      <div class="st-sites" role="group" aria-label="Where">${Object.entries(SITES).map(([id, s], i) => `<button type="button" data-site="${id}" aria-pressed="${!i}">${s.name}</button>`).join('')}</div>
      <div class="st-sites" role="group" aria-label="Age and style">${STYLES.map((p, i) => `<button type="button" data-look="${p.id}" aria-pressed="${!i}">${p.name}</button>`).join('')}</div>
      <p><button type="button" class="st-main" data-new="wild">Empty land</button> <button type="button" class="st-main" data-new="sample">Finished town</button></p>
      <p id="st-sure" hidden>This replaces <b></b>. <button type="button" data-sure="yes">Replace it</button> <button type="button" data-sure="no">Keep it</button></p>
      <h3>A town on the world’s map</h3>
      <form id="st-places"><input id="st-city" list="st-cities" autocomplete="off" aria-label="City"><datalist id="st-cities"></datalist> <button>Go there</button> <button type="button" id="st-put">Put this town there</button></form>
      <p class="st-tip" id="st-when"></p><div class="st-sites" id="st-towns" role="group" aria-label="Your towns"></div>
      <h3>This town</h3>
      <p>Saved in this browser as you build.</p><p><button type="button" id="st-photo">Take a picture</button> <button type="button" id="st-hide">Hide the buttons</button></p><p><button type="button" id="st-export">Save a copy</button> <button type="button" id="st-import">Open a copy</button><input id="st-file" type="file" accept=".json,application/json" hidden></p>
    </div>
    <div class="st-card" id="st-brief" role="dialog" aria-modal="true" aria-labelledby="st-brief-name" hidden></div>
    <div class="st-card" id="st-packs" hidden></div>
    <div class="st-card" id="st-hall" role="dialog" aria-label="Town hall" hidden></div>
    <div class="st-card" id="st-tip" role="tooltip" hidden></div>
    <div id="st-bottom">
      <div id="st-panel">
        <div class="st-card" id="st-tray" hidden><div id="st-head"><b id="st-title"></b><div id="st-kinds"></div><button type="button" id="st-shut" aria-label="Close" title="Close">${icon('close')}</button></div><div id="st-items"></div><div id="st-about"></div></div>
        <div class="st-card" id="st-options"></div>
      </div>
      <div id="st-dock">
        <div id="st-modes" role="group" aria-label="What to do"><button type="button" data-mode="town" aria-pressed="true">Town</button><button type="button" data-mode="hand" aria-pressed="false" title="Build a house, wall by wall">House</button></div>
        <div id="st-mid">
          <div id="st-bar" role="toolbar" aria-label="Build">${GROUPS.map(category).join('')}<input id="st-find" type="search" placeholder="Find…" aria-label="Find something to build" autocomplete="off" spellcheck="false"></div>
          <div id="st-hand" role="toolbar" aria-label="Build a house" hidden>${round('tab', 'Rooms', 'rooms')}${HAND_TABS.map((g) => round('tab', g, TAB_ICONS[g])).join('')}${round('tab', 'Move', 'move')}${round('tab', 'Remove', 'dozer')}
            <div id="st-cut" role="group" aria-label="What to show"><span><button type="button" data-storey="-1" aria-label="A floor down">▾</button><b id="st-storey">Ground</b><button type="button" data-storey="1" aria-label="A floor up">▴</button></span><button type="button" id="st-walls" aria-label="Walls down" aria-pressed="true" title="Cut the walls down to see into rooms">${icon('walls')}<span>Walls down</span></button><button type="button" id="st-roofs" aria-label="Roofs" aria-pressed="false" title="Show the roofs">${icon('roof')}<span>Roofs</span></button></div></div>
        </div>
        <div id="st-tools">${btn('st-undo', 'Undo (Ctrl+Z)', 'undo')}${btn('st-redo', 'Redo (Ctrl+Y)', 'redo')}</div>
      </div>
    </div>
    <div id="st-watch">
      <div id="st-corner">
        <div id="st-who"><button type="button" id="st-portrait" title="Town hall"><span></span><img alt=""></button><div id="st-moodlets"></div></div>
        <div class="st-card" id="st-purse"></div>
      </div>
      <div id="st-clockbox"><div id="st-date"></div><div class="st-card" id="st-capsule"></div><div class="st-card" id="st-sunbox"></div></div>
      <div id="st-right"><div id="st-tabs" role="toolbar" aria-label="Town">${btn('st-peoplebtn', 'People', 'people', ' aria-pressed="false"')}</div></div>
    </div>`;
  document.body.append(root);
  const $ = <T extends HTMLElement = HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  const canvas = $<HTMLCanvasElement>('#st-canvas'), tray = $('#st-tray'), head = $('#st-kinds'), title = $('#st-title'), tip = $('#st-tip'), items = $('#st-items'), about = $('#st-about'), options = $('#st-options'), info = $('#st-info'), sheet = $('#st-sheet'), packs = $('#st-packs'), advice = $('#st-advice'), nameBox = $<HTMLInputElement>('#st-name'), timeBar = $<HTMLInputElement>('#st-time');
  const press = (buttons: string, on: (b: HTMLElement) => boolean): void => { for (const b of root.querySelectorAll<HTMLElement>(buttons)) b.setAttribute('aria-pressed', String(on(b))); };

  /** A phone: less on the screen at once, and shorter figures. */
  const narrow = matchMedia('(max-width: 760px)'), brief = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const figure = (n: number): string => (narrow.matches && Math.abs(n) >= 1000 ? brief.format(n).toLowerCase() : thousands(n));

  // ---- The town ------------------------------------------------------------------------------------------
  let town: Town, first = false;
  try { const kept = localStorage.getItem(KEY); if (kept) town = Town.load(kept); else throw new Error('none'); } catch { town = Town.sample('temperate', 4); first = true; }
  $('#st-hints').hidden = !first; $('#st-map').hidden = true;
  let view: StreetView;
  try { view = createView(canvas); } catch (error) { root.remove(); throw error; }
  let active = false, speed = 1, mode: Mode = 'town', tool: Item | null = null, group: Group | null = null, chosen: number | null = null, days = 0, savedAt = 0, savedVersion = -1, said = '', saidUntil = 0;
  /** What was done, and how to do it again. */
  interface Step { was: Before | (() => void); again: () => void }
  const done: Step[] = [], undone: Step[] = [];

  const save = (): void => { if (savedVersion === town.version && Date.now() - savedAt < 20000) return; try { localStorage.setItem(KEY, town.save()); savedVersion = town.version; savedAt = Date.now(); } catch { tell('This browser is not keeping the town: use Menu, Save a copy'); } };
  const tell = (text: string): void => { said = text; saidUntil = performance.now() + 3200; stats(); };
  function open(next: Town): void { town = next; done.length = undone.length = 0; chosen = null; info.hidden = true; nameBox.value = town.name; gather(); void findPlace(); view.show(town); view.look(SIZE * 0.42, SIZE / 2, 28); stats(); save(); }

  function stats(): void {
    const t = town.totals(), pair = ([used, made]: [number, number]): string => `${figure(used)}${narrow.matches ? '/' : ' / '}${figure(made)}`;
    $('#st-people').textContent = figure(t.people);
    const money = $('#st-money');
    money.querySelector('b')!.textContent = town.free ? '∞' : figure(town.money); money.setAttribute('aria-pressed', String(town.free)); money.classList.toggle('st-low', !town.free && town.money < 0);
    money.querySelector('small')!.textContent = town.free ? '' : `${t.income < 0 ? '−' : '+'}${figure(Math.abs(t.income))}`;
    money.title = town.free ? 'Endless money. Click to count it again.' : `${t.income < 0 ? '−' : '+'}${thousands(Math.abs(t.income))} a day. Click for endless money.`;
    $('#st-mood').textContent = t.people ? `${t.approval}%` : '–'; $('#st-feel').classList.toggle('st-low', !!t.people && t.approval < 55);
    for (const [id, what, v] of [['#st-power', ageOf(town.style)?.power ?? 'Power', t.power], ['#st-water', 'Water', t.water]] as const) { const line = $(id).parentElement!; $(id).textContent = pair(v); line.title = `${what}: ${thousands(v[0])} used of ${thousands(v[1])} made`; line.classList.toggle('st-low', v[0] > v[1]); }
    const share = (v: number): string => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`, near = t.served;
    $('#st-jobs').textContent = figure(t.jobs);
    $('#st-cared').textContent = t.people ? share((near.learning + near.health + near.safety) / 3) : '–'; $('#st-care').title = `Homes with one close by: learning ${share(near.learning)}, health ${share(near.health)}, safety ${share(near.safety)}`;
    $('#st-fun').textContent = t.people ? share(near.fun) : '–'; $('#st-joy').title = `${share(near.fun)} of people have somewhere for fun close by`;
    // The rank, and how far it is to the next.
    const rank = Math.max(0, town.civic.rank), next = RANKS[rank + 1]?.[0];
    $('#st-level').textContent = String(rank + 1); $('#st-rank-name').textContent = town.civic.name(); $('#st-climb').textContent = next ? `${thousands(t.people)} / ${thousands(next)}` : thousands(t.people);
    $('#st-rank .st-next u').style.width = `${next ? Math.round(Math.max(0, Math.min(1, (t.people - RANKS[rank][0]) / (next - RANKS[rank][0]))) * 100) : 100}%`;
    $('#st-day').textContent = `${town.civic.hasSeasons(town) ? `${town.civic.season(town)}, day` : 'Day'} ${thousands(town.day + 1)}`;
    const civic = $('#st-civic'); civic.querySelector('sup')!.textContent = town.civic.event ? '!' : town.civic.pleas.length ? String(town.civic.pleas.length) : '';
    civic.title = town.civic.event ? 'Town hall: something has happened' : 'Town hall'; hallCard(); $('#st-more sup').textContent = civic.querySelector('sup')!.textContent; now();
    if (town.civic.news.length) { said = town.civic.news.shift()!; saidUntil = performance.now() + 5200; }
    $<HTMLButtonElement>('#st-undo').disabled = !done.length; $<HTMLButtonElement>('#st-redo').disabled = !undone.length;
    const text = performance.now() < saidUntil ? said : narrow.matches ? '' : town.advice();
    advice.hidden = !text; if (advice.textContent !== text) advice.textContent = text;
    if (chosen !== null) describe();
    if (mapped !== `${town.version}|${colours}`) chart();
    card();
    if (way === 'play') watching();
  }
  // ---- Watching (after The Sims 4's live mode) ----
  const told = new Map<string, string>();
  /** Writes a part of the watch corners only when it has changed, so hovering and focus stay put. */
  function say(where: string, html: string): void { if (told.get(where) === html) return; told.set(where, html); $(where).innerHTML = html; }
  function watching(): void {
    const t = town.totals(), c = town.civic, part = (v: number): number => Math.round(Math.max(0, Math.min(1, v)) * 100);
    const [word, tone] = !t.people ? ['Empty', 'none'] : t.approval >= 75 ? ['Content', 'good'] : t.approval >= 55 ? ['Uneasy', 'fair'] : ['Unhappy', 'poor'];
    const portrait = $('#st-portrait'), hallArt = picture(item('townHall')), img = portrait.querySelector('img')!;
    portrait.dataset.tone = tone; portrait.querySelector('span')!.textContent = t.people ? `${word} ${t.approval}%` : word;
    paintPictures([hallArt]); if (img.getAttribute('src') !== pictures.get(hallArt)) img.src = pictures.get(hallArt)!;

    // What is weighing on the mood, or lifting it.
    const moods: [IconName, boolean, string][] = [], signed = (v: number): string => `${v > 0 ? '+' : '−'}${Math.abs(v)}`;
    if (t.people + t.jobs > 60 && t.power[0] > t.power[1]) moods.push(['bolt', false, 'Not enough power']);
    if (t.people + t.jobs > 60 && t.water[0] > t.water[1]) moods.push(['drop', false, 'Not enough water']);
    if (t.people > 40 && t.jobs < t.people * 0.55) moods.push(['farm', false, 'Not enough work']);
    if (TAXES[c.tax].mood) moods.push(['coin', TAXES[c.tax].mood > 0, `${TAXES[c.tax].name} taxes: mood ${signed(TAXES[c.tax].mood)}`]);
    for (const [v, until] of c.moods) moods.push(['face', v > 0, `Mood ${signed(v)} for ${Math.max(0, until - town.day)} more days`]);
    for (const l of LAWS) if (c.law(l.id)) moods.push(['book', true, `${l.name}: ${l.note}`]);
    say('#st-moodlets', moods.slice(0, 4).map(([pic, good, why]) => `<button type="button" class="${good ? 'st-good' : 'st-poor'}" title="${escape(why)}" aria-label="${escape(why)}">${icon(pic)}</button>`).join(''));

  }
  // ---- The level card, and the cheat sheet that opens beside it ----
  const cheat = $('#st-cheat'), townCard = $('#st-town'); let showing: Row | 'level' | null = null, leaving = 0, explained = '';
  function card(): void {
    for (const s of sheets(town)) {
      const b = townCard.querySelector<HTMLElement>(`[data-row="${s.id}"]`)!, asked = s.asked.length > 0;
      b.className = `st-${s.tone}`; b.querySelector('em')!.textContent = s.name; b.querySelector('b')!.hidden = !asked; b.querySelector('u')!.style.width = `${Math.round(6 + s.level * 94)}%`;
      if (s.view) b.setAttribute('aria-pressed', String(colours === s.view)); b.setAttribute('aria-label', `${s.name}: ${s.now}${asked ? '. Something is asked here' : ''}`);
    }
    const event = town.civic.happening(), news = $('#st-news'); news.hidden = !event;
    if (event && news.dataset.event !== event.id) { news.dataset.event = event.id; news.innerHTML = `${icon('bell')}<span><b>${event.name}</b> Choose in the town hall.</span>`; }
    explain();
  }
  /** What a bar is about: how it stands, who is asking, what raises it. */
  function sheetOf(s: Sheet): string {
    const asked = s.asked.map((a) => `<div class="st-plea"><b>${escape(a.who)} asks</b><span>${escape(a.text)}</span><i><u style="width:${Math.round(a.part * 100)}%"></u></i><em>${thousands(a.have)} of ${thousands(a.goal)} · worth ${thousands(a.reward)} · ${a.days} days left</em></div>`).join('');
    const build = way === 'edit' ? `<button type="button" data-open="${s.group}">Open ${s.group}</button>` : '', see = s.view ? `<button type="button" data-see="${s.view}" aria-pressed="${colours === s.view}">Show where</button>` : '';
    return `<h3>${s.name}${s.wanted ? ' wanted' : ''}</h3><p>${s.now}</p>${asked}<h4>To raise it</h4><ul>${s.how.map((h) => `<li>${escape(h)}</li>`).join('')}</ul><p class="st-why">${escape(s.why)}</p>${build || see ? `<p class="st-do">${build}${see}</p>` : ''}`;
  }
  /** The levels, and the next thing to do towards the next one. */
  function ladderSheet(): string {
    const l = ladder(town);
    return `<h3>Level ${l.rank + 1}: ${l.name}</h3><p>${l.next ? `${thousands(l.next.at - l.people)} more people to reach ${l.next.name}, with a gift of ${thousands(l.next.gift)}.` : 'As large as a town is called.'}</p><p class="st-todo"><b>Do now</b> ${escape(l.todo)}</p><ol>${l.steps.map(([name, people], i) => `<li${i < l.rank ? ' class="st-done"' : i === l.rank ? ' class="st-now"' : ''}><span>${name}</span><em>${thousands(people)}</em></li>`).join('')}</ol><p class="st-do"><button type="button" data-hall>Town hall</button></p>`;
  }
  function explain(): void {
    if (!showing || (showing !== 'level' && townCard.classList.contains('st-folded'))) { cheat.hidden = true; return; }
    const s = showing === 'level' ? null : sheets(town).find((x) => x.id === showing)!, html = s ? sheetOf(s) : ladderSheet(), fresh = cheat.hidden;
    if (html !== explained) cheat.innerHTML = explained = html;
    cheat.hidden = false; if (fresh) cheat.scrollTop = 0;
    const at = s ? townCard.querySelector<HTMLElement>(`[data-row="${s.id}"]`)! : $('#st-rank'), box = root.getBoundingClientRect(), by = townCard.getBoundingClientRect(), narrow = box.width <= 760;
    const top = narrow ? by.bottom - box.top + 6 : Math.max(8, Math.min(at.getBoundingClientRect().top - box.top - 14, box.height - cheat.scrollHeight - 92));
    cheat.style.left = `${narrow ? 6 : by.right - box.left + 8}px`; cheat.style.top = `${top}px`; cheat.style.maxHeight = `${box.height - top - (narrow ? 8 : 84)}px`;
  }
  function explainAt(next: Row | 'level' | null): void { window.clearTimeout(leaving); showing = next; explain(); }
  const shutSoon = (e: PointerEvent): void => { if (e.pointerType === 'touch') return; window.clearTimeout(leaving); leaving = window.setTimeout(() => explainAt(null), 260); };
  const rowOf = (e: Event): Row | 'level' | null => { const b = (e.target as Element).closest<HTMLElement>('[data-row], #st-rank'); return b ? (b.dataset.row as Row | undefined) ?? 'level' : null; };
  townCard.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const r = rowOf(e); if (r) explainAt(r); });
  townCard.addEventListener('pointerleave', shutSoon); cheat.addEventListener('pointerleave', shutSoon); cheat.addEventListener('pointerenter', () => window.clearTimeout(leaving));
  townCard.addEventListener('focusin', (e) => { const r = rowOf(e); if (r && (e.target as Element).matches(':focus-visible')) explainAt(r); });
  for (const el of [townCard, cheat]) el.addEventListener('focusout', (e) => { const to = e.relatedTarget as Node | null; if (!to || (!townCard.contains(to) && !cheat.contains(to))) explainAt(null); });
  /** A bar's short cut: the coloured view where it has one, or the category that raises it. */
  function see(where: Survey): void { const next = colours === where ? '' : where; colour(next); showMap(!!next); card(); }
  function reach(to: Group): void { if (mode !== 'town') chooseMode('town'); choose(to); explainAt(null); }
  townCard.addEventListener('click', (e) => {
    const r = rowOf(e); if (!r) return;
    // A finger cannot hover: a tap reads the sheet, and its buttons do the rest.
    if ((e as PointerEvent).pointerType === 'touch') { explainAt(showing === r ? null : r); return; }
    if (r === 'level') { explainAt(null); toggleHall(true); return; }
    const s = sheets(town).find((x) => x.id === r)!; if (s.view) see(s.view); else if (way === 'edit') reach(s.group); else explainAt(r);
  });
  cheat.addEventListener('click', (e) => { const d = (e.target as Element).closest<HTMLElement>('button')?.dataset; if (d?.open) reach(d.open as Group); else if (d?.see) see(d.see as Survey); else if (d?.hall !== undefined) { explainAt(null); toggleHall(true); } });
  $('#st-news').addEventListener('click', () => toggleHall(true));
  function fold(on: boolean): void { townCard.classList.toggle('st-folded', on); $('#st-fold').setAttribute('aria-expanded', String(!on)); if (on) explainAt(null); }
  fold(innerWidth <= 760 || innerHeight < 620);
  $('#st-fold').addEventListener('click', () => fold(!townCard.classList.contains('st-folded')));

  // ---- The small map and the coloured views ----
  const mapCard = $('#st-map'), chartBox = mapCard.querySelector('canvas')!, here = $('#st-here'); let mapped = '', colours: Survey | '' = '', charted = false;
  function chart(): void {
    mapped = `${town.version}|${colours}`; if (mapCard.hidden && !colours) return;
    const g = chartBox.getContext?.('2d'), survey = colours ? town.survey(colours) : null, lo = colours ? channels(VIEWS[colours][3]) : [], hi = colours ? channels(VIEWS[colours][4]) : [], tiles = new Uint8Array(SIZE * SIZE * 4), px = g?.createImageData(SIZE, SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const v = survey ? survey[i] : -1, b = town.cover[i] ? town.buildings.get(town.cover[i]) : undefined, it = b && item(b.item);
      const base = channels(it ? it.colour ?? RING[it.group] ?? '#b9ad97' : ['#a9cf6a', '#6cb8d8', '#ead6a0', '#f7f3e8', '#e8d6b4'][town.ground[i]]), grey = base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11;
      const c = v >= 0 ? lo.map((a, k) => a + (hi[k] - a) * v) : survey ? [grey, grey, grey] : town.trees.has(i) ? [110, 160, 76] : base;
      if (px) px.data.set([c[0], c[1], c[2], 255], i * 4); if (v >= 0) tiles.set([c[0], c[1], c[2], 255], i * 4);
    }
    if (px) g!.putImageData(px, 0, 0); if (survey || charted) view.tint(survey ? tiles : null); charted = !!survey;
  }
  function look(): void { if (mapCard.hidden) return; const e = view.eye(), left = `${((e.x / SIZE) * 100).toFixed(1)}%`, top = `${((e.z / SIZE) * 100).toFixed(1)}%`; if (here.style.left !== left) here.style.left = left; if (here.style.top !== top) here.style.top = top; here.style.transform = `translate(-50%, -50%) rotate(${(-e.angle).toFixed(2)}rad)`; }
  function showMap(on: boolean): void { mapCard.hidden = !on; press('#st-mapped', () => on); if (on) { $('#st-hints').hidden = true; mapped = ''; chart(); look(); } }
  function colour(next: Survey | ''): void {
    colours = next; press('[data-view]', (b) => b.dataset.view === colours); const key = $('#st-key'), v = colours ? VIEWS[colours] : null; key.hidden = !v;
    if (v) key.innerHTML = `<span>${v[1]}</span><i style="background:linear-gradient(90deg, ${v[3]}, ${v[4]})"></i><span>${v[2]}</span>`; chart();
  }
  $('#st-mapped').addEventListener('click', () => { if (!mapCard.hidden) colour(''); showMap(!!mapCard.hidden); });
  mapCard.addEventListener('click', (e) => { const v = (e.target as HTMLElement).dataset.view; if (v !== undefined) colour(v as Survey | ''); });
  const fly = (e: PointerEvent): void => { const box = chartBox.getBoundingClientRect(); following = false; view.look(Math.max(0, Math.min(SIZE, ((e.clientX - box.left) / box.width) * SIZE)), Math.max(0, Math.min(SIZE, ((e.clientY - box.top) / box.height) * SIZE))); look(); };
  chartBox.addEventListener('pointerdown', (e) => { chartBox.setPointerCapture(e.pointerId); fly(e); }); chartBox.addEventListener('pointermove', (e) => { if (e.buttons) fly(e); });

  // ---- The town hall (civic.ts) ----
  const hall = $('#st-hall'); let hallShown = '';
  function hallCard(): void {
    if (hall.hidden) return;
    const c = town.civic, e = c.happening(), t = town.totals(), play = way === 'play' ? ' disabled' : '';
    const html = `<button type="button" class="st-close" aria-label="Close">×</button><h3>${escape(town.name)}, ${c.name().toLowerCase()}</h3><p class="st-tip">${t.income < 0 ? '−' : '+'}${thousands(Math.abs(t.income))} a day${c.mood() ? `, mood ${c.mood() > 0 ? '+' : '−'}${Math.abs(c.mood())}` : ''}</p>
      ${e ? `<article class="st-event"><h3>${e.name}</h3><p>${e.text}</p><p>${e.choices.map((o, i) => `<button type="button" data-choose="${i}">${o.label}${o.money ? ` (${o.money > 0 ? '+' : '−'}${thousands(Math.abs(o.money))})` : ''}</button>`).join(' ')}</p></article>` : ''}
      <h3>People ask</h3>${c.pleas.length ? `<ul class="st-pleas">${c.pleas.map((p) => { const now = pleaNow(p, town); return `<li><b>${p.who}</b><span>${pleaText(p)}</span><i><u style="width:${Math.round(Math.max(0, Math.min(1, (now - p.from) / Math.max(1, p.goal - p.from))) * 100)}%"></u></i><em>${thousands(p.reward)} if done in ${Math.max(0, p.due - town.day)} days</em></li>`; }).join('')}</ul>` : `<p class="st-tip">${t.people < 30 ? 'Nobody yet. People start asking once 30 live here.' : 'Nothing just now.'}</p>`}
      <h3>Taxes</h3><div class="st-sites" role="group" aria-label="Taxes">${TAXES.map((x, i) => `<button type="button" data-tax="${i}" aria-pressed="${i === c.tax}"${play}>${x.name}</button>`).join('')}</div>
      <h3>By-laws</h3><div class="st-laws">${LAWS.map((l) => `<label><input type="checkbox" data-law="${l.id}"${c.law(l.id) ? ' checked' : ''}${play}><span><b>${l.name}</b>${l.note}${l.cost ? `, ${thousands(l.cost * t.people)} a day` : ''}</span></label>`).join('')}<label><input type="checkbox" id="st-seasons"${c.seasons ? ' checked' : ''}><span><b>Seasons</b>${SITES[town.site].name} land${town.site === 'tropical' || town.site === 'desert' ? ' looks the same all year' : ' changes every 30 days'}</span></label></div>
      <h3>Diary</h3><ol class="st-diary">${[...c.diary].reverse().slice(0, 14).map(([day, text]) => `<li><i>Day ${thousands(day + 1)}</i>${escape(text)}</li>`).join('') || '<li>Nothing written yet.</li>'}</ol>`;
    if (html !== hallShown) { const at = hall.scrollTop, held = document.activeElement instanceof HTMLElement && hall.contains(document.activeElement) ? document.activeElement.dataset : null; hall.innerHTML = hallShown = html; hall.scrollTop = at; const again = held?.law ? `[data-law="${held.law}"]` : held?.tax ? `[data-tax="${held.tax}"]` : ''; if (again) hall.querySelector<HTMLElement>(again)?.focus(); }
  }
  function toggleHall(on: boolean): void { hall.hidden = !on; $('#st-civic').setAttribute('aria-expanded', String(on)); if (on) { toggleSheet(false); togglePacks(false); hallShown = ''; hallCard(); } }
  $('#st-civic').addEventListener('click', () => toggleHall(!!hall.hidden));
  hall.addEventListener('click', (e) => {
    const el = e.target as HTMLElement, d = el.dataset;
    if (el.closest('.st-close')) { toggleHall(false); return; }
    if (d.tax) town.civic.setTax(Number(d.tax)); else if (d.choose) { town.civic.choose(town, Number(d.choose) as 0 | 1); } else return;
    town.version++; stats();
  });
  hall.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.law) town.civic.toggle(el.dataset.law); else if (el.id === 'st-seasons') { town.civic.seasons = el.checked; town.touchAll(); view.refresh(); view.light(hour, town.civic.season(town)); } else return;
    town.version++; stats();
  });

  // ---- Towns on the world's map (places.ts) ----
  const mapYear = (): number => Number(document.querySelector<HTMLInputElement>('#year')?.value) || 2026;
  let cities: Awaited<ReturnType<typeof placesAt>> = [], citiesOf = NaN;
  const keptTowns = (): string[] => { const out: string[] = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(PUT)) out.push(k.slice(PUT.length)); } } catch { /* none kept */ } return out.sort(); };
  function listTowns(): void { $('#st-towns').innerHTML = keptTowns().filter((p) => p !== town.setAt).map((p) => `<button type="button" data-town="${escape(p)}">${escape(p || 'Your own town')}</button>`).join(''); }
  async function listCities(): Promise<void> {
    const year = mapYear(); listTowns(); if (year === citiesOf) return;
    $('#st-when').textContent = 'Reading the map…';
    try { cities = await placesAt(year); citiesOf = year; $('#st-cities').innerHTML = cities.map((c) => `<option value="${escape(c.name)}">`).join(''); $('#st-when').textContent = `${cities.length} cities on the map in ${yearText(year)}. The name, age and climate are the city’s; the town is invented.`; }
    catch { $('#st-when').textContent = 'The map’s cities did not load. Close the menu and open it to try again.'; }
  }
  /** Keeps the town that is open under its own name. False when the browser has no room, and then nothing may replace it. */
  function putAway(): boolean {
    const kept = keptTowns(); if (!kept.includes(town.setAt) && kept.length >= MOST) { tell(`${MOST} towns are kept already. Save a copy of one first`); return false; }
    try { localStorage.setItem(PUT + town.setAt, town.save()); return true; } catch { tell('No room to keep this town: use Menu, Save a copy'); return false; }
  }
  function goTo(place: string, make: () => Town): void {
    if (place === town.setAt) { toggleSheet(false); return; }
    let next: Town; try { const kept = localStorage.getItem(PUT + place); next = kept ? Town.load(kept) : make(); } catch { next = make(); }
    if (!putAway()) return;
    next.setAt = place; open(next); chooseMode(mode); view.light(hour, town.civic.season(town)); toggleSheet(false); tell(`Welcome to ${next.name}`);
  }
  /** Where the open town stands on the map; null for a town that is nowhere. */
  let at: { h: number; name: string; lng: number; lat: number; year: number } | null = null, worked = false;
  async function findPlace(): Promise<void> {
    const place = town.setAt, read = readPlace(place); at = null; worked = false; showPlace();
    if (!read) return;
    if (town.spot) { at = { ...town.spot, name: read.name, year: read.year }; showPlace(); return; }
    try { const city = (await placesAt(read.year)).find((c) => c.name === read.name); if (city && town.setAt === place) { at = { h: city.h, name: city.name, lng: city.lng, lat: city.lat, year: read.year }; showPlace(); } }
    catch (error) { console.warn('Street: the town was not found on the map', error); }
  }
  /** The city and year this town is, and the same place and date in the other modes. */
  function showPlace(): void {
    $('#st-world').innerHTML = at ? `<p>${escape(at.name)} in ${yearText(at.year)}. See it in</p><div role="group" aria-label="See this city in"><button type="button" data-see="grand">Strategy</button><button type="button" data-see="turns">Tiles</button><button type="button" data-see="learn">Polities</button></div>`
      : '<p>Not on the world map yet.</p><div><button type="button" data-see="">Choose its city</button><button type="button" data-see="turns" title="Pick a tile there, then Found a city here">Found a new one</button></div>';
  }
  $('#st-world').addEventListener('click', (e) => { const see = (e.target as HTMLElement).dataset.see; if (see === undefined) return; if (see) link.enter?.(see as 'grand' | 'turns' | 'learn'); else { toggleSheet(true); $('#st-city').focus(); } });
  link.leave = () => {
    if (!at) return null;
    const place = placeKey(at.name, at.year), known = !!link.world?.towns()?.[place];
    // What was built is measured against the finished town Street hands out for that land and age.
    const usual = (town.world ? cityTown(town.site, town.seed, town.style, town.world, town.name, briefed) : Town.sample(town.site, town.seed, town.style)).totals().people || 1, t = town.totals(), f = Math.max(0.5, Math.min(5, Math.round((t.people / usual) * 100) / 100));
    // A city only looked at is not written down.
    if (worked || known || done.length || Math.abs(f - 1) > 0.02) link.world?.keep(place, { n: town.name, h: at.h, y: at.year, f: town.spot ? 1 : f, mood: t.approval, lng: at.lng, lat: at.lat, ...(town.spot ? { p: worldPeople(t.people) } : {}), ...(town.mostly() ? { s: town.mostly() } : {}) });
    return at;
  };
  $('#st-put').addEventListener('click', () => {
    const wanted = $<HTMLInputElement>('#st-city').value.trim().toLowerCase(), city = cities.find((c) => c.name.toLowerCase() === wanted);
    if (!city) { $('#st-when').textContent = 'Type the name of a city first.'; return; }
    const place = placeKey(city.name, citiesOf);
    if (keptTowns().includes(place)) { $('#st-when').textContent = `You already have a town at ${place}.`; return; }
    town.setAt = place; town.version++; save(); void findPlace().then(() => { worked = true; }); toggleSheet(false); tell(`${town.name} now stands at ${place}`);
  });
  // ---- A city Street has no map of ------------------------------------------------------------------------
  /** Districts of the city that is open, for measuring what was built against how it began. */
  let briefed: string[] = [];
  const briefBox = $('#st-brief'), many = (n: number): string => (n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} million` : thousands(n >= 1e4 ? Math.round(n / 1000) * 1000 : n));
  /** A town kept here opens at once. For any other city, says what the world knows about it and lets the player choose how to begin. */
  async function ask(v: Visit): Promise<void> {
    if (v.name) { const key = placeKey(v.name, v.year); if (key === town.setAt || keptTowns().includes(key)) { goTo(key, () => Town.wild('temperate', 1)); return; } }
    briefBox.hidden = false; briefBox.innerHTML = `<h3 id="st-brief-name">${escape(v.name || 'A new city')}, ${yearText(v.year)}</h3><p>Looking it up in the other modes…</p>`;
    const [p, b] = await Promise.all([placeOf(v, v.year), link.world ? link.world.know(v).catch((error) => { console.error('Street: the world was not read', error); return null; }) : null]);
    if (briefBox.hidden) return;
    briefBox.innerHTML = briefHtml(v, p, b); briefBox.querySelector<HTMLElement>(v.name ? '[data-begin]' : 'input')?.focus();
    briefBox.onclick = (e) => {
      const how = (e.target as HTMLElement).closest<HTMLElement>('[data-begin]')?.dataset.begin; if (!how) return;
      if (how === 'no') { briefBox.hidden = true; return; }
      const field = briefBox.querySelector<HTMLInputElement>('input'), name = v.name || field!.value.trim().replace(/,/g, '').slice(0, 40);
      if (!name) { field!.focus(); return; }
      if (!v.name && (keptTowns().includes(placeKey(name, v.year)) || cities.some((c) => c.name === name))) { briefBox.querySelector('#st-brief-why')!.textContent = 'There is a city of that name already.'; return; }
      briefBox.hidden = true; briefed = b?.districts.map((d) => d.kind) ?? [];
      goTo(placeKey(name, v.year), () => {
        const people = v.name ? b?.people || 15000 : 3000, t = how === 'whole' ? cityTown(p.site, p.seed, p.style, people, name, briefed) : Town.wild(p.site, p.seed);
        t.style = p.style; t.name = name; t.world = v.name ? people : 0; if (!v.name) t.spot = { h: b?.h ?? v.h ?? 0, lng: v.lng, lat: v.lat }; return t;
      });
      worked = true;
    };
  }
  function briefHtml(v: Visit, p: Place, b: Brief | null): string {
    const row = (k: string, text: string | number): string => `<div><dt>${k}</dt><dd>${text}</dd></div>`, part = (mode: string, name: IconName, rows: string): string => `<section><h4>${icon(name)}${mode}</h4><dl>${rows}</dl></section>`;
    const chips = b?.resources.length ? b.resources.map((r) => `<i class="st-chip" style="--c:${r.colour}">${escape(r.name)}</i>`).join('') : 'None on record';
    return `<button type="button" class="st-close" data-begin="no" aria-label="Close">×</button><h3 id="st-brief-name">${v.name ? `${escape(v.name)}, ${yearText(v.year)}` : `Found a city, ${yearText(v.year)}`}</h3>
      <p>${v.name ? `Street has no map of ${escape(v.name)}.` : 'No city stands here.'} ${b ? `This is what the rest of the world says about ${v.name ? 'it' : 'the land'}:` : 'The other modes could not be read just now, so only its climate and age are known.'}</p>
      ${b ? `<div class="st-brief-grid">
        ${part('Biomes', 'leaf', row('Climate', escape(b.land.climate)) + row('Region', escape(b.land.region)) + row('Land', escape(b.land.terrain)) + row('Water', b.land.water))}
        ${part('Strategy', 'shield', b.holder ? row('Held by', `<i class="st-dot" style="background:${b.holder.colour}"></i>${escape(b.holder.name)}`) + row('Its people', many(b.holder.people)) + row('Its troops', b.holder.troops ? many(b.holder.troops) : 'Not known') + row('Age', escape(b.holder.tech)) : row('Held by', 'No one on record'))}
        ${part('Tiles', 'bars', row('Food', fmtYield(b.tile.food)) + row('Production', fmtYield(b.tile.production)) + row('Luxuries', fmtYield(b.tile.luxuries)) + row('People near', many(b.tile.people)))}
        ${part('City', 'home', (v.name ? row('People', `${many(b.people)}${b.recorded ? '' : ', a guess'}`) : '') + row('Districts', b.districts.length ? escape([...new Set(b.districts.map((d) => d.name))].join(', ')) : v.name ? 'None beyond its own tile' : 'None yet') + row('Resources', chips))}
      </div><p class="st-tip">Climate, land and holder are from the sources${b.recorded ? ', and so is the number of people' : ''}. Yields, troops and districts are the game’s estimates.</p>` : ''}
      ${v.name ? '' : `<p><label>Name <input type="text" maxlength="40" value="" placeholder="Name your city"></label></p>`}<p id="st-brief-why" role="status"></p>
      <p class="st-brief-do"><button type="button" class="st-main" data-begin="whole">${v.name ? 'Build it from this' : 'Lay out a small town'}</button> <button type="button" data-begin="empty">Start on empty land</button></p>
      <p class="st-tip">${v.name ? `The layout is invented. The size${b?.districts.length ? ', districts' : ''}, age and climate are ${escape(v.name)}’s.` : 'It becomes a city in Tiles, Painted and Strategy too.'}</p>`;
  }
  /** Opens on the city another mode asked for. */
  async function answerVisit(): Promise<void> {
    const v = link.wanted; if (!v) return; link.wanted = null;
    try { await ask(v); } catch (error) { console.error('Street: the town was not made', error); tell('That city could not be opened. Check the connection and try again'); }
  }
  $('#st-places').addEventListener('submit', async (e) => {
    e.preventDefault(); const wanted = $<HTMLInputElement>('#st-city').value.trim().toLowerCase(), city = cities.find((c) => c.name.toLowerCase() === wanted) ?? (wanted ? cities.find((c) => c.name.toLowerCase().startsWith(wanted)) : undefined);
    if (!city) { $('#st-when').textContent = wanted ? 'No city of that name on the map in this year.' : 'Type the name of a city.'; return; }
    try { toggleSheet(false); await ask({ name: city.name, lng: city.lng, lat: city.lat, year: citiesOf, h: city.h }); } catch (error) { console.error('Street: the town was not made', error); $('#st-when').textContent = 'That town could not be made. Check the connection and try again.'; }
  });
  $('#st-towns').addEventListener('click', (e) => { const p = (e.target as HTMLElement).dataset.town; if (p !== undefined) goTo(p, () => Town.sample('temperate', 4)); });

  function describe(): void {
    const b = chosen === null ? undefined : town.buildings.get(chosen);
    info.hidden = !b;
    if (!b) { chosen = null; return; }
    const it = item(b.item), k = b.size === 2 && it.zone ? 5 : 1, rows: string[] = [], words = dressed(it, town.style);
    if (b.left > 0) rows.push(`Being built: ${b.left} ${b.left === 1 ? 'day' : 'days'} left`);
    if (it.homes) rows.push(`Homes for ${it.homes * k}`);
    if (it.jobs) rows.push(`${it.jobs * k} jobs`);
    rows.push(...figures(it, k));
    const html = `<button type="button" class="st-close" aria-label="Close">×</button><h3>${words.name}</h3><p>${words.note}</p><ul>${rows.map((r) => `<li>${r}</li>`).join('')}</ul><button type="button" id="st-raze">Bulldoze</button>`;
    if (info.dataset.shown !== html) { info.innerHTML = html; info.dataset.shown = html; }
  }
  function figures(it: Item, k = 1): string[] {
    const out: string[] = [];
    const fuel = (ageOf(town.style)?.power ?? 'Power').toLowerCase(); if (it.power) out.push(it.power < 0 ? `Makes ${-it.power} ${fuel}` : `Uses ${it.power * k} ${fuel}`);
    if (it.water) out.push(it.water < 0 ? `Supplies ${-it.water} water` : `Uses ${it.water * k} water`);
    if (it.serves) out.push(`${{ learning: 'Learning', health: 'Health', safety: 'Safety', fun: 'Fun' }[it.serves]} within ${it.reach} tiles`);
    if (it.upkeep) out.push(`Upkeep ${it.upkeep} a day`);
    return out;
  }

  // ---- Time of day ---------------------------------------------------------------------------------------
  let hour = 15, passing = false, litAt = -9;
  try { const kept = JSON.parse(localStorage.getItem(HOUR) ?? 'null') as { hour: number; passing: boolean } | null; if (kept && kept.hour >= 0 && kept.hour <= 24) { hour = kept.hour; passing = !!kept.passing; } } catch { /* the usual afternoon */ }
  // The bar shows the sky it stands for, made pale so that night is not a dark blue block on white.
  timeBar.style.setProperty('--sky', `linear-gradient(90deg, ${Array.from({ length: 25 }, (_, h) => `color-mix(in srgb, ${daylight(h).paper} 42%, #e3ebf4)`).join(', ')})`);
  function setHour(next: number, by: 'hand' | 'clock'): void {
    hour = next >= 24 && by === 'clock' ? next - 24 : Math.min(24, next);
    if (by === 'clock') timeBar.value = String(hour);
    const text = clock12(hour); if ($('#st-hour').textContent !== text) { $('#st-hour').textContent = text; now(); }
    if (by === 'hand' || Math.abs(hour - litAt) > 0.08) { litAt = hour; view.light(hour, town.civic.season(town)); }
  }
  const keepHour = (): void => { try { localStorage.setItem(HOUR, JSON.stringify({ hour, passing })); } catch { /* not kept */ } };
  timeBar.addEventListener('input', () => setHour(Number(timeBar.value), 'hand')); timeBar.addEventListener('change', keepHour);
  $('#st-pass').addEventListener('click', () => { passing = !passing; press('#st-pass', () => passing); keepHour(); });

  // ---- Peds ----------------------------------------------------------------------------------------------
  let peds: Peds | null = null, crowd: Crowd | null = null, traffic: Traffic | null = null, picked: number | null = null, following = false, shownPed = '', listed = 0;
  const faces = new Map<number, string>(), face = (look: number): string => { let f = faces.get(look); if (f === undefined) faces.set(look, f = view.face(look)); return f; };
  const small = matchMedia('(pointer: coarse)').matches, gather = (): void => { picked = null; following = false; crowd = peds ? new Crowd(town, peds.pack.peds, small ? 50 : 140) : null; traffic = new Traffic(town, peds ? looksFor(peds.pack.peds, town.style).filter((l) => !peds!.pack.peds[l].rolls) : [], small ? 16 : 44); };
  async function invite(): Promise<void> {
    const at = `${import.meta.env?.BASE_URL ?? '/'}data/street/peds`, get = async (kind: string): Promise<Response> => { const r = await fetch(`${at}.${kind}`); if (!r.ok) throw new Error(`peds.${kind}: ${r.status}`); return r; };
    const [pack, data, picture] = await Promise.all([get('json').then((r) => r.json() as Promise<PedPack>), get('bin').then((r) => r.arrayBuffer()), get('webp').then((r) => r.blob()).then((b) => createImageBitmap(b))]);
    peds = new Peds(pack, data); view.cast(peds, picture); gather(); if (mode === 'people') chooseMode('people');
  }
  const pedNow = (): Ped | undefined => crowd?.peds.find((p) => p.id === picked);
  /** The second person tapped while one is picked: what the two can do together is offered. */
  let beside: number | null = null;
  function meet(id: number | null): void { picked = id; beside = null; following = false; shownPed = ''; if (id !== null) { chosen = null; info.dataset.shown = ''; } else if (chosen === null) info.hidden = true; pedCard(); }
  function pedCard(): void {
    const p = pedNow(); if (!p) { if (picked !== null) { picked = null; following = false; info.hidden = true; } return; }
    const other = crowd!.peds.find((q) => q.id === beside);
    // People close by, so that nobody has to hit a small figure to do something with them.
    const close = other || p.indoors ? [] : crowd!.peds.filter((q) => q !== p && !q.indoors && Math.hypot(q.x - p.x, q.z - p.z) < 3).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 3);
    const now = `${p.id}|${p.goal}|${following}|${NEEDS.map((n) => Math.round(p.needs[n] * 20))}|${other?.id}|${close.map((q) => q.id)}|${[...p.bonds.values()].map((v) => v.toFixed(1))}`, rolls = peds!.pack.peds[p.look].rolls; if (now === shownPed) return; shownPed = now;
    // Those this one knows who are still about, the closest first.
    const known = [...p.bonds].map(([id, v]) => [crowd!.peds.find((q) => q.id === id)?.name, v] as const).filter((k): k is [string, number] => !!k[0]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3);
    const bonds = known.length ? `<p class="st-bonds">${known.map(([name, v]) => `<span class="${v < -0.1 ? 'st-rival' : ''}">${name} · ${bondName(v).toLowerCase()}</span>`).join('')}</p>` : '';
    const pair = other ? `<div class="st-pair"><b>With ${other.name}</b><span>${bondName(p.bonds.get(other.id) ?? 0)}</span><div class="st-asks">${(Object.keys(SOCIALS) as Social[]).filter((w) => !(rolls && w === 'dance')).map((w) => `<button type="button" data-social="${w}">${SOCIALS[w].name}</button>`).join('')}<button type="button" id="st-other">Meet ${other.name}</button></div></div>` : close.length ? `<div class="st-pair"><b>Nearby</b><div class="st-asks">${close.map((q) => `<button type="button" data-beside="${q.id}">${q.name}</button>`).join('')}</div></div>` : '';
    info.hidden = false;
    info.innerHTML = `<button type="button" class="st-close" aria-label="Close">×</button><div class="st-face"><img src="${face(p.look)}" alt=""><div><h3>${p.name}</h3><p>${escape(p.goal || 'Out and about')}</p></div></div><ul class="st-needs">${NEEDS.map((n) => `<li><span>${NEED_NAMES[n]}</span><i><b style="width:${Math.round(p.needs[n] * 100)}%;background:${p.needs[n] > 0.5 ? '#5fc84a' : p.needs[n] > 0.25 ? '#ffc23a' : '#ff7a5c'}"></b></i></li>`).join('')}</ul><div class="st-asks">${[['home', 'Go home'], ...([...town.made.all.keys()].some((k) => k.startsWith('i:0:')) ? [['use', 'Use something']] : []), ...(rolls ? [] : [['sit', 'Sit down'], ['dance', 'Dance']]), ['wave', 'Wave']].map(([id, name]) => `<button type="button" data-ask="${id}">${name}</button>`).join('')}<button type="button" id="st-follow" aria-pressed="${following}">Follow</button></div>${pair}${bonds}<p class="st-tip">Click a spot, a building or furniture to send ${p.name} there${p.dog ? ', dog and all' : ''}; click someone else to do something together.</p>`;
  }
  /** People mode: everyone who is out, by name. */
  function list(): void {
    if (mode !== 'people') return;
    const out = (crowd?.peds ?? []).filter((p) => !p.indoors).slice(0, 24);
    options.innerHTML = ''; about.innerHTML = '';
    items.innerHTML = out.length ? out.map((p) => `<button type="button" data-ped="${p.id}" aria-pressed="${p.id === picked}"><img class="st-round" src="${face(p.look)}" alt=""><span>${p.name}</span></button>`).join('') : `<p class="st-empty">${crowd ? 'Nobody is out right now. People need homes, and most sleep at night.' : 'The people are on their way.'}</p>`;
  }

  // ---- Pictures and trays --------------------------------------------------------------------------------
  const pictures = new Map<string, string>();
  const models = (it: Item): { models: string[]; big?: string[] } => dressed(it, town.style), picture = (it: Item): string => { const m = models(it); if (it.shown) return it.shown; return it.zone ? m.big?.[0] ?? m.models[0] : m.models[0]; };
  function paintPictures(names: string[]): void { const missing = names.filter((n) => !pictures.has(n)); if (missing.length) for (const [n, url] of view.portraits(missing)) pictures.set(n, url); }
  const image = (name: string): string => `<img src="${pictures.get(name)}" alt="" draggable="false">`;
  const badge = (pack?: string): string => (pack ? `<i class="st-badge" title="${packOf(pack).name} pack">${owns(pack) ? '★' : '🔒'}</i>` : '');
  function pick(next: Item | null): void {
    if (next?.pack && !owns(next.pack)) { togglePacks(true); return; }
    tool = next; view.mark([], true); if (next) meet(null);
    canvas.classList.toggle('st-building', !!tool || !!piece || razing);
    press('#st-items [data-item]', (b) => b.dataset.item === tool?.id);
    about.innerHTML = tool ? `<b>${dressed(tool, town.style).name}</b><span>${dressed(tool, town.style).note}</span><ul><li>${tool.plan ? 'You pay for what it builds' : tool.theme !== undefined ? 'Free' : `${thousands(tool.cost)} each`}${tool.size === 2 ? ', 2 by 2 tiles' : ''}</li>${figures(tool).map((r) => `<li>${r}</li>`).join('')}</ul>` : '';
  }
  let everyAge = false;
  /** What a search finds in every group, by name, note and what it does. */
  const search = (text: string): Item[] => { const words = text.toLowerCase().split(/\s+/).filter(Boolean); return ITEMS.filter((i) => offered(i, town.style, everyAge) && words.every((w) => { const d = dressed(i, town.style); return `${d.name} ${d.note} ${i.group} ${i.serves ?? ''} ${i.power! < 0 ? 'power fuel' : ''} ${i.water! < 0 ? 'water' : ''}`.toLowerCase().includes(w); })); };
  function choose(next: Group | null, sought = ''): void {
    group = next; press('[data-group]', (b) => b.dataset.group === group); if (!sought) $<HTMLInputElement>('#st-find').value = '';
    const found = sought ? search(sought) : ITEMS.filter((i) => i.group === group && offered(i, town.style, everyAge));
    tray.hidden = !group && !sought; options.innerHTML = head.innerHTML = ''; title.textContent = sought ? 'Found' : group ?? ''; noTip();
    if (group || sought) {
      paintPictures(found.filter((i) => i.models.length || i.shown).map(picture));
      // The panel's tabs are the ages; what the tool does beside them sits in its own box.
      if (group && ZONED.includes(group)) { head.innerHTML = STYLES.map((p) => `<button type="button" data-style="${p.id}" aria-pressed="${town.style === p.id}"${'when' in p ? ` title="${p.when}. ${escape(p.note)}"` : ''}>${p.name}${PACKS.some((q) => q.id === p.id) ? badge(p.id) : ''}</button>`).join(''); options.innerHTML = '<b>Whole town</b><button type="button" data-retell="1" title="Turn every building in town into its match in this style">Rebuild all</button>'; }
      else if (group && ITEMS.some((i) => i.age && i.group === group)) head.innerHTML = `<button type="button" data-every="" aria-pressed="${!everyAge}">${ageOf(town.style)?.name ?? 'Today'}</button><button type="button" data-every="1" aria-pressed="${everyAge}">Every age</button>`;
      if (!found.length) items.innerHTML = '<p class="st-empty">Nothing by that name. Try “water”, “park” or “church”.</p>'; else
      items.innerHTML = found.map((i) => `<button type="button" data-item="${i.id}" aria-label="${escape(dressed(i, town.style).name)}, ${i.cost}" ${i.colour ? `style="--zone:${i.colour}"` : ''}>${MARK}${badge(i.pack)}${i.models.length || i.shown ? image(picture(i)) : drawn(i.id)}${i.shown ? `<em>${escape(i.name)}</em>` : ''}</button>`).join('');
      items.scrollLeft = 0;
    }
    pick(sought ? null : found[0] ?? null);
  }
  /** Another age or style: new buildings take it, and so do the streets, the lamps, the people and what they drive. */
  function restyle(style: string, all: boolean, again = false): void {
    const old = town.style, was = all ? JSON.stringify([...town.buildings.values()].map((b) => [b.id, b.item, b.model])) : '', version = town;
    if (all) town.retell(style); else { town.style = style; town.touchAll(); }
    if (all) did({ was: () => { if (town !== version) return; town.style = old; for (const [id, it, m] of JSON.parse(was) as [number, string, string][]) { const b = town.buildings.get(id); if (b) { b.item = it; b.model = m; } } town.touchAll(); gather(); }, again: () => restyle(style, true, true) }, again);
    gather(); view.refresh(); stats(); const kept = tool; choose(group ?? 'Homes'); if (kept && offered(kept, style, everyAge)) pick(kept);
  }
  $('#st-find').addEventListener('input', () => { const text = $<HTMLInputElement>('#st-find').value.trim(); choose(null, text); });
  /** The same controls sit round the screen when building, in the corners when watching, and behind two chips on a phone. */
  type Seats = [to: string, ids: string[]][];
  const FIGURES: Seats = [['#st-u-homes', ['st-folk']], ['#st-u-money', ['st-money']], ['#st-u-supply', ['st-fuelled', 'st-watered']], ['#st-u-mood', ['st-feel']]];
  const CLOCK: Seats = [['#st-clock-a', ['st-speed', 'st-day']], ['#st-clock-b', ['st-sun']]], BAR: Seats = [['#st-tools', ['st-undo', 'st-redo']], ['#st-bar', ['st-find']]];
  const SEATS: Record<Way, Seats> = {
    edit: [...CLOCK, ...FIGURES, ...BAR, ['#st-kit', ['st-mapped', 'st-civic', 'st-pack', 'st-menu']]],
    play: [['#st-date', ['st-day']], ['#st-capsule', ['st-speed']], ['#st-sunbox', ['st-sun']], ['#st-purse', ['st-money', 'st-folk']], ...BAR, ['#st-tabs', ['st-civic', 'st-mapped', 'st-menu']]],
  };
  const PHONE: Record<Way, Seats> = {
    edit: [...CLOCK, ...FIGURES, ...BAR, ['#st-kit', ['st-mapped', 'st-civic', 'st-pack', 'st-menu', 'st-find']]],
    play: [...CLOCK, ['#st-purse', ['st-money', 'st-folk']], ...BAR, ['#st-kit', ['st-mapped', 'st-civic', 'st-menu']]],
  };
  function wear(): void {
    root.classList.toggle('st-watch-on', way === 'play'); press('[data-face]', (b) => b.dataset.face === way);
    for (const [to, ids] of (narrow.matches ? PHONE : SEATS)[way]) { const seat = $(to); for (const id of ids) seat.append($(`#${id}`)); }
    // What a tool can do sits inside the tray on a phone, and beside it elsewhere.
    if (narrow.matches) tray.insertBefore(options, about); else $('#st-panel').append(options);
    pop(null); noTip();
  }
  /** Opens one of a phone's two chips at the top, and shuts the other; null shuts both. */
  function pop(which: 'now' | 'more' | null): void {
    const top = $('#st-top');
    for (const w of ['now', 'more'] as const) { const on = which === w && !top.classList.contains(`st-${w}-open`); top.classList.toggle(`st-${w}-open`, on); $(`#st-${w}`).setAttribute('aria-expanded', String(on)); }
  }
  let chip = '';
  /** The time chip: the speed, the day and the hour. */
  function now(): void {
    const season = town.civic.hasSeasons(town) ? town.civic.season(town) : 'Day';
    const html = `${icon((['pause', 'play', 'fast', 'faster'] as const)[speed])}<span><b>${season} ${thousands(town.day + 1)}</b>${clock12(hour).replace(':00', '')}</span>`;
    if (html !== chip) $('#st-now').innerHTML = chip = html;
  }
  $('#st-now').addEventListener('click', () => pop('now')); $('#st-more').addEventListener('click', () => pop('more'));
  $('#st-kit').addEventListener('click', (e) => { if (!(e.target as Element).closest('#st-find')) pop(null); });
  narrow.addEventListener('change', () => { if (started) { wear(); stats(); } });
  function chooseMode(next: Mode): void {
    mode = next; press('[data-mode]', (b) => b.dataset.mode === mode); press('#st-peoplebtn', () => mode === 'people');
    $('#st-bar').hidden = mode !== 'town'; $('#st-hand').hidden = mode !== 'hand';
    choose(null); chooseTab(null);
    if (mode === 'hand') { chooseTab('Walls'); toLot(); }
    if (mode === 'people') { tray.hidden = false; title.textContent = 'People out now'; head.innerHTML = ''; list(); }
    cut();
  }
  /** Steps over to somewhere to build: the nearest two tiles by two that are open or already built by hand. */
  function toLot(): void {
    const r = canvas.getBoundingClientRect(), c = view.tileAt(r.left + r.width / 2, r.top + r.height / 2); if (!c) return;
    const free = (x: number, y: number): boolean => [0, 1].every((i) => [0, 1].every((j) => town.open(x + i, y + j) || town.made.has(x + i, y + j)));
    for (let ring = 0; ring <= 18; ring++) for (let dy = -ring; dy <= ring; dy++) for (let dx = -ring; dx <= ring; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring || !free(c.x + dx, c.y + dy)) continue;
      view.look(c.x + dx + 1, c.y + dy + 1, Math.min(view.far(), 7)); return;
    }
  }
  let way: Way = 'edit';
  function setWay(next: Way): void {
    if (next === way) return;
    way = next; wear();
    chosen = null; meet(null); info.hidden = true; toggleSheet(false); togglePacks(false);
    if (way === 'play') $('#st-hints').hidden = true;
    chooseMode(way === 'play' ? 'watch' : 'town');
    if (way === 'play' && !speed) pace(1);
    stats();
  }
  $('#st-modes').addEventListener('click', (e) => { const m = (e.target as HTMLElement).dataset.mode as Mode | undefined; if (m && m !== mode) chooseMode(m); });
  $('#st-bar').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-group]'); if (b) choose(group === b.dataset.group ? null : (b.dataset.group as Group)); });
  const option = (e: Event): void => {
    const d = (e.target as Element).closest<HTMLElement>('button')?.dataset; if (!d) return;
    if (d.style !== undefined) { if (d.style && !ageOf(d.style) && !owns(d.style)) { togglePacks(true); return; } restyle(d.style, false); }
    if (d.retell) { restyle(town.style, true); tell(`Everything is now ${ageOf(town.style)?.name.toLowerCase() ?? (town.style ? packOf(town.style).name : 'of today')}. Undo brings it back`); }
    if (d.every !== undefined) { everyAge = !!d.every; choose(group); }
    if (d.copy) { copying = !copying; plan = null; razing = false; press('[data-copy]', () => copying); press('[data-plan]', () => false); canvas.classList.toggle('st-building', copying); about.innerHTML = '<b>Copy</b><span>Drag a box round something you built. It is kept here for next time.</span>'; }
    if (d.shape) { room = d.shape === 'room'; press('[data-shape]', (b) => b.dataset.shape === d.shape); }
    if (d.room !== undefined) { roomShown = d.room as Room | ''; chooseTab('Furniture'); }
    if (d.dye !== undefined) { dye = Number(d.dye); press('[data-dye]', (b) => b.dataset.dye === d.dye); paintChosen(); if (lastSpot && held) handPreview(lastSpot, lastSpot); }
    if (d.copies !== undefined) { copies = d.copies === '1'; press('[data-copies]', (b) => b.dataset.copies === d.copies); }
    if (d.spin) spinPiece();
  };
  options.addEventListener('click', option); head.addEventListener('click', option);
  $('#st-shut').addEventListener('click', () => { if (mode === 'town') choose(null); else if (mode === 'hand') chooseTab(null); else chooseMode('watch'); noTip(); });

  // ---- The card over a tile (after The Sims 4) ----
  function tipFor(b: HTMLElement): void {
    const d = b.dataset; let name = '', note = '', cost = '', run = ''; const facts: string[] = [];
    if (d.item) {
      const it = item(d.item), words = dressed(it, town.style); name = words.name; note = words.note; cost = it.plan ? 'what it builds' : thousands(it.cost); if (it.upkeep) run = `${it.upkeep} a day to run`;
      if (it.homes) facts.push(`Homes for ${it.homes}`); if (it.jobs) facts.push(`${it.jobs} jobs`); if (it.size === 2) facts.push('2 by 2 tiles'); facts.push(...figures({ ...it, upkeep: 0 }));
    } else if (d.piece) { const h = handItem(d.piece); name = h.name; note = NOTES[h.tab]; }
    else if (d.plan) { const p = [...PLANS, ...ownPlans()].find((x) => x.id === d.plan); if (!p) return; name = p.name; note = p.note; }
    else return;
    const art = b.querySelector('img, svg:not(.st-ico)')?.outerHTML ?? '';
    tip.innerHTML = `<div class="st-art">${art}</div><div><h3>${escape(name)}</h3><p class="st-price">${cost ? `${icon('coin')}<b>${cost}</b>` : '<b>Free to build</b>'}<small>${run}</small></p><p>${escape(note)}</p>${facts.length ? `<p class="st-facts">${facts.join('  ·  ')}</p>` : ''}</div>`;
    tip.hidden = false;
    const r = b.getBoundingClientRect(), box = root.getBoundingClientRect(), wide = tip.offsetWidth, x = Math.max(8, Math.min(box.width - wide - 8, r.left - box.left + r.width / 2 - wide / 2));
    tip.style.left = `${x}px`; tip.style.top = `${Math.max(8, r.top - box.top - tip.offsetHeight - 12)}px`; tip.style.setProperty('--at', `${r.left - box.left + r.width / 2 - x}px`);
  }
  function noTip(): void { tip.hidden = true; }
  const under = (e: Event): HTMLElement | null => (e.target as Element).closest<HTMLElement>('button[data-item], button[data-piece], button[data-plan]');
  items.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const b = under(e); if (b) tipFor(b); else noTip(); });
  items.addEventListener('pointerleave', noTip); items.addEventListener('focusout', noTip); items.addEventListener('scroll', noTip);
  items.addEventListener('focusin', (e) => { const b = under(e); if (b?.matches(':focus-visible')) tipFor(b); });
  // The wheel runs along the row of tiles.
  items.addEventListener('wheel', (e) => { if (items.scrollWidth <= items.clientWidth) return; e.preventDefault(); items.scrollLeft += e.deltaY || e.deltaX; }, { passive: false });
  items.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
    // A finger cannot hover: tapping the blue mark reads the card without choosing.
    if ((e.target as Element).closest('.st-i') && (e as PointerEvent).pointerType === 'touch') { if (tip.hidden) tipFor(b); else noTip(); return; }
    if (b.dataset.item) pick(tool?.id === b.dataset.item ? null : item(b.dataset.item));
    if (b.dataset.forget) { keepPlans(ownPlans().filter((p) => p.id !== b.dataset.forget)); chooseTab('Rooms'); return; }
    if (b.dataset.plan) pickPlan(plan?.id === b.dataset.plan ? null : [...PLANS, ...ownPlans()].find((p) => p.id === b.dataset.plan) ?? null);
    if (b.dataset.piece) pickPiece(piece?.id === b.dataset.piece ? null : handItem(b.dataset.piece));
    if (b.dataset.ped) { meet(Number(b.dataset.ped)); following = true; const p = pedNow(); if (p) view.look(p.x, p.z, Math.min(view.far(), 6)); press('[data-ped]', (q) => q === b); pedCard(); }
  });
  info.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button'); if (!b) return;
    if (b.dataset.ask && picked !== null) { const p = pedNow(); if (p && !crowd!.tell(p.id, b.dataset.ask as 'home')) tell(`${p.name} cannot do that right now`); shownPed = ''; pedCard(); return; }
    if (b.id === 'st-follow') { following = !following; pedCard(); return; }
    if (b.id === 'st-other' && beside !== null) { meet(beside); return; }
    if (b.dataset.beside) { beside = Number(b.dataset.beside); shownPed = ''; pedCard(); return; }
    if (b.dataset.social && picked !== null && beside !== null) { const p = pedNow(), other = crowd!.peds.find((q) => q.id === beside); if (p && other && !crowd!.together(p.id, other.id, b.dataset.social as Social)) tell(`${p.name} cannot get to ${other.name} right now`); shownPed = ''; pedCard(); return; }
    if (b.id === 'st-raze') { const it = chosen === null ? undefined : town.buildings.get(chosen); if (it) apply('bulldoze', [{ x: it.x, y: it.y }]); }
    chosen = null; meet(null); info.hidden = true;
  });

  // ---- Building the town ---------------------------------------------------------------------------------
  const did = (step: Step, again: boolean): void => { done.push(step); if (done.length > 60) done.shift(); if (!again) undone.length = 0; };
  function apply(id: string, tiles: Tile[], again = false): void {
    const { plan, theme } = item(id);
    if (plan || theme !== undefined) {
      let n = 0, cost = 0, why = '';
      const was = town.change(() => { if (plan) ({ done: n, cost, why } = develop(town, plan as Stat, tiles)); else n = town.theme(theme!, tiles); });
      if (!n) { tell(why || 'It already looks like that'); return; }
      was.cost = cost; did({ was, again: () => apply(id, tiles, true) }, again);
      tell(why ? `${why}. The rest was not built` : plan ? `${item(id).name}: ${thousands(cost)} spent. Building has begun` : `That area is now ${item(id).name}`);
      view.refresh(); stats(); return;
    }
    const was = town.before(id, tiles), { done: n, cost, why } = town.use(id, tiles);
    if (!n) { if (why) tell(why); return; }
    was.cost = cost; did({ was, again: () => apply(id, tiles, true) }, again);
    if (why) tell(why);
    view.refresh(); stats();
  }
  const undo = (): void => { const last = done.pop(); if (!last) return; if (typeof last.was === 'function') last.was(); else town.undo(last.was); undone.push(last); view.refresh(); stats(); };
  const redo = (): void => { undone.pop()?.again(); };
  /** Streets run in an L; everything else that repeats fills a box. */
  function stretch(it: Item, a: Tile, b: Tile): Tile[] {
    const single = it.size === 2 || !(it.zone || it.plan || it.theme !== undefined || it.id === 'road' || it.id === 'bulldoze' || ['Nature', 'Terrain'].includes(it.group) || ['wheat', 'greens', 'vines'].includes(it.id));
    if (single) return [corner(it, b)];
    const out: Tile[] = [], dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
    if (it.id === 'road') {
      const wide = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y), bend = wide ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
      let { x, y } = a; out.push({ x, y });
      for (const to of [bend, b]) while (x !== to.x || y !== to.y) { x += x === to.x ? 0 : dx; y += y === to.y ? 0 : dy; out.push({ x, y }); }
      return out;
    }
    for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) out.push({ x, y });
    return out;
  }
  /** A four-tile thing is held by its middle, and kept on the map. */
  const corner = (it: Item, t: Tile): Tile => (it.size === 2 ? { x: Math.max(0, Math.min(SIZE - 2, t.x)), y: Math.max(0, Math.min(SIZE - 2, t.y)) } : t);
  const foot = (it: Item, tiles: Tile[]): Tile[] => (it.size === 2 && tiles.length === 1 ? [0, 1, 2, 3].map((i) => ({ x: tiles[0].x + (i % 2), y: tiles[0].y + (i >> 1) })) : tiles);
  function preview(a: Tile, b: Tile): void {
    if (!tool) return;
    const tiles = stretch(tool, a, b), good = tool.theme !== undefined || (tool.id !== 'bulldoze' && tiles.some((t) => !town.blocked(tool!.id, t.x, t.y)));
    view.mark(foot(tool, tiles), good, tiles.length === 1 ? tool : undefined, town.facing(tiles[0].x, tiles[0].y, tool.size));
  }

  // ---- Building by hand: squares an eighth of a tile wide, on three floors --------------------------------
  /** The rooms offered: the player's own first, then those of the town's age, then the rest. */
  const plans = (): Plan[] => { const rank = (p: Plan): number => (p.own ? 0 : p.age === town.style || p.pack === town.style ? 1 : !p.age && !p.pack ? 2 : 3); return [...ownPlans().reverse(), ...PLANS].map((p, i) => [p, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([p]) => p); };
  let plan: Plan | null = null, copying = false;
  /** A plan from above, in lines: walls dark, floors tinted, furniture as blocks. */
  const sketch = (p: Plan): string => { const k = Math.min(52 / p.w, 40 / p.d), x0 = (56 - p.w * k) / 2, y0 = (46 - p.d * k) / 2, floors: string[] = [], lines: string[] = [], blocks: string[] = []; for (const [key, v] of p.edits) { const q = parse(key), x = x0 + q.x * k, y = y0 + q.y * k, id = v.split('|')[0]; if (q.storey) continue; if (q.kind === 'f') floors.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(k + 0.2).toFixed(1)}" height="${(k + 0.2).toFixed(1)}" fill="${{ pool: '#6cc4da', lawn: '#a9cf6a', tiles: '#e6ecec', carpet: '#a9c4d6', paving: '#dcd2ba' }[id] ?? '#ead2ae'}"/>`); else if (q.kind === 'i') { const [w, d] = spanOf(id, Number(v.split('|')[1])); blocks.push(`<rect x="${(x + 0.5).toFixed(1)}" y="${(y + 0.5).toFixed(1)}" width="${(w * k - 1).toFixed(1)}" height="${(d * k - 1).toFixed(1)}" rx="1" fill="${/tree|shrub|pot|olive|blooms/.test(id) ? '#5f9c46' : '#e08a4a'}"/>`); } else if (q.kind === 'w') { const open = !/\|(wall|hedge|fence)$/.test(v), [a, b] = [q.side === 3 ? x + k : x, q.side === 2 ? y + k : y]; lines.push(`<path d="M${a.toFixed(1)} ${b.toFixed(1)}${q.side % 2 ? 'v' : 'h'}${k.toFixed(1)}" stroke="${open ? '#4fb8f5' : v.endsWith('hedge') ? '#5f9c46' : '#44525e'}"/>`); } } return `<svg viewBox="0 0 56 46" aria-hidden="true">${floors.join('')}${blocks.join('')}<g stroke-width="1.8" stroke-linecap="square">${lines.join('')}</g></svg>`; };
  function pickPlan(next: Plan | null): void {
    const need = next && packsIn(next).find((p) => !owns(p)); if (need) { togglePacks(true); return; }
    plan = next; piece = null; copying = false; press('[data-copy]', () => false); view.trace([], true); if (next) meet(null); press('[data-plan]', (b) => b.dataset.plan === plan?.id); canvas.classList.toggle('st-building', !!plan);
    about.innerHTML = plan ? `<b>${escape(plan.name)}</b><span>${plan.note} Click to put it down, R turns it. Free to build.</span>` : '';
  }
  const planEdits = (s: Spot): { edits: Edit[]; x: number; y: number; p: Plan } => { const p = turnedPlan(plan!, turned), x = Math.max(0, Math.min(SIZE * GRID - p.w, Math.round(s.x - p.w / 2))), y = Math.max(0, Math.min(SIZE * GRID - p.d, Math.round(s.y - p.d / 2))); return { edits: laid(p, x, y, storey, (st, a, b, side) => town.made.wall(`w:${st}:${a}:${b}:${side}`) ?? `w:${st}:${a}:${b}:${side}`), x, y, p }; };
  let tab: HandTab | 'Remove' | 'Rooms' | 'Move' | null = null, piece: HandItem | null = null, razing = false, storey = 0, turned = 0, room = true, wallsDown = true, roofs = false;
  /** The paint in hand (0, as made) and the room whose furniture is shown. */
  let dye = 0, roomShown: Room | '' = '';
  interface Spot { x: number; y: number }
  function cut(): void {
    const all: Show = mode === 'hand' ? { storey, low: wallsDown, roofs } : { storey: STOREYS, low: false, roofs: true };
    view.cut(all); view.grid(mode === 'hand' ? storey * STOREY : null); $('#st-storey').textContent = ['Ground', '1st floor', '2nd floor'][storey]; press('#st-walls', () => wallsDown); press('#st-roofs', () => roofs);
  }
  function chooseTab(next: HandTab | 'Remove' | 'Rooms' | 'Move' | null): void {
    plan = null; copying = false; held = null; grabbed = false;
    tab = next; razing = tab === 'Remove'; press('[data-tab]', (b) => b.dataset.tab === tab); options.innerHTML = ''; noTip();
    if (mode !== 'hand') { piece = null; return; }
    title.textContent = tab ?? ''; head.innerHTML = '';
    tray.hidden = !tab; items.innerHTML = '';
    if (razing) { piece = null; about.innerHTML = '<b>Remove</b><span>Click a piece to take it away, or drag a box to clear this floor.</span>'; canvas.classList.add('st-building'); return; }
    if (tab === 'Move') {
      piece = null; canvas.classList.remove('st-building'); about.innerHTML = MOVE_HINT; moveOptions(); return;
    }
    if (tab === 'Rooms') {
      options.innerHTML = '<b>Your own</b><button type="button" data-copy="1" aria-pressed="false">Copy a room</button><b>Facing</b><button type="button" data-spin="1">Turn (R)</button>';
      items.innerHTML = plans().map((p) => { const need = packsIn(p)[0]; return `<button type="button" data-plan="${p.id}">${MARK}${badge(need)}${sketch(p)}<span>${escape(p.name)}</span></button>${p.own ? `<button type="button" class="st-forget" data-forget="${p.id}" aria-label="Forget ${escape(p.name)}" title="Forget this copy">×</button>` : ''}`; }).join(''); items.scrollLeft = 0; pickPlan(null); return;
    }
    const mine = (h: HandItem): number => (h.age && h.age === town.style) || (h.pack && h.pack === town.style) ? 0 : h.age ? 2 : 1, found = HAND.filter((h) => h.tab === tab && (tab !== 'Furniture' || !roomShown || inRoom(h.value, roomShown))).map((h, i) => [h, i] as const).sort((a, b) => mine(a[0]) - mine(b[0]) || a[1] - b[1]).map(([h]) => h); paintPictures(found.map((h) => h.model));
    if (tab === 'Walls') options.innerHTML = `<b>Drag</b><button type="button" data-shape="room" aria-pressed="${room}">A room</button><button type="button" data-shape="line" aria-pressed="${!room}">One wall</button>`;
    if (tab === 'Furniture' || tab === 'Garden') options.innerHTML = `<b>Facing</b><button type="button" data-spin="1">Turn (R)</button>${swatches()}`;
    // Furniture is sorted by the room it goes in, as in the buy mode of The Sims.
    if (tab === 'Furniture') head.innerHTML = (['', ...ROOMS] as const).map((r) => `<button type="button" data-room="${r}" aria-pressed="${roomShown === r}">${r || 'All'}</button>`).join('');
    items.innerHTML = found.map((h) => `<button type="button" data-piece="${h.id}" aria-label="${escape(h.name)}">${MARK}${badge(h.pack)}${image(h.model)}</button>`).join(''); items.scrollLeft = 0;
    pickPiece(found[0] ?? null);
  }
  const NOTES: Record<HandTab, string> = { Walls: 'Drag from corner to corner.', Doors: 'Click a wall to put it in.', Floors: 'Drag to lay it.', Roofs: 'Drag over the rooms it covers. It sits on this floor’s walls.', Furniture: 'Click to place it.', Garden: 'Click to place it.' };
  function pickPiece(next: HandItem | null): void {
    if (next?.pack && !owns(next.pack)) { togglePacks(true); return; }
    piece = next; plan = null; copying = false; view.trace([], true); if (next) meet(null); press('[data-piece]', (b) => b.dataset.piece === piece?.id); canvas.classList.toggle('st-building', !!piece || razing);
    about.innerHTML = piece ? `<b>${piece.name}</b><span>${NOTES[piece.tab]} Free to build.</span>` : '';
    if (piece?.tab === 'Roofs' && !roofs) { roofs = true; cut(); }
    paintChosen();
  }
  const thingName = (id: string): string => `thing:${id}${dye && paintable(id) ? `:${dye}` : ''}`;
  const swatches = (): string => `<b class="st-paint">Colour</b><span class="st-swatches" role="group" aria-label="Colour">${[['As made', ''], ...SWATCHES].map(([name, colour], i) => `<button type="button" data-dye="${i}" aria-pressed="${dye === i}" title="${name}" aria-label="${name}"${colour ? ` style="--c:${colour}"` : ''}></button>`).join('')}</span>`;
  /** The chosen tile wears the paint in hand, and the swatches show only for what can be painted. */
  function paintChosen(): void {
    const can = !!piece && (piece.tab === 'Furniture' || piece.tab === 'Garden') && paintable(piece.value);
    for (const e of options.querySelectorAll<HTMLElement>('.st-paint, .st-swatches')) e.hidden = !can;
    const img = piece && items.querySelector<HTMLImageElement>(`[data-piece="${piece.id}"] img`);
    if (img && piece && (piece.tab === 'Furniture' || piece.tab === 'Garden')) { const name = thingName(piece.value); paintPictures([name]); img.src = pictures.get(name)!; }
  }

  // ---- Moving what already stands, as with the hand of The Sims --------------------------------------------
  let held: string | null = null, grabbed = false, copies = false;
  const MOVE_HINT = '<b>Move</b><span>Drag a thing, or click to pick it up and again to put it down. R turns it.</span>';
  function moveOptions(): void {
    options.innerHTML = `<b>Hand</b><button type="button" data-copies="0" aria-pressed="${!copies}">Move</button><button type="button" data-copies="1" aria-pressed="${copies}">Copy</button><button type="button" data-spin="1">Turn (R)</button>${swatches()}`;
    paintChosen();
  }
  /** The thing under a spot on this floor: the smallest first, so that a chair comes before the rug it stands on. */
  function thingAt(s: Spot): [key: string, value: string] | null {
    const c = cell(s); let best: [string, string] | null = null, least = 1e9;
    for (const [key, value] of town.made.all) {
      const p = parse(key); if (p.kind !== 'i' || p.storey !== storey) continue;
      const v = value.split('|'), [w, d] = spanOf(v[0], Number(v[1])), size = v[0] === 'rug' ? 100 : w * d;
      if (c.x >= p.x && c.y >= p.y && c.x < p.x + w && c.y < p.y + d && size < least) { least = size; best = [key, value]; }
    }
    return best;
  }
  /** Takes hold of the thing at a spot: it becomes the piece in hand, turned and painted as it was. */
  function pickUp(s: Spot): boolean {
    const found = thingAt(s); if (!found) return false;
    const [id, q, colour] = found[1].split('|');
    held = found[0]; piece = handItem(`i-${id}`); turned = Number(q); dye = Number(colour ?? 0); canvas.classList.add('st-building');
    moveOptions(); about.innerHTML = `<b>${piece.name}</b><span>${copies ? 'A copy is in your hand' : 'In your hand'}. R turns it, Esc lets go.</span>`;
    return true;
  }
  function letGo(): void { held = null; grabbed = false; piece = null; if (tab === 'Move') { canvas.classList.remove('st-building'); about.innerHTML = MOVE_HINT; moveOptions(); } view.trace([], true); }
  function drop(s: Spot): void {
    const [[key, value]] = edits(s, s, true); if (!held || !key) return;
    if (!town.open(Math.floor(parse(key).x / GRID), Math.floor(parse(key).y / GRID))) { tell('That needs open ground'); return; }
    if (key !== held && town.made.all.has(key)) { tell('Something is there already'); return; }
    if (town.made.all.get(key) !== value) make(copies || key === held ? [[key, value]] : [[held, null], [key, value]]);
    if (!copies) letGo();
  }
  const spinPiece = (): void => { turned = (turned + 1) % 4; if (lastSpot) handPreview(lastSpot, lastSpot); };
  $('#st-hand').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
    if (b.dataset.tab) chooseTab(tab === b.dataset.tab ? null : (b.dataset.tab as HandTab | 'Rooms' | 'Remove'));
    if (b.dataset.storey) { storey = Math.max(0, Math.min(STOREYS - 1, storey + Number(b.dataset.storey))); cut(); }
    if (b.id === 'st-walls') { wallsDown = !wallsDown; cut(); } if (b.id === 'st-roofs') { roofs = !roofs; cut(); }
  });
  const height = (): number => storey * STOREY;
  /** Where the pointer is, in squares and parts of them. */
  const spotAt = (x: number, y: number): Spot | null => { const p = view.pointAt(x, y, height()); return p && { x: p.x * GRID, y: p.z * GRID }; };
  const cell = (s: Spot): Spot => ({ x: Math.floor(s.x), y: Math.floor(s.y) });
  type Edge = { x: number; y: number; side: 0 | 1 };
  /** The wall nearest to a spot, among the four sides of its square and the squares around, or null. */
  function wallAt(s: Spot): string | null {
    const c = cell(s); let best: string | null = null, least = razing ? 0.6 : 1.2;
    for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) for (const side of [0, 1]) {
      const x = c.x + dx, y = c.y + dy, far = Math.hypot(s.x - (side ? x : x + 0.5), s.y - (side ? y + 0.5 : y)), key = far < least ? town.made.wall(`w:${storey}:${x}:${y}:${side}`) : null;
      if (key) { least = far; best = key; }
    }
    return best;
  }
  function edges(a: Spot, b: Spot): Edge[] {
    const x0 = Math.round(a.x), y0 = Math.round(a.y), x1 = Math.round(b.x), y1 = Math.round(b.y), out: Edge[] = [];
    const across = (y: number): void => { for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x++) out.push({ x, y, side: 0 }); }, down = (x: number): void => { for (let y = Math.min(y0, y1); y < Math.max(y0, y1); y++) out.push({ x, y, side: 1 }); };
    if (room && x0 !== x1 && y0 !== y1) { across(y0); across(y1); down(x0); down(x1); } else if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) across(y0); else down(x0);
    return out;
  }
  const block = (a: Spot, b: Spot): { x: number; y: number; w: number; d: number } => { const p = cell(a), q = cell(b), x = Math.min(p.x, q.x), y = Math.min(p.y, q.y); return { x, y, w: Math.min(64, Math.abs(p.x - q.x) + 1), d: Math.min(64, Math.abs(p.y - q.y) + 1) }; };
  /** Everything of this floor in a box, or the one piece under a click. */
  function hitPieces(a: Spot, b: Spot, one: boolean): string[] {
    const r = block(a, b), out: string[] = [], hit = (x: number, y: number, w: number, d: number): boolean => x < r.x + r.w && x + w > r.x && y < r.y + r.d && y + d > r.y;
    const near = one ? wallAt(a) : null;
    const ranks: Record<string, number> = { r: roofs ? 0 : 9, i: 1, w: 2, f: 3 };
    for (const [key, value] of town.made.all) {
      const p = parse(key), v = value.split('|'); if (p.storey - (p.kind === 'r' ? 1 : 0) !== storey || (p.kind === 'r' && !roofs)) continue;
      const [w, d] = p.kind === 'i' ? spanOf(v[0], Number(v[1])) : p.kind === 'r' ? [Number(v[1]), Number(v[2])] : [1, 1];
      if (p.kind === 'w' && one ? key === near : hit(p.x, p.y, w, d)) out.push(key);
    }
    return one ? out.sort((p, q) => ranks[p[0]] - ranks[q[0]]).slice(0, 1) : out;
  }
  function edits(a: Spot, b: Spot, tapped: boolean): Edit[] {
    if (razing) return hitPieces(a, b, tapped).map((k): Edit => [k, null]);
    if (!piece) return [];
    if (piece.tab === 'Walls') return edges(a, b).map((e): Edit => [town.wallKey(storey, e.x, e.y, e.side), piece!.value]);
    if (piece.tab === 'Doors') { const key = wallAt(b), old = key ? town.made.all.get(key)!.split('|') : null; return key && old && old[1] !== 'fence' && old[1] !== 'hedge' ? [[key, `${old[0]}|${piece.value}`]] : []; }
    const r = block(a, b);
    if (piece.tab === 'Roofs') return [[`r:${storey + 1}:${r.x}:${r.y}`, `${piece.value}|${r.w}|${r.d}`]];
    if (piece.tab === 'Floors') { const out: Edit[] = []; for (let y = 0; y < r.d; y++) for (let x = 0; x < r.w; x++) out.push([`f:${storey}:${r.x + x}:${r.y + y}`, piece.value]); return out; }
    const [w, d] = spanOf(piece.value, turned), c = cell(b), x = Math.max(0, c.x - ((w - 1) >> 1)), y = Math.max(0, c.y - ((d - 1) >> 1));
    return [[`i:${storey}:${x}:${y}`, `${piece.value}|${turned}${dye && paintable(piece.value) ? `|${dye}` : ''}`]];
  }
  let lastSpot: Spot | null = null;
  function handPreview(a: Spot, b: Spot, tapped = true): void {
    lastSpot = b;
    if (plan) { const { edits: all, x, y, p } = planEdits(b), good = all.every(([k]) => { const q = parse(k); return town.open(Math.floor(q.x / GRID), Math.floor(q.y / GRID)); }), marks = [{ x: (x + p.w / 2) * CELL, y: height(), z: (y + p.d / 2) * CELL, w: p.w * CELL, d: p.d * CELL }]; for (const [k, v] of p.edits) { const q = parse(k); if (q.storey || q.kind !== 'w' || !/\|(wall|hedge)$/.test(v)) continue; const up = q.side % 2, a = x + q.x + (q.side === 3 ? 1 : 0), c = y + q.y + (q.side === 2 ? 1 : 0); marks.push({ x: (a + (up ? 0 : 0.5)) * CELL, y: height(), z: (c + (up ? 0.5 : 0)) * CELL, w: up ? 0.035 : CELL, d: up ? CELL : 0.035 }); } view.trace(marks, good); return; }
    if (copying) { const r = block(a, b); view.trace([{ x: (r.x + r.w / 2) * CELL, y: height(), z: (r.y + r.d / 2) * CELL, w: r.w * CELL, d: r.d * CELL }], true); return; }
    const y = height(), list = edits(a, b, tapped), boxes: { x: number; y: number; z: number; w: number; d: number }[] = [];
    let ghost: Parameters<StreetView['trace']>[2];
    for (const [key, value] of list) {
      if (!key) continue;
      const p = parse(key), v = (value ?? town.made.all.get(key) ?? '').split('|');
      if (p.kind === 'w') { const x = p.x + (p.side === 3 ? 1 : 0), z = p.y + (p.side === 2 ? 1 : 0), up = p.side % 2; boxes.push({ x: (x + (up ? 0 : 0.5)) * CELL, y, z: (z + (up ? 0.5 : 0)) * CELL, w: up ? 0.04 : CELL, d: up ? CELL : 0.04 }); }
      else { const [w, d] = p.kind === 'i' ? spanOf(v[0], Number(v[1])) : p.kind === 'r' ? [Number(v[1]), Number(v[2])] : [1, 1]; boxes.push({ x: (p.x + w / 2) * CELL, y, z: (p.y + d / 2) * CELL, w: w * CELL, d: d * CELL }); if (p.kind === 'i' && value) ghost = { model: `thing:${v[0]}${v[2] ? `:${v[2]}` : ''}`, x: p.x + w / 2, y, z: p.y + d / 2, turn: Number(v[1]) }; }
    }
    // Before a drag, a dot shows the corner a wall will start from.
    if (!razing && piece?.tab === 'Walls' && !boxes.length) boxes.push({ x: Math.round(b.x) * CELL, y, z: Math.round(b.y) * CELL, w: 0.05, d: 0.05 });
    view.trace(boxes, !razing && list.every(([k]) => k && town.open(Math.floor(parse(k).x / GRID), Math.floor(parse(k).y / GRID))), ghost);
  }
  function make(list: Edit[], again = false): void {
    const was = town.build(list);
    if (!was) { if (list.length || piece?.tab === 'Doors') tell(piece?.tab === 'Doors' ? 'Doors and windows go into a wall: click one' : 'That needs open ground, clear of streets and buildings'); return; }
    did({ was, again: () => make(list, true) }, again); view.refresh(); stats();
    // People about come to try what has just been put down.
    let tried = 0; for (const [key, value] of list) if (value !== null && tried < 3 && crowd?.notice(key)) tried++;
  }

  // ---- Pointer: one finger or the left button builds, two fingers or the right button move ---------------
  const fingers = new Map<number, { x: number; y: number }>();
  let from: Tile | null = null, to: Tile | null = null, start: Spot | null = null, moving = false, moved = 0, spread = 0;
  const byHand = (): boolean => mode === 'hand' && (!!piece || razing || !!plan || copying), clearMarks = (): void => { if (mode === 'hand') view.trace([], true); else view.mark([], true); };
  const middle = (): { x: number; y: number; d: number } => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = fingers.size > 1 ? 99 : 0;
    if (!sheet.hidden) toggleSheet(false); if (!packs.hidden) togglePacks(false); noTip(); explainAt(null); pop(null);
    if (fingers.size === 2) { from = to = start = null; moving = true; spread = middle().d; clearMarks(); return; }
    // The hand takes hold of whatever is under it; on bare ground it moves the map instead.
    if (mode === 'hand' && tab === 'Move' && !held && e.button === 0) { const s = spotAt(e.clientX, e.clientY); if (s && pickUp(s)) { moving = false; grabbed = true; start = s; handPreview(s, s); return; } }
    moving = !(tool || byHand()) || e.button > 0;
    if (!moving && byHand()) { start = spotAt(e.clientX, e.clientY); if (start) handPreview(start, start); return; }
    from = to = moving ? null : view.tileAt(e.clientX, e.clientY);
    if (from) preview(from, from);
  });
  canvas.addEventListener('pointermove', (e) => {
    const held = fingers.get(e.pointerId);
    if (!held) {
      if (e.pointerType !== 'mouse') return;
      if (byHand()) { const s = spotAt(e.clientX, e.clientY); if (s) handPreview(s, s); else clearMarks(); }
      else if (tool) { const t = view.tileAt(e.clientX, e.clientY); if (t) preview(t, t); else clearMarks(); }
      return;
    }
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size === 2) {
      const was = middle(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const now = middle(); following = false;
      view.pan(now.x - was.x, now.y - was.y); if (now.d > 10 && spread > 10) view.zoom(spread / now.d, now.x, now.y); spread = now.d; return;
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (moving) { if (moved > 4) { following = false; view.pan(dx, dy); } return; }
    if (start) { const s = spotAt(e.clientX, e.clientY); if (s) handPreview(start, s, moved <= 6); return; }
    const t = view.tileAt(e.clientX, e.clientY);
    if (from && t && (t.x !== to?.x || t.y !== to?.y)) { to = t; preview(from, t); }
  });
  const lift = (e: PointerEvent): void => {
    if (!fingers.delete(e.pointerId)) return;
    const a = from, b = to, s = start, tapped = moving && moved <= 4 && e.button === 0 && e.type === 'pointerup';
    from = to = start = null;
    // The finger left after a pinch goes on moving the map, and never builds.
    if (fingers.size) return;
    clearMarks();
    if (s && e.type === 'pointerup') { const end = spotAt(e.clientX, e.clientY); if (end && copying) { const r = block(s, end), kept = copied(town.made.all, r.x, r.y, r.w, r.d, storey, `My room ${ownPlans().length + 1}`); if (!kept) tell('Nothing built by hand is in that box'); else { if (!keepPlans([...ownPlans(), kept])) tell('This browser is not keeping copies'); chooseTab('Rooms'); pickPlan(kept); tell(`${kept.name} is copied. Click to put another one down`); } } else if (end && plan) make(planEdits(end).edits); else if (end && tab === 'Move') { if (!(grabbed && moved <= 6)) drop(end); grabbed = false; if (held) handPreview(end, end); } else if (end) make(edits(s, end, moved <= 6)); }
    else if (a && b && tool && e.type === 'pointerup') apply(tool.id, stretch(tool, a, b));
    else if (tapped) tap(e.clientX, e.clientY);
    moving = false;
  };
  /** A click with no tool: meet someone, send them somewhere, or look at a building. */
  function tap(x: number, y: number): void {
    const someone = view.pedAt(x, y);
    if (someone !== null && someone !== undefined && someone !== picked) { if (pedNow()) { beside = someone; shownPed = ''; pedCard(); } else meet(someone); return; }
    const spot = view.pointAt(x, y);
    if (picked !== null && spot) { const p = pedNow(); if (p && !crowd!.send(picked, spot.x, spot.z)) tell(`${p.name} cannot get there`); pedCard(); return; }
    const t = view.tileAt(x, y), at: Building | undefined = t ? town.buildingAt(t.x, t.y) : undefined;
    chosen = at?.id ?? null; info.dataset.shown = ''; describe();
  }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', () => { if (!fingers.size) clearMarks(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0032), following ? undefined : e.clientX, following ? undefined : e.clientY); }, { passive: false });
  $('#st-eye').addEventListener('click', (e) => {
    const d = (e.target as Element).closest<HTMLElement>('button')?.dataset; if (!d) return;
    // Watching and building are the top bar's "Edit this world", so the two always agree.
    if (d.face) { if (d.face !== way) document.getElementById('way-edit')?.click(); return; }
    if (d.eye === 'left' || d.eye === 'right') view.turn(d.eye === 'left' ? -Math.PI / 4 : Math.PI / 4); else if (d.eye) view.zoom(d.eye === 'in' ? 0.8 : 1.25);
  });
  // ---- The watch corners ----
  $('#st-peoplebtn').addEventListener('click', () => chooseMode(mode === 'people' ? 'watch' : 'people'));
  for (const id of ['#st-moodlets', '#st-portrait']) $(id).addEventListener('click', (e) => { if (id === '#st-portrait' || (e.target as Element).closest('button')) toggleHall(true); });
  // Ahead of the map's own shortcuts while Street is open.
  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    if (!active || (target !== document.body && !root.contains(target))) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) { if (e.key === 'Enter' || e.key === 'Escape') target.blur(); if (target !== timeBar || /^(Arrow|Home|End|Page)/.test(e.key)) return; }
    const key = e.key.toLowerCase(), step = 60;
    if (e.ctrlKey || e.metaKey) { if (way === 'play') return; if (key === 'z' && !e.shiftKey) undo(); else if (key === 'y' || key === 'z') redo(); else return; }
    else if (key === 'escape') { if (held) letGo(); else if (!cheat.hidden) explainAt(null); else if (root.querySelector('.st-now-open, .st-more-open')) pop(null); else if (!sheet.hidden) toggleSheet(false); else if (!packs.hidden) togglePacks(false); else if (!hall.hidden) toggleHall(false); else if (tool) pick(null); else if (piece) pickPiece(null); else if (plan || copying) pickPlan(null); else if ($<HTMLInputElement>('#st-find').value) choose(null); else if (group) choose(null); else if (tab) chooseTab(null); else if (root.classList.contains('st-bare')) bare(false); else { chosen = null; meet(null); info.hidden = true; } }
    else if (key === ' ' && target.tagName !== 'BUTTON') pace(speed ? 0 : 1);
    else if (key === 'r' && mode === 'hand') spinPiece();
    else if (key === 'h') bare(!root.classList.contains('st-bare'));
    else if (key === 'm') $('#st-mapped').click();
    else if (mode === 'town' && /^[1-9]$/.test(key) && GROUPS[Number(key) - 1]) choose(group === GROUPS[Number(key) - 1] ? null : GROUPS[Number(key) - 1]);
    else if (mode === 'hand' && (key === 'pageup' || key === 'pagedown')) { storey = Math.max(0, Math.min(STOREYS - 1, storey + (key === 'pageup' ? 1 : -1))); cut(); }
    else if (key === 'q') view.turn(-Math.PI / 8); else if (key === 'e') view.turn(Math.PI / 8);
    else if (key === '+' || key === '=') view.zoom(0.85); else if (key === '-') view.zoom(1.18);
    else if (key === 'arrowleft' || key === 'a') view.pan(step, 0); else if (key === 'arrowright' || key === 'd') view.pan(-step, 0);
    else if (key === 'arrowup' || key === 'w') view.pan(0, step); else if (key === 'arrowdown' || key === 's') view.pan(0, -step);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  /** Hides everything but the town, for looking and for pictures. */
  function bare(on: boolean): void { root.classList.toggle('st-bare', on); $('#st-back').hidden = !on; if (on) { toggleSheet(false); togglePacks(false); toggleHall(false); } }
  $('#st-hide').addEventListener('click', () => bare(true)); $('#st-back').addEventListener('click', () => bare(false));
  $('#st-photo').addEventListener('click', async () => {
    const picture = await view.photo(); if (!picture) { tell('The picture did not come out. Try again'); return; }
    const link = document.createElement('a'), url = URL.createObjectURL(picture); link.href = url; link.download = `${town.name.replace(/[^\w-]+/g, '-') || 'town'}.png`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); toggleSheet(false);
  });
  // ---- Clocks, menu, packs, saving -----------------------------------------------------------------------
  function pace(next: number): void { speed = next; press('[data-speed]', (b) => Number(b.dataset.speed) === speed); run(); now(); }
  function run(): void {
    window.clearInterval(days); days = 0;
    if (active && speed && !document.hidden) days = window.setInterval(() => { const was = town.civic.season(town); town.step(); view.refresh(); if (town.civic.season(town) !== was) view.light(hour, town.civic.season(town)); stats(); if (town.day % 12 === 0) save(); }, PACE[speed]);
    if (active && !document.hidden && !beat) { lastBeat = performance.now(); beat = requestAnimationFrame(live); }
  }
  let beat = 0, lastBeat = 0, wasNear = false;
  /** People and the sun, about thirty times a second, and only while there is something to see. */
  function live(): void {
    const now = performance.now(); beat = 0; if (!active || document.hidden) return;
    beat = requestAnimationFrame(live);
    const gone = Math.min(0.1, (now - lastBeat) / 1000); if (gone < 0.03) return; lastBeat = now;
    look();
    if (!speed) return;
    if (passing) setHour(hour + (gone * speed * 24) / ROUND, 'clock');
    const near = view.far() < 40, time = gone * [0, 1, 1.6, 2.4][speed], out = crowd?.figures() ?? [];
    traffic?.step(time, hour, out); if (near || wasNear) view.movers(near ? [...(traffic?.movers() ?? []), ...(crowd?.dogs() ?? [])] : []);
    if (!crowd) { wasNear = near; return; }
    // From high up nobody can be made out, so nobody is drawn; they still go about their day.
    crowd.step(time, hour); if (near || wasNear) view.people(near ? [...crowd.figures(), ...(traffic?.figures() ?? [])] : [], picked); wasNear = near;
    const p = pedNow(); if (p && following) view.look(p.x, p.z);
    if (picked !== null) pedCard();
    if (mode === 'people' && now - listed > 4000 && !items.matches(':hover')) { listed = now; list(); }
  }
  $('#st-speed').addEventListener('click', (e) => { const s = (e.target as Element).closest<HTMLElement>('button')?.dataset.speed; if (s) pace(Number(s)); });
  $('#st-undo').addEventListener('click', undo); $('#st-redo').addEventListener('click', redo);
  $('#st-money').addEventListener('click', () => { town.free = !town.free; town.version++; stats(); });
  nameBox.addEventListener('change', () => { town.name = nameBox.value.trim() || 'New town'; nameBox.value = town.name; town.version++; save(); });
  $('#st-hints .st-close').addEventListener('click', () => { $('#st-hints').hidden = true; });
  let site: Site = 'temperate', style = '', asked: 'wild' | 'sample' = 'wild';
  function toggleSheet(on: boolean): void { sheet.hidden = !on; $('#st-sure').hidden = true; $('#st-menu').setAttribute('aria-expanded', String(on)); if (on) { togglePacks(false); toggleHall(false); void listCities(); } }
  $('#st-menu').addEventListener('click', () => toggleSheet(!!sheet.hidden));
  function togglePacks(on: boolean): void {
    packs.hidden = !on; $('#st-pack').setAttribute('aria-expanded', String(on)); if (!on) return;
    toggleSheet(false); toggleHall(false); paintPictures(PACKS.flatMap((p) => p.show));
    packs.innerHTML = `<button type="button" class="st-close" aria-label="Close">×</button><h3>Supporter packs</h3><p>Building, zones, people, time of day and building by hand are free, and stay free. Packs are extra looks, for anyone who wants to back the project.</p>${PACKS.map((p) => `<article><div class="st-shots">${p.show.map(image).join('')}</div><h3>${p.name}</h3><p>${p.note}</p><ul>${p.inside.map((i) => `<li>${i}</li>`).join('')}</ul>${!p.shop ? '<p class="st-tip">Being tested, so it is open to everyone for now.</p>' : owns(p.id) ? '<p class="st-tip">It is yours. Thank you for the support!</p>' : `<p><a href="${escape(p.shop)}" target="_blank" rel="noopener">Support the team and get it</a></p><form data-pack="${p.id}"><input name="code" aria-label="Code from the shop" placeholder="Code from the shop" autocomplete="off"><button>Open it</button></form>`}</article>`).join('')}`;
  }
  $('#st-pack').addEventListener('click', () => togglePacks(!!packs.hidden));
  packs.addEventListener('click', (e) => { if ((e.target as Element).closest('.st-close')) togglePacks(false); });
  packs.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target as HTMLFormElement, id = f.dataset.pack!; if (await redeem(id, String(new FormData(f).get('code')))) { togglePacks(true); chooseMode(mode); } else tell('That code does not open this pack'); });
  sheet.addEventListener('click', (e) => {
    const d = (e.target as HTMLElement).dataset;
    if (d.site) { site = d.site as Site; press('[data-site]', (b) => b.dataset.site === site); }
    if (d.look !== undefined) { if (d.look && !ageOf(d.look) && !owns(d.look)) { togglePacks(true); return; } style = d.look; press('[data-look]', (b) => b.dataset.look === style); if (style === 'east' && site === 'temperate') { site = 'mediterranean'; press('[data-site]', (b) => b.dataset.site === site); } }
    if (d.new) { asked = d.new as typeof asked; $('#st-sure b').textContent = town.name; $('#st-sure').hidden = false; }
    if (d.sure) { if (d.sure === 'yes') { const seed = 1 + Math.floor(Math.random() * 9999), next = asked === 'wild' ? Town.wild(site, seed) : Town.sample(site, seed, style); next.style = style; open(next); chooseMode(mode); if (asked === 'wild') { showMap(false); $('#st-hints').hidden = false; } } toggleSheet(false); }
  });
  $('#st-export').addEventListener('click', () => {
    const link = document.createElement('a'), url = URL.createObjectURL(new Blob([town.save()], { type: 'application/json' }));
    link.href = url; link.download = `${town.name.replace(/[^\w-]+/g, '-') || 'town'}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const file = $<HTMLInputElement>('#st-file');
  $('#st-import').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => { const f = file.files?.[0]; file.value = ''; if (!f) return; try { open(Town.load(await f.text())); toggleSheet(false); } catch { tell('That file is not a saved town'); } });
  document.addEventListener('visibilitychange', () => { if (active && document.hidden) save(); run(); });
  window.addEventListener('pagehide', () => { if (active) save(); });
  new ResizeObserver(() => { if (active) view.resize(); }).observe(canvas);

  let started = false, toured = false;
  return (on, next) => {
    active = on; root.hidden = !on;
    if (!on) { save(); keepHour(); run(); return; }
    view.resize();
    if (!started) {
      started = true; nameBox.value = town.name; view.show(town); view.look(28, 32, innerWidth < 760 ? 34 : 28);
      wear();
      timeBar.value = String(hour); setHour(hour, 'hand'); press('#st-pass', () => passing);
      invite().catch((error: unknown) => console.warn('Street: the peds did not load', error));
    }
    if (next === 'edit' && $('#st-hints').hidden && mapCard.hidden && innerWidth >= 1000 && !toured) showMap(true); toured = true;
    pace(speed); stats(); setWay(next); if (!at) void findPlace(); void answerVisit();
  };
}
