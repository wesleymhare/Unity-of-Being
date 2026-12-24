/** Street mode's page: the bar along the bottom, the cards, the pointer and the clocks around a town (docs/STREET.md). */
import './street.css';
import { GROUPS, ITEMS, SITES, item, type Group, type Item, type Site } from './catalog.ts';
import { Crowd, type Ped } from './crowd.ts';
import { daylight } from './look.ts';
import { CELL, GRID, STOREY, STOREYS, parse, type Edit, type Show } from './made.ts';
import { PACKS, owns, packOf, redeem } from './packs.ts';
import { Peds, type PedPack } from './peds.ts';
import { HAND, HAND_TABS, handItem, spanOf, type HandItem, type HandTab } from './pieces.ts';
import { SIZE, Town, type Before, type Building, type Tile } from './town.ts';
import { createView, type StreetView } from './view.ts';

const KEY = 'uob-street', HOUR = 'uob-street-hour';
/** Milliseconds to a day at each speed. */
const PACE = [0, 1500, 700, 300];
/** Seconds the sun takes to go round while time passes, at normal speed. */
const ROUND = 300;
const HINTS = ['Pick Roads and drag to lay a street', 'Pick Zones and paint homes beside it', 'Add shops, offices or industry for jobs', 'Add a wind turbine and a water tower', 'Open By hand to build a house wall by wall', 'Click someone in the street to tell them where to go'];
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

let show: ((on: boolean) => void) | null = null;
export function showStreet(on: boolean): void {
  if (!show && !on) return;
  (show ??= build())(on);
}

