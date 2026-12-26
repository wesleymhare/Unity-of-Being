/**
 * Peoples as clouds of colour (owner, 26 Dec 2026: "make the watercolor style of peoples look like ancestry.com ancestry
 * clouds"): each people is a soft, see-through shape with no edge, deeper towards its middle, and where two overlap both
 * show. The map cannot blur a filled shape, so they are drawn on a small canvas that lies on the map under the coast,
 * drawn again whenever the map comes to rest.
 */
import type { CanvasSource, Map as MapLibre } from 'maplibre-gl';

export interface Cloud { n: string; c: string; lv: number; lx: number; ly: number; /** Its colour was chosen in the editor, and stays as it is. */ own: boolean; polys: number[][][][] }
/** Canvas pixels across; it covers the screen and half as much again, so a drag does not run off it. */
const WIDE = 760, ROOM = 0.25, AWAY = 4000;
/** Each pass: how far the shape is drawn in towards its middle, its blur in screen pixels, how strong it is. */
const PASSES: [number, number, number][] = [[1, 24, 0.24], [0.94, 11, 0.24], [0.7, 14, 0.28], [0.42, 14, 0.32]];

const mercY = (lat: number): number => { const s = Math.sin((Math.max(-84, Math.min(84, lat)) * Math.PI) / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
/**
 * A cloud's own colour. Peoples of one family share theirs on the map, which would melt into a single cloud here, so
 * each turns a few steps away round the colour wheel, always the same way for the same people.
 */
function tone(c: Cloud): string {
  if (c.own) return c.c;
  const n = parseInt(c.c.slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255), top = Math.max(r, g, b), low = Math.min(r, g, b), d = top - low || 1;
  const hue = 60 * (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4), salt = [...c.n].reduce((h, x) => (Math.imul(h, 31) + x.charCodeAt(0)) >>> 0, 7);
  return `hsl(${Math.round(hue + ((salt % 7) - 3) * 38)} ${46 + (salt % 3) * 7}% ${43 + (salt % 4) * 4}%)`;
}

export function initClouds(map: MapLibre): { show(list: Cloud[]): void; hide(): void } {
  let canvas: HTMLCanvasElement | null = null, list: Cloud[] = [], on = false, frame = 0;
  function draw(): void {
    if (!on || !canvas) return;
    const b = map.getBounds(), w = b.getEast() - b.getWest(), top = mercY(b.getNorth()), low = mercY(b.getSouth());
    const west = Math.max(-180, b.getWest() - w * ROOM), east = Math.min(180, b.getEast() + w * ROOM), north = Math.max(mercY(84), top - (low - top) * ROOM), south = Math.min(mercY(-84), low + (low - top) * ROOM);
    if (!(east > west) || !(south > north)) return;
    const k = WIDE / (east - west), high = Math.max(8, Math.min(1400, Math.round((south - north) * 360 * k)));
    canvas.width = WIDE; canvas.height = high;
    const g = canvas.getContext('2d')!, pixel = (k * w) / map.getCanvas().clientWidth, near = map.getZoom() >= 3.6;
    const x = (lng: number): number => (lng - west) * k, y = (lat: number): number => ((mercY(lat) - north) * high) / (south - north);
    for (const cloud of [...list].sort((p, q) => p.lv - q.lv)) {
      // Far out the peoples; close in the local ones, over a breath of the peoples they belong to.
      if (near ? cloud.lv === 1 : cloud.lv === 3) continue;
      const polys = cloud.polys.map((poly) => (poly[0] ?? []).map(([a, c]) => [x(a), y(c)])).filter((ring) => ring.length > 2 && ring.some((p) => p[0] > -60 && p[0] < WIDE + 60) && ring.some((p) => p[1] > -60 && p[1] < high + 60));
      if (!polys.length) continue;
      const colour = tone(cloud), faint = cloud.lv === 1 ? 0.3 : near && cloud.lv === 2 ? 0.5 : 1;
      const wide = Math.max(...polys.map((r) => Math.max(...r.map((p) => p[0])) - Math.min(...r.map((p) => p[0])))) / pixel, soft = Math.max(0.35, Math.min(1, wide / 130));
      for (const [size, blur, strong] of PASSES) {
        g.save();
        // Only the shadow lands on the canvas: a shape drawn far off to the side throws it here, already blurred.
        g.shadowColor = colour; g.shadowBlur = blur * soft * pixel * 2; g.shadowOffsetX = AWAY; g.globalAlpha = strong * faint; g.fillStyle = '#000';
        g.beginPath();
        for (const ring of polys) {
          const [mx, my] = ring.reduce(([a, c], p) => [a + p[0] / ring.length, c + p[1] / ring.length], [0, 0]);
          ring.forEach((p, i) => { const px = mx + (p[0] - mx) * size - AWAY, py = my + (p[1] - my) * size; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
          g.closePath();
        }
        g.fill('evenodd'); g.restore();
      }
    }
    const lat = (m: number): number => (Math.atan(Math.sinh(Math.PI * (1 - 2 * m))) * 180) / Math.PI, source = map.getSource('clouds') as CanvasSource;
    source.setCoordinates([[west, lat(north)], [east, lat(north)], [east, lat(south)], [west, lat(south)]]);
    source.play(); source.pause(); map.triggerRepaint();
  }
  const soon = (): void => { if (on && !frame) frame = requestAnimationFrame(() => { frame = 0; draw(); }); };
  map.on('moveend', soon); map.on('resize', soon);
  return {
    show: (next) => {
      list = next;
      if (!canvas) canvas = Object.assign(document.createElement('canvas'), { width: 8, height: 8 });
      if (!map.getSource('clouds')) {
        map.addSource('clouds', { type: 'canvas', canvas, animate: false, coordinates: [[-10, 10], [10, 10], [10, -10], [-10, -10]] } as never);
        map.addLayer({ id: 'clouds', type: 'raster', source: 'clouds', paint: { 'raster-fade-duration': 0, 'raster-opacity': 0.95 } }, map.getLayer('lake-fill') ? 'lake-fill' : undefined);
      }
      on = true; map.setLayoutProperty('clouds', 'visibility', 'visible'); soon();
    },
    hide: () => { on = false; if (map.getLayer('clouds')) map.setLayoutProperty('clouds', 'visibility', 'none'); },
  };
}
