/**
 * The Painted view (owner, 27 Nov 2026): the Polities map over a painted world instead of flat colours.
 * Two raster layers painted on demand (ground, then the year's towns), with the political layers redrawn
 * lightly on top. Choosing another lens or the Tiles view leaves it. docs/PAINTED.md has the design.
 */
import * as maplibregl from 'maplibre-gl';
import type { Job, Reply, Request } from './worker.ts';
import { liftCover, liftWhenDrawn, showCover } from '../view-cover.ts';
import './painted.css';

export interface PaintedHost {
  map: maplibregl.Map;
  /** The app's base address. */
  base: string;
  year: () => number;
  /** Years in which a lake drained (lakes.geojson). */
  drained: number[];
  /** Called before the view opens: leave Tiles and show the Polities lens. */
  prepare: () => void;
  onToggle: () => void;
}

/** Map layers the painting replaces. The plain land stays under it, so ground not yet painted still shows land. */
const REPLACED = ['land-coast', 'lake-fill', 'lake-line', 'river-line'];
/** Political layers drawn lightly over the painting: layer id, then paint properties. */
const restyles = (borders: boolean): [string, Record<string, unknown>][] => [
  // A faint wash of each polity's colour; even at opacity 0 the shapes stay clickable.
  ['polity-fill', { 'fill-opacity': borders ? 0.06 : 0 }],
  ['edit-fill', { 'fill-opacity': 0.34 }],
  ['ed-patch-fill', { 'fill-opacity': 0.34 }],
  ['polity-line', { 'line-color': '#2a1a0a', 'line-opacity': borders ? 0.35 : 0, 'line-dasharray': [3, 3] }],
  // A soft band of the polity's colour along its border, and a fine dashed edge: borders stay readable
  // without hiding the painting.
  ['polity-realm-casing', {
    'line-color': ['get', 'c'], 'line-opacity': borders ? 0.6 : 0, 'line-blur': 2.5,
    'line-width': ['interpolate', ['linear'], ['zoom'], 1, 2, 4, 5, 9, 10],
  }],
  ['polity-realm-line', {
    'line-color': '#1c1008', 'line-opacity': borders ? 0.78 : 0, 'line-dasharray': [4, 2.5],
    'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 4, 1, 9, 1.7],
  }],
];
const BORDERS_KEY = 'uob-painted-borders';
const FIRST_POLITICAL = 'polity-fill';

