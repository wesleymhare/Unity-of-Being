/**
 * Biomes mode (docs/BIOMES.md): the weather seals over the land, the key to them, and the way back through deep time
 * (src/deep-time.ts). The land itself is painted by the climate model (src/biomes.ts), as in Learn's Biomes lens.
 */
import type * as maplibregl from 'maplibre-gl';
import { ageAt, ageText, cutLand, HUMAN_SHARE, paintEarth, positionOf, recentClimate, RECENT, STAGES, stageOf, WIDTHS, type Mask } from './deep-time.ts';
import { COVERS, drawSeal, seals } from './land-look.ts';
import type { BiomeModel, EcoPatch } from './biomes.ts';
import './biomes-mode.css';

export interface LandHost {
  map: maplibregl.Map;
  model: BiomeModel;
  /** Biomes mode has the map. */
  open: () => boolean;
  /** Deep time began, moved or ended: draw the land again. */
  changed: (moving: boolean) => void;
}
export interface Land {
  /** The age shown in millions of years, or null in the slider's own years. */
  age: () => number | null;
  /** Before today's continents: the sketch covers the whole map. */
  sketch: () => boolean;
  climate: () => { warm: number; humid: boolean } | null;
  paint: (moving: boolean) => void;
  seals: (patches: EcoPatch[]) => void;
  /** Shows or hides what belongs to the mode; call when the mode or lens changes. */
  sync: () => void;
  leave: () => void;
  key: () => HTMLElement[];
}

