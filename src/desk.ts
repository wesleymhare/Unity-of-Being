/**
 * The editing desk: how Edit looks in every map mode (owner, 26 Dec 2026, on the edit mode mockup: "implement it"). The lens rail is
 * docked on the left, the tools stand beside it, what is selected has a card on the right, the world has a bar on top and
 * the styles have one below. Street keeps its own bar, and the rooms (Characters, Life) their own pages.
 *
 * The old editor's parts keep their ids and their code (src/edit-ui.ts, src/borders.ts, src/bounds.ts); this file only
 * puts them where they belong, and adds what the mockup had and the old editor did not: a brush that gives land away,
 * lines, pins, names and arrows, an eraser, undo for the whole world, a look at real history, and how each lens looks.
 */
import type { GeoJSONSource, Map as MapLibre, MapMouseEvent, MapTouchEvent } from 'maplibre-gl';
import type { BordersUi } from './borders.ts';
import type { EditUi } from './edit-ui.ts';
import type { PolityRecord } from './hex/board-data.ts';
import { MAX_LAND_POINTS, MAX_NOTES, NOBODY, polityId, type Note, type NoteKind } from './edit.ts';
import { centerLngLat, hexAt, neighbours } from './hex/grid.ts';
import { iconSwitch } from './hex/icon-switch.ts';
import { LINES, drawFacts, type Subject } from './facts.ts';
import './desk.css';

type Point = [number, number];
type Tool = 'pick' | 'border' | 'give' | 'paint' | 'line' | 'arrow' | 'pin' | 'name' | 'erase';
export interface DeskHost {
  map: MapLibre; borders: BordersUi; edit: EditUi;
  year(): number; fmtYear(year: number): string;
  polities(): PolityRecord[];
  kinds(lens: string): { n: string; c: string }[];
  picked(): string | null;
  /** Every tile a polity holds this year. */
  hexesOf(id: string): Promise<number[]>;
  /** The tool, or what is selected, may have changed. */
  drawn(): void;
}
export interface DeskUi { open(on: boolean): void; redraw(): void; click(event: MapMouseEvent): boolean;
  /** What the record says about the thing picked, for its info box. */
  facts(rows: { label: string; value: string }[]): void;
  /** The tool in hand, or '' with the desk shut. */
  tool(): string }

const ICON: Record<Tool, string> = {
  pick: 'M5 3l13 8-6 1.500-3 6z', border: 'M5 8l8-4 7 7-4 8-9-2zM5 8h.1M13 4h.1M20 11h.1M16 19h.1M7 17h.1', give: 'M4 12l8-8 8 8-8 8zM4 12h16', paint: 'M14 4l6 6-8 7-5-5zM7 12l-3 8 8-3',
  line: 'M3 18c5-1 4-9 9-9s4-5 9-5', arrow: 'M4 19C6 9 12 6 20 6M15 3l5 3-4 5', pin: 'M12 21c5-6 7-9 7-12a7 7 0 10-14 0c0 3 2 6 7 12zM12 7v4M10 9h4', name: 'M5 19l7-15 7 15M8 13h8', erase: 'M4 15l9-10 7 6-8 9H8zM9 10l7 6',
};
const TITLE: Record<Tool, string> = { pick: 'Pick', border: 'Border', give: 'Give land', paint: 'Paint', line: 'Line', arrow: 'Arrow', pin: 'Pin', name: 'Name', erase: 'Erase' };
const LENS: Record<string, string> = { polities: 'Polities', peoples: 'Peoples', societies: 'Societies', ideologies: 'Ideologies', worldviews: 'Worldviews', biomes: 'Biomes' };
const NOTHING: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const INKS = ['#c7694f', '#5b8fb5', '#e2c274', '#6f9f63', '#9a6fa8', '#f6ecd2'];
interface Look { warm: number; colour: number; light: number; contrast: number; paper: number }
const PLAIN: Look = { warm: 0, colour: 100, light: 100, contrast: 100, paper: 0 };
const SLIDERS: [keyof Look, string, number, number][] = [['warm', 'Warmth', -100, 100], ['colour', 'Colour', 0, 200], ['light', 'Light', 50, 150], ['contrast', 'Contrast', 50, 150], ['paper', 'Paper', 0, 100]];
const LOOKS_KEY = 'uob-looks';

