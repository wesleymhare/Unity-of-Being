/**
 * Conquest on the hex board, in both the regular map and the Tiles view (docs/TILES.md, "Conquest").
 * Rules: src/hex/conquest.ts. Starting troops and tech follow each polity's regular sheet where it has
 * them (src/game/starting-stats.ts); people and wealth come from the board's tiles for the start year.
 * The campaign's owners are laid over history through the shared tile record (src/hex/world.ts): the
 * Tiles view redraws borders from it, and the regular map gets hex patches where land changed hands.
 * Same interface as the old square-grid module, so src/main.ts only swaps the import.
 */
import { Marker, type Map as MapLibre, type GeoJSONSource, type MapMouseEvent } from 'maplibre-gl';
import { getMaddison } from '../profile';
import { eraAt, eraLabel } from '../history-eras';
import { centerLngLat, hexAt, ring } from './grid.ts';
import { type PolityRecord } from './board-data.ts';
import { tileEconomy } from './research.ts';
import { sheetFigures } from './armies.ts';
import { citiesAt } from './cities.ts';
import { DEPOSITS, depositsAt, layDeposits } from './deposits.ts';
import { fmtYield, tileYields, type TileYields } from './yields.ts';
import { loadHex, populationFor } from './store.ts';
import { world } from './world.ts';
import { overlords } from './puppets.ts';
import { addOccupationLayers, occupationPatches, shapeLoader, type Change } from './occupation.ts';
import { Campaign, techMult, type Fleet, type NationSeed } from './conquest.ts';
import '../game/map-conquest.css';

export interface ConquestHost {
  map: MapLibre; base: string; year: () => number; polities: () => PolityRecord[];
  prepare: () => void; lock: (on: boolean) => void;
  /** Records the map should stop drawing: `hidden` borders (redrawn merged), `gone` names too. */
  merged: (hidden: number[], gone: number[]) => void;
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
      <label>Send <input class="cq-commit" aria-label="Share of your troops each attack sends" type="range" min="5" max="100" step="5" value="30"> <output class="cq-commit-out">30%</output></label>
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

