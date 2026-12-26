/**
 * Map styles: each lens, and Grand strategy, can be drawn more than one way (owner, 24 Dec 2026: "make room for
 * different styles per lens u can choose"; docs/MOCKUPS.md, "Styles"). A style only restyles the map's own layers,
 * adds a few of its own, and takes all of it back when another is chosen. The choice is remembered per lens.
 */
import type { Map as MapLibre, GeoJSONSource, FilterSpecification } from 'maplibre-gl';
import type { FeatureCollection, Position } from 'geojson';
import { PLAIN_FACE, setFace, type Face } from './labels.ts';
import { initClouds } from './clouds.ts';
import './skins.css';

export type SkinId = 'classic' | 'atlas' | 'painted' | 'watercolour' | 'transit' | 'glass' | 'prints';
const S = (id: SkinId, name: string): { id: SkinId; name: string } => ({ id, name });
/** What can be chosen where; Classic comes first everywhere (owner, 25 Dec 2026). */
export const STYLES: Record<string, { id: SkinId; name: string }[]> = {
  grand: [S('classic', 'Classic'), S('painted', 'Command')],
  polities: [S('classic', 'Classic'), S('atlas', 'Atlas')],
  peoples: [S('classic', 'Classic'), S('watercolour', 'Watercolour')],
  societies: [S('classic', 'Classic'), S('transit', 'Transit')],
  ideologies: [S('classic', 'Classic'), S('glass', 'Stained glass')],
  worldviews: [S('classic', 'Classic')],
};

/** Every lens and style has a hand of its own for the names on the map (owner, 26 Dec 2026: "mix it up"). The files are in public/fonts. */
const FACES: Record<string, Face> = {
  'grand|classic': { family: "'Cinzel Map', Georgia, serif", weight: 700, wide: 0.02 },
  'grand|painted': { family: "'Saira Stencil', Impact, sans-serif", weight: 400, upper: true, wide: 0.05 },
  'polities|atlas': { family: "'IM Fell', 'Palatino Linotype', Georgia, serif", weight: 400, upper: true, wide: 0.08 },
  'peoples|classic': { family: "'Alegreya Map', Georgia, serif", weight: 700, italic: true },
  'peoples|watercolour': { family: "'Nunito Map', 'Trebuchet MS', sans-serif", weight: 700 },
  'societies|classic': { family: "'Barlow Map', 'Arial Narrow', sans-serif", weight: 600, upper: true, wide: 0.06 },
  'societies|transit': { family: "'Overpass Map', Arial, sans-serif", weight: 700 },
  'ideologies|classic': { family: "'Oswald Map', Impact, sans-serif", weight: 500, upper: true, wide: 0.03 },
  'ideologies|glass': { family: "'Almendra Map', Georgia, serif", weight: 700, wide: 0.02 },
  'worldviews|classic': { family: "'Marcellus Map', Georgia, serif", weight: 400, wide: 0.03 },
};

export interface SkinHost {
  /** The peoples alive this year, for the clouds of the watercolour style. */
  peoples: () => { n: string; c: string; lv: number; lx: number; ly: number; own: boolean; polys: number[][][][] }[];
  /** The names on the map have to be set again, in another face. */
  letters: () => void;
  map: MapLibre;
  /** 'learn', 'grand' or another mode, which has no styles. */
  mode: () => string;
  lens: () => string;
  /** Turn the painted world on or off under the map (src/painted/view.ts). */
  painted: (on: boolean) => void;
  /** The year filter for polity layers, so added layers follow the slider like the others. */
  polityFilter: () => FilterSpecification;
  societies: () => FeatureCollection;
  /** An opacity that keeps local identities hidden until zoomed in, as the plain style does. */
  fade: (full: number) => unknown;
  /** The classes of a theme lens in a fixed order (id, colour), and which class each polity shape is in this year. */
  classes: (lens: string) => { order: { id: string; colour: string }[]; of: Map<number, string> };
}

