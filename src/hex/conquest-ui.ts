/**
 * Conquest on the hex board, in both the regular map and the Tiles view (docs/TILES.md, "Conquest").
 * Rules: src/hex/conquest.ts. Starting troops and tech follow each polity's regular sheet where it has
 * them (src/game/starting-stats.ts); people and wealth come from the board's tiles for the start year.
 * The campaign's owners are laid over history through the shared tile record (src/hex/world.ts): the
 * Tiles view redraws borders from it, and the regular map gets hex patches where land changed hands.
 * Same interface as the old square-grid module, so src/main.ts only swaps the import.
 */
import type { Map as MapLibre, GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
import type { Feature } from 'geojson';
import { buildSheet, getCurated, getMaddison } from '../profile';
import { fromRows } from '../game/starting-stats';
import { eraLabel } from '../history-eras';
import { hexAt, ring } from './grid.ts';
import { economyAt, type PolityRecord } from './board-data.ts';
import { loadHex, populationFor } from './store.ts';
import { world } from './world.ts';
import { ANNEX_RATIO, Campaign, techMult, type NationSeed } from './conquest.ts';
import '../game/map-conquest.css';

export interface ConquestHost {
  map: MapLibre; base: string; year: () => number; polities: () => PolityRecord[];
  prepare: () => void; lock: (on: boolean) => void;
}
type Phase = 'off' | 'loading' | 'choose' | 'play';
const count = (v: number): string => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.max(0, v));
const short = (v: number): string => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}K` : `${Math.round(Math.max(0, v))}`);
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fmtYear = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);
const PATCH_LAYERS = ['cq-patch-fill', 'cq-patch-line'];

export function initConquest(host: ConquestHost) {
  const { map, base } = host;
  const toggle = document.getElementById('conquest-btn') as HTMLButtonElement;
  const box = document.createElement('section');
  box.id = 'conquest'; box.hidden = true; box.setAttribute('aria-label', 'Conquest');
  box.innerHTML = `<strong>Conquest</strong><p class="cq-status" role="status" aria-live="polite"></p>
    <dl class="cq-me"></dl>
    <div class="cq-target"></div>
    <div class="cq-controls" hidden>
      <label>Commit <input class="cq-commit" aria-label="Troops to commit" type="range" min="5" max="100" step="5" value="60"> <output class="cq-commit-out">60%</output></label>
      <div><button class="cq-pause" type="button">Pause</button><button class="cq-hire" type="button">Hire troops</button></div>
    </div>
    <p class="cq-log"></p>
    <button class="cq-start" type="button" hidden>Play</button>
    <button class="cq-end" type="button">Return to history</button>`;
  document.body.append(box);
  const $ = <T extends HTMLElement>(sel: string): T => box.querySelector(sel) as T;
  const status = $('.cq-status'), me = $('.cq-me'), target = $('.cq-target'), controls = $('.cq-controls'), log = $('.cq-log');
  const commit = $<HTMLInputElement>('.cq-commit'), commitOut = $('.cq-commit-out'), startBtn = $<HTMLButtonElement>('.cq-start');
  const pauseBtn = $<HTMLButtonElement>('.cq-pause');

  let phase: Phase = 'off', camp: Campaign | null = null, year = 0;
  let chosen = 0, selectedTile = -1, selectedNation = 0, paused = false, infoOpen = false, polityLens = true;
  let frame = 0, last = 0, owed = 0, lastLog = 0, lastShared = 0, lastPanel = 0;

  // ---- Lifecycle ------------------------------------------------------------------------------------
  async function enter(): Promise<void> {
    host.prepare(); host.lock(true);
    phase = 'loading'; box.hidden = false; controls.hidden = true; startBtn.hidden = true; target.innerHTML = ''; me.innerHTML = ''; log.textContent = '';
    toggle.setAttribute('aria-pressed', 'true');
    year = host.year();
    status.textContent = `Preparing ${fmtYear(year)} on the hex board…`;
    try {
      const data = await loadHex(base, () => getMaddison(base));
      const board = data.board, records = host.polities();
      const [grid, curated] = await Promise.all([populationFor(board, year).catch(() => null), getCurated(base)]);
      if (phase !== 'loading') return;
      const economy = economyAt(board, year, data.maddison, data.food, grid);
      const owners = board.ownersAt(year, records);
      const groups = new Map<string, { seed: NationSeed; size: number }>();
      for (let t = 0; t < board.size; t++) {
        const k = owners[t];
        if (k < 0) continue;
        const p = records[k], key = p.q || p.n;
        let g = groups.get(key);
        if (!g) { g = { seed: { key, name: p.n, colour: p.c, tech: eraLabel(year), records: [] }, size: -1 }; groups.set(key, g); }
        if (!g.seed.records.includes(k)) g.seed.records.push(k);
        if (p.sz > g.size) { g.size = p.sz; g.seed.name = p.n; g.seed.colour = p.c; }
      }
      // Starting troops and tech from the regular sheet where the polity has them (curated research).
      for (const { seed } of groups.values()) {
        const q = records[seed.records[0]].q;
        if (!q || !curated[q]) continue;
        const rows = buildSheet({ year, data: null, wb: null, curated: curated[q] }).flatMap((g) => g.rows);
        const found = fromRows(seed.key, year, rows).stats[seed.key] ?? {};
        if (found.army?.[0]?.n !== undefined) seed.troops = found.army[0].n;
        if (found.tech?.[0]?.v) seed.tech = found.tech[0].v;
      }
      camp = new Campaign(board, owners, [...groups.values()].map((g) => g.seed), economy.people, economy.gold, Math.round(Math.random() * 1e6));
      const c = camp;
      world.setOverride({ owner: c.owner, core: c.core, colour: (id) => c.nation(id)?.colour ?? '#888', name: (id) => c.nation(id)?.name ?? '', version: 0 });
      addPatchLayers();
      phase = 'choose';
      status.textContent = `${fmtYear(year)} · Click a nation on the map to play as it. Changes stay in this session.`;
    } catch (error) {
      console.error(error);
      end();
      window.alert(`Could not prepare conquest: ${String(error)}`);
    }
  }

  function end(): void {
    cancelAnimationFrame(frame); frame = 0;
    phase = 'off'; camp = null; chosen = 0; selectedNation = 0; selectedTile = -1; paused = false;
    box.hidden = true; toggle.setAttribute('aria-pressed', 'false');
    world.setOverride(null);
    for (const id of PATCH_LAYERS) if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource('cq-patch')) map.removeSource('cq-patch');
    (map.getSource('hex-sel') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [] });
    host.lock(false);
  }

  function begin(): void {
    if (!camp || !chosen) return;
    camp.player = chosen; camp.nation(chosen).ai = false;
    phase = 'play'; startBtn.hidden = true; controls.hidden = false; paused = false; pauseBtn.textContent = 'Pause';
    status.textContent = `Playing ${camp.nation(chosen).name}. Click a neighbour to see it; declare war before attacking.`;
    last = performance.now(); frame = requestAnimationFrame(loop);
    drawPanel();
  }

  // ---- Loop -----------------------------------------------------------------------------------------
  function loop(now: number): void {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    const c = camp;
    if (!c || paused || infoOpen) return;
    owed += dt;
    while (owed >= 0.1) { c.tick(0.1); owed -= 0.1; }
    if (c.log.length !== lastLog) { lastLog = c.log.length; shared(); }
    else if (now - lastShared > 2000) shared();
    if (now - lastPanel > 400) { lastPanel = now; drawPanel(); }
    if (!c.nation(chosen).alive) { paused = true; status.textContent = `${c.nation(chosen).name} has been annexed. Return to history to try again.`; drawPanel(); }
  }
  /** Publish the campaign's owners to the shared record (Tiles view) and repaint the regular-map patches. */
  function shared(): void { lastShared = performance.now(); world.changed(); updatePatches(); }

  // ---- Regular-map patches --------------------------------------------------------------------------
  function addPatchLayers(): void {
    if (!map.getSource('cq-patch')) map.addSource('cq-patch', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    const before = map.getLayer('hex-sea') ? 'hex-sea' : undefined;
    const vis = polityLens ? 'visible' : 'none';
    if (!map.getLayer('cq-patch-fill')) map.addLayer({ id: 'cq-patch-fill', type: 'fill', source: 'cq-patch', layout: { visibility: vis }, paint: { 'fill-color': ['get', 'c'], 'fill-opacity': ['get', 'a'], 'fill-antialias': false } }, before);
    if (!map.getLayer('cq-patch-line')) map.addLayer({ id: 'cq-patch-line', type: 'line', source: 'cq-patch', layout: { visibility: vis }, paint: { 'line-color': 'rgba(20,20,20,.45)', 'line-width': 0.6 } }, before);
  }
  function updatePatches(): void {
    const c = camp, source = map.getSource('cq-patch') as GeoJSONSource | undefined;
    if (!c || !source) return;
    const features: Feature[] = [];
    for (let t = 0; t < c.owner.length; t++) {
      if (c.owner[t] === c.start[t]) continue;
      const id = c.owner[t];
      features.push({ type: 'Feature', properties: { c: id ? c.nation(id).colour : '#777', a: 0.55 + 0.4 * c.core[t] }, geometry: { type: 'Polygon', coordinates: [ring(c.board.hexes[t])] } });
    }
    source.setData({ type: 'FeatureCollection', features });
  }

  // ---- Panel ----------------------------------------------------------------------------------------
  function row(label: string, value: string): string { return `<dt>${label}</dt><dd>${value}</dd>`; }
  function nationRows(id: number): string {
    const c = camp!, n = c.nation(id);
    return row('Nation', `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${n.colour}"></span> ${esc(n.name)}`) +
      row('Troops', `${count(n.troops)} · ceiling ${short(c.ceiling(id))}`) +
      row('Tech', `${esc(n.tech)} · ×${n.mult}`) +
      row('People', short(c.effectivePeople(id))) +
      row('Wealth', `${short(c.income(id))} a year${id === chosen ? ` · treasury ${short(n.treasury)}` : ''}`) +
      row('Tiles', String(c.tilesOf(id).length));
  }
  function outcome(id: number): string {
    const c = camp!, A = c.nation(chosen), D = c.nation(id);
    const committed = (A.troops * Number(commit.value)) / 100;
    const ratio = D.troops * D.mult > 0 ? (committed * A.mult) / (D.troops * D.mult) : Infinity;
    if (ratio <= 1) return `Committing ${short(committed)}: strength ratio ${ratio.toFixed(2)}, the attack would be repulsed.`;
    const share = Math.min(1, (ratio - 1) / (ANNEX_RATIO - 1)), theirs = c.tilesOf(id).length;
    const tiles = share >= 1 ? theirs : Math.max(1, Math.round(share * theirs));
    return `Committing ${short(committed)}: ratio ${ratio.toFixed(2)} → ${share >= 1 ? 'annex all' : tiles} of ${theirs} tile${theirs === 1 ? '' : 's'} at ${Math.round((share >= 1 ? 1 : 0.51 + 0.49 * share) * 100)}% core.`;
  }
  function drawPanel(): void {
    const c = camp;
    if (!c) return;
    if (phase === 'choose') {
      me.innerHTML = chosen ? nationRows(chosen) + row('Sources', 'troops and tech from the polity sheet where researched; people and wealth from the tiles; otherwise game estimates') : '';
      startBtn.hidden = !chosen; startBtn.textContent = chosen ? `Play as ${c.nation(chosen).name}` : 'Play';
      target.innerHTML = '';
      return;
    }
    if (phase !== 'play') return;
    me.innerHTML = nationRows(chosen);
    const id = selectedNation;
    if (!id || id === chosen || !c.nation(id)?.alive) { target.innerHTML = '<p>Click another nation\'s tile to select it.</p>'; }
    else {
      const atWar = c.nation(chosen).war.has(id), front = c.front(chosen, id).length > 0;
      const sea = selectedTile >= 0 && c.owner[selectedTile] === id && c.board.coastal[selectedTile] === 1 && c.hasCoast(chosen);
      target.innerHTML = `<dl>${nationRows(id)}${row('Relation', atWar ? '<b style="color:#f08a7a">At war</b>' : 'At peace')}</dl>
        ${atWar ? `<p>${outcome(id)}</p>` : ''}
        ${!atWar ? '<button type="button" data-act="declare">Declare war</button>' : ''}
        ${atWar && front ? '<button type="button" data-act="attack">Attack across the border</button>' : ''}
        ${atWar && sea ? '<button type="button" data-act="sea">Land by sea on this tile</button>' : ''}
        ${atWar && !front && !sea ? '<p>No shared border. Select one of their coastal tiles for a sea landing (you need a coast too).</p>' : ''}
        ${atWar ? '<button type="button" data-act="peace">Offer peace</button>' : ''}`;
    }
    log.textContent = c.log.slice(-3).reverse().join(' · ');
  }

  // ---- Controls -------------------------------------------------------------------------------------
  toggle.addEventListener('click', () => { if (phase === 'off') void enter(); else end(); });
  $('.cq-end').addEventListener('click', end);
  startBtn.addEventListener('click', begin);
  pauseBtn.addEventListener('click', () => { paused = !paused; pauseBtn.textContent = paused ? 'Resume' : 'Pause'; last = performance.now(); });
  $('.cq-hire').addEventListener('click', () => { if (camp && phase === 'play') { const got = camp.hire(chosen); status.textContent = got > 0 ? `Hired ${short(got)} troops.` : 'Not enough wealth in the treasury to hire.'; drawPanel(); } });
  commit.addEventListener('input', () => { commitOut.textContent = `${commit.value}%`; drawPanel(); });
  target.addEventListener('click', (event) => {
    const act = (event.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act, c = camp, id = selectedNation;
    if (!act || !c || !id) return;
    if (act === 'declare') c.declare(chosen, id);
    if (act === 'peace') {
      const accepts = c.strength(id) < c.strength(chosen) || c.tilesOf(id).length < c.tilesOf(chosen).length / 10;
      if (accepts) c.peace(chosen, id); else status.textContent = `${c.nation(id).name} refuses peace.`;
    }
    if (act === 'attack' || act === 'sea') {
      const committed = (c.nation(chosen).troops * Number(commit.value)) / 100;
      const result = c.attack(chosen, id, committed, act === 'sea' ? selectedTile : undefined);
      status.textContent = result.ok
        ? (result.annexed ? `Annexed ${c.nation(id).name}.` : `Took ${result.taken.length} tile${result.taken.length > 1 ? 's' : ''} at ${Math.round((result.core ?? 0) * 100)}% core.`)
        : `${result.reason}. Lost ${short(result.lossA)} troops; they lost ${short(result.lossD)}.`;
    }
    lastLog = c.log.length; shared(); drawPanel();
  });

  return {
    active: (): boolean => phase !== 'off',
    end,
    /** Map click: choose a nation, or select a target tile. Returns true when Conquest handled it. */
    click(event: MapMouseEvent): boolean {
      const c = camp;
      if (phase === 'off') return false;
      if (!c) return true;
      const h = hexAt(event.lngLat.lng, event.lngLat.lat), t = h >= 0 ? c.board.slot[h] : -1;
      if (t < 0 || !c.board.isLand(t) || !c.owner[t]) return true;
      if (phase === 'choose') { chosen = c.owner[t]; status.textContent = `${c.nation(chosen).name} · review, then Play.`; drawPanel(); }
      else if (phase === 'play') { selectedTile = t; selectedNation = c.owner[t]; drawPanel(); }
      (map.getSource('hex-sel') as GeoJSONSource | undefined)?.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring(h) } });
      return true;
    },
    lensChanged(polities: boolean): void {
      polityLens = polities;
      for (const id of PATCH_LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', polities ? 'visible' : 'none');
    },
    setInfoOpen(open: boolean): void { infoOpen = open; last = performance.now(); },
  };
}

export { techMult };