export function initDesk(host: DeskHost): DeskUi {
  const { map, borders, edit } = host, body = document.body;
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, id: string, html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (id) e.id = id; e.innerHTML = html; return e; };
  const mode = (): string => body.dataset.mode ?? 'learn', lands = $<HTMLDetailsElement>('edit-lands');
  let on = false, tool: Tool = 'pick', to = '', ink = INKS[0], size = 2, chosen = -1, joining = '', busy = false;

  // ---- The parts, put where they belong
  const top = el('div', 'desk-top'), tools = el('aside', 'desk-tools'), card = el('aside', 'desk-card'), said = el('p', 'desk-say');
  $('edit').append(top, tools, card);
  tools.setAttribute('aria-label', 'Tools'); card.setAttribute('aria-label', 'Details'); said.setAttribute('role', 'status');
  const button = (id: string, text: string, title: string, run: () => void): HTMLButtonElement => { const b = el('button', id); b.type = 'button'; b.textContent = text; b.title = title; b.addEventListener('click', run); return b; };
  const undo = button('desk-undo', 'Undo', 'Take back the last change (Ctrl+Z)', () => { borders.rest(); chosen = -1; edit.undo(); });
  const redo = button('desk-redo', 'Redo', 'Put it back (Ctrl+Shift+Z)', () => { borders.rest(); chosen = -1; edit.redo(); });
  const real = button('desk-real', 'Hold for real history', 'Shows the record without your changes for as long as you hold it', () => {});
  const showTools = button('desk-see-tools', 'Tools', 'Show or hide the tools', () => side('tools', !body.classList.contains('desk-tools-on')));
  const showCard = button('desk-see-card', 'Details', 'Show or hide the details', () => side('card', !body.classList.contains('desk-card-on')));
  const done = $('edit-close');
  done.textContent = 'Done'; done.setAttribute('aria-label', 'Finish editing');
  top.append($('edit-branch'), $('edit-menu-btn'), undo, redo, real, showTools, showCard, done, $('edit-menu'));
  for (const [event, held] of [['pointerdown', true], ['pointerup', false], ['pointerleave', false], ['blur', false]] as const) real.addEventListener(event, () => edit.peek(held));
  real.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); edit.peek(true); } });
  real.addEventListener('keyup', () => edit.peek(false));

  const head = el('h2', 'desk-title'), tabs = el('div', 'desk-tabs', '<button type="button" data-tab="map" aria-pressed="true">What is there</button><button type="button" data-tab="look" aria-pressed="false">How it looks</button>');
  const what = el('div', 'desk-what'), look = el('div', 'desk-look'); look.hidden = true;
  const start = el('div', 'desk-start'), blank = button('desk-blank', 'Blank slate', 'Put away everything real here, and start from bare land', () => {
    const wipe = !borders.blank(); edit.select(null);
    borders.setBlank(wipe); if (wipe) pickTool('border');
  });
  const kind = $('lands-kind'), random = $('lands-deal');
  random.textContent = 'Random'; random.title = 'Fill the part of the map on screen with made-up ones';
  random.addEventListener('click', () => { edit.select(null); if (tool !== 'border') pickTool('border'); });
  start.append(blank, random, kind);
  const grid = el('div', 'desk-grid');
  for (const t of Object.keys(ICON) as Tool[]) { const b = button('', '', '', () => pickTool(t)); b.dataset.tool = t; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[t]}"/></svg>${TITLE[t]}`; grid.append(b); }
  const slot = el('div', 'desk-slot'), palette = el('div', 'desk-palette');
  what.append(start, grid, said, lands, palette, slot);
  tools.append(head, tabs, what, look);
  const item = el('div', 'desk-item'), one = $('lands-one'), limits = $('edit-limits');
  item.hidden = true;
  const words = el('label', 'desk-words', 'Its story <textarea rows="3" maxlength="4000"></textarea>');
  one.querySelector('.edit-btns')!.before(words);
  const facts = el('div', 'desk-facts'); facts.className = 'desk-facts';
  const join = button('desk-join', 'Join to another', 'Gives all its land to the next country you click', () => {
    const p = edit.selected(), rec = p && host.polities().find((x) => x.k === p.k);
    joining = joining || !rec ? '' : polityId(rec); redraw();
  });
  document.querySelector('#edit-form .edit-btns')!.append(join);
  // The info box comes first, what can be done with the whole thing last.
  $('edit-form').append($('edit-themes'), $('edit-provs'), document.querySelector('#edit-form .edit-check')!, document.querySelector('#edit-form .edit-btns')!);
  card.append(document.querySelector('.edit-selrow')!, one, item, $('edit-form'), limits, $('edit-status'));
  document.querySelector('#edit > .edit-bar')?.remove();
  new MutationObserver(() => { const panel = body.querySelector<HTMLElement>(':scope > .pb'); if (panel) slot.append(panel); }).observe(body, { childList: true });
  tabs.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b) tab(b.dataset.tab!); });
  function tab(id: string): void {
    for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tab === id));
    what.hidden = id !== 'map'; look.hidden = id !== 'look';
    if (id === 'look') sliders();
  }
  /** Narrow screens have room for one side at a time. */
  function side(id: 'tools' | 'card', show: boolean): void {
    body.classList.toggle(`desk-${id}-on`, show);
    if (show && innerWidth < 1000) body.classList.toggle(id === 'tools' ? 'desk-card-on' : 'desk-tools-on', false);
    showTools.setAttribute('aria-pressed', String(body.classList.contains('desk-tools-on'))); showCard.setAttribute('aria-pressed', String(body.classList.contains('desk-card-on')));
  }

  // ---- Tools
  let quiet = 0;
  const say = (text: string): void => { window.clearTimeout(quiet); said.textContent = text; if (text) quiet = window.setTimeout(() => { said.textContent = ''; }, 7000); };
  const offered = (): Tool[] => {
    const l = borders.lens();
    return [...(['pick', 'border'] as Tool[]), ...(l ? [] : ['give'] as Tool[]), ...(mode() === 'world' ? ['paint'] as Tool[] : []), 'line', 'arrow', 'pin', 'name', 'erase'];
  };
  function pickTool(next: Tool): void {
    tool = next; joining = '';
    if (next !== 'pick') chosen = -1;
    if (lands.open !== (next === 'border')) lands.open = next === 'border';
    const paint = $('painted-build'), painting = paint.getAttribute('aria-pressed') === 'true';
    if (mode() === 'world' && painting !== (next === 'paint')) paint.click();
    say(''); redraw();
  }
  // The painting tools can also be opened and shut by the mode itself (src/modes.ts).
  new MutationObserver(() => {
    if (!on || mode() !== 'world') return;
    const painting = $('painted-build').getAttribute('aria-pressed') === 'true';
    if (painting && tool !== 'paint') pickTool('paint'); else if (!painting && tool === 'paint') pickTool('pick');
  }).observe($('painted-build'), { attributes: true, attributeFilter: ['aria-pressed'] });

  function palettes(): void {
    const l = borders.lens(), rows: { id: string; n: string; c: string }[] = [];
    let title = '';
    palette.replaceChildren();
    if (tool === 'give') {
      title = 'Give land to';
      const b = map.getBounds(), y = host.year(), seen = new Set<string>(), all = host.polities().filter((p) => !p.g && !p.off && p.s <= y && y <= p.e).sort((a, z) => z.sz - a.sz);
      const near = all.filter((p) => { const at = p as unknown as { lx?: number; ly?: number }, q = p.ring?.[0] ?? (at.lx === undefined ? null : [at.lx, at.ly!]); return q && b.contains(q as Point); });
      const chosenOne = all.find((p) => polityId(p) === to);
      for (const p of [...(chosenOne ? [chosenOne] : []), ...near.filter((p) => p.ring), ...near]) { const id = polityId(p); if (seen.has(id) || rows.length >= 11) continue; seen.add(id); rows.push({ id, n: p.n, c: p.c }); }
      if (!to && rows.length) to = rows[0].id;
      rows.push({ id: NOBODY, n: 'Nobody', c: '#d8cba7' });
    } else if (tool === 'border' && l) { title = l === 'biomes' ? 'Climate' : LENS[l]; rows.push(...host.kinds(l).map((k) => ({ id: k.n, ...k }))); } else if (tool === 'line' || tool === 'arrow' || tool === 'pin' || tool === 'name') title = 'Colour';
    if (title) { const h = el('h3', ''); h.textContent = title; palette.append(h); }
    if (title === 'Colour') {
      const list = el('div', '', ''); list.className = 'desk-inks';
      for (const c of INKS) { const b = button('', '', c, () => { ink = c; palettes(); }); b.style.background = c; b.setAttribute('aria-label', `Colour ${c}`); b.setAttribute('aria-pressed', String(c === ink)); list.append(b); }
      const own = el('input', ''); own.type = 'color'; own.value = ink; own.setAttribute('aria-label', 'Another colour'); own.addEventListener('change', () => { ink = own.value; palettes(); });
      list.append(own); palette.append(list);
    }
    if (rows.length) {
      const list = el('div', ''); list.className = 'desk-pal';
      for (const r of rows) {
        const b = button('', '', r.n, () => { if (tool === 'give') to = r.id; else { kindOn = kindOn === r.id ? '' : r.id; borders.dye(kindOn ? r : null); } palettes(); });
        b.setAttribute('aria-pressed', String((tool === 'give' ? to : kindOn) === r.id));
        const dot = el('i', ''), text = el('span', ''); dot.style.background = r.c; text.textContent = r.n; b.append(dot, text); list.append(b);
      }
      palette.append(list);
    }
    if (tool === 'give') {
      const find = el('input', 'desk-find'); find.type = 'search'; find.placeholder = 'Another country by name'; find.setAttribute('list', 'desk-all'); find.setAttribute('aria-label', 'Another country by name');
      const list = el('datalist', 'desk-all'), y = host.year(), names = new Map(host.polities().filter((p) => !p.g && !p.off && p.s <= y && y <= p.e).map((p) => [p.n, polityId(p)]));
      for (const n of [...names.keys()].sort()) { const o = document.createElement('option'); o.value = n; list.append(o); }
      find.addEventListener('change', () => { const id = names.get(find.value); if (id) { to = id; palettes(); } });
      palette.append(find, list);
    }
    if (tool === 'give' || tool === 'erase') {
      const s = el('label', ''); s.className = 'desk-slide'; s.innerHTML = `<span>Brush</span><input type="range" min="0" max="7" value="${size}" aria-label="Brush size"><output>${size * 2 + 1}</output>`;
      const input = s.querySelector('input')!; input.addEventListener('input', () => { size = Number(input.value); s.querySelector('output')!.textContent = String(size * 2 + 1); });
      palette.append(s);
    }
  }
  let kindOn = '', seenLens = '';

  // ---- Marks on the map: lines, arrows, pins and names
  const notes = (): Note[] => edit.branch()?.notes ?? [];
  const alive = (n: Note): boolean => n.y <= host.year() && (n.e === undefined || n.e >= host.year());
  let marks: HTMLElement[] = [], way: Point[] | null = null, brushed = new Set<number>(), hand = false;
  function layers(): void {
    if (map.getSource('desk')) return;
    map.addSource('desk', { type: 'geojson', data: NOTHING });
    map.addLayer({ id: 'desk-brush', type: 'fill', source: 'desk', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': ['get', 'c'], 'fill-opacity': ['get', 'a'], 'fill-antialias': false } });
    map.addLayer({ id: 'desk-case', type: 'line', source: 'desk', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['case', ['get', 'on'], '#ffdf4d', '#10181e'], 'line-width': ['case', ['get', 'on'], 8, 6] } });
    map.addLayer({ id: 'desk-line', type: 'line', source: 'desk', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3.4 } });
  }
  const cell = (h: number): Point[] => { const [x, y] = centerLngLat(h), ring: number[] = []; neighbours(h, (j) => ring.push(j)); const k = 0.58, pts = ring.map((j): Point => { const [a, b] = centerLngLat(j); return [x + (a - x) * k, y + (b - y) * k]; }).filter((p) => Math.abs(p[0] - x) < 5).sort((p, q) => Math.atan2(p[1] - y, p[0] - x) - Math.atan2(q[1] - y, q[0] - x)); return pts.length > 2 ? [...pts, pts[0]] : []; };
  function paint(): void {
    const list = notes();
    if (!list.length && !way && !brushed.size && !map.getSource('desk')) return;
    layers();
    const colour = tool === 'erase' ? '#ffffff' : to === NOBODY ? '#d8cba7' : host.polities().find((p) => polityId(p) === to)?.c ?? '#e2c274';
    const lines = list.map((n, i) => ({ n, i })).filter(({ n }) => alive(n) && (n.k === 'line' || n.k === 'arrow'));
    const line = (c: string, p: Point[], lit: boolean): GeoJSON.Feature => ({ type: 'Feature', properties: { c, on: lit }, geometry: { type: 'LineString', coordinates: p } });
    (map.getSource('desk') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [
      ...[...brushed].map((h) => cell(h)).filter((r) => r.length).map((r): GeoJSON.Feature => ({ type: 'Feature', properties: { c: colour, a: tool === 'erase' ? 0.45 : 0.85 }, geometry: { type: 'Polygon', coordinates: [r] } })),
      ...lines.map(({ n, i }) => line(n.c, n.p, on && i === chosen)), ...(way && way.length > 1 ? [line(ink, way, false)] : []),
    ] });
    for (const m of marks) m.remove();
    marks = list.flatMap((n, i) => {
      if (!alive(n)) return [];
      const m = el('span', ''); m.className = `desk-mark ${n.k}${on && i === chosen ? ' on' : ''}`; m.style.setProperty('--c', n.c); m.dataset.i = String(i);
      if (n.k === 'pin' || n.k === 'name' || n.n) { const t = el('b', ''); t.textContent = n.n; m.append(t); }
      map.getCanvasContainer().append(m);
      return [m];
    });
    place();
  }
  function place(): void {
    const list = notes();
    for (const m of marks) {
      const n = list[Number(m.dataset.i)];
      if (!n) continue;
      const end = n.k === 'arrow' ? n.p[n.p.length - 1] : n.k === 'line' ? n.p[Math.floor(n.p.length / 2)] : n.p[0], q = map.project(end);
      m.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
      if (n.k === 'arrow') {
        // The head points the way the last stretch goes, not the last twitch of the hand.
        const back = n.p.slice().reverse().map((p) => map.project(p)).find((p) => Math.hypot(p.x - q.x, p.y - q.y) > 14) ?? map.project(n.p[0]);
        m.style.setProperty('--r', `${(Math.atan2(q.y - back.y, q.x - back.x) * 180) / Math.PI}deg`);
      }
    }
    for (const id of ['desk-brush', 'desk-case', 'desk-line']) if (map.getLayer(id)) { const order = map.getLayersOrder(); if (order.indexOf(id) < order.length - 3) map.moveLayer(id); }
  }
  map.on('move', () => { if (marks.length) place(); });
  const nearNote = (x: number, y: number, reach = 12): number => {
    let best = -1;
    notes().forEach((n, i) => {
      if (!alive(n)) return;
      const pts = n.p.map((p) => map.project(p));
      pts.forEach((p, j) => {
        const q = pts[j + 1] ?? p, dx = q.x - p.x, dy = q.y - p.y, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - p.x - dx * t, y - p.y - dy * t);
        if (d < reach) { reach = d; best = i; }
      });
    });
    return best;
  };
  const change = (work: (list: Note[]) => Note[]): Promise<void> => edit.editTiles((b) => { b.notes = work(b.notes ?? []).slice(0, MAX_NOTES); });
  const add = (n: Note): void => { void change((list) => [...list, n]).then(() => { chosen = notes().length - 1; redraw(); const box = item.querySelector('input'); if (innerWidth >= 1000) { box?.focus(); box?.select(); } }); };

  function itemCard(): void {
    const n = notes()[chosen];
    item.hidden = !n;
    if (!n || item.contains(document.activeElement)) return;
    item.innerHTML = `<p class="desk-kind">${{ line: 'Line', arrow: 'Arrow', pin: 'Pin', name: 'Name' }[n.k]}</p>
      <label class="edit-row">Name <input data-f="n" type="text" maxlength="60"></label>
      <div class="edit-years"><label class="edit-row">Colour <input data-f="c" type="color"></label><label class="edit-row">From <input data-f="y" type="number"></label><label class="edit-row">To <input data-f="e" type="number" placeholder="now on"></label></div>
      <label class="edit-row edit-lore">Its story <textarea data-f="t" rows="3" maxlength="4000"></textarea></label><div class="edit-btns"><button type="button">Delete</button></div>`;
    for (const f of item.querySelectorAll<HTMLInputElement>('[data-f]')) {
      const key = f.dataset.f as 'n' | 'c' | 'y' | 'e' | 't', at = chosen;
      f.value = String(n[key] ?? '');
      f.addEventListener('change', () => void change((list) => list.map((x, i) => {
        if (i !== at) return x;
        const next = { ...x }, v = f.value.trim(), y = Number.parseInt(v, 10);
        if (key === 'n') next.n = v.slice(0, 60); else if (key === 'c') next.c = v;
        else if (key === 't') { if (v) next.t = v; else delete next.t; } else if (key === 'y') { if (Number.isFinite(y)) next.y = Math.max(-3400, Math.min(2026, y)); } else if (Number.isFinite(y)) next.e = Math.max(next.y, Math.min(2026, y)); else delete next.e;
        return next;
      })));
    }
    item.querySelector('button')!.addEventListener('click', () => { const at = chosen; chosen = -1; void change((list) => list.filter((_, i) => i !== at)); });
  }
  // ---- The info box
  let base: { label: string; value: string }[] = [], baseOf = '';
  const subject = (): Subject | null => {
    const l = borders.chosen(), n = notes()[chosen], p = edit.selected();
    if (l) return { id: `land:${l.n}`, own: l.f ?? [], base: [], lines: LINES[l.l ?? ''] ?? LINES[''], set: borders.facts };
    if (n) { const at = chosen; return { id: `note:${at}`, own: n.f ?? [], base: [], lines: LINES[n.k], set: (f) => void change((list) => list.map((x, i) => { if (i !== at) return x; const next = { ...x }; if (f.length) next.f = f; else delete next.f; return next; })) }; }
    if (p && tool !== 'border') return { id: `real:${p.k}`, own: edit.facts(), base: baseOf === `real:${p.k}` ? base : [], lines: p.kind || p.parent ? [] : LINES[''], set: edit.setFacts };
    return null;
  };
  let factsOf = '';
  function factCard(): void {
    const s = subject();
    facts.hidden = !s;
    if (!s || (s.id === factsOf && facts.contains(document.activeElement))) return;
    factsOf = s.id;
    const before = s.id.startsWith('land:') ? words : s.id.startsWith('note:') ? item.querySelector('.edit-lore') : document.querySelector('#edit-form .edit-lore');
    if (before && before.previousElementSibling !== facts) before.before(facts);
    drawFacts(facts, s);
  }
  const write = words.querySelector('textarea')!;
  write.addEventListener('change', () => borders.write(write.value));

  // ---- The hand on the map
  const around = (h: number): number[] => { let ring = [h]; const all = new Set(ring); for (let i = 0; i < size; i++) { const next: number[] = []; for (const j of ring) neighbours(j, (k) => { if (!all.has(k)) { all.add(k); next.push(k); } }); ring = next; } return [...all]; };
  let frame = 0;
  const soon = (): void => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); }); };
  const dragging = (): boolean => on && !busy && ['give', 'erase', 'line', 'arrow'].includes(tool);
  const erased = new Set<number>();
  function dab(e: MapMouseEvent | MapTouchEvent): void {
    if (tool === 'line' || tool === 'arrow') {
      const p: Point = [Math.round(e.lngLat.lng * 1000) / 1000, Math.round(e.lngLat.lat * 1000) / 1000], last = way![way!.length - 1], a = last && map.project(last);
      if (way!.length < MAX_LAND_POINTS && Math.abs(p[0]) <= 180 && (!a || Math.hypot(a.x - e.point.x, a.y - e.point.y) > 5)) way!.push(p);
    } else {
      const h = hexAt(e.lngLat.lng, e.lngLat.lat);
      if (h >= 0) for (const j of around(h)) brushed.add(j);
      if (tool === 'erase') { const i = nearNote(e.point.x, e.point.y, 16); if (i >= 0) erased.add(i); }
    }
    soon();
  }
  const down = (e: MapMouseEvent | MapTouchEvent): void => {
    if (!dragging() || ('points' in e && e.points.length > 1) || ('button' in e.originalEvent && e.originalEvent.button)) return;
    e.preventDefault(); map.dragPan.disable(); hand = true; brushed = new Set(); way = tool === 'line' || tool === 'arrow' ? [] : null; erased.clear();
    dab(e);
  };
  const drag = (e: MapMouseEvent | MapTouchEvent): void => { if (hand) dab(e); };
  const up = (): void => {
    if (!hand) return;
    hand = false; map.dragPan.enable();
    const line = way, hexes = [...brushed], gone = new Set(erased), y = host.year();
    way = null;
    if (line) { if (line.length > 1) add({ k: tool as NoteKind, n: '', c: ink, y, p: line }); else paint(); return; }
    if (!hexes.length) return;
    busy = true;
    void edit.editTiles((b) => {
      b.tiles ??= {};
      for (const h of hexes) if (tool === 'erase') delete b.tiles[h]; else b.tiles[h] = { o: to, y };
      if (gone.size) b.notes = (b.notes ?? []).filter((_, i) => !gone.has(i));
    }).finally(() => { busy = false; brushed = new Set(); chosen = -1; redraw(); });
  };
  map.on('mousedown', down); map.on('touchstart', down); map.on('mousemove', drag); map.on('touchmove', drag); map.on('mouseup', up); map.on('touchend', up); map.on('touchcancel', up);
  addEventListener('pointerup', () => { if (hand) setTimeout(up); });

  function click(event: MapMouseEvent): boolean {
    if (!on) return false;
    if (joining) {
      const id = joining;
      // The pick itself says who was clicked, once the rest of the click has run.
      setTimeout(() => {
        const next = host.picked();
        if (!joining || !next || next === id) return;
        joining = '';
        void host.hexesOf(id).then((list) => edit.editTiles((b) => { b.tiles ??= {}; for (const h of list) b.tiles[h] = { o: next, y: host.year() }; }).then(() => say(`${list.length} tiles changed hands from this year on.`)));
      });
      return false;
    }
    if (tool === 'give' || tool === 'erase' || tool === 'line' || tool === 'arrow') return true;
    const p: Point = [Math.round(event.lngLat.lng * 1000) / 1000, Math.round(event.lngLat.lat * 1000) / 1000];
    if (tool === 'pin' || tool === 'name') { add({ k: tool, n: tool === 'pin' ? 'New place' : 'New name', c: ink, y: host.year(), p: [p] }); return true; }
    if (tool === 'pick') {
      const i = nearNote(event.point.x, event.point.y);
      if (i >= 0 || chosen >= 0) { chosen = i; if (i >= 0) edit.select(null); redraw(); if (i >= 0) { side('card', true); return true; } }
      if (mode() !== 'turns' && borders.pick(event.lngLat)) { tool = 'border'; redraw(); side('card', true); return true; }
      if (innerWidth >= 1000 || mode() === 'turns') return false;
      setTimeout(() => { if (edit.selected()) side('card', true); });
    }
    return false;
  }
  addEventListener('keydown', (e) => {
    if (!on || (e.target as Element).matches?.('input:not([type=checkbox], [type=range]), select, textarea') || !(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === 'z' || key === 'y') { e.preventDefault(); (key === 'y' || e.shiftKey ? redo : undo).click(); }
  });

  // ---- How it looks
  let looks: Record<string, Look> = {};
  try { looks = JSON.parse(localStorage.getItem(LOOKS_KEY) ?? '{}') as Record<string, Look>; } catch { /* a blocked or broken store means plain looks */ }
  const place2 = (): string => (mode() === 'learn' ? `learn:${body.dataset.lens ?? 'polities'}` : mode());
  const paper = el('div', 'desk-paper'); map.getCanvasContainer().prepend(paper);
  const filterOf = (l: Look): string => { const f = [l.warm > 0 ? `sepia(${l.warm / 100})` : l.warm < 0 ? `hue-rotate(${(-l.warm * 0.4).toFixed(0)}deg)` : '', l.colour !== 100 ? `saturate(${l.colour / 100})` : '', l.light !== 100 ? `brightness(${l.light / 100})` : '', l.contrast !== 100 ? `contrast(${l.contrast / 100})` : '']; return f.filter(Boolean).join(' '); };
  function dress(): void {
    const l = { ...PLAIN, ...looks[place2()] };
    map.getCanvas().style.filter = filterOf(l); paper.style.opacity = String(l.paper / 160); paper.hidden = !l.paper;
  }
  const keepLooks = (): void => { try { localStorage.setItem(LOOKS_KEY, JSON.stringify(looks)); } catch { /* kept for this visit only */ } dress(); };
  function sliders(): void {
    const l = { ...PLAIN, ...looks[place2()] }, extra = $('painted-options');
    look.replaceChildren();
    if (on) { const styles = $('style-switch'); if (styles) look.append(styles); }
    if (mode() === 'turns') look.insertAdjacentHTML('beforeend', `<p class="desk-icons">Resource icons</p>${iconSwitch()}`);
    for (const [key, name, from, end] of SLIDERS) {
      const s = el('label', ''); s.className = 'desk-slide'; s.innerHTML = `<span>${name}</span><input type="range" min="${from}" max="${end}" value="${l[key]}"><output>${l[key]}</output>`;
      const input = s.querySelector('input')!;
      input.addEventListener('input', () => { (looks[place2()] ??= { ...PLAIN })[key] = Number(input.value); s.querySelector('output')!.textContent = input.value; dress(); });
      input.addEventListener('change', keepLooks);
      look.append(s);
    }
    look.append(button('desk-plain', 'Back to how it was', '', () => { delete looks[place2()]; keepLooks(); sliders(); }));
    if (mode() === 'world') { look.append(extra); }
  }

  // ---- Drawing the desk
  function redraw(): void {
    dress();
    const lens = borders.lens();
    if (on) {
      const m = mode(), can = edit.can(), list = offered();
      if (!list.includes(tool)) { pickTool('pick'); return; }
      if (seenLens !== `${m}${lens}`) { if (seenLens && edit.selected()) { seenLens = `${m}${lens}`; edit.select(null); return; } seenLens = `${m}${lens}`; kindOn = ''; borders.dye(null); if (!look.hidden) sliders(); }
      undo.disabled = !can.undo; redo.disabled = !can.redo;
      head.textContent = m === 'learn' ? LENS[body.dataset.lens ?? 'polities'] ?? 'Polities' : { turns: 'Tiles', world: 'Painted', grand: 'Strategy', biomes: 'Biomes' }[m] ?? '';
      blank.setAttribute('aria-pressed', String(borders.blank())); kind.hidden = !!lens;
      for (const b of grid.querySelectorAll('button')) { b.hidden = !list.includes(b.dataset.tool as Tool); b.setAttribute('aria-pressed', String(b.dataset.tool === tool)); }
      body.dataset.tool = tool;
      const l = borders.chosen(), form = $('edit-form');
      if (l && document.activeElement !== write) write.value = l.t ?? '';
      const p = edit.selected(); join.hidden = !p || p.parent !== undefined || !!p.kind; join.setAttribute('aria-pressed', String(!!joining));
      if (tool === 'border' || chosen >= 0) form.hidden = true; else if (p) form.hidden = false;
      if (l || chosen >= 0) { $('edit-kind').textContent = l ? (lens ? LENS[lens] ?? '' : 'Country') : ''; }
      itemCard(); factCard(); palettes();
      limits.hidden = !!(l || p || chosen >= 0); body.classList.toggle('desk-picked', limits.hidden);
    }
    paint(); host.drawn();
  }
  map.on('moveend', () => { if (on && tool === 'give' && !hand && !palette.contains(document.activeElement)) palettes(); });

  function open(next: boolean): void {
    on = next;
    body.classList.toggle('desk', on);
    if (on) { side('card', innerWidth >= 1000); side('tools', innerWidth >= 640); tab('map'); chosen = -1; pickTool(mode() === 'world' && $('painted-build').getAttribute('aria-pressed') === 'true' ? 'paint' : 'pick'); } else {
      joining = ''; chosen = -1; if (lands.open) lands.open = false; edit.peek(false); delete body.dataset.tool;
      const extra = $('painted-options');
      if (look.contains(extra)) body.append(extra);
      const styles = $('style-switch'); if (styles) body.append(styles);
      paint();
    }
  }
  redraw();
  return { open, redraw, click, tool: () => (on ? tool : ''),
    facts: (rows) => { const p = edit.selected(); if (!on || !p) return; base = rows; baseOf = `real:${p.k}`; factCard(); } };
}