/** Small repeating marks for a class, the way a printed map tells classes apart without colour: stripes, dots, waves, grid, diamonds, rules, arcs. */
const MARKS: ((g: CanvasRenderingContext2D, s: number) => void)[] = [
  (g, s) => { for (let i = -s; i < s * 2; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); } },
  (g) => { for (const [x, y] of [[4, 4], [16, 4], [10, 10], [4, 16], [16, 16], [22, 10], [10, 22], [22, 22]]) { g.beginPath(); g.arc(x, y, 1.9, 0, Math.PI * 2); g.fill(); } },
  (g, s) => { for (let y = 0; y <= s; y += 8) { g.beginPath(); for (let x = 0; x <= s; x += 4) g.lineTo(x, y + ((x / 4) & 1 ? 3 : -3)); g.stroke(); } },
  (g, s) => { for (let i = 0; i <= s; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); } },
  (g) => { for (const [x, y] of [[6, 6], [18, 18]]) { g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 4, y); g.lineTo(x, y + 4); g.lineTo(x - 4, y); g.closePath(); g.fill(); } },
  (g, s) => { for (let y = 3; y < s; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); } },
  (g) => { for (const [x, y] of [[6, 6], [18, 6], [6, 18], [18, 18]]) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI); g.stroke(); } },
];
/** A class's colour with its mark printed over it, in a tint that shows: lighter on a dark colour, darker on a light one. */
const printed = (colour: string, mark: number): ImageData => {
  const n = parseInt(colour.slice(1), 16), r = n >> 16, gr = (n >> 8) & 255, b = n & 255, light = (0.299 * r + 0.587 * gr + 0.114 * b) / 255 > 0.62;
  const tint = (v: number): number => Math.round(light ? v * 0.55 : v + (255 - v) * 0.6);
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  g.fillStyle = colour; g.fillRect(0, 0, 24, 24);
  g.strokeStyle = g.fillStyle = `rgba(${tint(r)},${tint(gr)},${tint(b)},.78)`; g.lineWidth = 1.8;
  MARKS[mark % MARKS.length](g, 24);
  return g.getImageData(0, 0, 48, 48);
};

/** A small repeating picture for the map (lead lines for glass). */
function picture(size: number, draw: (g: CanvasRenderingContext2D) => void): ImageData {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g);
  return g.getImageData(0, 0, size, size);
}
const lead = (): ImageData => picture(128, (g) => {
  g.strokeStyle = 'rgba(8,8,16,.55)'; g.lineWidth = 2.6; g.lineJoin = 'round';
  // An irregular mesh of panes that repeats: each corner of a 4 x 4 lattice is shifted the same way on every copy.
  const shift = (i: number, j: number, k: number): number => ((((i % 4) * 31 + (j % 4) * 17 + k * 11) % 13) - 6) * 1.6;
  const at = (i: number, j: number): [number, number] => [i * 32 + shift(i, j, 1), j * 32 + shift(i, j, 2)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [a, b] of [[at(i, j), at(i + 1, j)], [at(i, j), at(i, j + 1)]]) {
    for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { g.beginPath(); g.moveTo(a[0] + dx, a[1] + dy); g.lineTo(b[0] + dx, b[1] + dy); g.stroke(); }
  }
});
/** A smooth curve through every point of a line (centripetal Catmull-Rom), so stops stay on their routes. */
export function curve(points: Position[], steps = 10): Position[] {
  const line = points.filter((p, i) => !i || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);
  if (line.length < 3) return line;
  const out: Position[] = [line[0]];
  for (let i = 0; i < line.length - 1; i++) {
    const p1 = line[i], p2 = line[i + 1];
    const p0 = line[i - 1] ?? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = line[i + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const knot = (a: Position, b: Position): number => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const t1 = knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3);
    const mix = (a: Position, b: Position, from: number, to: number, t: number): Position => [a[0] + ((b[0] - a[0]) * (t - from)) / (to - from), a[1] + ((b[1] - a[1]) * (t - from)) / (to - from)];
    for (let s = 1; s <= steps; s++) {
      const t = t1 + ((t2 - t1) * s) / steps;
      const a1 = mix(p0, p1, 0, t1, t), a2 = mix(p1, p2, t1, t2, t), a3 = mix(p2, p3, t2, t3, t);
      const b1 = mix(a1, a2, 0, t2, t), b2 = mix(a2, a3, t1, t3, t);
      out.push(mix(b1, b2, t1, t2, t));
    }
  }
  return out;
}

