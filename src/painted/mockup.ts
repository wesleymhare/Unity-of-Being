/**
 * Painted view mockup page (painted-mockup.html, dev server only): Italy and the Alps in 1500 as one
 * picture, from the same renderer as the app's Painted view. For judging the look.
 */
import { shapeLoader } from '../hex/occupation.ts';
import type { PolityRecord } from '../hex/board-data.ts';
import { loadAtlas, mercX, mercY, toLine } from './geography.ts';
import { layoutTowns, paintGround, paintPlaces, writeName, type View } from './render.ts';
import { makeAllStamps } from './variety.ts';

const BASE = import.meta.env.BASE_URL;
const YEAR = 1500;
const REGION = { west: 4.2, east: 19.4, south: 36.4, north: 48.6 };
const WIDTH = 2200;
const FONT = "'Almendra', 'IM Fell', 'Palatino Linotype', Georgia, serif";
const status = document.getElementById('status')!;
const SEAS = [
  { text: 'The Alps', lng: 10.6, lat: 46.75, size: 34, angle: -0.06 },
  { text: 'Apennines', lng: 13.75, lat: 42.2, size: 22, angle: 0.7 },
  { text: 'Adriatic Sea', lng: 15.4, lat: 43.2, size: 28, angle: 0.62, italic: true },
  { text: 'Tyrrhenian Sea', lng: 11.8, lat: 39.8, size: 30, angle: 0, italic: true },
  { text: 'Ligurian Sea', lng: 8.4, lat: 43.35, size: 21, angle: 0, italic: true },
  { text: 'Ionian Sea', lng: 17.6, lat: 37.7, size: 26, angle: 0, italic: true },
];

interface Realm { name: string; colour: string; size: number; x: number; y: number; path: (world: number) => Path2D }

async function realms(): Promise<Realm[]> {
  const response = await fetch(`${BASE}data/polities-props.json`);
  const records = (await response.json()) as (PolityRecord & { lx: number; ly: number })[];
  const here = records.filter((p) => !p.g && p.s <= YEAR && YEAR <= p.e && p.lx > REGION.west - 4 && p.lx < REGION.east + 4 && p.ly > REGION.south - 4 && p.ly < REGION.north + 4);
  const shapeOf = shapeLoader(BASE);
  const out: Realm[] = [];
  for (const p of here) {
    const shape = (await shapeOf(p.k)) as unknown as unknown[] | undefined;
    if (!shape) continue;
    const multi = (typeof (shape as number[][][])[0]?.[0]?.[0] === 'number' ? [shape] : shape) as [number, number][][][];
    const lines = multi.flat().map(toLine);
    const named = p.lx > REGION.west && p.lx < REGION.east && p.ly > REGION.south && p.ly < REGION.north && p.sz > 0.5;
    out.push({
      name: named ? p.n : '', colour: p.c, size: p.sz, x: mercX(p.lx), y: mercY(p.ly),
      path: (world) => {
        const path = new Path2D();
        for (const line of lines) { for (let i = 0; i < line.pts.length; i += 2) path[i ? 'lineTo' : 'moveTo'](line.pts[i] * world, line.pts[i + 1] * world); path.closePath(); }
        return path;
      },
    });
  }
  return out;
}

