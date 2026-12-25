/**
 * Paints map tiles for the Painted view away from the page, so the map stays responsive (src/painted/view.ts
 * hands out the work). One tile at a time; a tile the map no longer wants is dropped from the queue.
 */
import { loadAtlas, type Atlas } from './geography.ts';
import type { Mark } from './marks.ts';
import { layoutTowns, paintGround, paintPlaces, TOWN_FONT, type Layout } from './render.ts';
import { storyGround, storyPlaces } from './storybook.ts';
import { makeAllStamps, type AllStamps as Stamps } from './variety.ts';
import { finish, LETTERING, PLAIN, type Dress } from './looks.ts';
import { stretch, tileView, townIcon, townScale } from './tile.ts';

/** `year` picks the drained lakes for a ground tile and the cities for a places tile. */
export interface Job { id: number; /** Which version of the hand-painted marks this tile was asked for. */ marks?: number; kind: 'ground' | 'places'; year: number; z: number; x: number; y: number; density: number; /** Look, lettering and roads. */ dress?: Dress }
export type Request = { type: 'start'; base: string } | { type: 'paint'; job: Job } | { type: 'cancel'; id: number } | { type: 'marks'; marks: Mark[] };
export type Reply = { id: number; bitmap: ImageBitmap } | { id: number; error: string };

const STORY_FONT = "'Almendra', 'IM Fell', 'Palatino Linotype', Georgia, serif";
const scope = self as unknown as { postMessage: (message: Reply, transfer?: Transferable[]) => void; fonts?: FontFaceSet; onmessage: ((event: MessageEvent<Request>) => void) | null };

let ready: Promise<{ atlas: Atlas; stamps: Stamps }> | null = null;
let base = '';
/** What people have painted on the world being shown (src/painted/marks.ts). */
let marks: Mark[] = [];
const queue: Job[] = [];
let busy = false;
const layouts = new Map<string, Layout>();

async function load(): Promise<{ atlas: Atlas; stamps: Stamps }> {
  try {
    // Towns in Fell (Storybook's in Almendra), waters in its italic (docs/PAINTED.md, "Lettering and borders").
    const faces = [new FontFace('Almendra', `url(${base}fonts/almendra.woff2)`), new FontFace('IM Fell', `url(${base}fonts/im-fell-english.woff2)`), new FontFace('IM Fell', `url(${base}fonts/im-fell-english-italic.woff2)`, { style: 'italic' })];
    for (const face of await Promise.all(faces.map((f) => f.load()))) scope.fonts?.add(face);
  } catch (error) {
    console.warn('Map font not loaded', error);
  }
  const atlas = await loadAtlas(base);
  return { atlas, stamps: makeAllStamps() };
}

function paint(job: Job, atlas: Atlas, stamps: Stamps): ImageBitmap {
  const view = tileView(job.z, job.x, job.y, job.density), geo = atlas.at(job.year, marks), dress = job.dress ?? PLAIN, letters = LETTERING[dress.names];
  if (job.kind === 'ground') { const ground = (dress.look === 'storybook' ? storyGround : paintGround)(geo, stamps, view); lay(ground, dress, view); return ground.transferToImageBitmap(); }
  const story = dress.look === 'storybook', key = `${job.year}/${job.z}/${dress.names}${story ? '/story' : ''}`;
  let layout = layouts.get(key);
  if (!layout) {
    // Boxes (design pixels) where polity names will sit, which town names avoid.
    const s = stretch(job.z);
    const reserved = atlas.realmNames(job.year, view.world / s).map(([x, y, w, h]): [number, number, number, number] => [x * view.world - w * s, y * view.world - h * s, x * view.world + w * s, y * view.world + h * s]);
    layout = layoutTowns(atlas.towns(job.year, marks), view.world, story ? STORY_FONT : TOWN_FONT, townScale(job.z), reserved, townIcon(job.z), letters);
    if (layouts.size > 24) layouts.delete(layouts.keys().next().value as string);
    layouts.set(key, layout);
  }
  return (story ? storyPlaces : paintPlaces)(geo, stamps, view, layout, { roads: dress.roads, names: dress.names !== 'none', strength: letters.strength, lit: dress.look === 'night', finish: (c) => lay(c, dress, view), year: job.year }).transferToImageBitmap();
}
/** The look goes over the picture before any lettering, so names stay crisp. */
function lay(canvas: OffscreenCanvas, dress: Dress, view: ReturnType<typeof tileView>): void {
  if (dress.look === 'painted' || dress.look === 'storybook') return;
  const g = canvas.getContext('2d')!, picture = g.getImageData(0, 0, canvas.width, canvas.height);
  finish(picture.data, canvas.width, dress.look, view.left, view.top, view.unit);
  g.putImageData(picture, 0, 0);
}

async function work(): Promise<void> {
  if (busy) return;
  busy = true;
  while (queue.length) {
    // Let cancellations arrive between tiles.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const job = queue.shift();
    if (!job) break;
    try {
      ready ??= load();
      const { atlas, stamps } = await ready;
      const bitmap = paint(job, atlas, stamps);
      scope.postMessage({ id: job.id, bitmap }, [bitmap]);
    } catch (error) {
      console.error(error);
      ready = null;
      scope.postMessage({ id: job.id, error: (error as Error).message });
    }
  }
  busy = false;
}

scope.onmessage = ({ data }) => {
  if (data.type === 'start') base = data.base;
  else if (data.type === 'marks') { marks = data.marks; layouts.clear(); }
  else if (data.type === 'cancel') {
    const at = queue.findIndex((job) => job.id === data.id);
    if (at >= 0) queue.splice(at, 1);
  } else {
    queue.push(data.job);
    void work();
  }
};
