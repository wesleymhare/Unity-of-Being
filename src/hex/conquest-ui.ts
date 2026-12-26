/**
 * Conquest on the hex board, in both the regular map and the Tiles view (docs/TILES.md, "Conquest").
 * Rules: src/hex/conquest.ts. Starting troops and tech follow each polity's regular sheet where it has
 * them (src/game/starting-stats.ts); people and wealth come from the board's tiles for the start year.
 * The campaign's owners are laid over history through the shared tile record (src/hex/world.ts): the
 * Tiles view redraws borders from it, and the regular map gets hex patches where land changed hands.
 * This is what Strategy plays (docs/MODES.md). Leaving Strategy holds the game and writes its land into a world
 * (src/hex/keeper.ts); coming back takes it up where it stopped, with whatever was edited meanwhile.
 */
import { Marker, type Map as MapLibre, type GeoJSONSource, type MapMouseEvent } from 'maplibre-gl';
import { centerLngLat, hexAt, ring } from './grid.ts';
import { type PolityRecord } from './board-data.ts';
import { DEPOSITS } from './deposits.ts';
import { fmtYield, type TileYields } from './yields.ts';
import { world } from './world.ts';
import { addOccupationLayers, occupationPatches, shapeLoader, withDrawn, type Change } from './occupation.ts';
import { Campaign, techMult, type Fleet } from './conquest.ts';
import { loadNations } from './nations.ts';
import { Grand } from '../grand/grand.ts';
import { createGrandDraw } from '../grand/draw.ts';
import type { EraCity } from './cities.ts';
import { visitButton, wireVisits } from '../street/link.ts';
import { YEAR_SECONDS } from '../plays.ts';
import { createKeeper, type WorldHost } from './keeper.ts';
import '../game/map-conquest.css';

