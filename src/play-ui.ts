/** Play, beside Edit: the ways to play, and a timelapse of what was played in this world (src/plays.ts). */
import type { GeoJSONSource, Map as GLMap } from 'maplibre-gl';
import { CELLS, centerLngLat, ring } from './hex/grid.ts';
import type { Branch } from './edit.ts';
import { heldAt, yearsPlayed, type Play } from './plays.ts';
import './play-ui.css';

export interface PlayHost {
  world: () => Branch | null;
  /** Start or go on with a game: fronts over the map, or armies turn by turn on the tiles. */
  game: (kind: 'fronts' | 'armies') => void;
  street: () => void;
  /** Real history on the map at a year, with nothing open over it. */
  clear: (year: number) => void;
  setYear: (year: number) => void;
}
const fmt = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);
const span = (a: number, b: number): string => (a === b ? fmt(a) : a > 0 ? `${a} to ${b}` : `${fmt(a)} to ${fmt(b)}`);
const FRAME = 60, SECONDS = 14;

export function initPlayUi(map: GLMap, host: PlayHost): { redraw: () => void } {
  const $ = (id: string): HTMLElement => document.getElementById(id)!;
  const button = $('way-play'), card = $('play-card'), pill = $('years-played'), bar = $('lapse'), list = $('play-back');
  const slider = $('lapse-year') as HTMLInputElement, label = $('lapse-label'), news = $('lapse-news'), go = $('lapse-go');
  let play: Play | null = null, year = 0, timer = 0, shown = new Map<number, number>();

  const open = (on: boolean): void => { card.hidden = !on; button.setAttribute('aria-expanded', String(on)); if (on) fill(); };
  function fill(): void {
    const world = host.world(), plays = (world?.plays ?? []).filter((p) => p.log.length);
    list.replaceChildren();
    $('play-none').hidden = plays.length > 0;
    for (const p of [...plays].reverse()) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = `▶ ${p.n}, ${span(p.from, p.to)}`;
      b.addEventListener('click', () => { open(false); start(p); });
      list.append(b);
    }
  }
  function redraw(): void {
    const played = yearsPlayed(host.world()?.plays);
    pill.hidden = !played;
    if (played) pill.textContent = `${played.years} year${played.years === 1 ? '' : 's'} played (${span(played.from, played.to)})`;
    if (!card.hidden) fill();
  }

  // ---- Timelapse --------------------------------------------------------------------------------------
  function layers(p: Play): void {
    const hexes = [...new Set(p.log.flatMap(([, , h]) => h))].filter((h) => h < CELLS);
    const data = { type: 'FeatureCollection' as const, features: hexes.map((h) => ({ type: 'Feature' as const, id: h, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [ring(h, 1.03)] } })) };
    if (map.getSource('lapse')) { map.removeFeatureState({ source: 'lapse' }); (map.getSource('lapse') as GeoJSONSource).setData(data); }
    else {
      map.addSource('lapse', { type: 'geojson', data });
      map.addLayer({ id: 'lapse', type: 'fill', source: 'lapse', paint: { 'fill-antialias': false, 'fill-color': ['to-color', ['coalesce', ['feature-state', 'c'], '#000']], 'fill-opacity': ['case', ['to-boolean', ['feature-state', 'c']], 0.88, 0] } });
    }
    const at = hexes.map(centerLngLat), lng = at.map((c) => c[0]), lat = at.map((c) => c[1]);
    if (at.length) map.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], { padding: 90, maxZoom: 5.2, duration: 600 });
  }
  function paint(): void {
    if (!play) return;
    const now = heldAt(play, year);
    for (const h of shown.keys()) if (!now.has(h)) map.removeFeatureState({ source: 'lapse', id: h });
    for (const [h, w] of now) if (shown.get(h) !== w) map.setFeatureState({ source: 'lapse', id: h }, { c: play.who[w].c });
    shown = now;
    slider.value = String(year);
    label.textContent = fmt(Math.floor(year));
    const last = play.log.filter(([y]) => y <= year).pop();
    news.textContent = last ? `${play.who[last[1]].n} takes ${last[2].length} tile${last[2].length === 1 ? '' : 's'}${last[0] < Math.floor(year) ? `, ${fmt(last[0])}` : ''}.` : 'As it was in real history.';
    host.setYear(Math.floor(year));
  }
  function run(on: boolean): void {
    window.clearInterval(timer); timer = 0;
    go.textContent = on ? '❚❚' : '▶'; go.setAttribute('aria-label', on ? 'Pause' : 'Watch');
    if (!on || !play) return;
    if (year >= play.to) year = play.from;
    const step = Math.max(play.to - play.from, 1) * FRAME / (SECONDS * 1000);
    timer = window.setInterval(() => { year = Math.min(play!.to, year + step); paint(); if (year >= play!.to) run(false); }, FRAME);
  }
  function start(p: Play): void {
    stop();
    host.clear(p.from);
    play = p; year = p.from; shown = new Map();
    slider.min = String(p.from); slider.max = String(Math.max(p.to, p.from + 1));
    $('lapse-name').textContent = p.n;
    layers(p);
    bar.hidden = false; document.body.dataset.lapse = '';
    paint(); run(true);
  }
  function stop(): void {
    if (!play) return;
    run(false); play = null; bar.hidden = true; delete document.body.dataset.lapse;
    if (map.getLayer('lapse')) map.removeLayer('lapse');
    if (map.getSource('lapse')) map.removeSource('lapse');
  }

  button.addEventListener('click', () => open(card.hidden === true));
  $('play-close').addEventListener('click', () => open(false));
  $('play-fronts').addEventListener('click', () => { open(false); stop(); host.game('fronts'); });
  $('play-armies').addEventListener('click', () => { open(false); stop(); host.game('armies'); });
  $('play-street').addEventListener('click', () => { open(false); stop(); host.street(); });
  pill.addEventListener('click', () => open(true));
  go.addEventListener('click', () => run(!timer));
  slider.addEventListener('input', () => { run(false); year = Number(slider.value); paint(); });
  $('lapse-close').addEventListener('click', stop);
  // Going to another mode, or opening the editor, ends the showing.
  new MutationObserver(() => {
    const away = document.body.dataset.mode !== 'learn' || document.body.dataset.way === 'edit';
    if (away && play) stop();
  }).observe(document.body, { attributes: true, attributeFilter: ['data-mode', 'data-way'] });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) open(false); });
  redraw();
  return { redraw };
}
