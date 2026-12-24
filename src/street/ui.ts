/** Street mode's page: the toolbar, the cards, the pointer and the clock around a town (docs/STREET.md). */
import './street.css';
import { GROUPS, ITEMS, SITES, item, type Group, type Item, type Site } from './catalog.ts';
import { SIZE, Town, type Before, type Building, type Tile } from './town.ts';
import { createView, type StreetView } from './view.ts';

const KEY = 'uob-street';
/** Milliseconds to a day at each speed. */
const PACE = [0, 1500, 700, 300];
const HINTS = ['Pick Roads and drag to lay a street', 'Pick Zones and paint homes beside it', 'Add shops, offices or industry for jobs', 'Add a wind turbine and a water tower', 'Give people a school, a clinic and a park'];
const ICONS: Partial<Record<Group, string>> = { Zones: 'house0', Services: 'school', Utilities: 'windmill', Parks: 'playground', 'City art': 'plaza', Farm: 'farm', Nature: 'leaf1' };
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

let show: ((on: boolean) => void) | null = null;
export function showStreet(on: boolean): void {
  if (!show && !on) return;
  (show ??= build())(on);
}

function build(): (on: boolean) => void {
  const root = document.createElement('section');
  root.id = 'street'; root.hidden = true; root.setAttribute('aria-label', 'Street: city builder');
  root.innerHTML = `
    <canvas id="st-canvas" tabindex="0" aria-label="The town. Drag to build with the chosen tool, or to move when none is chosen."></canvas>
    <div id="st-top">
      <div class="st-card st-stats">
        <input id="st-name" maxlength="40" aria-label="Town name" spellcheck="false">
        <span class="st-stat" title="People"><i>People</i><b id="st-people"></b></span>
        <button class="st-stat" id="st-money" type="button" title="Money. Click for endless money."><i>Money</i><b></b></button>
        <span class="st-stat" title="How people feel"><i>Mood</i><b id="st-mood"></b></span>
        <span class="st-stat" title="Power used and made"><i>Power</i><b id="st-power"></b></span>
        <span class="st-stat" title="Water used and supplied"><i>Water</i><b id="st-water"></b></span>
        <span class="st-want" title="What people want: homes, shops, work"><span><i id="st-h"></i></span><span><i id="st-s"></i></span><span><i id="st-w"></i></span><em>Homes</em><em>Shops</em><em>Work</em></span>
      </div>
      <div class="st-card st-clock">
        <span id="st-day"></span>
        <span role="group" aria-label="Speed"><button data-speed="0" type="button" aria-label="Pause" title="Pause (space)">❚❚</button><button data-speed="1" type="button" aria-label="Normal speed">▶</button><button data-speed="2" type="button" aria-label="Fast">▶▶</button><button data-speed="3" type="button" aria-label="Fastest">▶▶▶</button></span>
        <button id="st-undo" type="button" title="Undo (Ctrl+Z)" aria-label="Undo">↶</button><button id="st-redo" type="button" title="Redo (Ctrl+Y)" aria-label="Redo">↷</button>
        <button id="st-menu" type="button" aria-expanded="false" aria-controls="st-sheet">Town</button>
      </div>
    </div>
    <div class="st-card" id="st-sheet" hidden>
      <h3>New town</h3>
      <div class="st-sites" role="group" aria-label="Where">${Object.entries(SITES).map(([id, s], i) => `<button type="button" data-site="${id}" aria-pressed="${!i}">${s.name}</button>`).join('')}</div>
      <p><button type="button" class="st-main" data-new="wild">Empty land</button> <button type="button" class="st-main" data-new="sample">Finished town</button></p>
      <p id="st-sure" hidden>This replaces <b></b>. <button type="button" data-sure="yes">Replace it</button> <button type="button" data-sure="no">Keep it</button></p>
      <h3>This town</h3>
      <p>Saved in this browser as you build. <button type="button" id="st-export">Save a copy</button> <button type="button" id="st-import">Open a copy</button><input id="st-file" type="file" accept=".json,application/json" hidden></p>
    </div>
    <div class="st-card" id="st-hints"><button type="button" class="st-close" aria-label="Close first steps">×</button><h3>First steps</h3><ol>${HINTS.map((h) => `<li>${h}</li>`).join('')}</ol><p>Right-drag moves the map, the wheel zooms, Q and E turn it. On a phone use two fingers.</p></div>
    <div id="st-advice" role="status" hidden></div>
    <div class="st-card" id="st-info" hidden></div>
    <div id="st-eye" role="group" aria-label="View"><button type="button" data-eye="left" aria-label="Turn left">⟲</button><button type="button" data-eye="right" aria-label="Turn right">⟳</button><button type="button" data-eye="in" aria-label="Zoom in">+</button><button type="button" data-eye="out" aria-label="Zoom out">−</button></div>
    <div id="st-bottom">
      <div class="st-card" id="st-tray" hidden><div id="st-items"></div><div id="st-about"></div></div>
      <div class="st-card" id="st-bar" role="toolbar" aria-label="Build">${GROUPS.map((g) => `<button type="button" data-group="${g}" aria-pressed="false"><span class="st-pic">${g === 'Roads' ? drawn('road') : g === 'Terrain' ? drawn('water') : g === 'Bulldoze' ? drawn('bulldoze') : ''}</span>${g}</button>`).join('')}</div>
    </div>`;
  document.body.append(root);
  const $ = <T extends HTMLElement = HTMLElement>(s: string): T => root.querySelector<T>(s)!;
  const canvas = $<HTMLCanvasElement>('#st-canvas'), tray = $('#st-tray'), items = $('#st-items'), about = $('#st-about'), info = $('#st-info'), sheet = $('#st-sheet'), advice = $('#st-advice'), nameBox = $<HTMLInputElement>('#st-name');

  // ---- The town ------------------------------------------------------------------------------------------
  let town: Town, first = false;
  try { const kept = localStorage.getItem(KEY); if (kept) town = Town.load(kept); else throw new Error('none'); } catch { town = Town.sample('temperate', 4); first = true; }
  $('#st-hints').hidden = !first;
  let view: StreetView;
  try { view = createView(canvas); } catch (error) { root.remove(); throw error; }
  let active = false, speed = 1, tool: Item | null = null, group: Group | null = null, chosen: number | null = null, clock = 0, savedAt = 0, savedVersion = -1, said = '', saidUntil = 0;
  const done: { id: string; tiles: Tile[]; was: Before }[] = [], undone: { id: string; tiles: Tile[] }[] = [];

  const save = (): void => { if (savedVersion === town.version && Date.now() - savedAt < 20000) return; try { localStorage.setItem(KEY, town.save()); savedVersion = town.version; savedAt = Date.now(); } catch { tell('This browser is not keeping the town: use Town, Save a copy'); } };
  const tell = (text: string): void => { said = text; saidUntil = performance.now() + 3200; stats(); };
  function open(next: Town): void { town = next; done.length = undone.length = 0; chosen = null; info.hidden = true; nameBox.value = town.name; view.show(town); view.look(SIZE * 0.42, SIZE / 2, 28); stats(); save(); }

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
    describe();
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
    info.innerHTML = `<button type="button" class="st-close" aria-label="Close">×</button><h3>${it.name}</h3><p>${it.note}</p><ul>${rows.map((r) => `<li>${r}</li>`).join('')}</ul><button type="button" id="st-raze">Bulldoze</button>`;
  }
  function figures(it: Item, k = 1): string[] {
    const out: string[] = [];
    if (it.power) out.push(it.power < 0 ? `Makes ${-it.power} power` : `Uses ${it.power * k} power`);
    if (it.water) out.push(it.water < 0 ? `Supplies ${-it.water} water` : `Uses ${it.water * k} water`);
    if (it.serves) out.push(`${{ learning: 'Learning', health: 'Health', safety: 'Safety', fun: 'Fun' }[it.serves]} within ${it.reach} tiles`);
    if (it.upkeep) out.push(`Upkeep ${it.upkeep} a day`);
    return out;
  }

  // ---- Toolbar -------------------------------------------------------------------------------------------
  const pictures = new Map<string, string>();
  const picture = (it: Item): string => (it.zone ? it.big?.[0] ?? it.models[0] : it.models[0]);
  function paintPictures(names: string[]): void { const missing = names.filter((n) => !pictures.has(n)); if (missing.length) for (const [n, url] of view.portraits(missing)) pictures.set(n, url); }
  const image = (name: string): string => `<img src="${pictures.get(name)}" alt="" draggable="false">`;
  function pick(next: Item | null): void {
    tool = next; view.mark([], true);
    canvas.classList.toggle('st-building', !!tool);
    for (const b of items.querySelectorAll<HTMLElement>('button')) b.setAttribute('aria-pressed', String(b.dataset.item === tool?.id));
    about.innerHTML = tool ? `<b>${tool.name}</b><span>${tool.note}</span><ul><li>${tool.cost} each${tool.size === 2 ? ', 2 by 2 tiles' : ''}</li>${figures(tool).map((r) => `<li>${r}</li>`).join('')}</ul>` : '';
  }
  function choose(next: Group | null): void {
    group = next;
    for (const b of root.querySelectorAll<HTMLElement>('[data-group]')) b.setAttribute('aria-pressed', String(b.dataset.group === group));
    const list = ITEMS.filter((i) => i.group === group);
    tray.hidden = !group;
    if (group) {
      paintPictures(list.filter((i) => i.models.length).map(picture));
      items.innerHTML = list.map((i) => `<button type="button" data-item="${i.id}" title="${escape(i.note)}" ${i.colour ? `style="--zone:${i.colour}"` : ''}>${i.models.length ? image(picture(i)) : drawn(i.id)}<span>${i.name}</span></button>`).join('');
      items.scrollLeft = 0;
    }
    pick(list[0] ?? null);
  }
  root.querySelector('#st-bar')!.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-group]'); if (b) choose(group === b.dataset.group ? null : (b.dataset.group as Group)); });
  items.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-item]'); if (b) pick(tool?.id === b.dataset.item ? null : item(b.dataset.item!)); });
  info.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (b?.id === 'st-raze') { const it = chosen === null ? undefined : town.buildings.get(chosen); if (it) apply('bulldoze', [{ x: it.x, y: it.y }]); }
    if (b) { chosen = null; info.hidden = true; }
  });

  // ---- Building ------------------------------------------------------------------------------------------
  function apply(id: string, tiles: Tile[], again = false): void {
    const was = town.before(id, tiles), { done: n, cost, why } = town.use(id, tiles);
    if (!n) { if (why) tell(why); return; }
    was.cost = cost; done.push({ id, tiles, was }); if (done.length > 60) done.shift();
    if (!again) undone.length = 0;
    if (why) tell(why);
    view.refresh(); stats();
  }
  const undo = (): void => { const last = done.pop(); if (!last) return; town.undo(last.was); undone.push(last); view.refresh(); stats(); };
  const redo = (): void => { const next = undone.pop(); if (next) apply(next.id, next.tiles, true); };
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

  // ---- Pointer: one finger or the left button builds, two fingers or the right button move ---------------
  const fingers = new Map<number, { x: number; y: number }>();
  let from: Tile | null = null, to: Tile | null = null, moving = false, moved = 0, spread = 0;
  const middle = (): { x: number; y: number; d: number } => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = fingers.size > 1 ? 99 : 0;
    if (!sheet.hidden) toggleSheet(false);
    if (fingers.size === 2) { from = to = null; moving = true; spread = middle().d; view.mark([], true); return; }
    moving = !tool || e.button > 0;
    from = to = moving ? null : view.tileAt(e.clientX, e.clientY);
    if (from) preview(from, from);
  });
  canvas.addEventListener('pointermove', (e) => {
    const held = fingers.get(e.pointerId);
    if (!held) { if (tool && e.pointerType === 'mouse') { const t = view.tileAt(e.clientX, e.clientY); if (t) preview(t, t); else view.mark([], true); } return; }
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size === 2) {
      const was = middle(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); const now = middle();
      view.pan(now.x - was.x, now.y - was.y); if (now.d > 10 && spread > 10) view.zoom(spread / now.d, now.x, now.y); spread = now.d; return;
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (moving) { if (moved > 4) view.pan(dx, dy); return; }
    const t = view.tileAt(e.clientX, e.clientY);
    if (from && t && (t.x !== to?.x || t.y !== to?.y)) { to = t; preview(from, t); }
  });
  const lift = (e: PointerEvent): void => {
    if (!fingers.delete(e.pointerId)) return;
    const a = from, b = to, tapped = moving && moved <= 4 && e.button === 0 && e.type === 'pointerup';
    from = to = null;
    // The finger left after a pinch goes on moving the map, and never builds.
    if (fingers.size) return;
    view.mark([], true);
    if (a && b && tool && e.type === 'pointerup') apply(tool.id, stretch(tool, a, b));
    else if (tapped && !tool) { const t = view.tileAt(e.clientX, e.clientY), at: Building | undefined = t ? town.buildingAt(t.x, t.y) : undefined; chosen = at?.id ?? null; describe(); }
    moving = false;
  };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', () => { if (!fingers.size) view.mark([], true); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0032), e.clientX, e.clientY); }, { passive: false });
  $('#st-eye').addEventListener('click', (e) => { const w = (e.target as HTMLElement).dataset.eye; if (w === 'left' || w === 'right') view.turn(w === 'left' ? -Math.PI / 4 : Math.PI / 4); else if (w) view.zoom(w === 'in' ? 0.8 : 1.25); });
  // Ahead of the map's own shortcuts while Street is open.
  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    if (!active || (target !== document.body && !root.contains(target))) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) { if (e.key === 'Enter') target.blur(); return; }
    const key = e.key.toLowerCase(), step = 60;
    if (e.ctrlKey || e.metaKey) { if (key === 'z' && !e.shiftKey) undo(); else if (key === 'y' || key === 'z') redo(); else return; }
    else if (key === 'escape') { if (!sheet.hidden) toggleSheet(false); else if (tool) pick(null); else if (group) choose(null); else { chosen = null; describe(); } }
    else if (key === ' ' && target.tagName !== 'BUTTON') pace(speed ? 0 : 1);
    else if (key === 'q') view.turn(-Math.PI / 8); else if (key === 'e') view.turn(Math.PI / 8);
    else if (key === '+' || key === '=') view.zoom(0.85); else if (key === '-') view.zoom(1.18);
    else if (key === 'arrowleft' || key === 'a') view.pan(step, 0); else if (key === 'arrowright' || key === 'd') view.pan(-step, 0);
    else if (key === 'arrowup' || key === 'w') view.pan(0, step); else if (key === 'arrowdown' || key === 's') view.pan(0, -step);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ---- Clock, menu, saving -------------------------------------------------------------------------------
  function pace(next: number): void { speed = next; for (const b of root.querySelectorAll<HTMLElement>('[data-speed]')) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === speed)); run(); }
  function run(): void {
    window.clearInterval(clock); clock = 0;
    if (active && speed && !document.hidden) clock = window.setInterval(() => { town.step(); view.refresh(); stats(); if (town.day % 12 === 0) save(); }, PACE[speed]);
  }
  root.querySelector('.st-clock')!.addEventListener('click', (e) => { const s = (e.target as HTMLElement).dataset.speed; if (s) pace(Number(s)); });
  $('#st-undo').addEventListener('click', undo); $('#st-redo').addEventListener('click', redo);
  $('#st-money').addEventListener('click', () => { town.free = !town.free; town.version++; stats(); });
  nameBox.addEventListener('change', () => { town.name = nameBox.value.trim() || 'New town'; nameBox.value = town.name; town.version++; save(); });
  $('#st-hints .st-close').addEventListener('click', () => { $('#st-hints').hidden = true; });
  let site: Site = 'temperate', asked: 'wild' | 'sample' = 'wild';
  function toggleSheet(on: boolean): void { sheet.hidden = !on; $('#st-sure').hidden = true; $('#st-menu').setAttribute('aria-expanded', String(on)); }
  $('#st-menu').addEventListener('click', () => toggleSheet(!!sheet.hidden));
  sheet.addEventListener('click', (e) => {
    const d = (e.target as HTMLElement).dataset;
    if (d.site) { site = d.site as Site; for (const b of sheet.querySelectorAll<HTMLElement>('[data-site]')) b.setAttribute('aria-pressed', String(b.dataset.site === site)); }
    if (d.new) { asked = d.new as typeof asked; $('#st-sure b').textContent = town.name; $('#st-sure').hidden = false; }
    if (d.sure) { if (d.sure === 'yes') { const seed = 1 + Math.floor(Math.random() * 9999); open(asked === 'wild' ? Town.wild(site, seed) : Town.sample(site, seed)); if (asked === 'wild') $('#st-hints').hidden = false; } toggleSheet(false); }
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
    if (!on) { save(); run(); return; }
    view.resize();
    if (!started) {
      started = true; nameBox.value = town.name; view.show(town); view.look(28, 32, innerWidth < 760 ? 34 : 28);
      paintPictures(Object.values(ICONS));
      for (const [g, name] of Object.entries(ICONS)) root.querySelector(`[data-group="${g}"] .st-pic`)!.innerHTML = image(name);
    }
    pace(speed); stats();
  };
}