export interface ConquestHost extends WorldHost {
  map: MapLibre; base: string; year: () => number; polities: () => PolityRecord[];
  prepare: () => void; lock: (on: boolean) => void;
  /** Records the map should stop drawing: `hidden` borders (redrawn merged), `gone` names too. */
  merged: (hidden: number[], gone: number[]) => void;
  /** Put the timeline on a year (a held game is taken up in its own year). */
  goTo: (year: number) => void;
  /** Change to the other way of playing: fronts on the map, or armies on the tile board. */
  swap: () => void;
}
type Phase = 'off' | 'loading' | 'choose' | 'play' | 'held';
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
  box.innerHTML = `<strong>Strategy</strong><p class="cq-status" role="status" aria-live="polite"></p>
    <dl class="cq-me"></dl>
    <div class="cq-target"></div>
    <div class="cq-controls" hidden>
      <label>Send <input class="cq-commit" aria-label="Share of your troops each attack sends" type="range" min="5" max="100" step="5" value="30"> <output class="cq-commit-out">30%</output></label>
      <label class="cq-one-row"><input class="cq-one" type="checkbox" checked> One province at a time</label>
      <div><button class="cq-pause" type="button">Pause</button><button class="cq-hire" type="button">Hire troops</button></div>
    </div>
    <p class="cq-log"></p>
    <button class="cq-start" type="button" hidden>Play</button>
    <button class="cq-swap" type="button" title="Turns, with armies that march from tile to tile">Play armies on tiles</button>
    <button class="cq-end" type="button" hidden title="Drop this game and choose a nation again">Start over</button>`;
  document.body.append(box);
  const $ = <T extends HTMLElement>(sel: string): T => box.querySelector(sel) as T;
  const status = $('.cq-status'), me = $('.cq-me'), target = $('.cq-target'), controls = $('.cq-controls'), log = $('.cq-log');
  const commit = $<HTMLInputElement>('.cq-commit'), commitOut = $('.cq-commit-out'), oneBox = $<HTMLInputElement>('.cq-one'), startBtn = $<HTMLButtonElement>('.cq-start'), endBtn = $('.cq-end'), swapBtn = $('.cq-swap');
  const pauseBtn = $<HTMLButtonElement>('.cq-pause');

  const overlay = createGrandDraw(map), keeper = createKeeper(host);
  let phase: Phase = 'off', camp: Campaign | null = null, year = 0, yields: TileYields | null = null;
  let chosen = 0, selectedNation = 0, aimed = -1, paused = false, infoOpen = false;
  let frame = 0, moving = 0, setting = 0, last = 0, owed = 0, lastLog = 0, lastShared = 0, lastPanel = 0, shownTarget = '';
  // The regular map's occupied land: the polity record each tile started in, and finished shapes.
  const shapeOf = withDrawn(shapeLoader(base), () => records), shapeCache = new Map(), homes = new Map<string, number[]>();
  const boats = new Map<number, { marker: Marker; line: [number, number][] }>();
  /** The player's fleet the status line is about, until it arrives. */
  let watched: Fleet | null = null;
  let startRecord: Int32Array = new Int32Array(0), startNation: Int32Array = new Int32Array(0), records: PolityRecord[] = [], drawing = false, redraw = false;

  /** The city of the map in the province last clicked, to build in Street at the game's year. */
  let places = new Map<number, EraCity>();
  function toStreet(): string {
    const c = camp;
    if (!(c instanceof Grand) || aimed < 0) return '';
    const near = [...places].filter(([t]) => c.province[t] === c.province[aimed]).map(([, p]) => p), at = places.get(aimed) ?? near.find((p) => p.great) ?? near[0];
    return at ? visitButton({ name: at.name, lng: at.lng, lat: at.lat, year }, esc) : '';
  }
  wireVisits(target);

  // ---- Lifecycle ------------------------------------------------------------------------------------
  async function enter(): Promise<void> {
    host.prepare();
    phase = 'loading'; box.hidden = false; controls.hidden = true; startBtn.hidden = endBtn.hidden = true; swapBtn.hidden = false; chosen = 0; target.innerHTML = ''; me.innerHTML = ''; log.textContent = '';
    toggle.setAttribute('aria-pressed', 'true');
    year = host.year();
    status.textContent = `Preparing ${fmtYear(year)}…`;
    const ticket = ++setting;
    try {
      keeper.begin();
      const found = await loadNations(base, year, host.polities(), host.branch());
      if (phase !== 'loading' || ticket !== setting) return;
      const { board, owners } = found;
      records = found.records; startRecord = found.history; yields = found.yields;
      shapeCache.clear();
      // The fronts run over provinces, with a map drawing of their own (src/grand/).
      camp = new Grand(board, owners, found.seeds, found.people, found.wealth, found.cities.map((c) => ({ t: board.slot[c.h], name: c.name })).filter((c) => c.t >= 0), Math.round(Math.random() * 1e6));
      places = new Map(found.cities.map((c) => [board.slot[c.h], c]));
      // Who held each tile in real history, as a nation of this game: the regular map redraws what differs.
      const nationOf = new Map(camp.nations.map((n) => [n.key, n.id]));
      startNation = startRecord.map((k) => (k < 0 ? 0 : nationOf.get(records[k].q || records[k].n) ?? -1));
      homes.clear();
      for (const n of camp.nations) homes.set(String(n.id), found.recordsOf.get(n.key)!);
      phase = 'choose';
      onStage();
      status.textContent = `${fmtYear(year)}${host.branch() ? ` in ${host.branch()!.name}` : ''} · Click a nation to play as it, or move the year first.`;
    } catch (error) {
      console.error(error);
      end();
      window.alert(`Could not prepare conquest: ${String(error)}`);
    }
  }

  /** Put the game on the map. */
  function onStage(): void {
    const c = camp!;
    box.hidden = false; toggle.setAttribute('aria-pressed', 'true');
    world.setOverride({ owner: c.owner, core: c.core, colour: (id) => c.nation(id)?.colour ?? '#888', name: (id) => c.nation(id)?.name ?? '', overlord: (id) => c.nation(id)?.overlord ?? 0, troops: (id) => c.nation(id)?.troops ?? 0, version: 0 });
    addPatchLayers();
    if (c instanceof Grand) overlay.show(c);
    void updatePatches();
  }
  /** Leaving Strategy, or opening the editor: the game waits, and its land goes into its world. */
  function hold(): void {
    if (phase !== 'play' || !camp) { end(); return; }
    const c = camp;
    offStage();
    phase = 'held';
    keeper.see(year + c.time / YEAR_SECONDS);
    keeper.save(c, `${c.nation(chosen).name}, from ${fmtYear(year)}`, year);
  }
  function resume(): void {
    const c = camp!;
    host.prepare(); host.goTo(year);
    const moved = keeper.load(c, year);
    phase = 'play'; host.lock(true); onStage();
    if (c instanceof Grand && moved) overlay.update(chosen);
    paused = true; pauseBtn.textContent = 'Resume';
    status.textContent = `${c.nation(chosen).name}, ${fmtYear(year)}: paused where you left it.${moved ? ` ${moved} edited tile${moved === 1 ? '' : 's'} changed hands.` : ''}`;
    last = performance.now(); frame = requestAnimationFrame(loop);
    drawPanel();
  }
  /** Another year, before a nation is taken: set the board out again. */
  function setYear(): void {
    if ((phase !== 'choose' && phase !== 'loading') || host.year() === year) return;
    window.clearTimeout(moving);
    moving = window.setTimeout(() => { if ((phase === 'choose' || phase === 'loading') && host.year() !== year) { offStage(); void enter(); } }, 450);
  }
  function end(): void {
    offStage();
    phase = 'off'; camp = null; chosen = 0; selectedNation = 0; paused = false; watched = null;
  }
  function offStage(): void {
    cancelAnimationFrame(frame); frame = 0;
    box.hidden = true; toggle.setAttribute('aria-pressed', 'false');
    world.setOverride(null);
    for (const id of PATCH_LAYERS) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of ['cq-patch', 'cq-trail']) if (map.getSource(id)) map.removeSource(id);
    for (const boat of boats.values()) boat.marker.remove();
    boats.clear();
    overlay.remove();
    host.merged([], []);
    (map.getSource('hex-sel') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [] });
    host.lock(false);
  }

  function begin(): void {
    if (!camp || !chosen) return;
    camp.player = chosen; camp.nation(chosen).ai = false;
    keeper.film(camp, camp.nation(chosen).name, year);
    host.lock(true);
    phase = 'play'; startBtn.hidden = swapBtn.hidden = true; controls.hidden = endBtn.hidden = false; paused = false; pauseBtn.textContent = 'Pause';
    status.textContent = `Playing ${camp.nation(chosen).name}. ${camp instanceof Grand ? 'Click land to send a front; provinces fall one at a time' : 'Click any land to attack it'}; click a far coast to send a fleet.`;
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
    if (!c.nation(chosen).alive) { paused = true; status.textContent = `${c.nation(chosen).name} has been annexed. Start over to try again.`; drawPanel(); }
  }
  /** Publish the campaign's owners to the shared record (Tiles view) and repaint the regular-map patches. */
  function shared(): void {
    lastShared = performance.now(); world.changed(); if (camp) keeper.see(year + camp.time / YEAR_SECONDS);
    if (camp instanceof Grand) overlay.update(chosen);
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
        if (id !== startNation[t] && !(startNation[t] < 0 && !id)) changes.set(t, { key: String(id), colour: id ? c.nation(id).colour : '#777', core: c.core[t] });
      }
      const result = await occupationPatches(c.board, startRecord, changes, records, shapeOf, (key) => homes.get(key) ?? [], shapeCache);
      if (camp !== c || phase === 'held' || !map.getSource('cq-patch')) return;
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
    if (!id || c.headOf(id) === chosen || !c.nation(id)?.alive) html += '<p>Click a province beside yours to take it. Each click sends the share above; two clicks send twice.</p>';
    else {
      const atWar = c.nation(chosen).war.has(id);
      const near = c instanceof Grand && aimed >= 0 && c.owner[aimed] === id ? `<p><b>${esc(c.provinceName(aimed))}</b>: about ${short(c.priceOf(chosen, aimed))} troops to take. You have ${short(c.nation(chosen).troops)}.</p>` : '';
      html += `${near}<dl>${nationRows(id)}${row('Relation', atWar ? '<b style="color:#f08a7a">At war</b>' : 'At peace')}</dl>
        ${atWar ? '<button type="button" data-act="peace">Offer peace</button>' : ''}`;
    }
    html += toStreet();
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
      const place = c instanceof Grand ? c.provinceName(t) : '', price = c instanceof Grand ? c.priceOf(chosen, t) : 0;
      if (result.ok && c instanceof Grand) c.setGoal(chosen, id, oneBox.checked ? t : undefined);
      status.textContent = !result.ok ? `${result.reason}.` : `Sent ${short(committed)} ${oneBox.checked && place ? `for ${place}` : `into ${who}${place ? `, towards ${place}` : ''}`}.${committed < price ? ` It may fall short: about ${short(price)} needed.` : ''}`;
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
    aimed = t;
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
  endBtn.addEventListener('click', () => { if (!window.confirm('Drop this game and choose a nation again? Any world it saved is kept.')) return; keeper.drop(); end(); void enter(); });
  swapBtn.addEventListener('click', () => { end(); host.swap(); });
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
    /** Begin, or take up a held game. */
    start: (): void => { if (phase === 'off') void enter(); else if (phase === 'held') resume(); },
    active: (): boolean => phase !== 'off' && phase !== 'held',
    held: (): boolean => phase === 'held',
    /** A nation has been taken, so the year belongs to the game. */
    playing: (): boolean => phase === 'play',
    hold, setYear,
    /** Map click: choose a nation, or select a target tile. Returns true when Conquest handled it. */
    click(event: MapMouseEvent): boolean {
      if (phase === 'off' || phase === 'held') return false;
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
      if (phase === 'off' || phase === 'held') return false;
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
