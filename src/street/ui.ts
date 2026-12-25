/** Street mode's page: the bar along the bottom, the cards, the pointer and the clocks around a town (docs/STREET.md). */
import './street.css';
import { AGES, ageOf } from './ages.ts';
import { GROUPS, ITEMS, SITES, dressed, item, offered, role, type Group, type Item, type Site } from './catalog.ts';
import { Crowd, NEEDS, looksFor, type Ped } from './crowd.ts';
import { daylight } from './look.ts';
import { CELL, GRID, STOREY, STOREYS, parse, type Edit, type Show } from './made.ts';
import { PACKS, owns, packOf, redeem } from './packs.ts';
import { Peds, type PedPack } from './peds.ts';
import { HAND, HAND_TABS, handItem, spanOf, type HandItem, type HandTab } from './pieces.ts';
import { PLANS, copied, keepPlans, laid, ownPlans, packsIn, turned as turnedPlan, type Plan } from './rooms.ts';
import { LAWS, TAXES, pleaNow, pleaText } from './civic.ts';
import { placeOf, placesAt } from './places.ts';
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
const HINTS = ['Pick Roads and drag to lay a street', 'Pick Zones and paint homes beside it', 'Add shops, offices or industry for jobs', 'Add a wind turbine and a water tower', 'Open By hand to build a house wall by wall, or drop in a whole room', 'Click someone in the street to tell them where to go', 'Pick another age under Zones to send the town back in time', 'Open the town hall for taxes, by-laws and what people ask for'];
const ICONS: Partial<Record<Group, string>> = { Zones: 'house0', Services: 'school', Utilities: 'windmill', Parks: 'playground', 'City art': 'plaza', Farm: 'farm', Nature: 'leaf1' };
const TABS: Record<HandTab, string> = { Walls: 'wall:brick:wall:4', Doors: 'wall:cream:door:1', Floors: 'floor:oak:3', Roofs: 'roof:red:6:5', Furniture: 'thing:sofa', Garden: 'thing:tree' };
const RING: Record<string, string> = { Roads: '#8b95a1', Zones: '#5fc84a', Services: '#f08a4b', Utilities: '#ffc23a', Parks: '#38bfa0', 'City art': '#e86aa0', Farm: '#c9a23a', Nature: '#4fa64a', Terrain: '#4fb8f5', Bulldoze: '#ff7a5c', Walls: '#f08a4b', Doors: '#38bfa0', Floors: '#c9a23a', Roofs: '#e0604a', Furniture: '#8f7ae0', Garden: '#4fa64a', Remove: '#ff7a5c' };
const DRAWN: Record<string, string> = {
  road: '<path d="M14 40 22 6h12l8 34z" fill="#6b6862" stroke="#1c4a6e" stroke-width="2"/><path d="M28 9v6m0 5v7m0 5v7" stroke="#f3e8c4" stroke-width="2.6"/>',
  bulldoze: '<path d="M8 25h7l3-11h13l4 11h6v7H8z" fill="#e0a63c" stroke="#1c4a6e" stroke-width="2"/><path d="M21 17h8l2 8H19z" fill="#8fb0b4"/><rect x="7" y="31" width="32" height="9" rx="4.5" fill="#4a4640" stroke="#1c4a6e" stroke-width="2"/><path d="M41 21q6 9 8 19h-8z" fill="#b9ad97" stroke="#1c4a6e" stroke-width="2"/>',
  grass: '<rect x="7" y="8" width="42" height="31" rx="8" fill="#93ad5a" stroke="#1c4a6e" stroke-width="2"/><path d="M17 28l3-8 3 8m8 2 3-9 3 9" stroke="#55702f" stroke-width="2.4" fill="none"/>',
  water: '<rect x="7" y="8" width="42" height="31" rx="8" fill="#6fa5b0" stroke="#1c4a6e" stroke-width="2"/><path d="M14 20q5-5 10 0t10 0 9 0M14 29q5-5 10 0t10 0 9 0" stroke="#e3f0ee" stroke-width="2.4" fill="none"/>',
  sand: '<rect x="7" y="8" width="42" height="31" rx="8" fill="#e0c48c" stroke="#1c4a6e" stroke-width="2"/><g fill="#a98548"><circle cx="19" cy="19" r="1.6"/><circle cx="32" cy="17" r="1.6"/><circle cx="26" cy="27" r="1.6"/><circle cx="38" cy="29" r="1.6"/><circle cx="16" cy="31" r="1.6"/></g>',
};
const drawn = (name: string): string => `<svg viewBox="0 0 56 46" aria-hidden="true">${DRAWN[name]}</svg>`;
const thousands = (n: number): string => Math.round(n).toLocaleString('en');
const escape = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const clock12 = (h: number): string => { const m = Math.floor((h % 1) * 4) * 15, q = Math.floor(h) % 24; return `${q % 12 || 12}:${String(m).padStart(2, '0')} ${q < 12 ? 'am' : 'pm'}`; };
type Mode = 'town' | 'hand' | 'people';
/** The coloured views: their names, what the two ends mean, and their colours from low to high. */
const VIEWS: Record<Survey, [name: string, low: string, high: string, from: string, to: string]> = {
  mood: ['Mood', 'Unhappy', 'Happy', '#e0503c', '#4fc04a'], learning: ['Learning', 'None', 'Close by', '#e9e4d6', '#8a63d2'], health: ['Health', 'None', 'Close by', '#e9e4d6', '#e0508a'], safety: ['Safety', 'None', 'Close by', '#e9e4d6', '#2f7fe0'],
  fun: ['Fun', 'None', 'Close by', '#e9e4d6', '#f0952a'], smoke: ['Smoke', 'Clear', 'Thick', '#d3ecd9', '#7a5a4a'], streets: ['Room to grow', 'Too far', 'By a street', '#e0705c', '#5fc84a'],
};
const channels = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const NEED_NAMES = { rest: 'Rest', food: 'Food', fun: 'Fun', company: 'Company' };
const STYLES = [{ id: '', name: 'Today' }, ...AGES, ...PACKS];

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
  const round = (kind: string, name: string, pic = ''): string => `<button type="button" data-${kind}="${name}" aria-pressed="false" style="--ring:${RING[name]}"><span class="st-pic">${pic}</span><em>${name}</em></button>`;
  root.innerHTML = `
    <canvas id="st-canvas" tabindex="0" aria-label="The town. Drag to build with the chosen tool, or to move when none is chosen."></canvas>
    <div class="st-card" id="st-hints"><button type="button" class="st-close" aria-label="Close first steps">×</button><h3>First steps</h3><ol>${HINTS.map((h) => `<li>${h}</li>`).join('')}</ol><p>Right-drag moves the map, the wheel zooms, Q and E turn it, 1 to 9 pick a tool, H hides the buttons. On a phone use two fingers.</p></div>
    <div id="st-advice" role="status" hidden></div>
    <div class="st-card" id="st-info" hidden></div>
    <button type="button" id="st-back" class="st-card" hidden>Show the buttons</button>
    <div class="st-card" id="st-map"><div class="st-chart"><canvas width="${SIZE}" height="${SIZE}" role="img" aria-label="Map of the town. Click to go there."></canvas><i id="st-here"></i></div><div class="st-views" role="group" aria-label="Coloured views"><button type="button" data-view="" aria-pressed="true">Plain</button>${Object.entries(VIEWS).map(([id, v]) => `<button type="button" data-view="${id}" aria-pressed="false">${v[0]}</button>`).join('')}</div><p id="st-key" hidden></p></div>
    <div id="st-eye" role="group" aria-label="View"><button type="button" id="st-mapped" aria-label="Map and coloured views" title="Map and coloured views" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg></button><button type="button" data-eye="left" aria-label="Turn left">⟲</button><button type="button" data-eye="right" aria-label="Turn right">⟳</button><button type="button" data-eye="in" aria-label="Zoom in">+</button><button type="button" data-eye="out" aria-label="Zoom out">−</button></div>
    <div class="st-card" id="st-sheet" hidden>
      <h3>New town</h3>
      <div class="st-sites" role="group" aria-label="Where">${Object.entries(SITES).map(([id, s], i) => `<button type="button" data-site="${id}" aria-pressed="${!i}">${s.name}</button>`).join('')}</div>
      <div class="st-sites" role="group" aria-label="Age and style">${STYLES.map((p, i) => `<button type="button" data-look="${p.id}" aria-pressed="${!i}">${p.name}</button>`).join('')}</div>
      <p><button type="button" class="st-main" data-new="wild">Empty land</button> <button type="button" class="st-main" data-new="sample">Finished town</button></p>
      <p id="st-sure" hidden>This replaces <b></b>. <button type="button" data-sure="yes">Replace it</button> <button type="button" data-sure="no">Keep it</button></p>
      <h3>A town on the world’s map</h3>
      <form id="st-places"><input id="st-city" list="st-cities" autocomplete="off" aria-label="City"><datalist id="st-cities"></datalist> <button>Go there</button></form>
      <p class="st-tip" id="st-when"></p><div class="st-sites" id="st-towns" role="group" aria-label="Your towns"></div>
      <h3>This town</h3>
      <p>Saved in this browser as you build.</p><p><button type="button" id="st-photo">Take a picture</button> <button type="button" id="st-hide">Hide the buttons</button></p><p><button type="button" id="st-export">Save a copy</button> <button type="button" id="st-import">Open a copy</button><input id="st-file" type="file" accept=".json,application/json" hidden></p>
    </div>
    <div class="st-card" id="st-packs" hidden></div>
    <div class="st-card" id="st-hall" role="dialog" aria-label="Town hall" hidden></div>
    <div id="st-bottom">
      <div class="st-card" id="st-tray" hidden><div id="st-options"></div><div id="st-items"></div><div id="st-about"></div></div>
      <div id="st-dock">
        <div id="st-modes" role="group" aria-label="What to do"><button type="button" data-mode="town" aria-pressed="true">Town</button><button type="button" data-mode="hand" aria-pressed="false">By hand</button><button type="button" data-mode="people" aria-pressed="false">People</button></div>
        <div id="st-bar" role="toolbar" aria-label="Build"><input id="st-find" type="search" placeholder="Find…" aria-label="Find something to build" autocomplete="off" spellcheck="false">${GROUPS.map((g) => round('group', g, g === 'Roads' ? drawn('road') : g === 'Terrain' ? drawn('water') : g === 'Bulldoze' ? drawn('bulldoze') : '')).join('')}</div>
        <div id="st-hand" role="toolbar" aria-label="Build by hand" hidden>${round('tab', 'Rooms')}${HAND_TABS.map((g) => round('tab', g)).join('')}${round('tab', 'Remove', drawn('bulldoze'))}
          <div id="st-cut" role="group" aria-label="What to show"><span><button type="button" data-storey="-1" aria-label="A floor down">▾</button><b id="st-storey">Ground</b><button type="button" data-storey="1" aria-label="A floor up">▴</button></span><button type="button" id="st-walls" aria-pressed="true" title="Cut the walls down to see into rooms">Walls down</button><button type="button" id="st-roofs" aria-pressed="false">Roofs</button></div></div>
      </div>
      <div id="st-strip">
        <div class="st-stats">
          <input id="st-name" maxlength="40" aria-label="Town name" spellcheck="false">
          <span class="st-stat" title="People"><i>People</i><b id="st-people"></b></span>
          <button class="st-stat" id="st-money" type="button" title="Money. Click for endless money."><i>Money</i><b></b></button>
          <span class="st-stat" title="How people feel"><i>Mood</i><b id="st-mood"></b></span>
          <span class="st-stat" title="Used and made"><i id="st-fuel">Power</i><b id="st-power"></b></span>
          <span class="st-stat" title="Water used and supplied"><i>Water</i><b id="st-water"></b></span>
          <span class="st-want" title="What people want: homes, shops, work"><span><i id="st-h"></i></span><span><i id="st-s"></i></span><span><i id="st-w"></i></span><em>Homes</em><em>Shops</em><em>Work</em></span>
        </div>
        <div class="st-clock">
          <label id="st-sun"><span id="st-hour"></span><input id="st-time" type="range" min="0" max="24" step="0.25" aria-label="Time of day"></label>
          <button id="st-pass" type="button" aria-pressed="false" title="Let the time of day pass">Auto</button>
          <span id="st-day"></span>
          <span role="group" aria-label="Speed"><button data-speed="0" type="button" aria-label="Pause" title="Pause (space)">❚❚</button><button data-speed="1" type="button" aria-label="Normal speed">▶</button><button data-speed="2" type="button" aria-label="Fast">▶▶</button><button data-speed="3" type="button" aria-label="Fastest">▶▶▶</button></span>
          <button id="st-undo" type="button" title="Undo (Ctrl+Z)" aria-label="Undo">↶</button><button id="st-redo" type="button" title="Redo (Ctrl+Y)" aria-label="Redo">↷</button>
          <button id="st-civic" type="button" aria-expanded="false" aria-controls="st-hall">Town hall</button>
          <button id="st-pack" type="button" aria-expanded="false" aria-controls="st-packs">Packs</button>
          <button id="st-menu" type="button" aria-expanded="false" aria-controls="st-sheet">Menu</button>
        </div>
      </div>
    </div>`;
  document.body.append(root);
  const $ = <T extends HTMLElement = HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  const canvas = $<HTMLCanvasElement>('#st-canvas'), tray = $('#st-tray'), items = $('#st-items'), about = $('#st-about'), options = $('#st-options'), info = $('#st-info'), sheet = $('#st-sheet'), packs = $('#st-packs'), advice = $('#st-advice'), nameBox = $<HTMLInputElement>('#st-name'), timeBar = $<HTMLInputElement>('#st-time');
  const press = (buttons: string, on: (b: HTMLElement) => boolean): void => { for (const b of root.querySelectorAll<HTMLElement>(buttons)) b.setAttribute('aria-pressed', String(on(b))); };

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
  function open(next: Town): void { town = next; done.length = undone.length = 0; chosen = null; info.hidden = true; nameBox.value = town.name; gather(); view.show(town); view.look(SIZE * 0.42, SIZE / 2, 28); stats(); save(); }

  function stats(): void {
    const t = town.totals(), pair = ([used, made]: [number, number]): string => `${thousands(used)} / ${thousands(made)}`;
    $('#st-people').textContent = thousands(t.people);
    const money = $('#st-money');
    money.querySelector('b')!.textContent = town.free ? '∞' : thousands(town.money); money.setAttribute('aria-pressed', String(town.free)); money.classList.toggle('st-low', !town.free && town.money < 0);
    money.title = town.free ? 'Endless money. Click to count it again.' : `${t.income < 0 ? '−' : '+'}${thousands(Math.abs(t.income))} a day. Click for endless money.`;
    $('#st-mood').textContent = t.people ? `${t.approval}%` : '–';
    $('#st-fuel').textContent = ageOf(town.style)?.power ?? 'Power';
    for (const [id, v] of [['#st-power', t.power], ['#st-water', t.water]] as const) { $(id).textContent = pair(v); $(id).parentElement!.classList.toggle('st-low', v[0] > v[1]); }
    for (const [id, v] of [['#st-h', t.want.homes], ['#st-s', t.want.shops], ['#st-w', t.want.work]] as const) $(id).style.height = `${Math.round(8 + v * 92)}%`;
    $('#st-day').textContent = `${town.civic.hasSeasons(town) ? `${town.civic.season(town)}, day` : 'Day'} ${thousands(town.day + 1)}`;
    const due = !!town.civic.event || town.civic.pleas.length > 0; $('#st-civic').textContent = town.civic.event ? 'Town hall !' : due ? `Town hall ${town.civic.pleas.length}` : 'Town hall'; hallCard();
    if (town.civic.news.length) { said = town.civic.news.shift()!; saidUntil = performance.now() + 5200; }
    $<HTMLButtonElement>('#st-undo').disabled = !done.length; $<HTMLButtonElement>('#st-redo').disabled = !undone.length;
    const text = performance.now() < saidUntil ? said : town.advice();
    advice.hidden = !text; if (advice.textContent !== text) advice.textContent = text;
    if (chosen !== null) describe();
    if (mapped !== `${town.version}|${colours}`) chart();
  }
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
  const mapYear = (): number => Number(document.querySelector<HTMLInputElement>('#year')?.value) || 2026, yearText = (y: number): string => (y < 0 ? `${-y} BCE` : String(y));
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
  $('#st-places').addEventListener('submit', async (e) => {
    e.preventDefault(); const wanted = $<HTMLInputElement>('#st-city').value.trim().toLowerCase(), city = cities.find((c) => c.name.toLowerCase() === wanted) ?? (wanted ? cities.find((c) => c.name.toLowerCase().startsWith(wanted)) : undefined);
    if (!city) { $('#st-when').textContent = wanted ? 'No city of that name on the map in this year.' : 'Type the name of a city.'; return; }
    try { const p = await placeOf(city, citiesOf); goTo(`${p.name}, ${yearText(p.year)}`, () => { const t = Town.sample(p.site, p.seed, p.style); t.name = p.name.slice(0, 40); return t; }); } catch (error) { console.error('Street: the town was not made', error); $('#st-when').textContent = 'That town could not be made. Check the connection and try again.'; }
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
  // The bar shows the sky it stands for.
  timeBar.style.setProperty('--sky', `linear-gradient(90deg, ${Array.from({ length: 25 }, (_, h) => daylight(h).paper).join(', ')})`);
  function setHour(next: number, by: 'hand' | 'clock'): void {
    hour = next >= 24 && by === 'clock' ? next - 24 : Math.min(24, next);
    if (by === 'clock') timeBar.value = String(hour);
    const text = clock12(hour); if ($('#st-hour').textContent !== text) $('#st-hour').textContent = text;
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
  function meet(id: number | null): void { picked = id; following = false; shownPed = ''; if (id !== null) { chosen = null; info.dataset.shown = ''; } else if (chosen === null) info.hidden = true; pedCard(); }
  function pedCard(): void {
    const p = pedNow(); if (!p) { if (picked !== null) { picked = null; following = false; info.hidden = true; } return; }
    const now = `${p.id}|${p.goal}|${following}|${NEEDS.map((n) => Math.round(p.needs[n] * 20))}`, rolls = peds!.pack.peds[p.look].rolls; if (now === shownPed) return; shownPed = now;
    info.hidden = false;
    info.innerHTML = `<button type="button" class="st-close" aria-label="Close">×</button><div class="st-face"><img src="${face(p.look)}" alt=""><div><h3>${p.name}</h3><p>${escape(p.goal || 'Out and about')}</p></div></div><ul class="st-needs">${NEEDS.map((n) => `<li><span>${NEED_NAMES[n]}</span><i><b style="width:${Math.round(p.needs[n] * 100)}%;background:${p.needs[n] > 0.5 ? '#5fc84a' : p.needs[n] > 0.25 ? '#ffc23a' : '#ff7a5c'}"></b></i></li>`).join('')}</ul><div class="st-asks">${[['home', 'Go home'], ...(rolls ? [] : [['sit', 'Sit down'], ['dance', 'Dance']]), ['wave', 'Wave']].map(([id, name]) => `<button type="button" data-ask="${id}">${name}</button>`).join('')}<button type="button" id="st-follow" aria-pressed="${following}">Follow</button></div><p class="st-tip">Or click the ground, a building or furniture to send ${p.name} there${p.dog ? ', dog and all' : ''}.</p>`;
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
  const models = (it: Item): { models: string[]; big?: string[] } => dressed(it, town.style), picture = (it: Item): string => { const m = models(it); return it.zone ? m.big?.[0] ?? m.models[0] : m.models[0]; };
  function paintPictures(names: string[]): void { const missing = names.filter((n) => !pictures.has(n)); if (missing.length) for (const [n, url] of view.portraits(missing)) pictures.set(n, url); }
  const image = (name: string): string => `<img src="${pictures.get(name)}" alt="" draggable="false">`;
  const badge = (pack?: string): string => (pack ? `<i class="st-badge" title="${packOf(pack).name} pack">${owns(pack) ? '★' : '🔒'}</i>` : '');
  function pick(next: Item | null): void {
    if (next?.pack && !owns(next.pack)) { togglePacks(true); return; }
    tool = next; view.mark([], true); if (next) meet(null);
    canvas.classList.toggle('st-building', !!tool || !!piece || razing);
    press('#st-items [data-item]', (b) => b.dataset.item === tool?.id);
    about.innerHTML = tool ? `<b>${dressed(tool, town.style).name}</b><span>${dressed(tool, town.style).note}</span><ul><li>${tool.cost} each${tool.size === 2 ? ', 2 by 2 tiles' : ''}</li>${figures(tool).map((r) => `<li>${r}</li>`).join('')}</ul>` : '';
  }
  let everyAge = false;
  /** What a search finds in every group, by name, note and what it does. */
  const search = (text: string): Item[] => { const words = text.toLowerCase().split(/\s+/).filter(Boolean); return ITEMS.filter((i) => offered(i, town.style, everyAge) && words.every((w) => { const d = dressed(i, town.style); return `${d.name} ${d.note} ${i.group} ${i.serves ?? ''} ${i.power! < 0 ? 'power fuel' : ''} ${i.water! < 0 ? 'water' : ''}`.toLowerCase().includes(w); })); };
  function choose(next: Group | null, sought = ''): void {
    group = next; press('[data-group]', (b) => b.dataset.group === group); if (!sought) $<HTMLInputElement>('#st-find').value = '';
    const found = sought ? search(sought) : ITEMS.filter((i) => i.group === group && offered(i, town.style, everyAge));
    tray.hidden = !group && !sought; options.innerHTML = '';
    if (group || sought) {
      paintPictures(found.filter((i) => i.models.length).map(picture));
      if (group === 'Zones') options.innerHTML = `<b>Age and style</b><div class="st-ages">${STYLES.map((p) => `<button type="button" data-style="${p.id}" aria-pressed="${town.style === p.id}"${'when' in p ? ` title="${p.when}. ${escape(p.note)}"` : ''}>${p.name}${PACKS.some((q) => q.id === p.id) ? badge(p.id) : ''}</button>`).join('')}<button type="button" data-retell="1" title="Turn every building in town into its match in this style">Rebuild all</button></div>`;
      else if (group && ITEMS.some((i) => i.age && i.group === group)) options.innerHTML = `<b>Show</b><button type="button" data-every="" aria-pressed="${!everyAge}">${ageOf(town.style)?.name ?? 'Today'}</button><button type="button" data-every="1" aria-pressed="${everyAge}">Every age</button>`;
      if (!found.length) items.innerHTML = '<p class="st-empty">Nothing by that name. Try “water”, “park” or “church”.</p>'; else
      items.innerHTML = found.map((i) => `<button type="button" data-item="${i.id}" title="${escape(dressed(i, town.style).note)}" ${i.colour ? `style="--zone:${i.colour}"` : ''}>${badge(i.pack)}${i.models.length ? image(picture(i)) : drawn(i.id)}<span>${dressed(i, town.style).name}</span></button>`).join('');
      items.scrollLeft = 0;
    }
    pick(sought ? null : found[0] ?? null);
  }
  /** Another age or style: new buildings take it, and so do the streets, the lamps, the people and what they drive. */
  function restyle(style: string, all: boolean, again = false): void {
    const old = town.style, was = all ? JSON.stringify([...town.buildings.values()].map((b) => [b.id, b.item, b.model])) : '', version = town;
    if (all) town.retell(style); else { town.style = style; town.touchAll(); }
    if (all) did({ was: () => { if (town !== version) return; town.style = old; for (const [id, it, m] of JSON.parse(was) as [number, string, string][]) { const b = town.buildings.get(id); if (b) { b.item = it; b.model = m; } } town.touchAll(); gather(); }, again: () => restyle(style, true, true) }, again);
    gather(); view.refresh(); stats(); const kept = tool; choose(group ?? 'Zones'); if (kept && offered(kept, style, everyAge)) pick(kept);
  }
  $('#st-find').addEventListener('input', () => { const text = $<HTMLInputElement>('#st-find').value.trim(); choose(null, text); });
  function chooseMode(next: Mode): void {
    mode = next; press('[data-mode]', (b) => b.dataset.mode === mode);
    $('#st-bar').hidden = mode !== 'town'; $('#st-hand').hidden = mode !== 'hand';
    choose(null); chooseTab(null);
    if (mode === 'hand') { paintPictures([...Object.values(TABS), 'thing:sofa', 'thing:tv']); $('[data-tab="Rooms"] .st-pic').innerHTML = ROOM_ICON; for (const [t, m] of Object.entries(TABS)) $(`[data-tab="${t}"] .st-pic`).innerHTML = image(m); chooseTab('Walls'); if (view.far() > 16) view.zoom(12 / view.far()); }
    if (mode === 'people') { tray.hidden = false; list(); }
    cut();
  }
  let way: Way = 'edit';
  function setWay(next: Way): void {
    if (next === way) return;
    way = next; root.classList.toggle('st-play', way === 'play');
    chosen = null; meet(null); info.hidden = true; toggleSheet(false); togglePacks(false);
    if (way === 'play') $('#st-hints').hidden = true;
    chooseMode(way === 'play' ? 'people' : 'town');
    if (way === 'play' && !speed) pace(1);
  }
  $('#st-modes').addEventListener('click', (e) => { const m = (e.target as HTMLElement).dataset.mode as Mode | undefined; if (m && m !== mode) chooseMode(m); });
  $('#st-bar').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-group]'); if (b) choose(group === b.dataset.group ? null : (b.dataset.group as Group)); });
  options.addEventListener('click', (e) => {
    const d = (e.target as Element).closest<HTMLElement>('button')?.dataset; if (!d) return;
    if (d.style !== undefined) { if (d.style && !ageOf(d.style) && !owns(d.style)) { togglePacks(true); return; } restyle(d.style, false); }
    if (d.retell) { restyle(town.style, true); tell(`Everything is now ${ageOf(town.style)?.name.toLowerCase() ?? (town.style ? packOf(town.style).name : 'of today')}. Undo brings it back`); }
    if (d.every !== undefined) { everyAge = !!d.every; choose(group); }
    if (d.copy) { copying = !copying; plan = null; razing = false; press('[data-copy]', () => copying); press('[data-plan]', () => false); canvas.classList.toggle('st-building', copying); about.innerHTML = '<b>Copy</b><span>Drag a box round something you built. It is kept here for next time.</span>'; }
    if (d.shape) { room = d.shape === 'room'; press('[data-shape]', (b) => b.dataset.shape === d.shape); }
    if (d.spin) spinPiece();
  });
  items.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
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
    if (b.id === 'st-raze') { const it = chosen === null ? undefined : town.buildings.get(chosen); if (it) apply('bulldoze', [{ x: it.x, y: it.y }]); }
    chosen = null; meet(null); info.hidden = true;
  });

  // ---- Building the town ---------------------------------------------------------------------------------
  const did = (step: Step, again: boolean): void => { done.push(step); if (done.length > 60) done.shift(); if (!again) undone.length = 0; };
  function apply(id: string, tiles: Tile[], again = false): void {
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
    const single = it.size === 2 || !(it.zone || it.id === 'road' || it.id === 'bulldoze' || ['Nature', 'Terrain'].includes(it.group) || ['wheat', 'greens', 'vines'].includes(it.id));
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
    const tiles = stretch(tool, a, b), good = tool.id !== 'bulldoze' && tiles.some((t) => !town.blocked(tool!.id, t.x, t.y));
    view.mark(foot(tool, tiles), good, tiles.length === 1 ? tool : undefined, town.facing(tiles[0].x, tiles[0].y, tool.size));
  }

  // ---- Building by hand: squares an eighth of a tile wide, on three floors --------------------------------
  /** The rooms offered: the player's own first, then those of the town's age, then the rest. */
  const plans = (): Plan[] => { const rank = (p: Plan): number => (p.own ? 0 : p.age === town.style || p.pack === town.style ? 1 : !p.age && !p.pack ? 2 : 3); return [...ownPlans().reverse(), ...PLANS].map((p, i) => [p, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([p]) => p); };
  let plan: Plan | null = null, copying = false;
  /** A plan from above, in lines: walls dark, floors tinted, furniture as blocks. */
  const sketch = (p: Plan): string => { const k = Math.min(52 / p.w, 40 / p.d), x0 = (56 - p.w * k) / 2, y0 = (46 - p.d * k) / 2, floors: string[] = [], lines: string[] = [], blocks: string[] = []; for (const [key, v] of p.edits) { const q = parse(key), x = x0 + q.x * k, y = y0 + q.y * k, id = v.split('|')[0]; if (q.storey) continue; if (q.kind === 'f') floors.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(k + 0.2).toFixed(1)}" height="${(k + 0.2).toFixed(1)}" fill="${{ pool: '#6cc4da', lawn: '#a9cf6a', tiles: '#e6ecec', carpet: '#a9c4d6', paving: '#dcd2ba' }[id] ?? '#ead2ae'}"/>`); else if (q.kind === 'i') { const [w, d] = spanOf(id, Number(v.split('|')[1])); blocks.push(`<rect x="${(x + 0.5).toFixed(1)}" y="${(y + 0.5).toFixed(1)}" width="${(w * k - 1).toFixed(1)}" height="${(d * k - 1).toFixed(1)}" rx="1" fill="${/tree|shrub|pot|olive|blooms/.test(id) ? '#5f9c46' : '#e08a4a'}"/>`); } else if (q.kind === 'w') { const open = !/\|(wall|hedge|fence)$/.test(v), [a, b] = [q.side === 3 ? x + k : x, q.side === 2 ? y + k : y]; lines.push(`<path d="M${a.toFixed(1)} ${b.toFixed(1)}${q.side % 2 ? 'v' : 'h'}${k.toFixed(1)}" stroke="${open ? '#4fb8f5' : v.endsWith('hedge') ? '#5f9c46' : '#1c4a6e'}"/>`); } } return `<svg viewBox="0 0 56 46" aria-hidden="true">${floors.join('')}${blocks.join('')}<g stroke-width="1.8" stroke-linecap="square">${lines.join('')}</g></svg>`; };
  const ROOM_ICON = sketch(PLANS[2]);
  function pickPlan(next: Plan | null): void {
    const need = next && packsIn(next).find((p) => !owns(p)); if (need) { togglePacks(true); return; }
    plan = next; piece = null; copying = false; press('[data-copy]', () => false); view.trace([], true); if (next) meet(null); press('[data-plan]', (b) => b.dataset.plan === plan?.id); canvas.classList.toggle('st-building', !!plan);
    about.innerHTML = plan ? `<b>${escape(plan.name)}</b><span>${plan.note} Click to put it down, R turns it. Free to build.</span>` : '';
  }
  const planEdits = (s: Spot): { edits: Edit[]; x: number; y: number; p: Plan } => { const p = turnedPlan(plan!, turned), x = Math.max(0, Math.min(SIZE * GRID - p.w, Math.round(s.x - p.w / 2))), y = Math.max(0, Math.min(SIZE * GRID - p.d, Math.round(s.y - p.d / 2))); return { edits: laid(p, x, y, storey, (st, a, b, side) => town.made.wall(`w:${st}:${a}:${b}:${side}`) ?? `w:${st}:${a}:${b}:${side}`), x, y, p }; };
  let tab: HandTab | 'Remove' | 'Rooms' | null = null, piece: HandItem | null = null, razing = false, storey = 0, turned = 0, room = true, wallsDown = true, roofs = false;
  interface Spot { x: number; y: number }
  function cut(): void {
    const all: Show = mode === 'hand' ? { storey, low: wallsDown, roofs } : { storey: STOREYS, low: false, roofs: true };
    view.cut(all); $('#st-storey').textContent = ['Ground', '1st floor', '2nd floor'][storey]; press('#st-walls', () => wallsDown); press('#st-roofs', () => roofs);
  }
  function chooseTab(next: HandTab | 'Remove' | 'Rooms' | null): void {
    plan = null; copying = false;
    tab = next; razing = tab === 'Remove'; press('[data-tab]', (b) => b.dataset.tab === tab); options.innerHTML = '';
    if (mode !== 'hand') { piece = null; return; }
    tray.hidden = !tab; items.innerHTML = '';
    if (razing) { piece = null; about.innerHTML = '<b>Remove</b><span>Click a piece to take it away, or drag a box to clear this floor.</span>'; canvas.classList.add('st-building'); return; }
    if (tab === 'Rooms') {
      options.innerHTML = '<b>Your own</b><button type="button" data-copy="1" aria-pressed="false">Copy a room</button><b>Facing</b><button type="button" data-spin="1">Turn (R)</button>';
      items.innerHTML = plans().map((p) => { const need = packsIn(p)[0]; return `<button type="button" data-plan="${p.id}" title="${escape(p.note)}">${badge(need)}${sketch(p)}<span>${escape(p.name)}</span></button>${p.own ? `<button type="button" class="st-forget" data-forget="${p.id}" aria-label="Forget ${escape(p.name)}" title="Forget this copy">×</button>` : ''}`; }).join(''); items.scrollLeft = 0; pickPlan(null); return;
    }
    const mine = (h: HandItem): number => (h.age && h.age === town.style) || (h.pack && h.pack === town.style) ? 0 : h.age ? 2 : 1, found = HAND.filter((h) => h.tab === tab).map((h, i) => [h, i] as const).sort((a, b) => mine(a[0]) - mine(b[0]) || a[1] - b[1]).map(([h]) => h); paintPictures(found.map((h) => h.model));
    if (tab === 'Walls') options.innerHTML = `<b>Drag</b><button type="button" data-shape="room" aria-pressed="${room}">A room</button><button type="button" data-shape="line" aria-pressed="${!room}">One wall</button>`;
    if (tab === 'Furniture' || tab === 'Garden') options.innerHTML = '<b>Facing</b><button type="button" data-spin="1">Turn (R)</button>';
    items.innerHTML = found.map((h) => `<button type="button" data-piece="${h.id}">${badge(h.pack)}${image(h.model)}<span>${h.name}</span></button>`).join(''); items.scrollLeft = 0;
    pickPiece(found[0] ?? null);
  }
  const NOTES: Record<HandTab, string> = { Walls: 'Drag from corner to corner.', Doors: 'Click a wall to put it in.', Floors: 'Drag to lay it.', Roofs: 'Drag over the rooms it covers. It sits on this floor’s walls.', Furniture: 'Click to place it.', Garden: 'Click to place it.' };
  function pickPiece(next: HandItem | null): void {
    if (next?.pack && !owns(next.pack)) { togglePacks(true); return; }
    piece = next; plan = null; copying = false; view.trace([], true); if (next) meet(null); press('[data-piece]', (b) => b.dataset.piece === piece?.id); canvas.classList.toggle('st-building', !!piece || razing);
    about.innerHTML = piece ? `<b>${piece.name}</b><span>${NOTES[piece.tab]} Free to build.</span>` : '';
    if (piece?.tab === 'Roofs' && !roofs) { roofs = true; cut(); }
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
    return [[`i:${storey}:${x}:${y}`, `${piece.value}|${turned}`]];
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
      else { const [w, d] = p.kind === 'i' ? spanOf(v[0], Number(v[1])) : p.kind === 'r' ? [Number(v[1]), Number(v[2])] : [1, 1]; boxes.push({ x: (p.x + w / 2) * CELL, y, z: (p.y + d / 2) * CELL, w: w * CELL, d: d * CELL }); if (p.kind === 'i' && value) ghost = { model: `thing:${v[0]}`, x: p.x + w / 2, y, z: p.y + d / 2, turn: Number(v[1]) }; }
    }
    // Before a drag, a dot shows the corner a wall will start from.
    if (!razing && piece?.tab === 'Walls' && !boxes.length) boxes.push({ x: Math.round(b.x) * CELL, y, z: Math.round(b.y) * CELL, w: 0.05, d: 0.05 });
    view.trace(boxes, !razing && list.every(([k]) => k && town.open(Math.floor(parse(k).x / GRID), Math.floor(parse(k).y / GRID))), ghost);
  }
  function make(list: Edit[], again = false): void {
    const was = town.build(list);
    if (!was) { if (list.length || piece?.tab === 'Doors') tell(piece?.tab === 'Doors' ? 'Doors and windows go into a wall: click one' : 'That needs open ground, clear of streets and buildings'); return; }
    did({ was, again: () => make(list, true) }, again); view.refresh(); stats();
  }

  // ---- Pointer: one finger or the left button builds, two fingers or the right button move ---------------
  const fingers = new Map<number, { x: number; y: number }>();
  let from: Tile | null = null, to: Tile | null = null, start: Spot | null = null, moving = false, moved = 0, spread = 0;
  const byHand = (): boolean => mode === 'hand' && (!!piece || razing || !!plan || copying), clearMarks = (): void => { if (mode === 'hand') view.trace([], true); else view.mark([], true); };
  const middle = (): { x: number; y: number; d: number } => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = fingers.size > 1 ? 99 : 0;
    if (!sheet.hidden) toggleSheet(false); if (!packs.hidden) togglePacks(false);
    if (fingers.size === 2) { from = to = start = null; moving = true; spread = middle().d; clearMarks(); return; }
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
    if (s && e.type === 'pointerup') { const end = spotAt(e.clientX, e.clientY); if (end && copying) { const r = block(s, end), kept = copied(town.made.all, r.x, r.y, r.w, r.d, storey, `My room ${ownPlans().length + 1}`); if (!kept) tell('Nothing built by hand is in that box'); else { if (!keepPlans([...ownPlans(), kept])) tell('This browser is not keeping copies'); chooseTab('Rooms'); pickPlan(kept); tell(`${kept.name} is copied. Click to put another one down`); } } else if (end && plan) make(planEdits(end).edits); else if (end) make(edits(s, end, moved <= 6)); }
    else if (a && b && tool && e.type === 'pointerup') apply(tool.id, stretch(tool, a, b));
    else if (tapped) tap(e.clientX, e.clientY);
    moving = false;
  };
  /** A click with no tool: meet someone, send them somewhere, or look at a building. */
  function tap(x: number, y: number): void {
    const someone = view.pedAt(x, y);
    if (someone !== null && someone !== undefined && someone !== picked) { meet(someone); return; }
    const spot = view.pointAt(x, y);
    if (picked !== null && spot) { const p = pedNow(); if (p && !crowd!.send(picked, spot.x, spot.z)) tell(`${p.name} cannot get there`); pedCard(); return; }
    const t = view.tileAt(x, y), at: Building | undefined = t ? town.buildingAt(t.x, t.y) : undefined;
    chosen = at?.id ?? null; info.dataset.shown = ''; describe();
  }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', () => { if (!fingers.size) clearMarks(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0032), following ? undefined : e.clientX, following ? undefined : e.clientY); }, { passive: false });
  $('#st-eye').addEventListener('click', (e) => { const w = (e.target as HTMLElement).dataset.eye; if (w === 'left' || w === 'right') view.turn(w === 'left' ? -Math.PI / 4 : Math.PI / 4); else if (w) view.zoom(w === 'in' ? 0.8 : 1.25); });
  // Ahead of the map's own shortcuts while Street is open.
  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    if (!active || (target !== document.body && !root.contains(target))) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) { if (e.key === 'Enter' || e.key === 'Escape') target.blur(); if (target !== timeBar || /^(Arrow|Home|End|Page)/.test(e.key)) return; }
    const key = e.key.toLowerCase(), step = 60;
    if (e.ctrlKey || e.metaKey) { if (way === 'play') return; if (key === 'z' && !e.shiftKey) undo(); else if (key === 'y' || key === 'z') redo(); else return; }
    else if (key === 'escape') { if (!sheet.hidden) toggleSheet(false); else if (!packs.hidden) togglePacks(false); else if (!hall.hidden) toggleHall(false); else if (tool) pick(null); else if (piece) pickPiece(null); else if (plan || copying) pickPlan(null); else if ($<HTMLInputElement>('#st-find').value) choose(null); else if (group) choose(null); else if (tab) chooseTab(null); else if (root.classList.contains('st-bare')) bare(false); else { chosen = null; meet(null); info.hidden = true; } }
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
  function pace(next: number): void { speed = next; press('[data-speed]', (b) => Number(b.dataset.speed) === speed); run(); }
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
  root.querySelector('.st-clock')!.addEventListener('click', (e) => { const s = (e.target as HTMLElement).dataset.speed; if (s) pace(Number(s)); });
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
      paintPictures(Object.values(ICONS));
      for (const [g, name] of Object.entries(ICONS)) $(`[data-group="${g}"] .st-pic`).innerHTML = image(name);
      timeBar.value = String(hour); setHour(hour, 'hand'); press('#st-pass', () => passing);
      invite().catch((error: unknown) => console.warn('Street: the peds did not load', error));
    }
    if ($('#st-hints').hidden && mapCard.hidden && innerWidth >= 1000 && !toured) showMap(true); toured = true;
    pace(speed); stats(); setWay(next);
  };
}
