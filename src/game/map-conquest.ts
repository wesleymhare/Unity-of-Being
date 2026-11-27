/** Conquest lives on the normal MapLibre polity map, sharing its year and camera. */
import type { Map as HistoricalMap, GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
import type { FeatureCollection, Feature, Polygon } from 'geojson';
import { buildSheet, getCurated } from '../profile';
import { World, TICK, type GridData, type ScenarioData, type Stats } from './sim';
import { makeScenario, tileAt, tileRing, type Polity } from './scenario';
import { fromRows, startingStats, type StartingStats } from './starting-stats';
import './map-conquest.css';

const count = (v: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(v);
export interface ConquestHost {
  map: HistoricalMap; base: string; year: () => number; polities: () => Polity[];
  prepare: () => void; lock: (on: boolean) => void;
}
export function initConquest(host: ConquestHost): { click: (event: MapMouseEvent) => boolean; end: () => void; active: () => boolean; lensChanged: (polities: boolean) => void; setInfoOpen: (open: boolean) => void } {
  const { map, base } = host;
  const toggle = document.getElementById('conquest-btn') as HTMLButtonElement;
  const box = document.createElement('section');
  box.id = 'conquest'; box.hidden = true; box.setAttribute('aria-label', 'Conquest');
  box.innerHTML = `<strong>Conquest</strong><p class="cq-status" role="status" aria-live="polite"></p>
    <p>Choose a polity on the map. Starting figures follow its historical sheet; missing figures use labelled estimates.</p>
    <dl class="cq-live"></dl><details class="cq-initial" hidden><summary>Starting stats and sources</summary><dl></dl></details><button class="cq-start" type="button" disabled>Choose a polity</button>
    <div class="cq-controls" hidden><label>Send <input aria-label="Army share" type="range" min="5" max="95" value="50"> <output>50%</output></label>
    <button class="cq-pause" type="button">Pause</button><button class="cq-hire" type="button">Hire troops</button>
    <button class="cq-fort" type="button">Place fort</button></div>
    <button class="cq-end" type="button">Return to history</button>`;
  document.body.append(box);
  const status = box.querySelector('.cq-status')!;
  const details = box.querySelector('.cq-live')!;
  const initialDetails = box.querySelector('.cq-initial') as HTMLElement;
  const start = box.querySelector('.cq-start') as HTMLButtonElement;
  const controls = box.querySelector('.cq-controls') as HTMLElement;
  const range = box.querySelector('input')!;
  const pause = box.querySelector('.cq-pause') as HTMLButtonElement;
  const hire = box.querySelector('.cq-hire') as HTMLButtonElement;
  let controller: AbortController | undefined;
  let grid: GridData, scenario: ScenarioData, polities: Polity[] = [], world: World | undefined;
  let chosen = 0, running = false, paused = false, fort = false, loadingSources = false;
  let starting = false;
  let polityView = true;
  let infoOpen = false;
  let stats: Stats = {}, figures = new Map<number, StartingStats>(), jobs = new Map<number, Promise<void>>();
  let estimates: World;
  let initial: Int16Array, changed = new Set<number>();
  let frameId = 0, last = 0, owed = 0, paintAge = 0;
  const json = async <T>(path: string, signal: AbortSignal): Promise<T> => {
    const response = await fetch(`${base}data/${path}`, { signal });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response.json() as Promise<T>;
  };
  function end(): void {
    controller?.abort(); controller = undefined; cancelAnimationFrame(frameId);
    running = false; starting = false; world = undefined; chosen = 0; box.hidden = true;
    toggle.setAttribute('aria-pressed', 'false'); toggle.disabled = false;
    if (map.getLayer('conquest-fill')) map.removeLayer('conquest-fill');
    if (map.getSource('conquest')) map.removeSource('conquest');
    host.lock(false);
  }
  function drawDetails(): void {
    details.replaceChildren();
    if (!chosen || !world) return;
    const n = world.nation(chosen), source = figures.get(chosen);
    const entry = (label: string, value: string) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; details.append(dt, dd);
    };
    entry('Polity', n.name);
    if (running) {
      entry('Army', count(n.troops)); entry('Gold', `${n.gold.toFixed(2)} t`);
      entry('Land', `${(100 * n.tiles.size / world.landTiles).toFixed(1)}%`);
      entry('Time', `${Math.floor(world.time)} seconds`);
      return;
    }
    const fallback = estimates.nation(chosen);
    for (const [label, field, value] of [
      ['Population', 'population', count(fallback.population)], ['Standing troops', 'army', count(fallback.troops)],
      ['Wealth', 'wealth', `${fallback.wealth.toFixed(2)} t gold/year`], ['Tech era', 'tech', fallback.tech],
    ]) {
      const row = source?.rows.find((r) => r.label === label);
      const known = stats[polities[chosen - 1].q || polities[chosen - 1].n]?.[field as keyof Stats[string]]?.length;
      entry(label, known && row ? `${row.value} · ${row.source ?? 'Recorded'}${row.note ? ` · ${row.note}` : ''}` : `${value} · game estimate`);
    }
    start.textContent = loadingSources ? 'Loading polity figures…' : `Play as ${n.name}`;
    start.disabled = loadingSources || !n.alive || !polityView;
    if (!n.alive) status.textContent = 'This polity is smaller than the simulation grid can represent. Choose another polity.';
  }
  async function loadFigures(id: number, signal: AbortSignal): Promise<void> {
    if (jobs.has(id)) return jobs.get(id);
    const job = (async () => {
      const p = polities[id - 1];
      const found = await startingStats(base, p, scenario.year, AbortSignal.any([signal, AbortSignal.timeout(15000)]));
      if (signal.aborted || running) return;
      Object.assign(stats, found.stats); figures.set(id, found);
      if (chosen === id) estimates = new World(grid, { ...scenario, historical: false }, stats);
      if (chosen === id) drawDetails();
    })().catch(() => { /* The preview retains explicitly labelled estimates when a source is unavailable. */ });
    jobs.set(id, job); return job;
  }
  async function pick(id: number): Promise<void> {
    if (!world || !id || running || !controller) return;
    chosen = id; loadingSources = true; drawDetails();
    const signal = controller.signal;
    await loadFigures(id, signal);
    if (signal.aborted || chosen !== id) return;
    loadingSources = false; drawDetails();
  }
  async function enter(): Promise<void> {
    host.prepare(); host.lock(true); box.hidden = false; start.hidden = false; controls.hidden = true; initialDetails.hidden = true;
    polityView = true;
    toggle.setAttribute('aria-pressed', 'true'); toggle.disabled = true;
    controller = new AbortController(); const signal = controller.signal;
    stats = {}; figures = new Map(); jobs = new Map(); details.replaceChildren(); start.disabled = true; start.textContent = 'Choose a polity';
    status.textContent = `Preparing ${host.year()} on the polity map…`;
    try {
      const [loadedGrid, shapes, curated] = await Promise.all([json<GridData>('game/grid.json', signal), json<FeatureCollection>('polities.geojson', signal), getCurated(base)]);
      if (signal.aborted) return;
      grid = loadedGrid;
      const built = makeScenario(grid, host.year(), host.polities(), shapes);
      scenario = built.scenario; polities = built.polities;
      for (const [i, p] of polities.entries()) {
        const rows = buildSheet({ year: scenario.year, data: null, wb: null, curated: curated[p.q] }).flatMap((g) => g.rows);
        const found = fromRows(p.q || p.n, scenario.year, rows);
        figures.set(i + 1, found); Object.assign(stats, found.stats);
      }
      world = new World(grid, scenario, stats);
      estimates = new World(grid, { ...scenario, historical: false }, stats);
      initial = world.owner.slice(); changed = new Set();
      map.addSource('conquest', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'conquest-fill', type: 'fill', source: 'conquest', layout: { visibility: polityView ? 'visible' : 'none' }, paint: { 'fill-color': ['get', 'colour'], 'fill-opacity': .95 } });
      status.textContent = `${scenario.year < 0 ? -scenario.year + ' BCE' : scenario.year + ' CE'} · Choose a polity. Conquest changes stay in this session.`;
      toggle.disabled = false;
    } catch (error) { if (!signal.aborted) { end(); window.alert(`Could not prepare conquest: ${String(error)}`); } }
  }
  async function begin(): Promise<void> {
    if (!world || !chosen || loadingSources) return;
    starting = true;
    const signal = controller!.signal;
    loadingSources = true; start.disabled = true;
    const budget = AbortSignal.any([signal, AbortSignal.timeout(20000)]);
    let next = 1, done = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next <= polities.length && !budget.aborted) {
        const id = next++;
        await loadFigures(id, budget);
        done++;
        if (!signal.aborted) start.textContent = `Reading starting figures ${done}/${polities.length}…`;
      }
    }));
    if (signal.aborted || !world) return;
    loadingSources = false;
    estimates = new World(grid, { ...scenario, historical: false }, stats);
    drawDetails();
    initialDetails.querySelector('dl')!.replaceChildren(...Array.from(details.childNodes).map((node) => node.cloneNode(true)));
    initialDetails.hidden = false;
    // Freeze the same sourced values shown in the preview; fill only missing fields with explicit game estimates.
    const snapshot: Stats = structuredClone(stats);
    polities.forEach((p, i) => {
      const key = p.q || p.n, n = estimates.nation(i + 1);
      snapshot[key] ??= {};
      for (const [field, value] of Object.entries({ population: n.population, army: n.troops, wealth: n.wealth, tech: n.tech })) {
        if (!snapshot[key][field as keyof Stats[string]]?.length) snapshot[key][field as keyof Stats[string]] = [{ y: scenario.year, v: String(value), n: typeof value === 'number' ? value : undefined, by: 'estimate' }];
      }
    });
    world = new World(grid, scenario, snapshot, Date.now() | 0); world.player = chosen;
    world.goal = Math.min(.95, Math.max(.25, world.nation(chosen).tiles.size / world.landTiles * 1.5));
    running = true; starting = false; paused = false; fort = false; owed = 0; paintAge = 0; last = performance.now();
    start.hidden = true; controls.hidden = !polityView; pause.textContent = 'Pause';
    status.textContent = `Click land to attack. Starting values are frozen; game estimates filled the gaps. Hold ${(world.goal * 100).toFixed(0)}% of land.`;
    drawDetails(); frameId = requestAnimationFrame(frame);
  }
  function paint(): void {
    if (!world) return;
    for (const tile of world.changed.splice(0)) changed.add(tile);
    const features: Feature<Polygon>[] = [];
    for (const at of changed) {
      if (world.owner[at] === initial[at]) continue;
      const owner = world.owner[at];
      features.push({ type: 'Feature', properties: { colour: owner ? world.nation(owner).colour : '#8a857a' },
        geometry: { type: 'Polygon', coordinates: [tileRing(grid, at % grid.width, Math.floor(at / grid.width))] } });
    }
    (map.getSource('conquest') as GeoJSONSource).setData({ type: 'FeatureCollection', features });
  }
  function frame(now: number): void {
    if (!running || !world) return;
    const dt = Math.min(.25, (now - last) / 1000); last = now;
    if (!paused && polityView && !infoOpen && !world.winner) {
      owed += dt;
      while (owed >= TICK) { world.step(); owed -= TICK; }
      paintAge += dt;
      if (paintAge > .3) { paintAge = 0; paint(); drawDetails(); }
      if (world.winner) { paint(); drawDetails(); status.textContent = world.winner === 'won' ? 'Victory. Return to history to choose another year.' : 'Defeat. Return to history to try again.'; }
    }
    frameId = requestAnimationFrame(frame);
  }
  function click(event: MapMouseEvent): boolean {
    if (box.hidden || !world || !polityView) return false;
    if (starting) return true;
    const at = tileAt(grid, event.lngLat.lng, event.lngLat.lat);
    if (at < 0) return running;
    if (!running) { if (world.owner[at]) void pick(world.owner[at]); return false; }
    if (world.winner || paused) return true;
    if (fort) { status.textContent = world.buildFort(chosen, at) ? 'Fort built.' : 'Choose your own land, away from other forts, with enough gold.'; fort = false; }
    else status.textContent = `Attack: ${world.launch(chosen, at, Number(range.value) / 100)}.`;
    drawDetails(); return true;
  }
  toggle.addEventListener('click', () => { if (box.hidden) void enter(); else end(); });
  box.querySelector('.cq-end')!.addEventListener('click', end);
  start.addEventListener('click', begin);
  range.addEventListener('input', () => { box.querySelector('output')!.textContent = `${range.value}%`; });
  pause.addEventListener('click', () => { paused = !paused; pause.textContent = paused ? 'Resume' : 'Pause'; });
  hire.addEventListener('click', () => { if (world) { status.textContent = world.hire(chosen) ? 'Troops hired.' : 'Not enough gold or troop room.'; drawDetails(); } });
  box.querySelector('.cq-fort')!.addEventListener('click', () => { fort = true; status.textContent = 'Click your own land to place a fort.'; });
  function lensChanged(polities: boolean): void {
    polityView = polities;
    if (map.getLayer('conquest-fill')) map.setLayoutProperty('conquest-fill', 'visibility', polities ? 'visible' : 'none');
    if (box.hidden) return;
    controls.hidden = !running || !polities;
    drawDetails();
    status.textContent = polities
      ? running ? 'Conquest restored. Click land to attack, or use Pause.' : 'Choose a polity to begin.'
      : 'Conquest is paused while viewing another lens. Return to Polities to continue.';
  }
  return { click, end, active: () => !box.hidden, lensChanged, setInfoOpen: (open) => { infoOpen = open; } };
}
