/**
 * The Painted view (owner, 27 Nov 2026): the Polities map over a painted world instead of flat colours.
 * Two raster layers painted on demand (ground, then the year's towns), with the political layers redrawn
 * lightly on top. Choosing another lens or the Tiles view leaves it. docs/PAINTED.md has the design.
 */
import * as maplibregl from 'maplibre-gl';
import { createPool, type Pool } from './pool.ts';
import type { Job } from './worker.ts';
import { liftCover, liftWhenDrawn, showCover } from '../view-cover.ts';
import type { Branch, StreetTown } from '../edit.ts';
import type { Mark } from './marks.ts';
import { LOOKS, NAMES, PLAIN, readDress, writeDress, type Dress } from './looks.ts';
import type { Builder } from './build.ts';
import './painted.css';

export interface PaintedHost {
  map: maplibregl.Map;
  /** The app's base address. */
  base: string;
  year: () => number;
  /** Which polities the thin and the heavy borders show in the year on screen, as map filters. */
  borders: () => { leaf: maplibregl.FilterSpecification; realm: maplibregl.FilterSpecification };
  /** Years in which a lake drained (lakes.geojson). */
  drained: number[];
  /** Called before the view opens: leave Tiles and show the Polities lens. */
  prepare: () => void;
  onToggle: () => void;
  /** The world being edited; `change` starts one when there is none, then saves and calls `setBranch`. */
  edit: { branch: () => Branch | null; change: (change: (branch: Branch) => void) => Promise<void> };
}

/** Map layers the painting replaces. The plain land stays under it, so ground not yet painted still shows land. */
const REPLACED = ['land-coast', 'lake-fill', 'lake-line', 'river-line'];
/** Political layers drawn lightly over the painting: layer id, then paint properties. */
const restyles = (borders: boolean): [string, Record<string, unknown>][] => [
  // A faint wash of each polity's colour; even at opacity 0 the shapes stay clickable.
  ['polity-fill', { 'fill-opacity': borders ? 0.14 : 0 }],
  ['edit-fill', { 'fill-opacity': 0.34 }],
  ['ed-patch-fill', { 'fill-opacity': 0.34 }],
  // Outlines round whole shapes cut across bays; the painting draws its own, over land only (BORDERS).
  ['polity-line', { 'line-opacity': 0 }], ['polity-realm-casing', { 'line-opacity': 0 }], ['polity-realm-line', { 'line-opacity': 0 }],
];
/** As grand strategy maps draw a kingdom: its colour gathers along the edge, under one thin ink line. */
const BORDERS: [id: string, who: 'leaf' | 'realm', paint: Record<string, unknown>][] = [
  ['painted-border-edge', 'realm', {
    'line-color': ['get', 'c'], 'line-opacity': 0.5, 'line-blur': ['interpolate', ['linear'], ['zoom'], 1, 1, 4, 3, 9, 7],
    'line-width': ['interpolate', ['linear'], ['zoom'], 1, 2.5, 4, 7, 9, 18],
  }],
  ['painted-border-part', 'leaf', { 'line-color': '#3a2614', 'line-opacity': 0.35, 'line-width': 0.8 }],
  ['painted-border-line', 'realm', {
    'line-color': '#2a160a', 'line-opacity': 0.72,
    'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 4, 1.1, 9, 2],
  }],
];
/** The painted look of a city built in Street, by the style most of it is in. */
const LOOK_OF: Record<string, 'classical' | 'gothic' | 'west' | 'industrial' | 'minoan' | 'modern'> = { ancient: 'classical', medieval: 'gothic', early: 'west', industrial: 'industrial', east: 'minoan', '': 'modern' };
const BORDERS_KEY = 'uob-painted-borders', DRESS_KEY = 'uob-painted-look';
const FIRST_POLITICAL = 'polity-fill';

