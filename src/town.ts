/**
 * Layer test (owner, 23 Dec 2026): Moorpark, California on the map, so each mode holds the same place. The
 * streets come from the same OpenStreetMap snapshot as the Street and Text town (data/build-moorpark.mjs).
 */
import * as maplibregl from 'maplibre-gl';

export const TOWN: [number, number] = [-118.8815, 34.2855];
const CLOSE = 10.5;

export function initTown(map: maplibregl.Map, base: string): void {
  map.addSource('town', { type: 'geojson', data: `${base}data/moorpark.geojson` });
  const only = (kind: string): maplibregl.ExpressionSpecification => ['==', ['get', 'k'], kind];
  const layer = (id: string, spec: Record<string, unknown>): void => { map.addLayer({ id, source: 'town', minzoom: CLOSE, ...spec } as maplibregl.LayerSpecification); };
  layer('town-green', { type: 'fill', filter: only('green'), paint: { 'fill-color': '#8fae6b' } });
  layer('town-stream', { type: 'line', filter: only('stream'), paint: { 'line-color': '#5f8fb0', 'line-width': 2 } });
  for (const [id, kind, color, width] of [['town-path', 'path', '#d9d2bd', 1], ['town-road', 'road', '#f4efe2', 2.5], ['town-major', 'major', '#f0d48a', 4]] as const) {
    layer(id, { type: 'line', filter: only(kind), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], CLOSE, width * 0.3, 15, width * 2] } });
  }
  layer('town-building', { type: 'fill', minzoom: 12.5, filter: only('building'), paint: { 'fill-color': '#c9b9a2', 'fill-outline-color': '#8a7a66' } });

  const name = document.createElement('button');
  name.type = 'button'; name.className = 'town-name'; name.textContent = 'Moorpark';
  name.addEventListener('click', (e) => { e.stopPropagation(); map.easeTo({ center: TOWN, zoom: 13, duration: 700 }); });
  new maplibregl.Marker({ element: name, anchor: 'bottom' }).setLngLat(TOWN).addTo(map);

  // The licence asks for the credit wherever the streets are drawn.
  const credit = document.createElement('a');
  credit.className = 'town-credit'; credit.href = 'https://www.openstreetmap.org/copyright';
  credit.target = '_blank'; credit.rel = 'noopener noreferrer'; credit.textContent = 'Moorpark streets © OpenStreetMap contributors';
  map.getContainer().append(credit);
  const show = (): void => { credit.hidden = map.getZoom() < CLOSE; };
  map.on('zoom', show);
  show();
}
