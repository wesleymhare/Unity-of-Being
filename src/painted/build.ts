/**
 * The Painted mode's painting tools (docs/PAINTED.md): brushes for country, coasts, heights and woods, lines for rivers,
 * roads and walls, and pictures and names to set down. Everything becomes a mark (src/painted/marks.ts) on the
 * world being edited; the painter draws it. This file owns the panel, the pointer and the outline drawn while a
 * stroke is waiting for its paint.
 */
import type * as maplibregl from 'maplibre-gl';
import type { Branch } from '../edit.ts';
import { GROUNDS } from './grounds.ts';
import { landmark, LANDMARKS } from './landmarks.ts';
import { CLIMATES, isBrush, MAX_MARKS, MAX_POINTS, SHAPES, SIZES, thin, type Mark, type Relief } from './marks.ts';
import { FANTASY, LOOK_NAMES, type FantasyName } from './cultures.ts';
import { inventName } from './names.ts';
import { earthTones } from './render.ts';
import { SUPER, type Stamp } from './stamps.ts';
import { LOOKS, makeMore, settlement, type ShapeName, type SizeName, type StyleName } from './variety.ts';
import './build.css';

export interface BuilderHost {
  map: maplibregl.Map; button: HTMLButtonElement; year: () => number;
  branch: () => Branch | null; change: (change: (branch: Branch) => void) => Promise<void>;
}
export interface Builder { toggle: () => void; close: () => void; refresh: () => void; /** Whether tiles are being painted. */ busy: (on: boolean) => void }

type Tab = 'country' | 'land' | 'lines' | 'towns' | 'landmarks' | 'names';
type Tool =
  | { k: 'hand' } | { k: 'arrange' } | { k: 'rub' }
  | { k: 'ground'; g: string } | { k: 'relief'; g: Relief } | { k: 'wood'; g: 'more' | 'less' } | { k: 'land' | 'sea' | 'lake' | 'clear' }
  | { k: 'river' | 'road' | 'wall' } | { k: 'stamp'; g: string } | { k: 'town'; g: StyleName } | { k: 'name' };
const TABS: [Tab, string, string][] = [['country', '🌿', 'Country'], ['land', '⛰', 'Land'], ['lines', '〰', 'Lines'], ['towns', '🏘', 'Towns'], ['landmarks', '🗼', 'Landmarks'], ['names', '𝒜', 'Names']];
const SIZE_NAMES: Record<SizeName, string> = { post: 'Farmstead', hamlet: 'Hamlet', village: 'Village', town: 'Town', burg: 'Large town', city: 'Walled city', great: 'Great city', mega: 'Metropolis', giga: 'Giant city' };
const SHAPE_NAMES: Record<ShapeName, string> = { round: 'Round', square: 'Planned grid', star: 'Star fort', hill: 'On a crag', port: 'Harbour' };
const COLOURS: Record<string, string> = { land: '#d9c98a', sea: '#5f8488', lake: '#6f9ea0', clear: '#efe6c8', river: '#7ea2a2', road: '#efe0ac', wall: '#b8aa8a', peaks: '#b9b2ac', mountains: '#a5815a', hills: '#9caa5c', flat: '#c2c47c', more: '#4c6e34', less: '#c4c484' };
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (className) e.className = className; if (text) e.textContent = text; return e; };