  let phase: Phase = 'off', camp: Campaign | null = null, year = 0, yields: TileYields | null = null;
  let chosen = 0, selectedNation = 0, paused = false, infoOpen = false;
  let frame = 0, last = 0, owed = 0, lastLog = 0, lastShared = 0, lastPanel = 0, shownTarget = '';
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
      const [grid, sheet] = await Promise.all([populationFor(board, year).catch(() => null), sheetFigures(base, year, records)]);
      if (phase !== 'loading') return;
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
        const found = sheet.get(seed.key);
        if (found?.troops !== undefined) seed.troops = found.troops;
        if (found?.tech) seed.tech = found.tech;
      }
      // Everyone else starts with Tile mode's own estimate (docs/YIELDS.md), so the board and the game agree.
      const ids = new Map([...groups.keys()].map((key, i) => [key, i + 1])), holder = new Int32Array(board.size), armies = new Map<number, number>();
      for (let t = 0; t < board.size; t++) if (owners[t] >= 0) holder[t] = ids.get(records[owners[t]].q || records[owners[t]].n)!;
      for (const [key, { seed }] of groups) if (seed.troops !== undefined) armies.set(ids.get(key)!, seed.troops);
      yields = tileYields(board, { year, strength: eraAt(year)?.strength ?? 1, people: economy.people, food: data.food, production: data.production, holder, armies,
        cities: citiesAt(data.cityTiles, year).map((c) => ({ s: board.slot[c.h], people: economy.people[board.slot[c.h]] ?? 0, great: c.great })),
        deposits: depositsAt(layDeposits(board), year) });
      for (const [key, { seed }] of groups) { const h = yields.holders.get(ids.get(key)!); if (h) seed.troops ??= h.troops; }
      // Puppets wear their overlord's colour.
      for (const [puppet, head] of overlords(year, records)) {
        const p = groups.get(puppet), h = groups.get(head);
        if (p && h) { p.seed.overlord = head; p.seed.colour = h.seed.colour; }
      }
      camp = new Campaign(board, owners, [...groups.values()].map((g) => g.seed), economy.people, economy.gold, Math.round(Math.random() * 1e6));
      homes.clear();
      for (const n of camp.nations) homes.set(String(n.id), groups.get(n.key)!.seed.records);
      const c = camp;
      world.setOverride({ owner: c.owner, core: c.core, colour: (id) => c.nation(id)?.colour ?? '#888', name: (id) => c.nation(id)?.name ?? '', overlord: (id) => c.nation(id)?.overlord ?? 0, troops: (id) => c.nation(id)?.troops ?? 0, version: 0 });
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
    phase = 'off'; camp = null; chosen = 0; selectedNation = 0; paused = false; watched = null;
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
    status.textContent = `Playing ${camp.nation(chosen).name}. Click any land to attack it; click a far coast to send a fleet.`;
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
    // Redraw often while anything is moving, so fronts creep rather than jump.
    if (now - lastShared > (c.waves.length ? 250 : 1500)) { lastLog = c.log.length; shared(); }
    if (now - lastPanel > 400) { lastPanel = now; drawPanel(); }
    if (!c.nation(chosen).alive) { paused = true; status.textContent = `${c.nation(chosen).name} has been annexed. Return to history to try again.`; drawPanel(); }
  }
  /** Publish the campaign's owners to the shared record (Tiles view) and repaint the regular-map patches. */
  function shared(): void {
    lastShared = performance.now(); world.changed();
    // The tile board draws itself; the regular map's shapes are only worth building when it is showing.
    if (document.getElementById('tiles-btn')?.getAttribute('aria-pressed') !== 'true') void updatePatches();
  }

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
      yieldRows(id) + row('Tiles', String(c.tilesOf(id).length));
  }
  /** What a nation's land yields it, by core, and the resources it holds at the start of the campaign. */
  function yieldRows(id: number): string {
    const c = camp!;
    if (!yields) return '';
    let food = 0, production = 0;
    for (const t of c.tilesOf(id)) { food += yields.food[t] * c.core[t]; production += yields.production[t] * c.core[t]; }
    const start = phase === 'choose' ? yields.holders.get(id) : undefined;
    const names = start ? [...start.resources].filter(([k]) => DEPOSITS[k].kind !== 'food').sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => DEPOSITS[k].name) : [];
    return row('Yields', `${fmtYield(food)} food · ${fmtYield(production)} production`) + (names.length ? row('Resources', names.join(', ')) : '');
  }
  /** The player's own fronts and those coming at them. */
  function fronts(): string {
    const c = camp!, named = (id: number): string => (id ? esc(c.nation(id).name) : 'open land');
    const mine = c.waves.filter((w) => w.att === chosen).map((w) => `<li>Attacking ${named(w.def)}: ${short(w.troops)} <button type="button" data-act="retreat" data-def="${w.def}">Call back</button></li>`);
    const theirs = c.waves.filter((w) => w.def === chosen).map((w) => `<li><b style="color:#f08a7a">${named(w.att)} is attacking: ${short(w.troops)}</b></li>`);
    return mine.length || theirs.length ? `<ul class="cq-fronts">${[...theirs, ...mine].join('')}</ul>` : '';
  }
  function drawPanel(): void {
    const c = camp;
    if (!c) return;
    if (phase === 'choose') {
      me.innerHTML = chosen ? nationRows(chosen) + row('Sources', 'troops and tech from the polity sheet, else tile research, else game estimates; people and wealth from the tiles; yields are game values') : '';
      startBtn.hidden = !chosen; startBtn.textContent = chosen ? `Play as ${c.nation(chosen).name}` : 'Play';
      target.innerHTML = shownTarget = '';
      return;
    }
    if (phase !== 'play') return;
    me.innerHTML = nationRows(chosen);
    const id = selectedNation;
    let html = fronts();
    if (!id || c.headOf(id) === chosen || !c.nation(id)?.alive) html += '<p>Click land to attack it. Each click sends the share above.</p>';
    else {
      const atWar = c.nation(chosen).war.has(id);
      html += `<dl>${nationRows(id)}${row('Relation', atWar ? '<b style="color:#f08a7a">At war</b>' : 'At peace')}</dl>
        ${atWar ? '<button type="button" data-act="peace">Offer peace</button>' : ''}`;
    }
    // Rewritten only on change, so a button is not swapped out from under the pointer.
    if (html !== shownTarget) target.innerHTML = shownTarget = html;
    log.textContent = c.log.filter((line) => line.includes(c.nation(chosen).name) || line.includes('annexed')).slice(-3).reverse().join(' · ');
  }

  /** A click on land in play: send troops there, over the border if it can be walked to, else by sea. */
  function strike(id: number, t: number): void {
    const c = camp!, A = c.nation(chosen);
    if (!A.alive || (id && c.headOf(id) === c.headOf(chosen))) return;
    const committed = (A.troops * Number(commit.value)) / 100, who = id ? c.nation(id).name : 'open land';
    if (c.reaches(chosen, id, t)) {
      const result = c.attack(chosen, id, committed, t);
      status.textContent = result.ok ? `Sent ${short(committed)} into ${who}.` : `${result.reason}.`;
    } else if (c.board.coastal[t] && c.hasCoast(chosen)) {
      const sent = c.sail(chosen, id, committed, t);
      status.textContent = sent.ok ? `Fleet sailing for ${who}.` : `${sent.reason}.`;
      if (sent.ok) { watched = sent.fleet!; drawBoats(c.time); }
    } else status.textContent = 'You cannot reach that by land. Click one of its coasts to send a fleet.';
    shared();
  }

  // ---- Picking --------------------------------------------------------------------------------------
  /** Choose or select nation `id`; hex `h` and tile `t` are -1 when only its name was hit. */
  function pick(id: number, h: number, t: number): void {
    const c = camp!;
    if (phase === 'choose') { chosen = c.headOf(id); status.textContent = `${c.nation(chosen).name} · review, then Play.`; drawPanel(); }
    else if (phase === 'play') { selectedNation = id; drawPanel(); }
    (map.getSource('hex-sel') as GeoJSONSource | undefined)?.setData(h >= 0
      ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring(h) } }
      : { type: 'FeatureCollection', features: [] });
  }
  /** The land tile at a point, with its grid hex; null on sea. */
  function tileAt(at: { lng: number; lat: number }): { h: number; t: number } | null {
    const c = camp!, h = hexAt(at.lng, at.lat), t = h >= 0 ? c.board.slot[h] : -1;
    return t < 0 || !c.board.isLand(t) ? null : { h, t };
  }

  // ---- Controls -------------------------------------------------------------------------------------
  toggle.addEventListener('click', () => { if (phase === 'off') void enter(); else end(); });
  $('.cq-end').addEventListener('click', end);
  startBtn.addEventListener('click', begin);
  pauseBtn.addEventListener('click', () => { paused = !paused; pauseBtn.textContent = paused ? 'Resume' : 'Pause'; last = performance.now(); });
  $('.cq-hire').addEventListener('click', () => { if (camp && phase === 'play') { const got = camp.hire(chosen); status.textContent = got > 0 ? `Hired ${short(got)} troops.` : 'Not enough wealth in the treasury to hire.'; drawPanel(); } });
  commit.addEventListener('input', () => { commitOut.textContent = `${commit.value}%`; drawPanel(); });
  target.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-act]'), c = camp, id = selectedNation;
    if (!button || !c) return;
    if (button.dataset.act === 'retreat') c.retreat(chosen, Number(button.dataset.def));
    if (button.dataset.act === 'peace' && id) {
      const head = c.headOf(id);
      const accepts = c.strength(head) < c.strength(chosen) || c.countOf(head) < c.countOf(chosen) / 10;
      if (accepts) c.peace(chosen, head); else status.textContent = `${c.nation(head).name} refuses peace.`;
    }
    shared(); drawPanel();
  });

  return {
    active: (): boolean => phase !== 'off',
    end,
    /** Map click: choose a nation, or select a target tile. Returns true when Conquest handled it. */
    click(event: MapMouseEvent): boolean {
      if (phase === 'off') return false;
      const hit = camp && tileAt(event.lngLat);
      if (hit) {
        const id = camp!.owner[hit.t];
        if (phase === 'play') { pick(id, hit.h, hit.t); strike(id, hit.t); drawPanel(); }
        else if (id) pick(id, hit.h, hit.t);
      }
      return true;
    },
    /** Click on a name: that nation, keeping the tile under the pointer if it is theirs. A realm or
     *  province name (`record` null or a group) counts as a click on the map there. */
    clickName(record: PolityRecord | null, at: { lng: number; lat: number }): boolean {
      if (phase === 'off') return false;
      const c = camp;
      if (!c) return true;
      const hit = tileAt(at);
      if (!record || record.g) { if (hit && c.owner[hit.t]) pick(c.owner[hit.t], hit.h, hit.t); return true; }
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
