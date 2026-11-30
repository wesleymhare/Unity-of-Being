/**
 * Conquest on the hex board, in both the regular map and the Tiles view (docs/TILES.md, "Conquest").
 * Rules: src/hex/conquest.ts. Starting troops and tech follow each polity's regular sheet where it has
 * them (src/game/starting-stats.ts); people and wealth come from the board's tiles for the start year.
 * The campaign's owners are laid over history through the shared tile record (src/hex/world.ts): the
 * Tiles view redraws borders from it, and the regular map gets hex patches where land changed hands.
 * Same interface as the old square-grid module, so src/main.ts only swaps the import.
 */
import { Marker, type Map as MapLibre, type GeoJSONSource, type MapMouseEvent } from 'maplibre-gl';
import { buildSheet, getCurated, getMaddison } from '../profile';
import { fromRows } from '../game/starting-stats';
import { eraLabel } from '../history-eras';
import { centerLngLat, hexAt, ring } from './grid.ts';
import { type PolityRecord } from './board-data.ts';
import { tileEconomy } from './research.ts';
import { loadHex, populationFor } from './store.ts';
import { world } from './world.ts';
import { overlords } from './puppets.ts';
import { addOccupationLayers, occupationPatches, shapeLoader, type Change } from './occupation.ts';
import { averageHappiness, happinessBar, tileHappiness, type HappinessIndex, type Mood } from './happiness.ts';
import { ANNEX_RATIO, Campaign, techMult, type Fleet, type NationSeed } from './conquest.ts';
import '../game/map-conquest.css';