export function initSkins(host: SkinHost): { sync: () => void; off: () => void; refresh: () => void } {
  const { map } = host;
  const bar = document.createElement('div');
  bar.id = 'style-switch'; bar.hidden = true; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Map style');
  document.body.append(bar);

  const clouds = initClouds(map), before = new Map<string, unknown>();
  let added: string[] = [], pictures: string[] = [], applied = '', target = '', curved = false, redraw: (() => void) | null = null;
  const paint = (layer: string, name: string, value: unknown): void => {
    if (!map.getLayer(layer)) return;
    const key = `${layer}|${name}`;
    if (!before.has(key)) before.set(key, map.getPaintProperty(layer, name as never));
    map.setPaintProperty(layer, name as never, value as never);
  };
  const addLine = (id: string, under: string, paintProps: Record<string, unknown>): void => {
    map.addLayer({ id, type: 'line', source: 'polities', 'source-layer': 'polities', filter: host.polityFilter(), layout: { 'line-join': 'round' }, paint: paintProps as never }, map.getLayer(under) ? under : undefined);
    added.push(id);
  };

  function revert(): void {
    for (const id of added) if (map.getLayer(id)) map.removeLayer(id);
    added = [];
    redraw = null;
    for (const id of pictures) if (map.hasImage(id)) map.removeImage(id);
    pictures = [];
    for (const [key, value] of before) {
      const [layer, name] = key.split('|');
      if (map.getLayer(layer)) map.setPaintProperty(layer, name as never, value as never);
    }
    before.clear();
    if (map.getLayer('painted-places')) map.setLayoutProperty('painted-places', 'visibility', 'visible');
    if (curved) { (map.getSource('societies') as GeoJSONSource).setData(host.societies()); curved = false; }
    clouds.hide();
    delete document.body.dataset.skin;
  }

  const dress: Record<SkinId, () => void> = {
    classic: () => {},
    // The Command-style map (mockup Polities B): colour over the painted land, a light band inside each border.
    painted: () => {
      host.painted(true);
      if (map.getLayer('painted-places')) map.setLayoutProperty('painted-places', 'visibility', 'none');
      paint('polity-fill', 'fill-opacity', 0.68);
      paint('polity-line', 'line-color', '#141018'); paint('polity-line', 'line-opacity', 0.85); paint('polity-line', 'line-dasharray', [1, 0]);
      paint('polity-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 1, 0.6, 4, 1.4, 9, 2.6]);
      paint('polity-realm-casing', 'line-opacity', 0); paint('polity-realm-line', 'line-dasharray', [1, 0]);
      addLine('skin-band', 'polity-line', {
        'line-color': '#f0c55e', 'line-opacity': 0.8, 'line-blur': 2.5,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 2, 4, 6, 9, 12], 'line-offset': ['interpolate', ['linear'], ['zoom'], 1, 1, 4, 3, 9, 6],
      });
    },
    // The engraved atlas (mockup Polities A): parchment, pale sea, a band of each realm's colour inside its border.
    atlas: () => {
      paint('sea', 'background-color', '#dbe9ea'); paint('land-fill', 'fill-color', '#fbf8ef'); paint('land-fill', 'fill-opacity', 1);
      paint('lake-fill', 'fill-color', '#dbe9ea'); paint('lake-line', 'line-color', '#4a8496'); paint('river-line', 'line-color', '#4a8496'); paint('river-line', 'line-opacity', 0.7);
      paint('land-coast', 'line-color', '#2f4d58'); paint('land-coast', 'line-opacity', 1);
      paint('polity-fill', 'fill-opacity', 0.2);
      paint('polity-line', 'line-color', '#4b3b34'); paint('polity-line', 'line-opacity', 0.9); paint('polity-line', 'line-dasharray', [5, 2, 1, 2]);
      paint('polity-realm-casing', 'line-opacity', 0); paint('polity-realm-line', 'line-color', '#2b2422');
      addLine('skin-band', 'polity-line', {
        'line-color': ['get', 'c'], 'line-opacity': 0.62,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 3, 4, 8, 9, 14], 'line-offset': ['interpolate', ['linear'], ['zoom'], 1, 1.5, 4, 4, 9, 7],
      });
    },
    // Peoples B, after the owner's note (26 Dec 2026): soft clouds of colour that overlap and have no edge, like the
    // region maps of a DNA test. The clouds are drawn by src/clouds.ts; the plain fill stays, unseen, for highlights.
    watercolour: () => {
      paint('sea', 'background-color', '#d5e3ea'); paint('land-fill', 'fill-color', '#f7f5f0'); paint('land-fill', 'fill-opacity', 1);
      paint('lake-fill', 'fill-color', '#d5e3ea'); paint('river-line', 'line-opacity', 0.2); paint('land-coast', 'line-color', '#8d9ba3'); paint('land-coast', 'line-opacity', 0.7);
      for (const id of ['civilization-casing', 'civilization-line']) paint(id, 'line-opacity', 0);
      paint('civilization-fill', 'fill-opacity', 0);
      clouds.show(host.peoples()); redraw = () => clouds.show(host.peoples());
    },
    // Societies B: a transit map. Curved lines cased in white over the faint area paints.
    transit: () => {
      paint('sea', 'background-color', '#dcebf3'); paint('land-fill', 'fill-color', '#ffffff'); paint('land-fill', 'fill-opacity', 1);
      paint('lake-fill', 'fill-color', '#dcebf3'); paint('lake-line', 'line-color', '#bcd2de'); paint('river-line', 'line-opacity', 0.25);
      paint('land-coast', 'line-color', '#9fbccd');
      paint('ctrl-fill', 'fill-opacity', ['*', 0.55, ['to-number', ['coalesce', ['feature-state', 'ctrlOp'], 0]]]);
      paint('soc-zone-fill', 'fill-opacity', 0.2); paint('soc-zone-line', 'line-opacity', 0.35);
      paint('soc-route-casing', 'line-color', '#ffffff'); paint('soc-route-casing', 'line-opacity', 1);
      paint('soc-route-casing', 'line-width', ['interpolate', ['linear'], ['zoom'], 1, 4.5, 5, 9, 9, 13]);
      for (const id of ['soc-route', 'soc-route-sea']) paint(id, 'line-width', ['interpolate', ['linear'], ['zoom'], 1, 2.4, 5, 5.2, 9, 8]);
      paint('soc-node', 'circle-color', '#ffffff'); paint('soc-node', 'circle-stroke-color', '#15202b');
      paint('soc-node', 'circle-stroke-width', ['interpolate', ['linear'], ['zoom'], 1, 1.4, 6, 3]);
      const real = host.societies();
      (map.getSource('societies') as GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features: real.features.map((f) => (f.geometry?.type === 'LineString' && f.properties?.t === 'r' ? { ...f, geometry: { type: 'LineString' as const, coordinates: curve(f.geometry.coordinates) } } : f)),
      });
      curved = true;
    },
    // Worldviews A, used for ideologies: saturated panes, heavy lead, a lit edge inside each pane.
    glass: () => {
      if (!map.hasImage('skin-lead')) map.addImage('skin-lead', lead(), { pixelRatio: 2 });
      paint('sea', 'background-color', '#0e2444'); paint('land-fill', 'fill-color', '#2a2a3a'); paint('lake-fill', 'fill-color', '#0e2444');
      paint('river-line', 'line-opacity', 0); paint('land-coast', 'line-color', '#080a12'); paint('land-coast', 'line-width', 4);
      paint('ideo-fill', 'fill-color', ['to-color', ['coalesce', ['feature-state', 'ideoGlass'], '#4a4d63']]);
      paint('ideo-fill', 'fill-opacity', ['case', ['>', ['to-number', ['coalesce', ['feature-state', 'ideoOp'], 0]], 0], 1, 0]);
      addLine('skin-glow', 'ideo-line', {
        'line-color': '#fff4d6', 'line-opacity': 0.35, 'line-blur': 7,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 3, 4, 10, 9, 22], 'line-offset': ['interpolate', ['linear'], ['zoom'], 1, 1.5, 4, 5, 9, 11],
      });
      map.addLayer({ id: 'skin-lead', type: 'fill', source: 'polities', 'source-layer': 'polities', filter: host.polityFilter(), paint: { 'fill-pattern': 'skin-lead' } }, map.getLayer('ideo-line') ? 'ideo-line' : undefined);
      added.push('skin-lead');
      paint('ideo-line', 'line-color', '#080a12'); paint('ideo-line', 'line-opacity', 1);
      paint('ideo-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 1, 1.4, 4, 3.6, 9, 6]);
    },
    // Ideologies A (mockup), used for worldviews: each class in its own colour with its own printed mark, so the
    // classes can be told apart without colour. A pattern cannot follow feature state, so each class is a layer
    // that takes the shapes of this year in that class (refresh() sets them again as the year moves).
    prints: () => {
      const lens = target === 'worldviews' ? 'world' : 'ideo', fill = `${lens}-fill`, line = `${lens}-line`;
      paint('sea', 'background-color', '#f4efe4'); paint('land-fill', 'fill-color', '#e6dfcf'); paint('land-fill', 'fill-opacity', 1);
      paint('lake-fill', 'fill-color', '#f4efe4'); paint('river-line', 'line-opacity', 0); paint('land-coast', 'line-color', '#6b6254');
      paint(fill, 'fill-opacity', 0);
      paint(line, 'line-color', '#f4efe4'); paint(line, 'line-opacity', 1);
      paint(line, 'line-width', ['interpolate', ['linear'], ['zoom'], 1, 1, 4, 2.2, 9, 3.6]);
      const { order } = host.classes(target);
      order.forEach((theme, i) => {
        const id = `skin-print-${i}`;
        map.addImage(id, printed(theme.colour, i + Math.floor(i / 7)), { pixelRatio: 2 });
        pictures.push(id);
        map.addLayer({ id: `skin-print-${i}`, type: 'fill', source: 'polities', 'source-layer': 'polities', filter: ['==', ['get', 'k'], -1], paint: { 'fill-pattern': id, 'fill-opacity': theme.id === 'unclassified' ? 0.4 : 0.92 } }, map.getLayer(line) ? line : undefined);
        added.push(`skin-print-${i}`);
      });
      redraw = (): void => {
        const { order: all, of } = host.classes(target), byClass = new Map<string, number[]>();
        for (const [k, id] of of) (byClass.get(id) ?? byClass.set(id, []).get(id)!).push(k);
        all.forEach((theme, i) => {
          if (!map.getLayer(`skin-print-${i}`)) return;
          const keys = byClass.get(theme.id) ?? [];
          map.setFilter(`skin-print-${i}`, (keys.length ? ['all', host.polityFilter(), ['in', ['get', 'k'], ['literal', keys]]] : ['==', ['get', 'k'], -1]) as FilterSpecification);
        });
      };
      redraw();
    },
  };

  function choices(): { id: SkinId; name: string }[] { return STYLES[target] ?? []; }
  function chosen(): SkinId {
    let kept: string | null = null;
    try { kept = localStorage.getItem(`uob-style-${target}`); } catch { /* private browsing */ }
    return choices().find((c) => c.id === kept)?.id ?? choices()[0]?.id ?? 'classic';
  }
  function chooser(): void {
    const list = choices();
    bar.hidden = list.length < 2;
    rail();
    if (bar.hidden) return;
    const current = chosen();
    const lens = target, name = lens[0].toUpperCase() + lens.slice(1);
    bar.innerHTML = `<span>Style of ${target === 'grand' ? 'Strategy' : name}</span>${list.map((c) => `<button type="button" data-skin="${c.id}" aria-pressed="${c.id === current}">${thumb(lens, c.id)}${c.name}</button>`).join('')}`;
  }
  /** A small picture of a lens drawn a given way (public/ui/styles, taken from the map itself). */
  function thumb(lens: string, style: SkinId): string { return `<img src="${import.meta.env.BASE_URL}ui/styles/${lens}-${style}.jpg" alt="" width="72" height="62">`; }
  /** Each lens button in the left rail shows the way that lens is set to be drawn. */
  function rail(): void {
    for (const button of document.querySelectorAll<HTMLElement>('#lens-list .lens-btn[data-lens]')) {
      const lens = button.dataset.lens!;
      let kept: string | null = null;
      try { kept = localStorage.getItem(`uob-style-${lens}`); } catch { /* private browsing */ }
      const style = (STYLES[lens]?.find((c) => c.id === kept) ?? STYLES[lens]?.[0])?.id ?? 'classic';
      let img = button.querySelector('img');
      if (!img) { button.insertAdjacentHTML('afterbegin', thumb(lens, style)); img = button.querySelector('img')!; }
      const src = `${import.meta.env.BASE_URL}ui/styles/${lens}-${style}.jpg`;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    }
  }
  /** The year moved or the classes changed: let a style that follows them draw them again. */
  function refresh(): void { redraw?.(); }
  /** Take the style off, before something else restyles the map (a mode or lens change). */
  function off(): void {
    const wasPainted = applied.endsWith('|painted');
    revert();
    applied = '';
    // Only take the painted world away if a style put it there.
    if (wasPainted && host.mode() !== 'world') host.painted(false);
  }
  let hand = PLAIN_FACE;
  /** The names in the face of this lens and style, at once and again when its file is in. */
  function letter(next: Face): void {
    if (next === hand) return;
    hand = next;
    const set = (): void => { if (hand === next) { setFace(next); host.letters(); } }, css = document.body.style;
    css.setProperty('--face', next.family); css.setProperty('--face-weight', String(next.weight)); css.setProperty('--face-style', next.italic ? 'italic' : 'normal');
    css.setProperty('--face-case', next.upper ? 'uppercase' : 'none'); css.setProperty('--face-wide', `${next.wide ?? 0}em`);
    set();
    void document.fonts.load(`${next.italic ? 'italic ' : ''}${next.weight} 16px ${next.family.split(',')[0]}`, 'Aé').then(set, () => {});
  }
  /** Draw the map as the mode and lens now ask. */
  function sync(): void {
    const mode = host.mode();
    target = mode === 'grand' ? 'grand' : mode === 'learn' ? host.lens() : '';
    const skin = choices().length ? chosen() : 'classic', wanted = `${target}|${skin}`;
    chooser();
    letter(FACES[wanted] ?? PLAIN_FACE);
    if (wanted === applied) return;
    off();
    applied = wanted;
    if (skin === 'classic') return;
    document.body.dataset.skin = skin;
    dress[skin]();
  }

  bar.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-skin]');
    if (!button) return;
    try { localStorage.setItem(`uob-style-${target}`, button.dataset.skin!); } catch { /* not remembered */ }
    sync();
  });
  rail();
  return { sync, off, refresh };
}