function build(): (on: boolean) => void {
  const root = document.createElement('section');
  root.id = 'street'; root.hidden = true; root.setAttribute('aria-label', 'Street: city builder');
  const round = (kind: string, name: string, pic = ''): string => `<button type="button" data-${kind}="${name}" aria-pressed="false" style="--ring:${RING[name]}"><span class="st-pic">${pic}</span><em>${name}</em></button>`;
  root.innerHTML = `
    <canvas id="st-canvas" tabindex="0" aria-label="The town. Drag to build with the chosen tool, or to move when none is chosen."></canvas>
    <div class="st-card" id="st-hints"><button type="button" class="st-close" aria-label="Close first steps">×</button><h3>First steps</h3><ol>${HINTS.map((h) => `<li>${h}</li>`).join('')}</ol><p>Right-drag moves the map, the wheel zooms, Q and E turn it. On a phone use two fingers.</p></div>
    <div id="st-advice" role="status" hidden></div>
    <div class="st-card" id="st-info" hidden></div>
    <div id="st-eye" role="group" aria-label="View"><button type="button" data-eye="left" aria-label="Turn left">⟲</button><button type="button" data-eye="right" aria-label="Turn right">⟳</button><button type="button" data-eye="in" aria-label="Zoom in">+</button><button type="button" data-eye="out" aria-label="Zoom out">−</button></div>
    <div class="st-card" id="st-sheet" hidden>
      <h3>New town</h3>
      <div class="st-sites" role="group" aria-label="Where">${Object.entries(SITES).map(([id, s], i) => `<button type="button" data-site="${id}" aria-pressed="${!i}">${s.name}</button>`).join('')}</div>
      <div class="st-sites" role="group" aria-label="Building style"><button type="button" data-look="" aria-pressed="true">Home style</button>${PACKS.map((p) => `<button type="button" data-look="${p.id}" aria-pressed="false">${p.name}</button>`).join('')}</div>
      <p><button type="button" class="st-main" data-new="wild">Empty land</button> <button type="button" class="st-main" data-new="sample">Finished town</button></p>
      <p id="st-sure" hidden>This replaces <b></b>. <button type="button" data-sure="yes">Replace it</button> <button type="button" data-sure="no">Keep it</button></p>
      <h3>This town</h3>
      <p>Saved in this browser as you build.</p><p><button type="button" id="st-export">Save a copy</button> <button type="button" id="st-import">Open a copy</button><input id="st-file" type="file" accept=".json,application/json" hidden></p>
    </div>
    <div class="st-card" id="st-packs" hidden></div>
    <div id="st-bottom">
      <div class="st-card" id="st-tray" hidden><div id="st-options"></div><div id="st-items"></div><div id="st-about"></div></div>
      <div id="st-dock">
        <div id="st-modes" role="group" aria-label="What to do"><button type="button" data-mode="town" aria-pressed="true">Town</button><button type="button" data-mode="hand" aria-pressed="false">By hand</button><button type="button" data-mode="people" aria-pressed="false">People</button></div>
        <div id="st-bar" role="toolbar" aria-label="Build">${GROUPS.map((g) => round('group', g, g === 'Roads' ? drawn('road') : g === 'Terrain' ? drawn('water') : g === 'Bulldoze' ? drawn('bulldoze') : '')).join('')}</div>
        <div id="st-hand" role="toolbar" aria-label="Build by hand" hidden>${HAND_TABS.map((g) => round('tab', g)).join('')}${round('tab', 'Remove', drawn('bulldoze'))}
          <div id="st-cut" role="group" aria-label="What to show"><span><button type="button" data-storey="-1" aria-label="A floor down">▾</button><b id="st-storey">Ground</b><button type="button" data-storey="1" aria-label="A floor up">▴</button></span><button type="button" id="st-walls" aria-pressed="true" title="Cut the walls down to see into rooms">Walls down</button><button type="button" id="st-roofs" aria-pressed="false">Roofs</button></div></div>
      </div>
      <div id="st-strip">
        <div class="st-stats">
          <input id="st-name" maxlength="40" aria-label="Town name" spellcheck="false">
          <span class="st-stat" title="People"><i>People</i><b id="st-people"></b></span>
          <button class="st-stat" id="st-money" type="button" title="Money. Click for endless money."><i>Money</i><b></b></button>
          <span class="st-stat" title="How people feel"><i>Mood</i><b id="st-mood"></b></span>
          <span class="st-stat" title="Power used and made"><i>Power</i><b id="st-power"></b></span>
          <span class="st-stat" title="Water used and supplied"><i>Water</i><b id="st-water"></b></span>
          <span class="st-want" title="What people want: homes, shops, work"><span><i id="st-h"></i></span><span><i id="st-s"></i></span><span><i id="st-w"></i></span><em>Homes</em><em>Shops</em><em>Work</em></span>
        </div>
        <div class="st-clock">
          <label id="st-sun"><span id="st-hour"></span><input id="st-time" type="range" min="0" max="24" step="0.25" aria-label="Time of day"></label>
          <button id="st-pass" type="button" aria-pressed="false" title="Let the time of day pass">Auto</button>
          <span id="st-day"></span>
          <span role="group" aria-label="Speed"><button data-speed="0" type="button" aria-label="Pause" title="Pause (space)">❚❚</button><button data-speed="1" type="button" aria-label="Normal speed">▶</button><button data-speed="2" type="button" aria-label="Fast">▶▶</button><button data-speed="3" type="button" aria-label="Fastest">▶▶▶</button></span>
          <button id="st-undo" type="button" title="Undo (Ctrl+Z)" aria-label="Undo">↶</button><button id="st-redo" type="button" title="Redo (Ctrl+Y)" aria-label="Redo">↷</button>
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
  $('#st-hints').hidden = !first;
  let view: StreetView;
  try { view = createView(canvas); } catch (error) { root.remove(); throw error; }
  let active = false, speed = 1, mode: Mode = 'town', tool: Item | null = null, group: Group | null = null, chosen: number | null = null, days = 0, savedAt = 0, savedVersion = -1, said = '', saidUntil = 0;
  /** What was done, and how to do it again. */
  interface Step { was: Before; again: () => void }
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
    for (const [id, v] of [['#st-power', t.power], ['#st-water', t.water]] as const) { $(id).textContent = pair(v); $(id).parentElement!.classList.toggle('st-low', v[0] > v[1]); }
    for (const [id, v] of [['#st-h', t.want.homes], ['#st-s', t.want.shops], ['#st-w', t.want.work]] as const) $(id).style.height = `${Math.round(8 + v * 92)}%`;
    $('#st-day').textContent = `Day ${thousands(town.day + 1)}`;
    $<HTMLButtonElement>('#st-undo').disabled = !done.length; $<HTMLButtonElement>('#st-redo').disabled = !undone.length;
    const text = performance.now() < saidUntil ? said : town.advice();
    advice.hidden = !text; if (advice.textContent !== text) advice.textContent = text;
    if (chosen !== null) describe();
  }
  function describe(): void {
    const b = chosen === null ? undefined : town.buildings.get(chosen);
    info.hidden = !b;
    if (!b) { chosen = null; return; }
    const it = item(b.item), k = b.size === 2 && it.zone ? 5 : 1, rows: string[] = [];
    if (b.left > 0) rows.push(`Being built: ${b.left} ${b.left === 1 ? 'day' : 'days'} left`);
    if (it.homes) rows.push(`Homes for ${it.homes * k}`);
    if (it.jobs) rows.push(`${it.jobs * k} jobs`);
    rows.push(...figures(it, k));
    const html = `<button type="button" class="st-close" aria-label="Close">×</button><h3>${it.name}</h3><p>${it.note}</p><ul>${rows.map((r) => `<li>${r}</li>`).join('')}</ul><button type="button" id="st-raze">Bulldoze</button>`;
    if (info.dataset.shown !== html) { info.innerHTML = html; info.dataset.shown = html; }
  }
  function figures(it: Item, k = 1): string[] {
    const out: string[] = [];
    if (it.power) out.push(it.power < 0 ? `Makes ${-it.power} power` : `Uses ${it.power * k} power`);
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
    if (by === 'hand' || Math.abs(hour - litAt) > 0.08) { litAt = hour; view.light(hour); }
  }
  const keepHour = (): void => { try { localStorage.setItem(HOUR, JSON.stringify({ hour, passing })); } catch { /* not kept */ } };
  timeBar.addEventListener('input', () => setHour(Number(timeBar.value), 'hand')); timeBar.addEventListener('change', keepHour);
  $('#st-pass').addEventListener('click', () => { passing = !passing; press('#st-pass', () => passing); keepHour(); });

  // ---- Peds ----------------------------------------------------------------------------------------------
  let peds: Peds | null = null, crowd: Crowd | null = null, picked: number | null = null, following = false, shownPed = '', listed = 0;
  const faces = new Map<number, string>(), face = (look: number): string => { let f = faces.get(look); if (f === undefined) faces.set(look, f = view.face(look)); return f; };
  const gather = (): void => { picked = null; following = false; crowd = peds ? new Crowd(town, peds.pack.peds, matchMedia('(pointer: coarse)').matches ? 40 : 110) : null; };
  async function invite(): Promise<void> {
    const at = `${import.meta.env?.BASE_URL ?? '/'}data/street/peds`, get = async (kind: string): Promise<Response> => { const r = await fetch(`${at}.${kind}`); if (!r.ok) throw new Error(`peds.${kind}: ${r.status}`); return r; };
    const [pack, data, picture] = await Promise.all([get('json').then((r) => r.json() as Promise<PedPack>), get('bin').then((r) => r.arrayBuffer()), get('webp').then((r) => r.blob()).then((b) => createImageBitmap(b))]);
    peds = new Peds(pack, data); view.cast(peds, picture); gather(); if (mode === 'people') chooseMode('people');
  }
  const pedNow = (): Ped | undefined => crowd?.peds.find((p) => p.id === picked);
  function meet(id: number | null): void { picked = id; following = false; shownPed = ''; if (id !== null) { chosen = null; info.dataset.shown = ''; } else if (chosen === null) info.hidden = true; pedCard(); }
  function pedCard(): void {
    const p = pedNow(); if (!p) { if (picked !== null) { picked = null; following = false; info.hidden = true; } return; }
    const now = `${p.id}|${p.goal}|${following}`; if (now === shownPed) return; shownPed = now;
    info.hidden = false;
    info.innerHTML = `<button type="button" class="st-close" aria-label="Close">×</button><div class="st-face"><img src="${face(p.look)}" alt=""><div><h3>${p.name}</h3><p>${escape(p.goal || 'Out and about')}</p></div></div><p class="st-tip">Click the ground or a building to send ${p.name} there.</p><button type="button" id="st-follow" aria-pressed="${following}">Follow</button>`;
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
  const models = (it: Item): { models: string[]; big?: string[] } => it.styled?.[town.style] ?? it, picture = (it: Item): string => { const m = models(it); return it.zone ? m.big?.[0] ?? m.models[0] : m.models[0]; };
  function paintPictures(names: string[]): void { const missing = names.filter((n) => !pictures.has(n)); if (missing.length) for (const [n, url] of view.portraits(missing)) pictures.set(n, url); }
  const image = (name: string): string => `<img src="${pictures.get(name)}" alt="" draggable="false">`;
  const badge = (pack?: string): string => (pack ? `<i class="st-badge" title="${packOf(pack).name} pack">${owns(pack) ? '★' : '🔒'}</i>` : '');
  function pick(next: Item | null): void {
    if (next?.pack && !owns(next.pack)) { togglePacks(true); return; }
    tool = next; view.mark([], true); if (next) meet(null);
    canvas.classList.toggle('st-building', !!tool || !!piece || razing);
    press('#st-items [data-item]', (b) => b.dataset.item === tool?.id);
    about.innerHTML = tool ? `<b>${tool.name}</b><span>${tool.note}</span><ul><li>${tool.cost} each${tool.size === 2 ? ', 2 by 2 tiles' : ''}</li>${figures(tool).map((r) => `<li>${r}</li>`).join('')}</ul>` : '';
  }
  function choose(next: Group | null): void {
    group = next; press('[data-group]', (b) => b.dataset.group === group);
    const found = ITEMS.filter((i) => i.group === group);
    tray.hidden = !group; options.innerHTML = '';
    if (group) {
      paintPictures(found.filter((i) => i.models.length).map(picture));
      if (group === 'Zones') options.innerHTML = `<b>New buildings</b>${[{ id: '', name: 'Home style' }, ...PACKS].map((p) => `<button type="button" data-style="${p.id}" aria-pressed="${town.style === p.id}">${p.name}${p.id ? badge(p.id) : ''}</button>`).join('')}`;
      items.innerHTML = found.map((i) => `<button type="button" data-item="${i.id}" title="${escape(i.note)}" ${i.colour ? `style="--zone:${i.colour}"` : ''}>${badge(i.pack)}${i.models.length ? image(picture(i)) : drawn(i.id)}<span>${i.name}</span></button>`).join('');
      items.scrollLeft = 0;
    }
    pick(found[0] ?? null);
  }
  function chooseMode(next: Mode): void {
    mode = next; press('[data-mode]', (b) => b.dataset.mode === mode);
    $('#st-bar').hidden = mode !== 'town'; $('#st-hand').hidden = mode !== 'hand';
    choose(null); chooseTab(null);
    if (mode === 'hand') { paintPictures(Object.values(TABS)); for (const [t, m] of Object.entries(TABS)) $(`[data-tab="${t}"] .st-pic`).innerHTML = image(m); chooseTab('Walls'); if (view.far() > 16) view.zoom(12 / view.far()); }
    if (mode === 'people') { tray.hidden = false; list(); }
    cut();
  }
  $('#st-modes').addEventListener('click', (e) => { const m = (e.target as HTMLElement).dataset.mode as Mode | undefined; if (m && m !== mode) chooseMode(m); });
  $('#st-bar').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-group]'); if (b) choose(group === b.dataset.group ? null : (b.dataset.group as Group)); });
  options.addEventListener('click', (e) => {
    const d = (e.target as Element).closest<HTMLElement>('button')?.dataset; if (!d) return;
    if (d.style !== undefined) { if (d.style && !owns(d.style)) { togglePacks(true); return; } town.style = d.style; town.version++; const kept = tool; choose('Zones'); pick(kept); }
    if (d.shape) { room = d.shape === 'room'; press('[data-shape]', (b) => b.dataset.shape === d.shape); }
    if (d.spin) spinPiece();
  });
  items.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
    if (b.dataset.item) pick(tool?.id === b.dataset.item ? null : item(b.dataset.item));
    if (b.dataset.piece) pickPiece(piece?.id === b.dataset.piece ? null : handItem(b.dataset.piece));
    if (b.dataset.ped) { meet(Number(b.dataset.ped)); following = true; const p = pedNow(); if (p) view.look(p.x, p.z, Math.min(view.far(), 6)); press('[data-ped]', (q) => q === b); pedCard(); }
  });
  info.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button'); if (!b) return;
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
  const undo = (): void => { const last = done.pop(); if (!last) return; town.undo(last.was); undone.push(last); view.refresh(); stats(); };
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
  let tab: HandTab | 'Remove' | null = null, piece: HandItem | null = null, razing = false, storey = 0, turned = 0, room = true, wallsDown = true, roofs = false;
  interface Spot { x: number; y: number }
  function cut(): void {
    const all: Show = mode === 'hand' ? { storey, low: wallsDown, roofs } : { storey: STOREYS, low: false, roofs: true };
    view.cut(all); $('#st-storey').textContent = ['Ground', '1st floor', '2nd floor'][storey]; press('#st-walls', () => wallsDown); press('#st-roofs', () => roofs);
  }
  function chooseTab(next: HandTab | 'Remove' | null): void {
    tab = next; razing = tab === 'Remove'; press('[data-tab]', (b) => b.dataset.tab === tab); options.innerHTML = '';
    if (mode !== 'hand') { piece = null; return; }
    tray.hidden = !tab; items.innerHTML = '';
    if (razing) { piece = null; about.innerHTML = '<b>Remove</b><span>Click a piece to take it away, or drag a box to clear this floor.</span>'; canvas.classList.add('st-building'); return; }
    const found = HAND.filter((h) => h.tab === tab); paintPictures(found.map((h) => h.model));
    if (tab === 'Walls') options.innerHTML = `<b>Drag</b><button type="button" data-shape="room" aria-pressed="${room}">A room</button><button type="button" data-shape="line" aria-pressed="${!room}">One wall</button>`;
    if (tab === 'Furniture' || tab === 'Garden') options.innerHTML = '<b>Facing</b><button type="button" data-spin="1">Turn (R)</button>';
    items.innerHTML = found.map((h) => `<button type="button" data-piece="${h.id}">${badge(h.pack)}${image(h.model)}<span>${h.name}</span></button>`).join(''); items.scrollLeft = 0;
    pickPiece(found[0] ?? null);
  }
  const NOTES: Record<HandTab, string> = { Walls: 'Drag from corner to corner.', Doors: 'Click a wall to put it in.', Floors: 'Drag to lay it.', Roofs: 'Drag over the rooms it covers. It sits on this floor’s walls.', Furniture: 'Click to place it.', Garden: 'Click to place it.' };
  function pickPiece(next: HandItem | null): void {
    if (next?.pack && !owns(next.pack)) { togglePacks(true); return; }
    piece = next; view.trace([], true); if (next) meet(null); press('[data-piece]', (b) => b.dataset.piece === piece?.id); canvas.classList.toggle('st-building', !!piece || razing);
    about.innerHTML = piece ? `<b>${piece.name}</b><span>${NOTES[piece.tab]} Free to build.</span>` : '';
    if (piece?.tab === 'Roofs' && !roofs) { roofs = true; cut(); }
  }
  const spinPiece = (): void => { turned = (turned + 1) % 4; if (lastSpot) handPreview(lastSpot, lastSpot); };
  $('#st-hand').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
    if (b.dataset.tab) chooseTab(tab === b.dataset.tab ? null : (b.dataset.tab as HandTab));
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
  const byHand = (): boolean => mode === 'hand' && (!!piece || razing), clearMarks = (): void => { if (mode === 'hand') view.trace([], true); else view.mark([], true); };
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
    if (s && e.type === 'pointerup') { const end = spotAt(e.clientX, e.clientY); if (end) make(edits(s, end, moved <= 6)); }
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
    if (e.ctrlKey || e.metaKey) { if (key === 'z' && !e.shiftKey) undo(); else if (key === 'y' || key === 'z') redo(); else return; }
    else if (key === 'escape') { if (!sheet.hidden) toggleSheet(false); else if (!packs.hidden) togglePacks(false); else if (tool) pick(null); else if (piece) pickPiece(null); else if (group) choose(null); else if (tab) chooseTab(null); else { chosen = null; meet(null); info.hidden = true; } }
    else if (key === ' ' && target.tagName !== 'BUTTON') pace(speed ? 0 : 1);
    else if (key === 'r' && mode === 'hand') spinPiece();
    else if (key === 'q') view.turn(-Math.PI / 8); else if (key === 'e') view.turn(Math.PI / 8);
    else if (key === '+' || key === '=') view.zoom(0.85); else if (key === '-') view.zoom(1.18);
    else if (key === 'arrowleft' || key === 'a') view.pan(step, 0); else if (key === 'arrowright' || key === 'd') view.pan(-step, 0);
    else if (key === 'arrowup' || key === 'w') view.pan(0, step); else if (key === 'arrowdown' || key === 's') view.pan(0, -step);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ---- Clocks, menu, packs, saving -----------------------------------------------------------------------
  function pace(next: number): void { speed = next; press('[data-speed]', (b) => Number(b.dataset.speed) === speed); run(); }
  function run(): void {
    window.clearInterval(days); days = 0;
    if (active && speed && !document.hidden) days = window.setInterval(() => { town.step(); view.refresh(); stats(); if (town.day % 12 === 0) save(); }, PACE[speed]);
    if (active && !document.hidden && !beat) { lastBeat = performance.now(); beat = requestAnimationFrame(live); }
  }
  let beat = 0, lastBeat = 0, wasNear = false;
  /** People and the sun, about thirty times a second, and only while there is something to see. */
  function live(): void {
    const now = performance.now(); beat = 0; if (!active || document.hidden) return;
    beat = requestAnimationFrame(live);
    const gone = Math.min(0.1, (now - lastBeat) / 1000); if (gone < 0.03) return; lastBeat = now;
    if (!speed) return;
    if (passing) setHour(hour + (gone * speed * 24) / ROUND, 'clock');
    if (!crowd) return;
    const near = view.far() < 40;
    // From high up nobody can be made out, so nobody is drawn; they still go about their day.
    crowd.step(gone * [0, 1, 1.6, 2.4][speed], hour, owns('east') && town.style === 'east'); if (near || wasNear) view.people(near ? crowd.figures() : [], picked); wasNear = near;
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
  function toggleSheet(on: boolean): void { sheet.hidden = !on; $('#st-sure').hidden = true; $('#st-menu').setAttribute('aria-expanded', String(on)); if (on) togglePacks(false); }
  $('#st-menu').addEventListener('click', () => toggleSheet(!!sheet.hidden));
  function togglePacks(on: boolean): void {
    packs.hidden = !on; $('#st-pack').setAttribute('aria-expanded', String(on)); if (!on) return;
    toggleSheet(false); paintPictures(PACKS.flatMap((p) => p.show));
    packs.innerHTML = `<button type="button" class="st-close" aria-label="Close">×</button><h3>Supporter packs</h3><p>Building, zones, people, time of day and building by hand are free, and stay free. Packs are extra looks, for anyone who wants to back the project.</p>${PACKS.map((p) => `<article><div class="st-shots">${p.show.map(image).join('')}</div><h3>${p.name}</h3><p>${p.note}</p><ul>${p.inside.map((i) => `<li>${i}</li>`).join('')}</ul>${!p.shop ? '<p class="st-tip">Being tested, so it is open to everyone for now.</p>' : owns(p.id) ? '<p class="st-tip">It is yours. Thank you for the support!</p>' : `<p><a href="${escape(p.shop)}" target="_blank" rel="noopener">Support the team and get it</a></p><form data-pack="${p.id}"><input name="code" aria-label="Code from the shop" placeholder="Code from the shop" autocomplete="off"><button>Open it</button></form>`}</article>`).join('')}`;
  }
  $('#st-pack').addEventListener('click', () => togglePacks(!!packs.hidden));
  packs.addEventListener('click', (e) => { if ((e.target as Element).closest('.st-close')) togglePacks(false); });
  packs.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target as HTMLFormElement, id = f.dataset.pack!; if (await redeem(id, String(new FormData(f).get('code')))) { togglePacks(true); chooseMode(mode); } else tell('That code does not open this pack'); });
  sheet.addEventListener('click', (e) => {
    const d = (e.target as HTMLElement).dataset;
    if (d.site) { site = d.site as Site; press('[data-site]', (b) => b.dataset.site === site); }
    if (d.look !== undefined) { if (d.look && !owns(d.look)) { togglePacks(true); return; } style = d.look; press('[data-look]', (b) => b.dataset.look === style); if (style === 'east' && site === 'temperate') { site = 'mediterranean'; press('[data-site]', (b) => b.dataset.site === site); } }
    if (d.new) { asked = d.new as typeof asked; $('#st-sure b').textContent = town.name; $('#st-sure').hidden = false; }
    if (d.sure) { if (d.sure === 'yes') { const seed = 1 + Math.floor(Math.random() * 9999), next = asked === 'wild' ? Town.wild(site, seed) : Town.sample(site, seed, style); next.style = style; open(next); chooseMode(mode); if (asked === 'wild') $('#st-hints').hidden = false; } toggleSheet(false); }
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

  let started = false;
  return (on) => {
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
    pace(speed); stats();
  };
}
