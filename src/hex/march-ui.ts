/**
 * Tile mode's Play on the screen: armies on the tile board (rules: src/hex/march.ts; docs/TILES.md, "Tile mode:
 * moving troops"). Click one of your armies, then where it should go. Red rings mark what it can attack.
 */
import { type Map as MapLibre, type GeoJSONSource, type MapMouseEvent } from 'maplibre-gl';
import type { Feature, FeatureCollection } from 'geojson';
import { centerLngLat, hexAt, ring } from './grid.ts';
import { type PolityRecord } from './board-data.ts';
import { techMult } from './conquest.ts';
import { March, type Army } from './march.ts';
import { loadNations } from './nations.ts';
import { world } from './world.ts';
import type { ConquestHost } from './conquest-ui.ts';
import { visitButton, wireVisits } from '../street/link.ts';
import { createKeeper } from './keeper.ts';
import '../game/map-conquest.css';

type Phase = 'off' | 'loading' | 'choose' | 'play' | 'held';
const count = (v: number): string => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.max(0, v));
const short = (v: number): string => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}K` : `${Math.round(Math.max(0, v))}`);
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fmtYear = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);
const row = (label: string, value: string): string => `<dt>${label}</dt><dd>${value}</dd>`;
const LAYERS = ['mz-reach', 'mz-path', 'mz-target', 'mz-sel', 'mz-army'], SOURCES = ['mz-reach', 'mz-path', 'mz-target', 'mz-sel', 'mz-army'];
const collection = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features });

/** The soldier on an army's counter, by the nation's arms: spear, sword, musket, rifle, tank. */
type Arms = 'spear' | 'sword' | 'musket' | 'rifle' | 'tank' | 'ship';
const armsOf = (mult: number): Arms => (mult < techMult('High axial age') ? 'spear' : mult < techMult('Early modern and Enlightenment') ? 'sword' : mult < techMult('The Long 19th Century') ? 'musket' : mult < techMult('Depression and World War II') ? 'rifle' : 'tank');

/** A counter: a shield in the nation's colour with its soldier, and the number of men under it. */
function counter(colour: string, arms: Arms, label: string, mine: boolean, spent: boolean): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = 72; canvas.height = 84;
  const g = canvas.getContext('2d')!;
  g.lineJoin = g.lineCap = 'round';
  const shield = (): void => { g.beginPath(); g.moveTo(8, 6); g.lineTo(64, 6); g.lineTo(64, 34); g.quadraticCurveTo(62, 52, 36, 62); g.quadraticCurveTo(10, 52, 8, 34); g.closePath(); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 6; g.shadowOffsetY = 3; shield(); g.fillStyle = colour; g.fill(); g.restore();
  shield(); g.lineWidth = 7; g.strokeStyle = mine ? '#ffd86b' : '#f4efe0'; g.stroke(); shield(); g.lineWidth = 2; g.strokeStyle = 'rgba(10,14,18,.8)'; g.stroke();
  g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 4.5; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 3;
  const line = (...p: number[]): void => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (arms === 'spear') { line(25, 48, 47, 18); g.beginPath(); g.moveTo(52, 11); g.lineTo(49, 23); g.lineTo(42, 18); g.closePath(); g.fill(); g.beginPath(); g.arc(30, 30, 9, 0, Math.PI * 2); g.stroke(); }
  if (arms === 'sword') { line(24, 46, 48, 16); line(27, 33, 39, 43); line(22, 50, 26, 45); line(48, 46, 24, 16); line(45, 33, 33, 43); }
  if (arms === 'musket') { line(20, 46, 32, 38, 52, 14); line(24, 50, 32, 38); line(48, 18, 55, 12); }
  if (arms === 'rifle') { line(17, 42, 30, 34, 55, 28); line(30, 34, 24, 48); line(42, 32, 44, 43); }
  if (arms === 'tank') { g.beginPath(); g.roundRect(15, 35, 42, 13, 6); g.fill(); g.fillRect(27, 24, 20, 12); line(45, 28, 60, 23); }
  if (arms === 'ship') { g.beginPath(); g.moveTo(16, 38); g.lineTo(56, 38); g.lineTo(48, 50); g.lineTo(24, 50); g.closePath(); g.fill(); line(36, 38, 36, 14); g.beginPath(); g.moveTo(39, 16); g.lineTo(54, 32); g.lineTo(39, 32); g.closePath(); g.fill(); }
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(12,18,24,.92)'; g.beginPath(); g.roundRect(6, 60, 60, 22, 7); g.fill();
  g.font = '700 18px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = mine ? '#ffe9ae' : '#ffffff'; g.fillText(label, 36, 72);
  if (spent) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,44,52,.55)'; g.fillRect(0, 0, 72, 84); }
  return g.getImageData(0, 0, 72, 84);
}

export function initMarch(host: ConquestHost) {
  const { map, base } = host;
  const toggle = document.getElementById('conquest-btn') as HTMLButtonElement;
  const box = document.createElement('section');
  box.id = 'march'; box.hidden = true; box.setAttribute('aria-label', 'Strategy: armies on tiles');
  box.innerHTML = `<strong>Strategy · armies</strong> <span class="mz-turn"></span><p class="cq-status" role="status" aria-live="polite"></p>
    <dl class="mz-me"></dl>
    <div class="mz-army"></div>
    <div class="mz-target"></div>
    <div class="mz-controls" hidden>
      <button class="mz-next" type="button">Next army</button><button class="mz-end" type="button">End turn ⏎</button><button class="mz-hire" type="button">Hire troops</button>
    </div>
    <p class="cq-log"></p>
    <button class="mz-start" type="button" hidden>Play</button>
    <button class="mz-swap" type="button" title="Real time, with fronts that spread over the map">Play fronts on the map</button>
    <button class="mz-quit" type="button" hidden title="Drop this game and choose a nation again">Start over</button>`;
  document.body.append(box);
  const $ = <T extends HTMLElement>(sel: string): T => box.querySelector(sel) as T;
  const status = $('.cq-status'), me = $('.mz-me'), armyBox = $('.mz-army'), target = $('.mz-target'), controls = $('.mz-controls'), log = $('.cq-log'), turnBox = $('.mz-turn');
  const startBtn = $<HTMLButtonElement>('.mz-start'), quitBtn = $('.mz-quit'), swapBtn = $('.mz-swap'), keeper = createKeeper(host);
  let moving = 0, setting = 0;

  let phase: Phase = 'off', game: March | null = null, year = 0;
  let chosen = 0, selectedArmy: Army | null = null, selectedNation = 0, selectedTown = -1;
  /** A click that would start a war, waiting for a second click. */
  let pendingWar = -1;
  /** Counter pictures on the map now, so old ones can be dropped. */
  let drawn = new Set<string>();

  /** A city of the map can be built in Street, at the game's year; a seat the game made up cannot. */
  function toStreet(tile: number): string {
    const [lng, lat] = centerLngLat(game!.board.hexes[tile]), name = game!.townAt(tile)?.name ?? '';
    return !name || name.startsWith('Seat of ') ? '' : visitButton({ name, lng, lat, year }, esc);
  }
  wireVisits(target);

  // ---- Lifecycle -------------------------------------------------------------------------------------
  async function enter(): Promise<void> {
    host.prepare();
    phase = 'loading'; box.hidden = false; controls.hidden = true; startBtn.hidden = quitBtn.hidden = true; swapBtn.hidden = false; chosen = 0; me.innerHTML = armyBox.innerHTML = target.innerHTML = ''; log.textContent = turnBox.textContent = '';
    toggle.setAttribute('aria-pressed', 'true');
    year = host.year();
    status.textContent = `Preparing ${fmtYear(year)} on the tile board…`;
    const ticket = ++setting;
    try {
      keeper.begin();
      const found = await loadNations(base, year, host.polities(), host.branch());
      if (phase !== 'loading' || ticket !== setting) return;
      const marching = new March(found.board, found.owners, found.seeds, found.people, found.wealth, found.cities, Math.round(Math.random() * 1e6));
      marching.quarter = (tile) => world.quarters.get(tile);
      game = marching;
      phase = 'choose';
      onStage();
      status.textContent = `${fmtYear(year)} · Click a nation to play as it, or move the year first.`;
    } catch (error) {
      console.error(error);
      end();
      window.alert(`Could not prepare the tile game: ${String(error)}`);
    }
  }
  function onStage(): void {
    const g = game!;
    box.hidden = false; toggle.setAttribute('aria-pressed', 'true');
    world.setOverride({ owner: g.owner, core: g.core, colour: (id) => g.nation(id)?.colour ?? '#888', name: (id) => g.nation(id)?.name ?? '', overlord: (id) => g.nation(id)?.overlord ?? 0, troops: (id) => g.total(id), version: 0 });
    addLayers();
    draw();
  }
  /** As in conquest-ui.ts: the game waits while another mode or the editor has the map, and its land goes into its world. */
  function hold(): void {
    if (phase !== 'play' || !game) { end(); return; }
    offStage();
    phase = 'held';
    keeper.see(year + game.turn - 1);
    keeper.save(game, `${game.nation(chosen).name}, from ${fmtYear(year)}`, year);
  }
  function resume(): void {
    host.prepare(); host.goTo(year);
    const moved = keeper.load(game!, year);
    phase = 'play'; host.lock(true); onStage();
    window.addEventListener('keydown', key);
    status.textContent = `${game!.nation(chosen).name}: your move.${moved ? ` ${moved} edited tile${moved === 1 ? '' : 's'} changed hands.` : ''}`;
  }
  function setYear(): void {
    if ((phase !== 'choose' && phase !== 'loading') || host.year() === year) return;
    window.clearTimeout(moving);
    moving = window.setTimeout(() => { if ((phase === 'choose' || phase === 'loading') && host.year() !== year) { offStage(); void enter(); } }, 450);
  }
  function end(): void {
    offStage();
    phase = 'off'; game = null; chosen = 0;
  }
  function offStage(): void {
    selectedArmy = null; selectedNation = 0; selectedTown = -1; pendingWar = -1;
    box.hidden = true; toggle.setAttribute('aria-pressed', 'false');
    world.setOverride(null);
    for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of SOURCES) if (map.getSource(id)) map.removeSource(id);
    for (const img of drawn) if (map.hasImage(img)) map.removeImage(img);
    drawn = new Set();
    window.removeEventListener('keydown', key);
    host.merged([], []);
    host.lock(false);
  }
  function begin(): void {
    if (!game || !chosen) return;
    game.player = chosen; game.nation(chosen).ai = false;
    keeper.film(game, game.nation(chosen).name, year);
    host.lock(true);
    phase = 'play'; startBtn.hidden = swapBtn.hidden = true; controls.hidden = quitBtn.hidden = false;
    status.textContent = `Playing ${game.nation(chosen).name}. Click one of your armies, then where it should go.`;
    window.addEventListener('keydown', key);
    next();
  }
  function key(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement)) { event.preventDefault(); endTurn(); }
    if (event.key === 'Escape') { selectedArmy = null; pendingWar = -1; draw(); }
  }

  // ---- Drawing ---------------------------------------------------------------------------------------
  function addLayers(): void {
    for (const id of SOURCES) if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: collection([]) });
    map.addLayer({ id: 'mz-reach', type: 'fill', source: 'mz-reach', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.38, 'fill-outline-color': '#ffffff' } });
    map.addLayer({ id: 'mz-path', type: 'line', source: 'mz-path', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff3c4', 'line-width': 2.4, 'line-dasharray': [1.2, 1.6] } });
    map.addLayer({ id: 'mz-target', type: 'line', source: 'mz-target', paint: { 'line-color': '#ff4d3d', 'line-width': 3.2 } });
    map.addLayer({ id: 'mz-sel', type: 'line', source: 'mz-sel', paint: { 'line-color': '#ffffff', 'line-width': 3.4 } });
    map.addLayer({ id: 'mz-army', type: 'symbol', source: 'mz-army', layout: { 'icon-image': ['get', 'img'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.45, 4, 0.75, 6, 1.1], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['get', 'z'] } });
  }
  function hexShape(t: number, props: Record<string, unknown> = {}): Feature {
    return { type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: [ring(game!.board.hexes[t])] } };
  }
  function set(id: string, features: Feature[]): void { (map.getSource(id) as GeoJSONSource | undefined)?.setData(collection(features)); }

  /** The counters, and the selected army's reach, targets and march. */
  function draw(): void {
    const g = game;
    if (!g) return;
    const pictures = new Set<string>();
    const armies = g.armies.map((a): Feature => {
      const n = g.nation(a.nation), mine = a.nation === chosen, spent = mine && phase === 'play' && !a.voyage && a.moves <= 0;
      const arms = a.voyage ? 'ship' : armsOf(n.mult), label = short(a.troops);
      const img = `mz:${n.colour}:${arms}:${label}:${mine ? 1 : 0}${spent ? 's' : ''}`;
      if (!map.hasImage(img)) map.addImage(img, counter(n.colour, arms, label, mine, spent), { pixelRatio: 2 });
      pictures.add(img);
      let hex = g.board.hexes[a.tile];
      if (a.voyage) { const { path, left, turns } = a.voyage; hex = path[Math.min(path.length - 1, Math.round(((turns - left + 0.5) / turns) * (path.length - 1)))]; }
      return { type: 'Feature', properties: { img, z: mine ? 2 : 1 }, geometry: { type: 'Point', coordinates: centerLngLat(hex) } };
    });
    set('mz-army', armies);
    for (const img of drawn) if (!pictures.has(img) && map.hasImage(img)) map.removeImage(img);
    drawn = pictures;
    const sel = selectedArmy && g.armies.includes(selectedArmy) && !selectedArmy.voyage ? selectedArmy : null;
    const reach = sel && sel.nation === chosen ? g.reach(sel) : null;
    set('mz-reach', reach ? [...reach.keys()].filter((t) => t !== sel!.tile).map((t) => hexShape(t, { c: g.wouldDeclare(sel!, t) ? '#ff9a4d' : '#b8ea6a' })) : []);
    set('mz-sel', sel ? [hexShape(sel.tile)] : []);
    set('mz-target', sel && sel.nation === chosen && sel.moves > 0 ? g.armies.filter((d) => !d.voyage && !g.friendly(d.nation, chosen) && g.adjacent(sel.tile, d.tile)).map((d) => hexShape(d.tile)) : []);
    const orders = g.armies.filter((a) => a.nation === chosen && a.order >= 0 && !a.voyage).map((a): Feature | null => {
      const way = g.path(a, a.order);
      return way.length ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [a.tile, ...way].map((t) => centerLngLat(g.board.hexes[t])) } } : null;
    }).filter((f): f is Feature => !!f);
    set('mz-path', orders);
    for (const id of LAYERS) if (map.getLayer(id)) map.moveLayer(id);
    panel();
  }

  // ---- Panel -----------------------------------------------------------------------------------------
  function nationRows(id: number): string {
    const g = game!, n = g.nation(id), towns = g.towns.filter((t) => t.owner === id).length, armies = g.armiesOf(id).length;
    const capital = g.towns.find((t) => t.owner === id && t.capital);
    return row('Nation', `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${n.colour}"></span> ${esc(n.name)}`) +
      (n.overlord ? row('Puppet of', esc(g.nation(n.overlord).name)) : '') + (capital ? row('Capital', esc(capital.name)) : '') +
      row('Troops', `${count(g.total(id))}${id === chosen ? ` · ${short(n.troops)} in reserve` : ''}`) +
      row('Armies', `${armies} · ${towns} town${towns === 1 ? '' : 's'}`) + row('Tech', `${esc(n.tech)} · ×${n.mult}`) +
      row('People', short(g.effectivePeople(id))) + row('Wealth', `${short(g.income(id))} a year${id === chosen ? ` · treasury ${short(n.treasury)}` : ''}`) + row('Tiles', String(g.countOf(id)));
  }
  function panel(): void {
    const g = game;
    if (!g) return;
    turnBox.textContent = phase === 'play' ? `· turn ${g.turn}` : '';
    if (phase === 'choose') {
      me.innerHTML = chosen ? nationRows(chosen) : '';
      startBtn.hidden = !chosen; startBtn.textContent = chosen ? `Play as ${g.nation(chosen).name}` : 'Play';
      return;
    }
    if (phase !== 'play') return;
    me.innerHTML = nationRows(chosen);
    const a = selectedArmy && g.armies.includes(selectedArmy) ? selectedArmy : null;
    let html = '';
    if (a && a.nation === chosen) {
      const town = g.townAt(a.tile), beside = g.armiesOf(chosen).find((b) => b !== a && !b.voyage && !a.voyage && g.adjacent(a.tile, b.tile));
      html = `<dl>${row('Army', `${count(a.troops)} troops`)}${row('Moves', a.voyage ? `at sea, ${a.voyage.left} turn${a.voyage.left === 1 ? '' : 's'} out` : `${a.moves} of ${g.movesOf(a.nation)}`)}${a.fortified ? row('Stance', 'Dug in (+25% defence)') : ''}</dl>` +
        (a.voyage ? '' : `<button type="button" data-act="fortify">Dig in</button><button type="button" data-act="split">Split</button><button type="button" data-act="disband">Stand down</button>${beside ? '<button type="button" data-act="join">Join the army beside</button>' : ''}${town && town.owner === chosen ? `<button type="button" data-act="raise" data-tile="${a.tile}">Reinforce</button>` : ''}`);
    } else if (selectedTown >= 0 && g.owner[selectedTown] === chosen) {
      const town = g.townAt(selectedTown);
      if (town) html = `<dl>${row('Town', esc(town.name))}</dl><button type="button" data-act="raise" data-tile="${selectedTown}">Raise an army here</button>${toStreet(selectedTown)}`;
    }
    armyBox.innerHTML = html;
    const id = selectedNation;
    target.innerHTML = id && id !== chosen && g.nation(id)?.alive
      ? `<dl>${nationRows(id)}${row('Relation', g.atWar(chosen, id) ? '<b style="color:#f08a7a">At war</b>' : g.friendly(chosen, id) ? 'Your side' : 'At peace')}</dl>${g.atWar(chosen, id) ? '<button type="button" data-act="peace">Offer peace</button>' : ''}`
      : '';
    log.textContent = g.log.filter((line) => line.includes(g.nation(chosen).name) || line.includes('annexed')).slice(-3).reverse().join(' · ');
    if (!g.nation(chosen).alive) status.textContent = `${g.nation(chosen).name} has fallen. Return to history to try again.`;
  }

  // ---- Orders ----------------------------------------------------------------------------------------
  /** Publish who holds what to the tile board, then redraw the armies. */
  function changed(): void { world.changed(); draw(); }
  function next(): void {
    const g = game;
    if (!g) return;
    const mine = g.armiesOf(chosen).filter((a) => !a.voyage && a.moves > 0 && a.order < 0);
    const at = selectedArmy ? mine.indexOf(selectedArmy) : -1;
    selectedArmy = mine[(at + 1) % Math.max(1, mine.length)] ?? null;
    selectedTown = -1; pendingWar = -1;
    if (selectedArmy) map.easeTo({ center: centerLngLat(g.board.hexes[selectedArmy.tile]), zoom: Math.max(map.getZoom(), 4.6), duration: 500 });
    else status.textContent = 'Every army has moved. End the turn.';
    draw();
  }
  function endTurn(): void {
    const g = game;
    if (!g || phase !== 'play' || !g.nation(chosen).alive) return;
    g.endTurn();
    keeper.see(year + g.turn - 1);
    selectedArmy = null; pendingWar = -1;
    status.textContent = `Turn ${g.turn}.`;
    changed();
  }

  /** Send the selected army at a tile: attack, march or sail. A war needs the click twice. */
  function command(a: Army, t: number): void {
    const g = game!, there = g.armyAt(t), foe = there && !g.friendly(there.nation, chosen) ? there : undefined;
    const war = g.wouldDeclare(a, t);
    if (war && pendingWar !== t) { pendingWar = t; status.textContent = `This means war with ${g.nation(war).name}. Click again to go ahead.`; selectedNation = war; draw(); return; }
    pendingWar = -1;
    if (a.moves <= 0) { status.textContent = 'That army has no moves left this turn.'; return; }
    if (foe && g.adjacent(a.tile, foe.tile)) {
      const before = a.troops, theirs = foe.troops;
      g.strike(a, foe);
      const gone = !g.armies.includes(foe);
      status.textContent = `${gone ? 'The defenders broke' : 'The attack was held'}: you lost ${short(before - a.troops)}, they lost ${short(gone ? theirs : theirs - foe.troops)}.`;
    } else if (foe) {
      // March up to it; attack on a later click.
      const way = g.path(a, t);
      if (way.length > 1) { g.moveTo(a, way[way.length - 2]); status.textContent = `Marching on ${g.nation(foe.nation).name}.`; }
      else status.textContent = 'There is no way there by land.';
    } else if (g.moveTo(a, t)) {
      status.textContent = a.order >= 0 ? 'On the way; it carries on next turn.' : '';
    } else {
      const sent = g.embark(a, t);
      status.textContent = sent.ok ? `Embarked: ${a.voyage!.turns} turn${a.voyage!.turns === 1 ? '' : 's'} at sea.` : `${sent.reason}.`;
    }
    if (!g.armies.includes(a)) selectedArmy = null;
    changed();
  }

  function clicked(h: number, t: number): void {
    const g = game!, there = g.armyAt(t), owner = g.owner[t];
    if (phase === 'choose') { if (owner) { chosen = g.headOf(owner); status.textContent = `${g.nation(chosen).name} · review, then Play.`; draw(); } return; }
    if (phase !== 'play') return;
    if (there && there.nation === chosen) {
      selectedArmy = selectedArmy === there ? null : there;
      selectedTown = -1; pendingWar = -1; status.textContent = '';
      draw();
      return;
    }
    const a = selectedArmy;
    if (a && g.armies.includes(a) && !a.voyage && a.nation === chosen && h >= 0) { command(a, t); return; }
    selectedNation = owner; selectedTown = g.townAt(t) ? t : -1; selectedArmy = null;
    draw();
  }

  // ---- Controls --------------------------------------------------------------------------------------
  quitBtn.addEventListener('click', () => { if (!window.confirm('Drop this game and choose a nation again? Any world it saved is kept.')) return; keeper.drop(); end(); void enter(); });
  swapBtn.addEventListener('click', () => { end(); host.swap(); });
  startBtn.addEventListener('click', begin);
  $('.mz-next').addEventListener('click', next);
  $('.mz-end').addEventListener('click', endTurn);
  $('.mz-hire').addEventListener('click', () => { const g = game; if (g && phase === 'play') { const got = g.hire(chosen); status.textContent = got > 0 ? `Hired ${short(got)} troops into the reserve.` : 'Not enough wealth in the treasury to hire.'; draw(); } });
  box.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-act]'), g = game, a = selectedArmy;
    if (!button || !g) return;
    const act = button.dataset.act;
    if (act === 'fortify' && a) { a.fortified = true; a.moves = 0; a.order = -1; }
    if (act === 'split' && a) status.textContent = g.split(a) ? 'Half the army stepped out beside it.' : 'No free tile beside it to split onto.';
    if (act === 'disband' && a) { g.disband(a); selectedArmy = null; }
    if (act === 'join' && a) { const other = g.armiesOf(chosen).find((b) => b !== a && !b.voyage && g.adjacent(a.tile, b.tile)); if (other) { g.moveTo(a, other.tile); selectedArmy = other; } }
    if (act === 'raise') { const got = g.raise(chosen, Number(button.dataset.tile)); status.textContent = got > 0 ? `${short(got)} troops took the field.` : 'No reserve to raise from (hire troops or wait).'; }
    if (act === 'peace' && selectedNation) {
      const head = g.headOf(selectedNation);
      if (g.strength(head) < g.strength(chosen) || g.countOf(head) < g.countOf(chosen) / 10) g.peace(chosen, head); else status.textContent = `${g.nation(head).name} refuses peace.`;
    }
    changed();
  });

  return {
    start: (): void => { if (phase === 'off') void enter(); else if (phase === 'held') resume(); },
    active: (): boolean => phase !== 'off' && phase !== 'held',
    held: (): boolean => phase === 'held',
    playing: (): boolean => phase === 'play',
    hold, setYear,
    click(event: MapMouseEvent): boolean {
      if (phase === 'off' || phase === 'held') return false;
      const g = game;
      if (!g) return true;
      const h = hexAt(event.lngLat.lng, event.lngLat.lat), t = h >= 0 ? g.board.slot[h] : -1;
      if (t >= 0 && g.board.isLand(t)) clicked(h, t);
      return true;
    },
    clickName(_record: PolityRecord | null, at: { lng: number; lat: number }): boolean {
      if (phase === 'off' || phase === 'held') return false;
      const g = game;
      if (!g) return true;
      const h = hexAt(at.lng, at.lat), t = h >= 0 ? g.board.slot[h] : -1;
      if (t >= 0 && g.board.isLand(t)) clicked(h, t);
      return true;
    },
    setInfoOpen(_open: boolean): void { /* turns: nothing runs on its own */ },
  };
}