async function start(): Promise<void> {
  status.textContent = 'Loading map data…';
  const font = new FontFace('IM Fell', `url(${BASE}reference/lonesome-road/assets/fonts/im-fell-english-latin-400-normal.woff2)`);
  await font.load().then((f) => document.fonts.add(f)).catch((error) => console.warn('Map font not loaded', error));
  const [atlas, powers] = await Promise.all([loadAtlas(BASE), realms()]);
  status.textContent = 'Painting…';
  await new Promise((resolve) => setTimeout(resolve, 30));

  const began = performance.now();
  const world = (WIDTH * 360) / (REGION.east - REGION.west);
  const left = mercX(REGION.west) * world, top = mercY(REGION.north) * world;
  const height = Math.round(mercY(REGION.south) * world - top);
  const view: View = { world, left, top, width: WIDTH, height, unit: 1 };
  const canvas = document.getElementById('map') as HTMLCanvasElement;
  canvas.width = WIDTH; canvas.height = height;
  const stamps = makeAllStamps(), geo = atlas.at(YEAR);
  const ground = paintGround(geo, stamps, view);
  const layout = layoutTowns(atlas.towns(YEAR), world, FONT);
  const boxes = ['labels', 'borders', 'roads'].map((id) => document.getElementById(id) as HTMLInputElement);

  const paint = (): void => {
    const [names, borders, roads] = boxes.map((b) => b.checked);
    const g = canvas.getContext('2d')!;
    g.drawImage(ground, 0, 0);
    // The names layer is part of the places layer; the picture draws polity and sea names on top.
    const places = paintPlaces(geo, stamps, view, layout, { roads, names });
    g.drawImage(places, 0, 0);
    const over = g as unknown as OffscreenCanvasRenderingContext2D;
    g.save(); g.translate(-left, -top);
    if (borders) {
      for (const realm of [...powers].sort((a, b) => b.size - a.size)) {
        const p = realm.path(world);
        g.save(); g.clip(p, 'evenodd'); g.globalAlpha = 0.45; g.strokeStyle = realm.colour; g.lineWidth = 11; g.stroke(p); g.restore();
        g.setLineDash([6, 4]); g.strokeStyle = 'rgba(30,20,10,.65)'; g.lineWidth = 1.2; g.stroke(p); g.setLineDash([]);
      }
    }
    if (names) {
      if (borders) for (const realm of powers) if (realm.name) writeName(over, realm.name, realm.x * world, realm.y * world, Math.max(17, Math.min(34, 12 + Math.sqrt(realm.size) * 8)), FONT, { spacing: 2 });
      for (const n of SEAS) writeName(over, n.text, mercX(n.lng) * world, mercY(n.lat) * world, n.size, FONT, { italic: n.italic, spacing: n.italic ? 3 : 7, angle: n.angle });
    }
    g.restore();
    const vignette = g.createRadialGradient(WIDTH / 2, height / 2, Math.min(WIDTH, height) * 0.4, WIDTH / 2, height / 2, Math.max(WIDTH, height) * 0.75);
    vignette.addColorStop(0, 'rgba(10,22,28,0)'); vignette.addColorStop(1, 'rgba(10,22,28,.34)');
    g.fillStyle = vignette; g.fillRect(0, 0, WIDTH, height);
    g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f4f1e6'; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 7;
    g.font = `small-caps 40px ${FONT}`; g.fillText(`Italy and the Alps, Year ${YEAR}`, WIDTH - 28, height - 48);
    g.font = `small-caps 20px ${FONT}`; g.fillText('Unity of Being', WIDTH - 28, height - 22);
    g.shadowBlur = 0;
  };
  paint();
  for (const box of boxes) box.addEventListener('change', paint);
  status.textContent = `Painted in ${((performance.now() - began) / 1000).toFixed(1)} s`;
  document.body.dataset.ready = '1';
  // ?full shows the painting alone at its own size, for taking a picture of it.
  if (new URLSearchParams(location.search).has('full')) document.body.classList.add('full');
  else view2(canvas);
}

/** Drag to pan, wheel to zoom. */
function view2(canvas: HTMLCanvasElement): void {
  const stage = document.getElementById('stage')!;
  let k = 1, x = 0, y = 0, from: [number, number] | null = null;
  const apply = (): void => { canvas.style.transform = `translate(${x}px, ${y}px) scale(${k})`; };
  const fit = (): void => { k = Math.min(stage.clientWidth / canvas.width, stage.clientHeight / canvas.height); x = (stage.clientWidth - canvas.width * k) / 2; y = (stage.clientHeight - canvas.height * k) / 2; apply(); };
  fit();
  window.addEventListener('resize', fit);
  document.getElementById('fit')!.addEventListener('click', fit);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const box = stage.getBoundingClientRect(), mx = e.clientX - box.left, my = e.clientY - box.top, next = Math.max(0.1, Math.min(2.5, k * Math.exp(-e.deltaY * 0.0015)));
    x = mx - ((mx - x) * next) / k; y = my - ((my - y) * next) / k; k = next; apply();
  }, { passive: false });
  stage.addEventListener('pointerdown', (e) => { from = [e.clientX - x, e.clientY - y]; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (from) { x = e.clientX - from[0]; y = e.clientY - from[1]; apply(); } });
  stage.addEventListener('pointerup', () => { from = null; });
}

start().catch((error) => { console.error(error); status.textContent = `Could not paint: ${(error as Error).message}`; });
