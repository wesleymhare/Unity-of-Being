/** Draws a World on a canvas as square tiles, with a pan and zoom camera. */
import type { World } from './sim';

const VOID: Rgb = [13, 17, 22];
const WATER: Rgb = [47, 71, 86];
const BARE: Rgb = [150, 150, 135];
const FERTILE: Rgb = [219, 206, 168];
const PLAYER_EDGE: Rgb = [255, 247, 214];
type Rgb = [number, number, number];

const pack = ([r, g, b]: Rgb) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;
const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as Rgb;

export function short(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return String(Math.floor(n));
}

interface Label { id: number; x: number; y: number; tiles: number }

export class View {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly tiles = document.createElement('canvas');
  private readonly tileCtx: CanvasRenderingContext2D;
  private image!: ImageData;
  private pixels!: Uint32Array;
  private world!: World;
  private colours: Rgb[] = [];
  private labels: Label[] = [];
  private dirty = true;
  /** Screen pixels per tile (0 until the canvas has a size to fit), and where tile (0, 0) sits. */
  zoom = 0;
  x = 0;
  y = 0;
  /** Nation picked on the setup screen, drawn with the player's outline. */
  picked = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.tileCtx = this.tiles.getContext('2d') as CanvasRenderingContext2D;
  }

  show(world: World, keepCamera: boolean): void {
    this.world = world;
    this.tiles.width = world.width;
    this.tiles.height = world.height;
    this.image = this.tileCtx.createImageData(world.width, world.height);
    this.pixels = new Uint32Array(this.image.data.buffer);
    this.colours = [BARE, ...world.nations.map((n) => hex(n.colour))];
    this.picked = 0;
    this.paintAll();
    this.updateLabels();
    if (!keepCamera) this.fit();
  }

  fit(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) { this.zoom = 0; return; }
    // Fill the window with the inhabited middle of the map rather than the whole globe's outline.
    this.zoom = Math.max(w / this.world.width, Math.min(h / this.world.height, (w / this.world.width) * 2.4));
    this.x = (w - this.world.width * this.zoom) / 2;
    this.y = (h - this.world.height * this.zoom) / 2;
    // When the map is wider than the window, start over Europe, Africa and Asia, clear of the setup panel.
    if (this.world.width * this.zoom > w * 1.2) this.x = (w > 760 ? (w + 360) / 2 : w / 2) - this.world.width * 0.58 * this.zoom;
    this.dirty = true;
  }

  centreOn(id: number, zoom: number): void {
    const label = this.labels.find((l) => l.id === id);
    if (!label) return;
    this.zoom = Math.max(this.zoom, zoom);
    this.x = this.canvas.clientWidth / 2 - label.x * this.zoom;
    this.y = this.canvas.clientHeight / 2 - label.y * this.zoom;
    this.clamp();
  }

  pan(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
    this.clamp();
  }

  zoomAt(sx: number, sy: number, factor: number): void {
    const next = Math.min(40, Math.max((this.canvas.clientWidth / this.world.width) * 0.7, this.zoom * factor));
    this.x = sx - ((sx - this.x) * next) / this.zoom;
    this.y = sy - ((sy - this.y) * next) / this.zoom;
    this.zoom = next;
    this.clamp();
  }

  private clamp(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const mw = this.world.width * this.zoom, mh = this.world.height * this.zoom;
    this.x = Math.min(w * 0.6, Math.max(w * 0.4 - mw, this.x));
    this.y = Math.min(h * 0.6, Math.max(h * 0.4 - mh, this.y));
    this.dirty = true;
  }

  invalidate(): void { this.dirty = true; }

  /** The tile under a screen point, or -1. */
  tileAt(sx: number, sy: number): number {
    const col = Math.floor((sx - this.x) / this.zoom), row = Math.floor((sy - this.y) / this.zoom);
    if (col < 0 || row < 0 || col >= this.world.width || row >= this.world.height) return -1;
    return row * this.world.width + col;
  }

  private colourOf(i: number): number {
    const w = this.world;
    const terrain = w.terrain[i];
    if (terrain < 0) return pack(VOID);
    if (terrain === 0) return pack(WATER);
    const ground = mix(BARE, FERTILE, (terrain - 1) / 10);
    const id = w.owner[i];
    if (!id) return pack(ground);
    let edge = false;
    w.neighbours(i, (j) => { if (w.terrain[j] > 0 && w.owner[j] !== id) edge = true; });
    if (edge && (id === w.player || id === this.picked)) return pack(PLAYER_EDGE);
    const colour = mix(this.colours[id], ground, 0.12);
    return pack(edge ? mix(colour, VOID, 0.45) : colour);
  }

  paintAll(): void {
    for (let i = 0; i < this.pixels.length; i++) this.pixels[i] = this.colourOf(i);
    this.tileCtx.putImageData(this.image, 0, 0);
    this.dirty = true;
  }

  /** Repaints the tiles the world reports as changed (and their neighbours, whose edges may differ). */
  applyChanges(): void {
    const changed = this.world.changed;
    if (!changed.length) return;
    for (const i of changed) {
      this.pixels[i] = this.colourOf(i);
      this.world.neighbours(i, (j) => { this.pixels[j] = this.colourOf(j); });
    }
    changed.length = 0;
    this.tileCtx.putImageData(this.image, 0, 0);
    this.dirty = true;
  }

  /** Names sit on the owned tile nearest the middle of each nation. */
  updateLabels(): void {
    const w = this.world;
    this.labels = [];
    for (const n of w.nations) {
      if (!n.alive || !n.tiles.size) continue;
      let sx = 0, sy = 0;
      for (const i of n.tiles) { sx += i % w.width; sy += Math.floor(i / w.width); }
      sx /= n.tiles.size;
      sy /= n.tiles.size;
      let best = 0, bestDistance = Infinity;
      for (const i of n.tiles) {
        // Prefer a tile away from the border.
        const d = (i % w.width - sx) ** 2 + (Math.floor(i / w.width) - sy) ** 2 + (n.border.has(i) ? 36 : 0);
        if (d < bestDistance) { best = i; bestDistance = d; }
      }
      this.labels.push({ id: n.id, x: (best % w.width) + 0.5, y: Math.floor(best / w.width) + 0.5, tiles: n.tiles.size });
    }
    this.labels.sort((a, b) => b.tiles - a.tiles);
    this.dirty = true;
  }

  draw(force = false): void {
    const w = this.world;
    if (w && !this.zoom) this.fit();
    if (!w || !this.zoom || (!this.dirty && !force && !w.boats.length)) return;
    this.dirty = false;
    const dpr = window.devicePixelRatio || 1;
    const { clientWidth, clientHeight } = this.canvas;
    const pw = Math.round(clientWidth * dpr), ph = Math.round(clientHeight * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = `rgb(${VOID.join(',')})`;
    ctx.fillRect(0, 0, clientWidth, clientHeight);
    ctx.imageSmoothingEnabled = this.zoom < 1.5;
    ctx.drawImage(this.tiles, this.x, this.y, w.width * this.zoom, w.height * this.zoom);

    const at = (tile: number): [number, number] => [
      this.x + ((tile % w.width) + 0.5) * this.zoom, this.y + (Math.floor(tile / w.width) + 0.5) * this.zoom,
    ];
    for (const [tile] of w.forts) {
      const [x, y] = at(tile);
      const r = Math.max(4, this.zoom * 0.9);
      ctx.fillStyle = '#10161c';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = '#f0dca8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    }
    for (const boat of w.boats) {
      const step = Math.min(boat.path.length - 1, Math.floor(boat.at));
      const mine = boat.owner === w.player;
      ctx.strokeStyle = mine ? 'rgba(255,247,214,0.7)' : 'rgba(232,226,210,0.25)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = step; i < boat.path.length; i += 2) ctx.lineTo(...at(boat.path[i]));
      ctx.lineTo(...at(boat.path[boat.path.length - 1]));
      ctx.stroke();
      ctx.setLineDash([]);
      const [x, y] = at(boat.path[step]);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(3.5, this.zoom * 0.8), 0, Math.PI * 2);
      ctx.fillStyle = w.nation(boat.owner).colour;
      ctx.fill();
      ctx.strokeStyle = mine ? '#fff7d6' : '#10161c';
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const taken: [number, number, number, number][] = [];
    // The player's own name is placed first so that it is never crowded out.
    const order = [...this.labels].sort((a, b) => Number(b.id === (w.player || this.picked)) - Number(a.id === (w.player || this.picked)));
    for (const label of order) {
      const important = label.id === (w.player || this.picked);
      let size = Math.min(26, Math.sqrt(label.tiles) * this.zoom * 0.16);
      if (size < 9 && !important) continue;
      size = Math.max(11, size);
      const n = w.nation(label.id);
      const x = this.x + label.x * this.zoom, y = this.y + label.y * this.zoom;
      if (x < -100 || y < -30 || x > clientWidth + 100 || y > clientHeight + 30) continue;
      ctx.font = `600 ${size}px system-ui, sans-serif`;
      const half = ctx.measureText(n.name).width / 2;
      const box: [number, number, number, number] = [x - half, y - size, x + half, y + size];
      if (!important && taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
      taken.push(box);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(16,22,28,0.85)';
      ctx.fillStyle = important ? '#fff7d6' : '#ece7da';
      ctx.strokeText(n.name, x, y - size * 0.45);
      ctx.fillText(n.name, x, y - size * 0.45);
      ctx.font = `500 ${Math.max(10, size * 0.8)}px system-ui, sans-serif`;
      ctx.strokeText(short(n.troops), x, y + size * 0.55);
      ctx.fillText(short(n.troops), x, y + size * 0.55);
    }
  }
}