export function initPainted(host: PaintedHost): { active: () => boolean; toggle: (on: boolean) => void; setYear: () => void } {
  const { map } = host;
  const button = document.getElementById('painted-btn') as HTMLButtonElement;
  const mapButton = document.getElementById('map-btn') as HTMLButtonElement;
  const status = document.getElementById('painted-status')!;
  const options = document.getElementById('painted-options')!;
  const bordersBox = document.getElementById('painted-borders') as HTMLInputElement;
  try { bordersBox.checked = localStorage.getItem(BORDERS_KEY) !== '0'; } catch { /* Private browsing: keep the default. */ }
  const phone = matchMedia('(pointer: coarse)').matches;
  /** Canvas pixels per screen pixel: sharper screens get sharper tiles, within memory. */
  const density = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5);

  let active = false;
  let workers: Worker[] = [];
  const waiting = new Map<number, { worker: number; done: (reply: Reply) => void }>();
  const load: number[] = [];
  let nextId = 1;
  let registered = false;
  const saved: [string, string, unknown][] = [];

  const say = (): void => { status.textContent = active && waiting.size ? 'Painting…' : ''; status.hidden = !status.textContent; };

  function startWorkers(): void {
    if (workers.length) return;
    const count = phone ? 1 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2));
    const absolute = new URL(host.base, location.href).href;
    workers = Array.from({ length: count }, (_, index) => {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<Reply>) => waiting.get(data.id)?.done(data);
      worker.onerror = (event) => {
        console.error('Painting worker:', event.message);
        for (const [id, item] of waiting) if (item.worker === index) item.done({ id, error: event.message || 'The painter stopped' });
      };
      worker.postMessage({ type: 'start', base: absolute } satisfies Request);
      load[index] = 0;
      return worker;
    });
  }

  function paint(job: Omit<Job, 'id'>, abort: AbortSignal): Promise<ImageBitmap> {
    startWorkers();
    const id = nextId++;
    const worker = load.indexOf(Math.min(...load));
    load[worker]++;
    return new Promise((resolve, reject) => {
      const finish = (): void => { waiting.delete(id); load[worker]--; abort.removeEventListener('abort', cancel); say(); };
      const cancel = (): void => {
        workers[worker].postMessage({ type: 'cancel', id } satisfies Request);
        finish();
        reject(new DOMException('Tile no longer needed', 'AbortError'));
      };
      waiting.set(id, {
        worker,
        done: (reply) => {
          finish();
          if ('bitmap' in reply) resolve(reply.bitmap);
          else reject(new Error(reply.error));
        },
      });
      abort.addEventListener('abort', cancel);
      workers[worker].postMessage({ type: 'paint', job: { ...job, id } } satisfies Request);
      say();
    });
  }

  function register(): void {
    if (registered) return;
    registered = true;
    maplibregl.addProtocol('painted', async (request, controller) => {
      const [kind, year, z, x, y] = request.url.replace('painted://', '').split('/');
      const job = { kind: kind as Job['kind'], year: Number(year), z: Number(z), x: Number(x), y: Number(y), density };
      return { data: await paint(job, controller.signal) };
    });
  }

  /** The ground only changes when a lake drains, so its address holds the next draining year. */
  const lakeYear = (): number => Math.min(9999, ...host.drained.filter((d) => d >= host.year()));
  /** Towns are repainted by decade (by quarter century before the year 1000). */
  const townYear = (): number => { const y = host.year(), step = y >= 1000 ? 10 : 25; return Math.round(y / step) * step; };
  const address = (kind: Job['kind'], year: number): string => `painted://${kind}/${year}/{z}/{x}/{y}`;
  let shown = { ground: 0, places: 0 };

  function addLayers(): void {
    shown = { ground: lakeYear(), places: townYear() };
    for (const kind of ['ground', 'places'] as const) {
      const id = `painted-${kind}`;
      map.addSource(id, { type: 'raster', tiles: [address(kind, shown[kind])], tileSize: 512, maxzoom: 9 });
      map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-fade-duration': 150 } }, map.getLayer(FIRST_POLITICAL) ? FIRST_POLITICAL : undefined);
    }
  }

  function applyStyle(remember: boolean): void {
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
    if (on) {
      showCover(map, 'Painting the map…');
      register();
      addLayers();
      restyle(true);
      liftWhenDrawn(map);
    } else {
      liftCover();
      for (const id of ['painted-places', 'painted-ground']) {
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
      const year = kind === 'ground' ? lakeYear() : townYear();
      if (year === shown[kind]) continue;
      shown[kind] = year;
      (map.getSource(`painted-${kind}`) as maplibregl.RasterTileSource | undefined)?.setTiles([address(kind, year)]);
    }
  }

  bordersBox.addEventListener('change', () => {
    try { localStorage.setItem(BORDERS_KEY, bordersBox.checked ? '1' : '0'); } catch { /* Not remembered. */ }
    if (active) applyStyle(false);
  });
  button.addEventListener('click', () => toggle(true));
  mapButton.addEventListener('click', () => toggle(false));
  return {
    active: () => active,
    toggle,
    /** The year moved: repaint at most every 1.2 seconds, so a playing timeline does not repaint without end. */
    setYear: (): void => {
      if (!active || timer) return;
      timer = window.setTimeout(refresh, Math.max(250, 1200 - (performance.now() - last)));
    },
  };
}