export function initBuilder(host: BuilderHost): Builder {
  const { map, button } = host, area = map.getContainer();
  let open = false, tab: Tab = 'country', tool: Tool = { k: 'hand' };
  /** Brush width in screen pixels, picture size, and the rest of the settings. */
  let brush = 46, scale = 1, dated = false, size: SizeName = 'town', shape: ShapeName = 'round', text = '', tilt = 0;
  let more: ReturnType<typeof makeMore> | null = null;
  const art = (): ReturnType<typeof makeMore> => (more ??= makeMore());

  // ---- The panel
  const panel = make('section', 'pb'); panel.hidden = true; panel.setAttribute('aria-label', 'Paint the world');
  const head = make('div', 'pb-head'), world = make('span', 'pb-world'), shut = make('button', 'pb-shut', '×');
  shut.type = 'button'; shut.setAttribute('aria-label', 'Close the painting tools');
  head.append(make('b', '', 'Paint the world'), world, shut);
  const acts = make('div', 'pb-acts'), tabs = make('div', 'pb-tabs'), body = make('div', 'pb-body'), foot = make('div', 'pb-foot'), note = make('p', 'pb-note'); note.setAttribute('role', 'status');
  const act = (icon: string, label: string, run: () => void): HTMLButtonElement => { const b = make('button', 'pb-act'); b.type = 'button'; b.innerHTML = `<i aria-hidden="true">${icon}</i>`; b.append(label); b.title = label; b.addEventListener('click', run); acts.append(b); return b; };
  const hand = act('✋', 'Move map', () => use({ k: 'hand' })), arrange = act('↔', 'Shift', () => use({ k: 'arrange' })), rub = act('⌫', 'Remove', () => use({ k: 'rub' }));
  const undoB = act('↶', 'Undo', () => step(undone, redone)), redoB = act('↷', 'Redo', () => step(redone, undone));
  arrange.title = 'Drag a town, landmark or name to another place'; rub.title = 'Click anything you painted to take it off';
  for (const [id, icon, label] of TABS) { const b = make('button', 'pb-tab'); b.type = 'button'; b.dataset.tab = id; b.innerHTML = `<i aria-hidden="true">${icon}</i>`; b.append(label); b.addEventListener('click', () => { tab = id; fill(); if (id === 'names') use({ k: 'name' }); }); tabs.append(b); }
  panel.append(head, acts, tabs, body, foot, note);
  document.body.append(panel);
  for (const type of ['pointerdown', 'wheel', 'click', 'keydown']) panel.addEventListener(type, (e) => e.stopPropagation());

  const show = (stamp: Stamp, w = 58, h = 46): HTMLCanvasElement => {
    const c = make('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = w * d; c.height = h * d; c.style.width = `${w}px`; c.style.height = `${h}px`;
    const g = c.getContext('2d')!, k = Math.min((w * d) / stamp.img.width, (h * d) / stamp.img.height, (1.25 * d) / SUPER * 1.6), iw = stamp.img.width * k, ih = stamp.img.height * k;
    g.imageSmoothingQuality = 'high'; g.drawImage(stamp.img, (c.width - iw) / 2, (c.height - ih) / 2, iw, ih); return c;
  };
  /** A disc of ground with something growing on it. */
  const swatch = ([a, b]: [number[], number[]], stamps: Stamp[]): HTMLCanvasElement => {
    const c = make('canvas'); c.width = 116; c.height = 92; c.style.width = '58px'; c.style.height = '46px'; const g = c.getContext('2d')!, fill = g.createLinearGradient(0, 20, 116, 80);
    fill.addColorStop(0, `rgb(${b.map(Math.round).join()})`); fill.addColorStop(1, `rgb(${a.map(Math.round).join()})`); g.beginPath(); g.ellipse(58, 56, 54, 30, 0, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = 'rgba(40,34,18,.55)'; g.lineWidth = 2; g.stroke();
    [[34, 58], [80, 56], [58, 72], [58, 44]].forEach(([x, y], i) => { const s = stamps[i % Math.max(1, stamps.length)]; if (s) g.drawImage(s.img, x - s.ax * 2.1, y - s.ay * 2.1, (s.img.width / SUPER) * 2.1, (s.img.height / SUPER) * 2.1); }); return c;
  };
  const same = (a: Tool, b: Tool): boolean => a.k === b.k && (a as { g?: string }).g === (b as { g?: string }).g;
  const choices: { tool: Tool; b: HTMLButtonElement }[] = [];
  const grid = (title: string, items: { name: string; tool: Tool; art: () => HTMLCanvasElement }[]): void => {
    if (title) body.append(make('h4', '', title));
    const box = make('div', 'pb-grid'); body.append(box);
    for (const item of items) { const b = make('button', 'pb-item'); b.type = 'button'; const hole = make('span', 'pb-art'); b.append(hole, item.name); b.addEventListener('click', () => use(item.tool)); box.append(b); choices.push({ tool: item.tool, b }); draw.push(() => hole.replaceChildren(item.art())); }
    if (!drawing) { drawing = true; requestAnimationFrame(paintSome); }
  };
  /** Pictures are drawn a few at a time, so that opening a tab does not stall the page. */
  let draw: (() => void)[] = [], drawing = false;
  function paintSome(): void { const until = performance.now() + 9; while (draw.length && performance.now() < until) draw.shift()!(); drawing = draw.length > 0; if (drawing) requestAnimationFrame(paintSome); }

  const plants = (list: string[]): Stamp[] => list.flatMap((name) => { const m = art(), all = name in m.wild ? m.wild[name as keyof typeof m.wild] : name in m.plant ? m.plant[name as keyof typeof m.plant] : []; return all.slice(0, 3); });
  const GROWS: Record<string, string[]> = { Cfb: ['birch'], Dfb: ['autumn', 'spruce'], Dfc: ['spruce'], ET: ['sedge'], BSk: ['steppeGrass'], BWh: ['date'], Aw: ['acacia'], Af: ['jungle'], Csa: ['olive'] };
  function fill(): void {
    body.replaceChildren(); choices.length = 0; draw = [];
    for (const b of tabs.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.tab === tab));
    if (tab === 'country') {
      grid('', Object.entries(CLIMATES).map(([g, name]) => ({ name, tool: { k: 'ground', g }, art: () => swatch(earthTones(g), plants(GROWS[g] ?? [])) })));
      for (const real of [1, 0]) grid(real ? 'Special country' : 'Invented country', Object.entries(GROUNDS).filter(([, v]) => v.real === real).map(([g, v]) => ({ name: v.name, tool: { k: 'ground', g }, art: () => swatch(v.tones, plants((v.trees.length ? v.trees : v.small).map(([n]) => n))) })));
    } else if (tab === 'land') {
      const flatArt = (k: string): HTMLCanvasElement => swatch([[1, 3, 5].map((i) => parseInt(COLOURS[k].slice(i, i + 2), 16) * 0.8), [1, 3, 5].map((i) => parseInt(COLOURS[k].slice(i, i + 2), 16))], []);
      grid('Coast and water', [{ name: 'Raise land', tool: { k: 'land' }, art: () => flatArt('land') }, { name: 'Dig sea', tool: { k: 'sea' }, art: () => flatArt('sea') }, { name: 'Lake', tool: { k: 'lake' }, art: () => flatArt('lake') }]);
      grid('Height', [{ name: 'High peaks', tool: { k: 'relief', g: 'peaks' }, art: () => show(art().form.quiet[0]) }, { name: 'Mountains', tool: { k: 'relief', g: 'mountains' }, art: () => show(art().peak.gold[0]) }, { name: 'Hills', tool: { k: 'relief', g: 'hills' }, art: () => show(art().down.lush[0]) }, { name: 'Flatten', tool: { k: 'relief', g: 'flat' }, art: () => flatArt('flat') }]);
      grid('Woods', [{ name: 'Thicker', tool: { k: 'wood', g: 'more' }, art: () => swatch([[62, 84, 36], [92, 122, 48]], plants(['jungle'])) }, { name: 'Thinner', tool: { k: 'wood', g: 'less' }, art: () => flatArt('less') }, { name: 'Clear away', tool: { k: 'clear' }, art: () => flatArt('clear') }]);
    } else if (tab === 'lines') {
      const lineArt = (k: string): HTMLCanvasElement => { const c = make('canvas'); c.width = 116; c.height = 92; c.style.width = '58px'; c.style.height = '46px'; const g = c.getContext('2d')!; for (const [colour, w] of [['rgba(50,36,16,.8)', 15], [COLOURS[k], 9]] as const) { g.strokeStyle = colour; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(12, 70); g.bezierCurveTo(40, 10, 66, 90, 104, 24); g.stroke(); } return c; };
      grid('', [{ name: 'River', tool: { k: 'river' }, art: () => lineArt('river') }, { name: 'Road', tool: { k: 'road' }, art: () => lineArt('road') }, { name: 'Long wall', tool: { k: 'wall' }, art: () => lineArt('wall') }]);
    } else if (tab === 'towns') {
      const looks = Object.keys(LOOKS) as StyleName[], item = (g: StyleName) => ({ name: LOOK_NAMES[g] ?? g, tool: { k: 'town', g } as Tool, art: () => show(settlement(LOOKS[g], 'town', 4100)) });
      grid('Invented peoples', FANTASY.map(item));
      grid('From history', looks.filter((g) => !FANTASY.includes(g as FantasyName)).map(item));
    } else if (tab === 'landmarks') {
      for (const group of [...new Set(Object.values(LANDMARKS).map((k) => k.group))]) grid(group, Object.entries(LANDMARKS).filter(([, k]) => k.group === group).map(([g, k]) => ({ name: k.name, tool: { k: 'stamp', g }, art: () => show(landmark(g)[0]) })));
    } else body.append(make('p', 'pb-help', 'Write a name below, then click the map to set it down.'));
    body.scrollTop = 0; settings();
  }

  const range = (label: string, min: number, max: number, value: number, stepBy: number, set: (v: number) => void): void => { const row = make('label', 'pb-row', label), i = make('input'); i.type = 'range'; i.min = String(min); i.max = String(max); i.step = String(stepBy); i.value = String(value); i.addEventListener('input', () => { set(Number(i.value)); redraw(); }); row.append(i); foot.append(row); };
  const pick = <T extends string>(label: string, values: T[], names: Record<T, string>, value: T, set: (v: T) => void): void => { const row = make('label', 'pb-row', label), s = make('select'); for (const v of values) { const o = make('option', '', names[v]); o.value = v; s.append(o); } s.value = value; s.addEventListener('change', () => { set(s.value as T); redraw(); }); row.append(s); foot.append(row); };
  function settings(): void {
    foot.replaceChildren();
    const wide = tool.k === 'ground' || tool.k === 'relief' || tool.k === 'wood' || tool.k === 'land' || tool.k === 'sea' || tool.k === 'lake' || tool.k === 'clear';
    if (wide) range('Brush', 10, 160, brush, 1, (v) => { brush = v; });
    if (tool.k === 'stamp' || tool.k === 'name') range('Size', 0.5, 3, scale, 0.1, (v) => { scale = v; });
    if (tool.k === 'name') range('Tilt', -60, 60, tilt, 5, (v) => { tilt = v; });
    if (tool.k === 'town') { pick('Size', SIZES, SIZE_NAMES, size, (v) => { size = v; }); pick('Layout', SHAPES, SHAPE_NAMES, shape, (v) => { shape = v; }); }
    if (tool.k === 'town' || tool.k === 'name') {
      const row = make('label', 'pb-row', 'Name'), i = make('input'), dice = make('button', 'pb-dice', '🎲'); i.type = 'text'; i.maxLength = 60; i.value = text; i.placeholder = tool.k === 'town' ? 'No name' : 'Such as The Grey Hills'; i.addEventListener('input', () => { text = i.value; redraw(); });
      dice.type = 'button'; dice.title = 'Make up a name'; dice.setAttribute('aria-label', 'Make up a name'); dice.addEventListener('click', () => { text = i.value = inventName(tool.k === 'town' ? tool.g : 'west', tool.k === 'name'); redraw(); });
      row.append(i, dice); foot.append(row);
    }
    if (tool.k !== 'hand' && tool.k !== 'arrange' && tool.k !== 'rub') { const row = make('label', 'pb-row pb-check'), i = make('input'); i.type = 'checkbox'; i.checked = dated; i.addEventListener('change', () => { dated = i.checked; }); row.append(i, 'Only from the year shown on'); foot.append(row); }
  }

  // ---- Marks and undo
  /** What was last asked for, until the world has it: strokes can come faster than a new world is made. */
  let ahead: Mark[] | null = null, queue: Promise<void> = Promise.resolve(), sent = 0;
  const marks = (): Mark[] => ahead ?? host.branch()?.marks ?? [];
  let undone: Mark[][] = [], redone: Mark[][] = [], known: string | null | undefined;
  const put = (next: Mark[]): Promise<void> => {
    const mine = ++sent; ahead = next;
    return (queue = queue.then(() => host.change((b) => { b.marks = next; known = b.id; })).catch((error: unknown) => { console.error(error); say('That could not be saved.'); }).then(() => { if (mine === sent) ahead = null; }));
  };
  function commit(next: Mark[]): void {
    if (next.length > MAX_MARKS) { say(`A world holds up to ${MAX_MARKS} painted marks. Remove some first.`); return; }
    undone.push(marks()); if (undone.length > 100) undone.shift(); redone = [];
    void put(next).then(buttons);
  }
  function step(from: Mark[][], to: Mark[][]): void { const next = from.pop(); if (!next) return; to.push(marks()); void put(next).then(buttons); }
  function buttons(): void { undoB.disabled = !undone.length; redoB.disabled = !redone.length; const b = host.branch(); world.textContent = b ? b.name : 'New world'; world.title = b ? 'The world you are painting. Choose another under Edit.' : 'Your first stroke starts a world of your own'; }
  const say = (message: string): void => { note.textContent = message; note.hidden = !message; };
  const HELP: Partial<Record<Tool['k'], string>> = { hand: 'Pick something to paint with. The real map is never changed.', arrange: 'Drag a town, landmark or name.', rub: 'Click something you painted to take it off.', clear: 'Takes away trees, hills and towns.', name: 'Click the map to set the name down.', town: 'Click the map to found the town.', stamp: 'Click the map to set it down.' };
  function use(next: Tool): void {
    tool = next;
    for (const c of choices) c.b.setAttribute('aria-pressed', String(same(c.tool, tool)));
    for (const [b, k] of [[hand, 'hand'], [arrange, 'arrange'], [rub, 'rub']] as const) b.setAttribute('aria-pressed', String(tool.k === k));
    area.classList.toggle('pb-on', open && tool.k !== 'hand');
    say(HELP[tool.k] ?? 'Drag to paint. Scroll to zoom, hold Space to move the map.'); settings(); redraw();
  }

  // ---- The pointer
  const over = make('canvas', 'pb-over'); over.hidden = true; area.append(over);
  let at: { x: number; y: number } | null = null, stroke: number[] | null = null, pointer = -1, space = false, dragged: number | null = null;
  /** Strokes sent off and not yet painted. */
  let waiting: Mark[] = [], painting = false;
  const world512 = (): number => 512 * 2 ** map.getZoom();
  const place = (e: { clientX: number; clientY: number }): { x: number; y: number } => { const b = area.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const ground = (p: { x: number; y: number }): [number, number] => { const l = map.unproject([p.x, p.y]), lng = ((((l.lng + 180) % 360) + 360) % 360) - 180; return [stroke?.length ? l.lng : lng, l.lat]; };
  const working = (): boolean => open && tool.k !== 'hand' && !space;
  const screen = (m: Mark): { x: number; y: number }[] => { const out = []; for (let i = 0; i < m.p.length; i += 2) out.push(map.project([m.p[i], m.p[i + 1]])); return out; };
  /** The newest mark under a point of the screen. */
  function hit(p: { x: number; y: number }, points: boolean): number {
    const all = marks(), w = world512();
    for (const pass of points ? [0] : [0, 1]) for (let i = all.length - 1; i >= 0; i--) {
      const m = all[i], wide = isBrush(m), point = m.k === 'town' || m.k === 'stamp' || m.k === 'name';
      if ((pass === 0) !== point) continue;
      const q = screen(m), near = wide ? m.r * w : point ? 24 : 9;
      let best = Math.hypot(q[0].x - p.x, q[0].y - (point ? 8 : 0) - p.y);
      for (let k = 1; k < q.length; k++) { const dx = q[k].x - q[k - 1].x, dy = q[k].y - q[k - 1].y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - q[k - 1].x) * dx + (p.y - q[k - 1].y) * dy) / l)); best = Math.min(best, Math.hypot(p.x - q[k - 1].x - dx * t, p.y - q[k - 1].y - dy * t)); }
      if (best <= near) return i;
    }
    return -1;
  }
  const colourOf = (m: { k: string; g?: string }): string => { if (m.k === 'ground') { const [a, b] = earthTones(m.g!); return `rgb(${a.map((v, i) => Math.round((v + b[i]) / 2)).join()})`; } return COLOURS[m.g ?? ''] ?? COLOURS[m.k] ?? '#fff'; };
  let framed = 0;
  function redraw(): void { if (!framed) framed = requestAnimationFrame(() => { framed = 0; sketch(); }); }
  function sketch(): void {
    const show1 = open && (tool.k !== 'hand' || waiting.length > 0); over.hidden = !show1; if (!show1) return;
    const w = area.clientWidth, h = area.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (over.width !== Math.round(w * d) || over.height !== Math.round(h * d)) { over.width = Math.round(w * d); over.height = Math.round(h * d); }
    const g = over.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
    const band = (points: { x: number; y: number }[], width: number, colour: string, alpha: number): void => { g.globalAlpha = alpha; g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); points.forEach((p) => g.lineTo(p.x, p.y)); if (points.length === 1) g.lineTo(points[0].x + 0.01, points[0].y); g.stroke(); g.globalAlpha = 1; };
    for (const m of waiting) { if (isBrush(m)) band(screen(m), m.r * world512() * 2, colourOf(m), 0.42); else if (m.k === 'river' || m.k === 'road' || m.k === 'wall') band(screen(m), 5, colourOf(m), 0.85); else ghost(g, m, screen(m)[0], 0.75); }
    const line = tool.k === 'river' || tool.k === 'road' || tool.k === 'wall', wide = brushy();
    if (stroke) band(stroke.reduce<{ x: number; y: number }[]>((out, v, i, all) => (i % 2 ? [...out, map.project([all[i - 1], v])] : out), []), wide ? brush * 2 : 5, colourOf(tool as { k: string; g?: string }), wide ? 0.5 : 0.9);
    if (!at || space) return;
    if (wide) { for (const [c, lw] of [['rgba(20,14,6,.7)', 3], ['#fff4cf', 1.4]] as const) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(at.x, at.y, brush, 0, 7); g.stroke(); } } else if (line) { g.fillStyle = colourOf(tool as { k: string }); g.strokeStyle = 'rgba(20,14,6,.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(at.x, at.y, 5, 0, 7); g.fill(); g.stroke(); } else if (tool.k === 'stamp' || tool.k === 'town' || tool.k === 'name') { const m = markAt([0, 0]); if (m) ghost(g, m, at, 0.8); } else if (tool.k === 'rub' || tool.k === 'arrange') {
      const all = marks(), i = dragged ?? hit(at, tool.k === 'arrange'), m = all[i]; if (!m) return;
      if (dragged !== null) { ghost(g, m, at, 0.85); return; }
      if (isBrush(m)) band(screen(m), m.r * world512() * 2, '#e0573c', 0.4); else if (m.p.length > 2) band(screen(m), 8, '#e0573c', 0.7); else { const p = screen(m)[0]; g.strokeStyle = tool.k === 'rub' ? '#e0573c' : '#fff4cf'; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y - 8, 24, 0, 7); g.stroke(); }
    }
  }
  const pictures = new Map<string, Stamp>();
  function ghost(g: CanvasRenderingContext2D, m: Mark, p: { x: number; y: number }, alpha: number): void {
    // The painter's design pixels are 1.45 to a screen pixel at close range (tile.ts).
    const s = 1.45, W = world512() * s, grown = Math.max(0.55, Math.min(2.6, W / 24000));
    g.save(); g.globalAlpha = alpha;
    if (m.k === 'name') { g.translate(p.x, p.y); g.rotate(m.a ?? 0); g.font = `italic ${(30 * m.s * grown) / s}px 'IM Fell', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = 'rgba(20,14,6,.8)'; g.fillStyle = '#f7f4ea'; g.strokeText(m.t, 0, 0); g.fillText(m.t, 0, 0); } else if (m.k === 'stamp' || m.k === 'town') {
      const key = m.k === 'stamp' ? m.g : `${m.g}/${m.z}/${m.h ?? 'round'}`; let stamp = pictures.get(key);
      if (!stamp) pictures.set(key, stamp = m.k === 'stamp' ? landmark(m.g)[0] : settlement(LOOKS[m.g], m.z, 4100, m.h ?? 'round'));
      const k = (m.k === 'stamp' ? m.s * grown : 1.1) / s / SUPER; g.drawImage(stamp.img, p.x - stamp.ax * k * SUPER, p.y - stamp.ay * k * SUPER, stamp.img.width * k, stamp.img.height * k);
    }
    g.restore();
  }
  const brushy = (): boolean => tool.k === 'ground' || tool.k === 'relief' || tool.k === 'wood' || tool.k === 'land' || tool.k === 'sea' || tool.k === 'lake' || tool.k === 'clear';
  /** The picture, town or name the tool would set down here. */
  function markAt(p: [number, number]): Mark | null {
    const base = { p: p.map((v) => Math.round(v * 1e4) / 1e4), ...(dated ? { y: host.year() } : {}) }, t = text.replace(/\s+/g, ' ').trim();
    if (tool.k === 'stamp') return { ...base, k: 'stamp', g: tool.g, s: scale };
    if (tool.k === 'town') return { ...base, k: 'town', g: tool.g, z: size, h: shape, ...(t ? { t } : {}) };
    return tool.k === 'name' && t ? { ...base, k: 'name', t, s: scale, a: Math.round(((tilt * Math.PI) / 180) * 100) / 100 } : null;
  }
  function add(m: Mark): void { waiting.push(m); commit([...marks(), m]); redraw(); window.setTimeout(() => { if (!painting) { waiting = waiting.filter((w) => w !== m); redraw(); } }, 2500);
    // A picture that never comes back must not leave its sketch lying on the map.
    window.setTimeout(() => { if (waiting.includes(m)) { waiting = waiting.filter((w) => w !== m); redraw(); } }, 7000); }

  function down(e: PointerEvent): void {
    if (!working() || e.button !== 0 || (e.target as HTMLElement).closest?.('.maplibregl-ctrl')) return;
    // A hand that left the window mid-stroke never said it let go: a mouse has one pointer, so this is a new stroke.
    if (pointer >= 0 && e.pointerType === 'mouse') { pointer = -1; stroke = null; dragged = null; }
    if (pointer >= 0) { stroke = null; dragged = null; pointer = -2; redraw(); return; } // A second finger: this is a pinch.
    pointer = e.pointerId; at = place(e);
    try { area.setPointerCapture(e.pointerId); } catch { /* a pointer already gone */ }
    if (tool.k === 'rub') { const i = hit(at, false); if (i >= 0) commit(marks().filter((_, k) => k !== i)); else say('Nothing you painted is there.'); return; }
    if (tool.k === 'arrange') { const i = hit(at, true); dragged = i >= 0 ? i : null; return; }
    if (tool.k === 'stamp' || tool.k === 'town' || tool.k === 'name') { const m = markAt(ground(at)); if (m) { add(m); if (tool.k === 'town') { text = ''; settings(); } } else say('Write the name first.'); return; }
    stroke = []; stroke.push(...ground(at)); redraw();
  }
  function moved(e: PointerEvent): void {
    if (!open || tool.k === 'hand') return;
    if (stroke && e.pointerId === pointer) {
      // A fast hand makes many moves in one frame, and the browser hands over only the last unless asked for the rest.
      const all = e.type === 'pointermove' ? e.getCoalescedEvents?.() ?? [] : [];
      for (const one of all.length ? all : [e]) { const next = place(one); if (!at || Math.hypot(next.x - at.x, next.y - at.y) > 2.5) { at = next; stroke.push(...ground(at)); } }
    } else at = place(e);
    redraw();
  }
  function up(e: PointerEvent): void {
    if (pointer === -2) { pointer = -1; return; }
    if (e.pointerId !== pointer) return;
    pointer = -1;
    if (dragged !== null && at) { const all = marks(), i = dragged, p = ground(at).map((v) => Math.round(v * 1e4) / 1e4), m = { ...all[i], p } as Mark; dragged = null; waiting.push(m); commit(all.map((o, k) => (k === i ? m : o))); redraw(); return; }
    // The last stretch, to where the hand let go. A stroke the browser cuts short keeps what was drawn.
    if (stroke && e.type === 'pointerup') moved(e);
    const drawn = stroke; stroke = null;
    if (!drawn || (e.type === 'pointercancel' && (e.pointerType !== 'mouse' || drawn.length < 4))) { redraw(); return; }
    const w = world512(), wide = brushy();
    let slack = ((wide ? brush * 0.08 : 1.2) * 360) / w, p = thin(drawn, slack);
    while (p.length > MAX_POINTS * 2) p = thin(drawn, slack *= 1.5);
    const base = { p, ...(dated ? { y: host.year() } : {}) };
    if (wide) add({ ...base, ...(tool as object), r: Math.min(0.06, brush / w) } as Mark);
    else if (p.length >= 4) add({ ...base, k: tool.k } as Mark);
    else say('Drag to draw a line.');
    redraw();
  }
  area.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', moved); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  // While a tool is in hand the map must not pan or open a country's page; the wheel and two fingers still zoom.
  for (const type of ['mousedown', 'touchstart', 'click', 'dblclick'] as const) area.addEventListener(type, (e) => {
    if (!working() || (e.target as HTMLElement).closest?.('.maplibregl-ctrl') || (e instanceof MouseEvent && e.button !== 0) || ('touches' in e && e.touches.length > 1)) return;
    e.stopPropagation();
    // Otherwise a drag over a name selects its text, and the browser takes the pointer away.
    if (type === 'mousedown') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur?.(); }
  }, true);
  area.addEventListener('dragstart', (e) => { if (working()) e.preventDefault(); });
  area.addEventListener('pointerleave', () => { if (!stroke) { at = null; redraw(); } });
  map.on('move', redraw);
  document.addEventListener('keydown', (e) => {
    if (!open || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) step(redone, undone); else step(undone, redone); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); step(redone, undone); } else if (e.key === '[' || e.key === ']') { const k = e.key === ']' ? 1.15 : 1 / 1.15; if (brushy()) brush = Math.max(10, Math.min(160, brush * k)); else scale = Math.max(0.5, Math.min(3, scale * k)); settings(); redraw(); } else if (e.key === 'Escape') { if (tool.k === 'hand') close(); else use({ k: 'hand' }); } else if (e.key === ' ' && tool.k !== 'hand') { e.preventDefault(); e.stopPropagation(); space = true; area.classList.add('pb-pan'); redraw(); }
  }, true);
  document.addEventListener('keyup', (e) => { if (e.key === ' ' && space) { space = false; area.classList.remove('pb-pan'); redraw(); } });

  function setOpen(on: boolean): void {
    open = on; panel.hidden = !on; button.setAttribute('aria-pressed', String(on)); document.body.classList.toggle('building', on);
    if (on) { fill(); refresh(); } else { waiting = []; stroke = null; space = false; area.classList.remove('pb-pan'); }
    use({ k: 'hand' });
  }
  const close = (): void => { if (open) setOpen(false); };
  function refresh(): void { const id = host.branch()?.id ?? null; if (!ahead && known !== undefined && id !== known) { undone = []; redone = []; } known = id; buttons(); redraw(); }
  shut.addEventListener('click', close);
  buttons();
  return { toggle: () => setOpen(!open), close, refresh, busy: (on) => { if (painting && !on) { waiting = []; redraw(); } painting = on; } };
}