export function initPainted(host: PaintedHost): { active: () => boolean; toggle: (on: boolean) => void; setYear: () => void; setBranch: () => void } {
  const { map } = host;
  const button = document.getElementById('painted-btn') as HTMLButtonElement;
  const mapButton = document.getElementById('map-btn') as HTMLButtonElement;
  const status = document.getElementById('painted-status')!;
  const options = document.getElementById('painted-options')!;
  const bordersBox = document.getElementById('painted-borders') as HTMLInputElement;
  try { bordersBox.checked = localStorage.getItem(BORDERS_KEY) !== '0'; } catch { /* Private browsing: keep the default. */ }
  // Look, lettering and roads: chosen here in Painted mode; other modes that show the painting keep its plain look.
  let chosen: Dress = PLAIN;
  try { const kept = localStorage.getItem(DRESS_KEY); if (kept) chosen = readDress(kept); } catch { /* Not remembered. */ }
  const dress = (): Dress => ((document.body.dataset.mode ?? 'learn') === 'world' ? chosen : { ...PLAIN, names: chosen.names });
  const lookBox = document.getElementById('painted-look') as HTMLSelectElement, namesBox = document.getElementById('painted-names') as HTMLSelectElement, roadsBox = document.getElementById('painted-roads') as HTMLInputElement;
  lookBox.replaceChildren(...LOOKS.map((l) => { const o = new Option(l.name, l.id); o.title = l.about; return o; }));
  // The looks as round pictures down the left, like the lenses of the other modes; the list box stays as their switch.
  const rail = document.createElement('div');
  rail.id = 'painted-rail'; rail.setAttribute('role', 'group'); rail.setAttribute('aria-label', 'Look');
  rail.innerHTML = LOOKS.map((l) => `<button type="button" class="lens-btn" data-look="${l.id}" title="${l.about}"><img src="${import.meta.env.BASE_URL}ui/styles/painted-${l.id}.jpg" alt="">${l.name}</button>`).join('');
  document.body.append(rail);
  const lit = (): void => { for (const b of rail.querySelectorAll<HTMLElement>('button')) { const on = b.dataset.look === lookBox.value; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); } };
  rail.addEventListener('click', (event) => { const b = (event.target as HTMLElement).closest<HTMLElement>('[data-look]'); if (b) { lookBox.value = b.dataset.look!; lookBox.dispatchEvent(new Event('change', { bubbles: true })); } });
  lookBox.addEventListener('change', lit);
  namesBox.replaceChildren(...NAMES.map((n) => new Option(n.name, n.id)));
  lookBox.value = chosen.look; lit(); namesBox.value = chosen.names; roadsBox.checked = chosen.roads;
  const phone = matchMedia('(pointer: coarse)').matches;
  /** Canvas pixels per screen pixel: sharper screens get sharper tiles, within memory. */
  const density = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5);

  let active = false;
  let pool: Pool | null = null;
  let registered = false;
  const saved: [string, string, unknown][] = [];

  // ---- What people paint themselves (src/painted/marks.ts, build.ts)
  const NONE: Mark[] = [];
  let marks: Mark[] = NONE;
  /** Goes up whenever the marks change, so the map asks for its tiles again. */
  let version = 0;
  const numbers = new WeakMap<Mark, number>();
  let nextNumber = 1;
  const numberOf = (m: Mark): number => { let n = numbers.get(m); if (!n) numbers.set(m, n = nextNumber++); return n; };
  let touching: typeof import('./marks.ts').touching | null = null;
  let builder: Builder | null = null;
  /** Tiles already painted, so that one brush stroke repaints only the tiles under it. */
  const done = new Map<string, ImageBitmap>();
  const KEEP = phone ? 10 : 36;

  const say = (): void => {
    status.textContent = !active || !pool ? '' : pool.broken() ? 'Painting stopped: reload the page' : pool.busy() ? 'Painting…' : '';
    status.hidden = !status.textContent;
    builder?.busy(!!pool?.busy());
  };

  const painters = (): Pool => (pool ??= createPool({
    count: phone ? 1 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)),
    create: () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    base: new URL(host.base, location.href).href,
    changed: () => say(),
  }));

  function register(): void {
    if (registered) return;
    registered = true;
    maplibregl.addProtocol('painted', async (request, controller) => {
      const [kind, year, , wear, z, x, y] = request.url.replace('painted://', '').split('/');
      const job = { kind: kind as Job['kind'], year: Number(year), z: Number(z), x: Number(x), y: Number(y), density, dress: readDress(wear) };
      const asked = version, n = 2 ** job.z;
      // Ground scenery reaches about 120 design pixels past a tile, a sixth of its width.
      const key = !touching ? '' : `${kind}/${year}/${wear}/${z}/${x}/${y}/${(kind === 'ground' ? touching(marks, job.x / n, job.y / n, (job.x + 1) / n, (job.y + 1) / n, 0.25 / n) : marks.map((_, i) => i)).map((i) => numberOf(marks[i])).join('.')}`;
      const before = key ? done.get(key) : undefined;
      if (before) { done.delete(key); done.set(key, before); return { data: await createImageBitmap(before) }; }
      const picture = await painters().paint(job, controller.signal);
      if (key && asked === version) {
        done.set(key, await createImageBitmap(picture));
        while (done.size > KEEP) { const old = done.keys().next().value as string; done.get(old)?.close(); done.delete(old); }
      }
      return { data: picture };
    });
  }

  /** The ground only changes when a lake drains, so its address holds the next draining year. */
  const lakeYear = (): number => Math.min(9999, ...host.drained.filter((d) => d >= host.year()));
  /** Towns are repainted by decade (by quarter century before the year 1000). */
  const townYear = (): number => { const y = host.year(), step = y >= 1000 ? 10 : 25; return Math.round(y / step) * step; };
  /** Marks that begin in some year change the ground from then on. */
  const groundYear = (): number => { const dated = marks.some((m) => m.y !== undefined); return dated ? townYear() : lakeYear(); };
  const address = (kind: Job['kind'], year: number): string => `painted://${kind}/${year}/${version}/${writeDress(kind === 'ground' ? { ...dress(), names: PLAIN.names, roads: PLAIN.roads } : dress())}/{z}/{x}/{y}`;
  let shown = { ground: '', places: '' };

  function addLayers(): void {
    shown = { ground: address('ground', groundYear()), places: address('places', townYear()) };
    for (const kind of ['ground', 'places'] as const) {
      const id = `painted-${kind}`;
      map.addSource(id, { type: 'raster', tiles: [shown[kind]], tileSize: 512, maxzoom: 9 });
      map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-fade-duration': 150 } }, map.getLayer(FIRST_POLITICAL) ? FIRST_POLITICAL : undefined);
    }
    map.addSource('painted-borders', { type: 'vector', tiles: [`${new URL(host.base, location.href).href}data/tiles/borders/{z}/{x}/{y}.pbf`], maxzoom: 6 });
    const above = 'painted-places', filters = host.borders();
    for (const [id, who, paint] of BORDERS) map.addLayer({ id, type: 'line', source: 'painted-borders', 'source-layer': 'borders', filter: filters[who], paint, layout: { 'line-join': 'round', 'line-cap': 'round' } } as maplibregl.LayerSpecification, above);
  }
  /** The borders of the year on screen; also after an edit, which takes the shapes it changes out of the map. */
  function showBorders(): void {
    const filters = host.borders();
    for (const [id, who] of BORDERS) if (map.getLayer(id)) { map.setFilter(id, filters[who]); map.setLayoutProperty(id, 'visibility', bordersBox.checked ? 'visible' : 'none'); }
    if (!map.getLayer('painted-border-line')) return;
    // Storybook draws a kingdom as map makers of fantasy worlds do: a wide wash of its colour and a trail of round ink dots.
    const story = dress().look === 'storybook', width = (a: number, b: number, c: number): maplibregl.ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 1, a, 4, b, 9, c];
    map.setPaintProperty('painted-border-line', 'line-dasharray', story ? [0.05, 2.1] : undefined);
    map.setPaintProperty('painted-border-line', 'line-width', story ? width(0.9, 2.2, 4.2) : width(0.6, 1.1, 2));
    map.setPaintProperty('painted-border-edge', 'line-width', story ? width(3, 9, 24) : width(2.5, 7, 18));
  }

  function applyStyle(remember: boolean): void {
    showBorders();
    for (const [id, paintProps] of restyles(bordersBox.checked)) {
      if (!map.getLayer(id)) continue;
      for (const [name, value] of Object.entries(paintProps)) {
        if (remember) saved.push([id, name, map.getPaintProperty(id, name as never)]);
        map.setPaintProperty(id, name as never, value as never);
      }
    }
  }

  function restyle(on: boolean): void {
    if (on) {
      saved.length = 0;
      applyStyle(true);
    } else {
      for (const [id, name, value] of saved) if (map.getLayer(id)) map.setPaintProperty(id, name as never, value as never);
      saved.length = 0;
    }
    for (const id of REPLACED) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'none' : 'visible');
  }

  function toggle(on: boolean): void {
    if (on === active) return;
    if (on) host.prepare();
    active = on;
    button.setAttribute('aria-pressed', String(on));
    mapButton.setAttribute('aria-pressed', String(!on));
    document.body.classList.toggle('painted', on);
    options.hidden = !on;
    if (!on) builder?.close();
    if (on) {
      showCover(map, 'Painting the map…');
      register();
      addLayers();
      restyle(true);
      liftWhenDrawn(map);
    } else {
      liftCover();
      for (const [id] of BORDERS) if (map.getLayer(id)) map.removeLayer(id);
      for (const id of ['painted-places', 'painted-ground', 'painted-borders']) {
        if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(id)) map.removeSource(id);
      }
      restyle(false);
    }
    say();
    host.onToggle();
  }

  let timer = 0;
  let last = 0;
  function refresh(): void {
    timer = 0;
    if (!active) return;
    last = performance.now();
    for (const kind of ['ground', 'places'] as const) {
      const next = address(kind, kind === 'ground' ? groundYear() : townYear());
      if (next === shown[kind]) continue;
      shown[kind] = next;
      (map.getSource(`painted-${kind}`) as maplibregl.RasterTileSource | undefined)?.setTiles([next]);
    }
  }

  const wear = (): void => { document.body.dataset.names = dress().names; document.body.dataset.look = dress().look; if (active) { showBorders(); refresh(); } };
  for (const box of [lookBox, namesBox, roadsBox]) box.addEventListener('change', () => {
    chosen = readDress(`${lookBox.value}.${namesBox.value}.${roadsBox.checked ? 1 : 0}`);
    try { localStorage.setItem(DRESS_KEY, writeDress(chosen)); } catch { /* Not remembered. */ }
    wear();
  });
  new MutationObserver(wear).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  wear();
  bordersBox.addEventListener('change', () => {
    try { localStorage.setItem(BORDERS_KEY, bordersBox.checked ? '1' : '0'); } catch { /* Not remembered. */ }
    if (active) applyStyle(false);
  });
  button.addEventListener('click', () => toggle(true));
  mapButton.addEventListener('click', () => toggle(false));
  /** Street's cities as painted towns, in the style they were built in. The same city gives the same mark, so its tile is not repainted for nothing. */
  const cityMarks = new WeakMap<StreetTown, Mark>();
  function marksNow(): Mark[] {
    const world = host.edit.branch(), towns = Object.values(world?.towns ?? {});
    if (!towns.length) return world?.marks ?? NONE;
    return [...(world?.marks ?? NONE), ...towns.map((t) => { let m = cityMarks.get(t); if (!m) cityMarks.set(t, m = { k: 'town', p: [t.lng, t.lat], y: t.y, g: LOOK_OF[t.s ?? ''] ?? 'modern', z: 'town', t: t.n, n: t.p ?? t.f, over: true }); return m; })];
  }
  /** The world was changed or another was chosen. */
  function setBranch(): void {
    if (active) showBorders();
    const next = marksNow();
    if (next.length === marks.length && next.every((m, i) => m === marks[i])) { builder?.refresh(); return; }
    // Marks already known keep their number, so tiles without a changed mark come from `done`.
    const send = (): void => { marks = next.slice(); version++; painters().tell(marks); if (active) refresh(); builder?.refresh(); };
    if (touching) send();
    else void import('./marks.ts').then((m) => { touching = m.touching; send(); });
  }

  const paintButton = document.getElementById('painted-build') as HTMLButtonElement;
  paintButton.addEventListener('click', () => {
    if (builder) { builder.toggle(); return; }
    paintButton.disabled = true;
    void import('./build.ts').then(({ initBuilder }) => {
      builder = initBuilder({ map, button: paintButton, year: host.year, branch: host.edit.branch, change: host.edit.change });
      builder.toggle();
    }).catch((error: unknown) => { console.error('The painting tools did not open', error); paintButton.title = 'The painting tools did not open. Check the connection and try again.'; }).finally(() => { paintButton.disabled = false; });
  });

  return {
    active: () => active,
    setBranch,
    toggle,
    /** The year moved: repaint at most every 1.2 seconds, so a playing timeline does not repaint without end. */
    setYear: (): void => {
      if (active) showBorders();
      if (!active || timer) return;
      timer = window.setTimeout(refresh, Math.max(250, 1200 - (performance.now() - last)));
    },
  };
}