export interface ConquestHost {
  map: MapLibre; base: string; year: () => number; polities: () => PolityRecord[];
  prepare: () => void; lock: (on: boolean) => void;
  /** Records the map should stop drawing: `hidden` borders (redrawn merged), `gone` names too. */
  merged: (hidden: number[], gone: number[]) => void;
  /** Tile happiness set in edit mode, if any. */
  moods: () => Record<string, Mood> | undefined;
}
type Phase = 'off' | 'loading' | 'choose' | 'play';
const count = (v: number): string => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.max(0, v));
const short = (v: number): string => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}K` : `${Math.round(Math.max(0, v))}`);
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fmtYear = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);
const PATCH_LAYERS = ['cq-patch-fill', 'cq-patch-line', 'cq-trail'];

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
  let chosen = 0, selectedTile = -1, selectedNation = 0, paused = false, infoOpen = false;
  let filledMoods: HappinessIndex = new Map();
  let frame = 0, last = 0, owed = 0, lastLog = 0, lastShared = 0, lastPanel = 0;
  // The regular map's occupied land: the polity record each tile started in, and finished shapes.
  const shapeOf = shapeLoader(base), shapeCache = new Map(), homes = new Map<string, number[]>();
  const boats = new Map<number, { marker: Marker; line: [number, number][] }>();
  /** The player's fleet the status line is about, until it arrives. */
  let watched: Fleet | null = null;
  let startRecord: Int32Array = new Int32Array(0), records: PolityRecord[] = [], drawing = false, redraw = false;

  // ---- Lifecycle ------------------------------------------------------------------------------------
  async function enter(): Promise<void> {
    host.prepare(); host.lock(true);
    phase = 'loading'; box.hidden = false; controls.hidden = true; startBtn.hidden = true; target.innerHTML = ''; me.innerHTML = ''; log.textContent = '';
    toggle.setAttribute('aria-pressed', 'true');
    year = host.year();
    status.textContent = `Preparing ${fmtYear(year)} on the hex board…`;
    try {
      const data = await loadHex(base, () => getMaddison(base));
      const board = data.board;
      records = host.polities();
      const [grid, curated] = await Promise.all([populationFor(board, year).catch(() => null), getCurated(base)]);
      if (phase !== 'loading') return;
      filledMoods = data.happiness;
      const economy = tileEconomy(board, year, records, data.maddison, data.food, grid, data.research);
      const owners = board.ownersAt(year, records);
      startRecord = owners;
      shapeCache.clear();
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
      // Starting troops and tech from the tile research, where this era has any.
      for (const { seed } of groups.values()) {
        const found = economy.research?.polities.get(seed.key);
        if (!found) continue;
        if ((found.troopsFrom === 'research' || found.troopsFrom === 'tier') && found.troops > 0) seed.troops = found.troops;
        if (found.tech) seed.tech = found.tech;
      }
      // The regular sheet's figures (curated research) come before the tile research where it has them.
      for (const { seed } of groups.values()) {
        const q = records[seed.records[0]].q;
        if (!q || !curated[q]) continue;
        const rows = buildSheet({ year, data: null, wb: null, curated: curated[q] }).flatMap((g) => g.rows);
        const found = fromRows(seed.key, year, rows).stats[seed.key] ?? {};
        if (found.army?.[0]?.n !== undefined) seed.troops = found.army[0].n;
        if (found.tech?.[0]?.v) seed.tech = found.tech[0].v;
      }
      // Puppets wear their overlord's colour.
      for (const [puppet, head] of overlords(year, records)) {
        const p = groups.get(puppet), h = groups.get(head);
        if (p && h) { p.seed.overlord = head; p.seed.colour = h.seed.colour; }
      }
      camp = new Campaign(board, owners, [...groups.values()].map((g) => g.seed), economy.people, economy.gold, Math.round(Math.random() * 1e6));
      homes.clear();
      for (const n of camp.nations) homes.set(String(n.id), groups.get(n.key)!.seed.records);
      const c = camp;
      world.setOverride({ owner: c.owner, core: c.core, colour: (id) => c.nation(id)?.colour ?? '#888', name: (id) => c.nation(id)?.name ?? '', overlord: (id) => c.nation(id)?.overlord ?? 0, version: 0 });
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
    phase = 'off'; camp = null; chosen = 0; selectedNation = 0; selectedTile = -1; paused = false; watched = null;
    box.hidden = true; toggle.setAttribute('aria-pressed', 'false');
    world.setOverride(null);
    for (const id of PATCH_LAYERS) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of ['cq-patch', 'cq-trail']) if (map.getSource(id)) map.removeSource(id);
    for (const boat of boats.values()) boat.marker.remove();
    boats.clear();
    host.merged([], []);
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
    drawBoats(c.time + owed);
    if (watched && !c.fleets.includes(watched)) { status.textContent = `${watched.report ?? 'The fleet did not arrive'}.`; watched = null; }
    if (c.log.length !== lastLog) { lastLog = c.log.length; shared(); }
    else if (now - lastShared > 2000) shared();
    if (now - lastPanel > 400) { lastPanel = now; drawPanel(); }
    if (!c.nation(chosen).alive) { paused = true; status.textContent = `${c.nation(chosen).name} has been annexed. Return to history to try again.`; drawPanel(); }
  }
  /** Publish the campaign's owners to the shared record (Tiles view) and repaint the regular-map patches. */
  function shared(): void { lastShared = performance.now(); world.changed(); void updatePatches(); }

  // ---- Fleets ---------------------------------------------------------------------------------------
  /** The route as a smooth line; longitudes run on past the date line instead of jumping. */
  function voyage(path: number[]): [number, number][] {
    let line = path.map((h) => centerLngLat(h) as [number, number]);
    for (let i = 1; i < line.length; i++) line[i] = [line[i][0] - 360 * Math.round((line[i][0] - line[i - 1][0]) / 360), line[i][1]];
    for (let pass = 0; pass < 2 && line.length > 2; pass++) {
      line = [line[0], ...line.slice(0, -1).flatMap((p, i): [number, number][] => {
        const q = line[i + 1];
        return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]];
      }), line[line.length - 1]];
    }
    return line;
  }
  /** One small square per fleet, crossing from its coast to the landing tile, with the way it has come. */
  function drawBoats(time: number): void {
    const c = camp!, trails: { type: 'Feature'; properties: { c: string }; geometry: { type: 'LineString'; coordinates: [number, number][] } }[] = [];
    for (const [id, boat] of boats) if (!c.fleets.some((f) => f.id === id)) { boat.marker.remove(); boats.delete(id); }
    for (const fleet of c.fleets) {
      let boat = boats.get(fleet.id);
      const colour = c.nation(fleet.att).colour;
      if (!boat) {
        const line = voyage(fleet.path), el = document.createElement('div');
        const mine = fleet.att === chosen;
        el.style.cssText = `width:${mine ? 10 : 7}px;height:${mine ? 10 : 7}px;background:${colour};border:${mine ? 2 : 1}px solid #fff;box-shadow:0 0 0 1px #000;pointer-events:none;`;
        boat = { line, marker: new Marker({ element: el }).setLngLat(line[0]).addTo(map) };
        boats.set(fleet.id, boat);
      }
      const at = Math.max(0, Math.min(1, (time - fleet.start) / (fleet.end - fleet.start))) * (boat.line.length - 1);
      const i = Math.min(boat.line.length - 2, Math.floor(at)), p = boat.line[i], q = boat.line[i + 1] ?? p, f = at - i;
      const here: [number, number] = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      boat.marker.setLngLat(here);
      trails.push({ type: 'Feature', properties: { c: colour }, geometry: { type: 'LineString', coordinates: [...boat.line.slice(0, i + 1), here] } });
    }
    (map.getSource('cq-trail') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: trails });
  }

  // ---- Regular-map patches --------------------------------------------------------------------------
  function addPatchLayers(): void {
    addOccupationLayers(map, 'cq-patch', true);
    if (!map.getSource('cq-trail')) map.addSource('cq-trail', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    if (!map.getLayer('cq-trail')) map.addLayer({ id: 'cq-trail', type: 'line', source: 'cq-trail', paint: { 'line-color': ['get', 'c'], 'line-width': 2, 'line-opacity': 0.9, 'line-dasharray': [1, 1.5] } });
  }
  /** Occupied land as territory shapes (src/hex/occupation.ts); one build at a time, the last wins. */
  async function updatePatches(): Promise<void> {
    const c = camp;
    if (!c) return;
    if (drawing) { redraw = true; return; }
    drawing = true;
    try {
      const changes = new Map<number, Change>();
      for (let t = 0; t < c.owner.length; t++) {
        const id = c.owner[t];
        if (id !== c.start[t]) changes.set(t, { key: String(id), colour: id ? c.nation(id).colour : '#777', core: c.core[t] });
      }
      const result = await occupationPatches(c.board, startRecord, changes, records, shapeOf, (key) => homes.get(key) ?? [], shapeCache);
      if (camp !== c) return;
      (map.getSource('cq-patch') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: result.patches });
      host.merged(result.hidden, result.gone);
    } finally {
      drawing = false;
      if (redraw) { redraw = false; void updatePatches(); }
    }
  }

  // ---- Panel ----------------------------------------------------------------------------------------
  function row(label: string, value: string): string { return `<dt>${label}</dt><dd>${value}</dd>`; }
  function nationRows(id: number): string {
    const c = camp!, n = c.nation(id);
    const puppets = c.family(id).filter((m) => m.overlord === id).length;
    return row('Nation', `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${n.colour}"></span> ${esc(n.name)}`) +
      (n.overlord ? row('Puppet of', esc(c.nation(n.overlord).name)) : puppets ? row('Puppets', String(puppets)) : '') +
      row('Troops', `${count(n.troops)} · ceiling ${short(c.ceiling(id))}`) +
      row('Tech', `${esc(n.tech)} · ×${n.mult}`) +
      row('People', short(c.effectivePeople(id))) +
      row('Wealth', `${short(c.income(id))} a year${id === chosen ? ` · treasury ${short(n.treasury)}` : ''}`) +
      row('Tiles', String(c.tilesOf(id).length)) +
      `<dd class="cq-happy">${polityHappiness(c, id)}</dd>`;
  }
  /** A polity's happiness: the average of the tiles it controls now. Nothing in a campaign changes a tile's yet. */
  function polityHappiness(c: Campaign, id: number): string {
    const moods = host.moods();
    const avg = averageHappiness(c.tilesOf(id), c.people, (t) => tileHappiness(moods, c.board.hexes[t], year, filledMoods));
    const partial = avg.value !== null && avg.filled < avg.total;
    return happinessBar(avg.value, partial ? `Happiness (${avg.filled} of ${avg.total} tiles)` : 'Happiness');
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
      me.innerHTML = chosen ? nationRows(chosen) + row('Sources', 'troops and tech from the polity sheet, else tile research; people and wealth from the tiles; otherwise game estimates') : '';
      startBtn.hidden = !chosen; startBtn.textContent = chosen ? `Play as ${c.nation(chosen).name}` : 'Play';
      target.innerHTML = '';
      return;
    }
    if (phase !== 'play') return;
    me.innerHTML = nationRows(chosen);
    const id = selectedNation;
    if (!id || c.headOf(id) === chosen || !c.nation(id)?.alive) { target.innerHTML = '<p>Click another nation\'s tile to select it.</p>'; }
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

  // ---- Picking --------------------------------------------------------------------------------------
  /** Choose or select nation `id`; hex `h` and tile `t` are -1 when only its name was hit. */
  function pick(id: number, h: number, t: number): void {
    const c = camp!;
    if (phase === 'choose') { chosen = c.headOf(id); status.textContent = `${c.nation(chosen).name} · review, then Play.`; drawPanel(); }
    else if (phase === 'play') { selectedTile = t; selectedNation = id; drawPanel(); }
    (map.getSource('hex-sel') as GeoJSONSource | undefined)?.setData(h >= 0
      ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring(h) } }
      : { type: 'FeatureCollection', features: [] });
  }
  /** The owned land tile at a point, with its grid hex; null on sea or empty land. */
  function tileAt(at: { lng: number; lat: number }): { h: number; t: number } | null {
    const c = camp!, h = hexAt(at.lng, at.lat), t = h >= 0 ? c.board.slot[h] : -1;
    return t < 0 || !c.board.isLand(t) || !c.owner[t] ? null : { h, t };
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
      const head = c.headOf(id);
      const accepts = c.strength(head) < c.strength(chosen) || c.tilesOf(head).length < c.tilesOf(chosen).length / 10;
      if (accepts) c.peace(chosen, head); else status.textContent = `${c.nation(head).name} refuses peace.`;
    }
    if (act === 'sea') {
      const sent = c.sail(chosen, id, (c.nation(chosen).troops * Number(commit.value)) / 100, selectedTile);
      status.textContent = sent.ok ? `Fleet sailing for ${c.nation(id).name}.` : `${sent.reason}.`;
      if (sent.ok) { watched = sent.fleet!; drawBoats(c.time); }
    }
    if (act === 'attack') {
      const committed = (c.nation(chosen).troops * Number(commit.value)) / 100;
      const result = c.attack(chosen, id, committed);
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
      if (phase === 'off') return false;
      const hit = camp && tileAt(event.lngLat);
      if (hit) pick(camp!.owner[hit.t], hit.h, hit.t);
      return true;
    },
    /** Click on a name: that nation, keeping the tile under the pointer if it is theirs. A realm or
     *  province name (`record` null or a group) counts as a click on the map there. */
    clickName(record: PolityRecord | null, at: { lng: number; lat: number }): boolean {
      if (phase === 'off') return false;
      const c = camp;
      if (!c) return true;
      const hit = tileAt(at);
      if (!record || record.g) { if (hit) pick(c.owner[hit.t], hit.h, hit.t); return true; }
      const named = c.nations.find((n) => n.key === (record.q || record.n) && n.alive);
      if (!named) status.textContent = `${record.n} holds no tile of its own on this board.`;
      else if (hit && c.owner[hit.t] === named.id) pick(named.id, hit.h, hit.t);
      else pick(named.id, -1, -1);
      return true;
    },
    setInfoOpen(open: boolean): void { infoOpen = open; last = performance.now(); },
  };
}

export { techMult };