const SEAL = 24; // half the seal picture in pixels
export function initLand(host: LandHost): Land {
  const { map, model } = host;
  const button = document.getElementById('deep-btn') as HTMLButtonElement, timeline = document.getElementById('timeline')!;
  for (const [i, code] of seals()) {
    const c = document.createElement('canvas'); c.width = c.height = SEAL * 4;
    const g = c.getContext('2d')!; drawSeal(g, code, SEAL * 2, SEAL * 2, SEAL * 1.55);
    if (!map.hasImage(`seal:${i}`)) map.addImage(`seal:${i}`, g.getImageData(0, 0, c.width, c.height), { pixelRatio: 4 });
  }
  map.addSource('seals', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'seals', type: 'symbol', source: 'seals', layout: { visibility: 'none', 'icon-image': ['concat', 'seal:', ['get', 'c']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 1, 0.55, 4, 0.85, 7, 1.15], 'symbol-sort-key': ['-', 0, ['get', 'z']], 'icon-padding': 14 } });

  // ---- Deep time ---------------------------------------------------------------------------------------
  let age: number | null = null, mask: Mask | null = null, playing = 0, settle = 0;
  const small = document.createElement('canvas');
  const dock = document.createElement('div'); dock.className = 'deep-dock'; dock.hidden = true;
  dock.innerHTML = `<button type="button" class="deep-play" aria-label="Play deep time">▶</button><div class="deep-when"><b></b><span></span></div><button type="button" class="deep-back" title="Back to the years since 3400 BCE">3400 BCE ▸</button>`;
  const track = document.createElement('div'); track.className = 'deep-track'; track.hidden = true;
  track.innerHTML = `<div class="deep-bands">${STAGES.map((s, i) => `<i style="flex-grow:${WIDTHS[i].toFixed(3)};background:hsl(${[14, 22, 128, 8, 24, 200, 196, 88, 118, 34, 104, 164, 66, 206, 74][i]} 26% ${i === 5 || i === 13 ? 52 : 33}%)" title="${s.name}: ${ageText(s.from)} to ${ageText(s.to)}"></i>`).join('')}</div><input type="range" min="0" max="10000" step="1" value="0" aria-label="Deep time, from the forming of the earth to 3400 BCE"><div class="tb-bracket"></div>`;
  const card = document.createElement('aside'); card.id = 'deep-card'; card.hidden = true; card.setAttribute('aria-live', 'polite');
  document.body.append(card);
  timeline.prepend(dock); timeline.querySelector('.tb-over-row')?.prepend(track);
  timeline.style.setProperty('--human', String(HUMAN_SHARE / (1 - HUMAN_SHARE)));
  // The years since 3400 BCE stand at the right end of the same bar; touching them leaves deep time.
  const years = document.getElementById('year') as HTMLInputElement;
  const toYears = (year?: number): void => { if (age === null) return; show(null); if (year !== undefined) { years.value = String(year); years.dispatchEvent(new Event('input', { bubbles: true })); } };
  years.addEventListener('pointerdown', () => toYears());
  years.addEventListener('input', () => toYears());
  const range = track.querySelector('input')!, when = dock.querySelector('b')!, name = dock.querySelector('span')!, play = dock.querySelector<HTMLButtonElement>('.deep-play')!;

  // The ruler under the bar, as for the years: a stretch of the bar drawn larger, to drag through finely.
  const ZOOM = 0.14, zoom = document.createElement('div'), inner = document.createElement('div'), knob = document.createElement('div'), bracket = track.querySelector<HTMLElement>('.tb-bracket')!;
  zoom.className = 'tb-zoomstrip deep-zoom'; inner.className = 'tb-zoom-inner'; knob.className = 'tb-knob'; zoom.append(inner, knob);
  timeline.querySelector('.tb-zoomstrip')?.after(zoom);
  bracket.style.width = `${ZOOM * 100}%`;
  let from = -1, drawn = '', dragging = false;
  const short = (a: number): string => (a >= 1000 ? `${a / 1000} billion` : a >= 1 ? `${a} million` : (a * 1e6).toLocaleString('en-US'));
  const ruler = (): void => {
    const at = Number(range.value) / 10000, wide = zoom.clientWidth;
    if (!wide) return;
    if (!dragging && (from < 0 || at < from + ZOOM * 0.1 || at > from + ZOOM * 0.9)) from = at - ZOOM / 2;
    from = Math.max(0, Math.min(1 - ZOOM, from));
    knob.style.left = `${((at - from) / ZOOM) * 100}%`; bracket.style.left = `${from * 100}%`;
    if (drawn === `${from}|${wide}`) return;
    drawn = `${from}|${wide}`; inner.replaceChildren();
    const oldest = ageAt(from), newest = ageAt(from + ZOOM);
    let last = -Infinity;
    for (let power = Math.floor(Math.log10(oldest)); power >= Math.floor(Math.log10(newest)); power--) for (let tenth = 99; tenth >= 10; tenth--) {
      const a = Number((tenth * 10 ** (power - 1)).toPrecision(2)), x = ((positionOf(a) - from) / ZOOM) * 100;
      if (a > oldest || a < newest || (tenth % 10 && tenth > 50)) continue;
      const major = tenth % 10 === 0, tick = document.createElement('div');
      tick.className = major ? 'tb-tick major' : 'tb-tick'; tick.style.left = `${x}%`; inner.append(tick);
      if (!major || (x / 100) * wide - last < 78 || x < 4 || x > 95) continue;
      last = (x / 100) * wide;
      const label = document.createElement('div'); label.className = 'tb-tlabel'; label.style.left = `${x}%`; label.textContent = short(a); inner.append(label);
    }
  };
  const drag = (event: PointerEvent): void => {
    const r = zoom.getBoundingClientRect(), at = Math.max(0, Math.min(1, from + ((event.clientX - r.left) / r.width) * ZOOM));
    range.value = String(at * 10000); stop(); show(ageAt(at), true);
  };
  zoom.addEventListener('pointerdown', (event) => { dragging = true; zoom.setPointerCapture(event.pointerId); drag(event); });
  zoom.addEventListener('pointermove', (event) => { if (dragging) drag(event); });
  const drop = (): void => { dragging = false; ruler(); };
  zoom.addEventListener('pointerup', drop); zoom.addEventListener('pointercancel', drop);
  new ResizeObserver(() => ruler()).observe(zoom);

  const words = (): void => {
    if (age === null) return;
    ruler();
    const s = stageOf(age);
    when.textContent = ageText(age); name.textContent = s.name;
    if (card.dataset.stage === s.id) return;
    card.dataset.stage = s.id;
    const p = (text: string, className = ''): HTMLElement => { const e = document.createElement('p'); e.textContent = text; e.className = className; return e; };
    const h = document.createElement('h3'); h.textContent = s.name;
    card.replaceChildren(h, p(s.text), p(`Life: ${s.life}.`, 'deep-life'), p(age >= 635 ? 'A sketch. The shapes of land this old are not known; these are invented.' : age >= RECENT ? 'A sketch. Today’s outlines moved to rounded places, not a reconstruction; old coastlines and seas over land are missing.' : 'Today’s coasts with a rough climate; the lower sea and its land bridges are not drawn.', 'deep-fine'));
  };
  const stop = (): void => { cancelAnimationFrame(playing); playing = 0; play.textContent = '▶'; play.setAttribute('aria-label', 'Play deep time'); };
  const show = (next: number | null, moving = false): void => {
    const was = age; age = next;
    const on = next !== null;
    timeline.classList.toggle('deep', on); dock.hidden = card.hidden = !on;
    button.setAttribute('aria-pressed', String(on));
    if (!on) { stop(); window.clearTimeout(settle); card.dataset.stage = ''; if (was !== null) host.changed(false); return; }
    words(); host.changed(moving);
    window.clearTimeout(settle); if (moving) settle = window.setTimeout(() => { if (age !== null) host.changed(false); }, 260);
  };
  range.addEventListener('input', () => { stop(); show(ageAt(Number(range.value) / 10000), true); });
  play.addEventListener('click', () => {
    if (playing) { stop(); show(age); return; }
    if (Number(range.value) >= 9990) range.value = '0';
    play.textContent = '❚❚'; play.setAttribute('aria-label', 'Pause');
    let last = performance.now(), drawn = 0, at = Number(range.value);
    const step = (now: number): void => {
      at += ((now - last) / 1000) * 170; last = now; // a stage every four seconds
      range.value = String(at);
      if (at >= 10000) { stop(); toYears(Number(years.min)); return; }
      if (now - drawn > 130) { drawn = now; show(ageAt(at / 10000), true); }
      playing = requestAnimationFrame(step);
    };
    playing = requestAnimationFrame(step);
  });
  const enter = (): void => { const from = positionOf(270); range.value = String(from * 10000); show(ageAt(from)); };
  button.addEventListener('click', () => {
    if (age !== null) { show(null); return; }
    if (!host.open()) document.getElementById('biomes-btn')!.click();
    if (host.open()) enter();
  });
  dock.querySelector('.deep-back')!.addEventListener('click', () => show(null));

  const HIDDEN = ['eco-lines', 'ocean-mask', 'land-coast', 'lake-fill', 'lake-line', 'river-line'];
  let covered = false;
  const land: Land = {
    age: () => age,
    sketch: () => age !== null && age >= RECENT,
    climate: () => (age !== null && age < RECENT ? recentClimate(age) : null),
    paint(moving) {
      if (age === null) return;
      mask ??= cutLand((lng, lat) => model.modernAt(lng, lat) > 0);
      const size = moving ? 320 : 768, g = (small.width = small.height = size, small.getContext('2d')!), picture = g.createImageData(size, size);
      paintEarth(age, mask, picture.data, size); g.putImageData(picture, 0, 0); model.show(small);
    },
    seals(patches) {
      (map.getSource('seals') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features: patches.filter((p) => p.sz > 0.25).map((p) => ({ type: 'Feature', properties: { c: p.cls, z: p.sz }, geometry: { type: 'Point', coordinates: [p.lx, p.ly] } })) });
    },
    sync() {
      const on = host.open();
      timeline.classList.toggle('land', on); track.hidden = !on;
      if (!on && age !== null) show(null);
      map.setLayoutProperty('seals', 'visibility', on && !land.sketch() ? 'visible' : 'none');
      const cover = land.sketch();
      if (!cover && !covered) return;
      covered = cover;
      for (const id of HIDDEN) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', cover ? 'none' : id === 'eco-lines' || id === 'ocean-mask' ? (on ? 'visible' : 'none') : 'visible');
      map.setPaintProperty('biome-raster', 'raster-opacity', cover ? 1 : 0.9);
    },
    leave: () => show(null),
    key() {
      const rows = COVERS.map((c) => { const row = document.createElement('div'); row.className = 'legend-row'; const chip = document.createElement('i'); chip.style.background = c.colour; const label = document.createElement('span'); label.textContent = c.name; row.append(chip, label); return row; });
      const how = document.createElement('div'); how.className = 'seal-key';
      const c = document.createElement('canvas'); c.width = c.height = 132; drawSeal(c.getContext('2d')!, 'Csa', 66, 66, 52);
      const text = document.createElement('p'); text.innerHTML = '<b>Weather seal.</b> Top half summer, bottom half winter. Colour is warmth, blue drops are rain. This one: hot dry summers, mild wet winters.';
      how.append(c, text);
      return [how, ...rows];
    },
  };
  return land;
}
