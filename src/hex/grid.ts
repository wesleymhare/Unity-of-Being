/**
 * The hex board's grid (docs/TILES.md). Pointy-top hexagons laid out regularly on Web Mercator, the
 * projection the map is drawn in, so every hex looks the same on screen. The price: a hex covers less
 * ground towards the poles (about 63 km across at the equator, 48 km at 40 degrees, 31 km at 60), so
 * anything counted per hex uses its real area (rowKm2).
 *
 * Indexing is "odd-r" offset: index = row * COLS + col, odd rows shifted half a hex east. Columns wrap
 * around the date line. Erasable TypeScript only, so the Node build scripts import this file directly.
 */
export const COLS = 640;
export const LAT_N = 75;
export const LAT_S = -57;

const RAD = Math.PI / 180;
/** Width of a hex (flat side to flat side) and its circumradius, in Mercator units (world = 1 x 1). */
export const HEX_W = 1 / COLS;
export const HEX_R = HEX_W / Math.sqrt(3);
export const ROW_STEP = 1.5 * HEX_R;

export const mercX = (lng: number): number => (lng + 180) / 360;
export const mercY = (lat: number): number => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / (2 * Math.PI);
export const lngOf = (x: number): number => x * 360 - 180;
export const latOf = (y: number): number => (2 * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - Math.PI / 2) / RAD;

export const Y0 = mercY(LAT_N);
export const ROWS = Math.ceil((mercY(LAT_S) - Y0) / ROW_STEP) + 1;
export const CELLS = COLS * ROWS;

const EARTH_KM = 40075.017;
/** Latitude of each row's centre, and the ground area of one hex in that row (km²). */
export const rowLat = Array.from({ length: ROWS }, (_, row) => latOf(Y0 + row * ROW_STEP));
export const rowKm2 = rowLat.map((lat) => {
  const km = EARTH_KM * Math.cos(lat * RAD);
  return ((3 * Math.sqrt(3)) / 2) * (HEX_R * km) ** 2;
});

/** Centre of a hex in Mercator units. */
export function centerXY(i: number): [number, number] {
  const row = Math.floor(i / COLS), col = i % COLS;
  return [(col + 0.5 + 0.5 * (row & 1)) * HEX_W, Y0 + row * ROW_STEP];
}
export function centerLngLat(i: number): [number, number] {
  const [x, y] = centerXY(i);
  return [lngOf(x), latOf(y)];
}

/** The hex containing a Mercator point, or -1 outside the board's latitudes. */
export function hexAtXY(x: number, y: number): number {
  const rf = (y - Y0) / ROW_STEP;
  const qf = (x - 0.5 * HEX_W) / HEX_W - rf / 2;
  const sf = -qf - rf;
  let q = Math.round(qf), r = Math.round(rf), s = Math.round(sf);
  const dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s - sf);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  if (r < 0 || r >= ROWS) return -1;
  const col = (((q + (r - (r & 1)) / 2) % COLS) + COLS) % COLS;
  return r * COLS + col;
}
export const hexAt = (lng: number, lat: number): number =>
  lat > 85 || lat < -85 ? -1 : hexAtXY(((mercX(lng) % 1) + 1) % 1, mercY(lat));

const EVEN: [number, number][] = [[1, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]];
const ODD: [number, number][] = [[1, 0], [-1, 0], [1, -1], [0, -1], [1, 1], [0, 1]];
/** Calls visit for each of the (up to six) neighbours; columns wrap, rows stop at the board's edge. */
export function neighbours(i: number, visit: (j: number) => void): void {
  const row = Math.floor(i / COLS), col = i % COLS;
  for (const [dc, dr] of row & 1 ? ODD : EVEN) {
    const r = row + dr;
    if (r < 0 || r >= ROWS) continue;
    visit(r * COLS + ((col + dc + COLS) % COLS));
  }
}

/** Hex distance between two cells (columns wrap). */
export function hexDistance(a: number, b: number): number {
  const ra = Math.floor(a / COLS), rb = Math.floor(b / COLS);
  const qa = (a % COLS) - (ra - (ra & 1)) / 2, qb = (b % COLS) - (rb - (rb & 1)) / 2;
  let dq = qa - qb;
  const dr = ra - rb;
  // Try the wrapped alternatives too.
  let best = Infinity;
  for (const shift of [0, COLS, -COLS]) {
    dq = qa - qb + shift;
    best = Math.min(best, (Math.abs(dq) + Math.abs(dr) + Math.abs(-dq - dr)) / 2);
  }
  return best;
}

/** The hexagon's outline as a closed [lng, lat] ring. A hex straddling the date line keeps
 *  continuous longitudes (some just past 180), which MapLibre draws correctly. */
export function ring(i: number, scale = 1): number[][] {
  const [cx, cy] = centerXY(i);
  const out: number[][] = [];
  for (let k = 0; k <= 6; k++) {
    const angle = ((60 * (k % 6) - 30) * Math.PI) / 180;
    const x = cx + HEX_R * scale * Math.cos(angle), y = cy + HEX_R * scale * Math.sin(angle);
    out.push([Math.round(lngOf(x) * 1e4) / 1e4, Math.round(latOf(y) * 1e4) / 1e4]);
  }
  return out;
}

/** The two corners of the edge between hex i and its neighbour in direction d (0..5, the
 *  order neighbours() visits). Used to draw borders along hex edges. */
const EDGE_CORNERS: [number, number][] = [[0, 1], [3, 4], [5, 0], [4, 5], [1, 2], [2, 3]];
export function edge(i: number, d: number): [number[], number[]] {
  const [cx, cy] = centerXY(i);
  const corner = (k: number): number[] => {
    const angle = ((60 * k - 30) * Math.PI) / 180;
    return [Math.round(lngOf(cx + HEX_R * Math.cos(angle)) * 1e4) / 1e4, Math.round(latOf(cy + HEX_R * Math.sin(angle)) * 1e4) / 1e4];
  };
  const [a, b] = EDGE_CORNERS[d];
  return [corner(a), corner(b)];
}

/** Writes each hex index covered by a polygon (centre inside; rings in [lng, lat], outer then holes). */
export function fillPolygon(rings: number[][][], paint: (i: number) => void): void {
  const edges: [number, number, number, number][] = [];
  let top = Infinity, bottom = -Infinity;
  for (const r of rings) {
    for (let k = 0; k < r.length; k++) {
      const a = r[k], b = r[(k + 1) % r.length];
      const ay = mercY(Math.max(-85, Math.min(85, a[1]))), by = mercY(Math.max(-85, Math.min(85, b[1])));
      if (ay === by) continue;
      const ax = (a[0] + 180) / 360, bx = (b[0] + 180) / 360;
      edges.push(ay < by ? [ax, ay, bx, by] : [bx, by, ax, ay]);
      top = Math.min(top, ay, by);
      bottom = Math.max(bottom, ay, by);
    }
  }
  const first = Math.max(0, Math.ceil((top - Y0) / ROW_STEP)), last = Math.min(ROWS - 1, Math.floor((bottom - Y0) / ROW_STEP));
  const xs: number[] = [];
  for (let row = first; row <= last; row++) {
    const y = Y0 + row * ROW_STEP, shift = 0.5 * (row & 1);
    xs.length = 0;
    for (const [ax, ay, bx, by] of edges) if (y >= ay && y < by) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.ceil(xs[k] / HEX_W - 0.5 - shift), to = xs[k + 1] / HEX_W - 0.5 - shift;
      for (let col = from; col < to; col++) paint(row * COLS + (((col % COLS) + COLS) % COLS));
    }
  }
}
