/**
 * Keeps a world to a drawn part of the earth and a span of years (owner, 24 Dec 2026: "a way to confine the space and
 * time of a world in edit mode to keep things the same but disinclide other things outside a drawn area";
 * docs/MODES.md, "Keeping a world small"). Inside, everything stays as it is; outside is covered over in every view,
 * answers no clicks, and cannot be held in a Strategy game. The rules are in src/shared-world.ts.
 */
import type { GeoJSONSource, Map as MapLibre, MapMouseEvent } from 'maplibre-gl';
import { MAX_CORNERS, type Bounds } from './edit.ts';
import { inside, outside, type Ring } from './shared-world.ts';

const LAYERS = ['bounds-mask', 'bounds-line', 'bounds-draw', 'bounds-dot'];
const NOTHING: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export interface BoundsUi {
  /** The limits of the world being shown. */
  show: (next: Bounds | undefined) => void;
  has: (lng: number, lat: number) => boolean;
  /** Returns true when a click was used for drawing, or fell outside. */
  click: (event: MapMouseEvent) => boolean;
  /** Draw a new area: click corners; `done` gets the ring, or null when it was given up. */
  draw: (done: (area: Ring | null) => void, say: (text: string) => void) => void;
  finish: () => void;
  cancel: () => void;
  drawing: () => boolean;
  /** What the screen shows now, as an area. */
  view: () => Ring;
}

export function initBounds(map: MapLibre): BoundsUi {
  let area: Ring | undefined, corners: Ring | null = null, done: ((area: Ring | null) => void) | null = null, say: (text: string) => void = () => {};
  const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
  const round = (x: number, y: number): [number, number] => [Math.round(clamp(x, -180, 180) * 1000) / 1000, Math.round(clamp(y, -85, 85) * 1000) / 1000];

  function addLayers(): void {
    if (map.getSource('bounds')) return;
    map.addSource('bounds', { type: 'geojson', data: NOTHING });
    map.addSource('bounds-draw', { type: 'geojson', data: NOTHING });
    map.addLayer({ id: 'bounds-mask', type: 'fill', source: 'bounds', paint: { 'fill-color': '#12191f', 'fill-opacity': 1, 'fill-antialias': false } });
    map.addLayer({ id: 'bounds-line', type: 'line', source: 'bounds', layout: { 'line-join': 'round' }, paint: { 'line-color': '#c9a45c', 'line-width': 1.6, 'line-opacity': 0.9 } });
    map.addLayer({ id: 'bounds-draw', type: 'line', source: 'bounds-draw', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#ffd98a', 'line-width': 2.2, 'line-dasharray': [2, 1.4] } });
    map.addLayer({ id: 'bounds-dot', type: 'circle', source: 'bounds-draw', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 5, 'circle-color': '#ffd98a', 'circle-stroke-color': '#1a130a', 'circle-stroke-width': 1.5 } });
    // Other views add their layers later; the cover goes back over them.
    map.on('styledata', () => {
      const order = map.getLayersOrder();
      if (order[order.length - 1] !== LAYERS[LAYERS.length - 1]) for (const id of LAYERS) if (map.getLayer(id)) map.moveLayer(id);
    });
  }
  function paint(): void {
    if (!area && !corners && !map.getSource('bounds')) return;
    addLayers();
    (map.getSource('bounds') as GeoJSONSource).setData(area && !corners ? outside(area) : NOTHING);
    const line = corners ?? [];
    (map.getSource('bounds-draw') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [
      ...(line.length > 1 ? [{ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: line.length > 2 ? [...line, line[0]] : line } }] : []),
      ...line.map((p) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: p } })),
    ] });
  }
  const end = (result: Ring | null): void => {
    const tell = done;
    corners = null; done = null; map.getCanvas().style.cursor = '';
    map.doubleClickZoom.enable();
    paint();
    tell?.(result);
  };
  const finish = (): void => {
    if (!corners) return;
    if (corners.length < 3) { say('An area needs at least three corners.'); return; }
    end(corners);
  };
  document.addEventListener('keydown', (event) => {
    if (!corners || event.target instanceof HTMLInputElement) return;
    if (event.key === 'Enter') { event.preventDefault(); finish(); }
    if (event.key === 'Escape') { event.stopImmediatePropagation(); end(null); }
    if (event.key === 'Backspace') { event.preventDefault(); corners.pop(); paint(); }
  }, true);
  map.on('dblclick', () => { if (corners) finish(); });

  return {
    show(next): void { area = next?.area; paint(); },
    has: (lng, lat) => inside(area, lng, lat),
    click(event): boolean {
      if (corners) {
        const p = round(event.lngLat.lng, event.lngLat.lat), last = corners[corners.length - 1];
        // The second press of a double click lands on the corner just made.
        if ((!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1e-3) && corners.length < MAX_CORNERS) corners.push(p);
        say(corners.length < 3 ? 'Click the next corner.' : `${corners.length} corners. Click for more, or press Done.`);
        paint();
        return true;
      }
      return !!area && !inside(area, event.lngLat.lng, event.lngLat.lat);
    },
    draw(then, tell): void { corners = []; done = then; say = tell; map.getCanvas().style.cursor = 'crosshair'; map.doubleClickZoom.disable(); say('Click round the area you want to keep. Backspace takes back a corner.'); paint(); },
    finish,
    cancel: (): void => { if (corners) end(null); },
    drawing: () => !!corners,
    view(): Ring { const b = map.getBounds(); return [round(b.getWest(), b.getSouth()), round(b.getEast(), b.getSouth()), round(b.getEast(), b.getNorth()), round(b.getWest(), b.getNorth())]; },
  };
}
