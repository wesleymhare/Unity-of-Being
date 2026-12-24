/**
 * Hands Painted tiles to the painting workers and replaces a worker that stops answering. A worker that failed
 * to load or died never answers again, which used to leave the map unpainted for good (30 Nov 2026). No DOM, so
 * data/test-painted.mjs can run it.
 */
import type { Mark } from './marks.ts';
import type { Job, Reply, Request } from './worker.ts';

export interface Painter {
  postMessage: (message: Request) => void;
  terminate: () => void;
  onmessage: ((event: MessageEvent<Reply>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

/** How long a painter may stay silent with work in hand, and how often in a row it is started again. */
const STALL_MS = 60000;
const RESTARTS = 2;

export interface PoolOptions {
  count: number;
  create: () => Painter;
  /** The app's base address, absolute. */
  base: string;
  /** Called whenever the work in hand or the pool's health changes. */
  changed: () => void;
  stallMs?: number;
}

export interface Pool {
  paint: (job: Omit<Job, 'id'>, abort: AbortSignal) => Promise<ImageBitmap>;
  /** Tells every painter, and any started later, what is painted on the world by hand. */
  tell: (marks: Mark[]) => void;
  /** Tiles asked for and not yet painted. */
  busy: () => number;
  /** A painter failed repeatedly and nothing has been painted since. */
  broken: () => boolean;
}

export function createPool({ count, create, base, changed, stallMs = STALL_MS }: PoolOptions): Pool {
  const workers: (Painter | undefined)[] = [];
  const waiting = new Map<number, { worker: number; job: Job; done: (reply: Reply) => void }>();
  const load: number[] = new Array<number>(count).fill(0);
  /** Per worker: restarts since it last answered, and the timer that notices it has stopped answering. */
  const restarts: number[] = new Array<number>(count).fill(0);
  const stalls: ReturnType<typeof setTimeout>[] = [];
  let broken = false;
  let marks: Mark[] | null = null;
  let nextId = 1;

  /** (Re)starts the clock on a worker that has work in hand. */
  function watch(index: number): void {
    clearTimeout(stalls[index]);
    if (load[index]) stalls[index] = setTimeout(() => restart(index, 'The painter stopped answering'), stallMs);
  }

  function start(index: number): Painter {
    const worker = create();
    worker.onmessage = ({ data }) => {
      restarts[index] = 0;
      broken = false;
      waiting.get(data.id)?.done(data);
      watch(index);
      changed();
    };
    worker.onerror = (event) => restart(index, event.message || 'The painter could not start');
    worker.postMessage({ type: 'start', base });
    if (marks) worker.postMessage({ type: 'marks', marks });
    workers[index] = worker;
    return worker;
  }

  /** A fresh worker gets the same tiles; after repeated failures they are given up. */
  function restart(index: number, reason: string): void {
    console.error('Painting worker:', reason);
    workers[index]?.terminate();
    workers[index] = undefined;
    const mine = [...waiting.values()].filter((item) => item.worker === index);
    if (++restarts[index] > RESTARTS) {
      // No new worker until another tile is asked for, so a painter that cannot start is not retried endlessly.
      broken = true;
      for (const item of mine) item.done({ id: item.job.id, error: reason });
    } else {
      const worker = start(index);
      for (const item of mine) worker.postMessage({ type: 'paint', job: item.job });
    }
    watch(index);
    changed();
  }

  function paint(job: Omit<Job, 'id'>, abort: AbortSignal): Promise<ImageBitmap> {
    // All of them start together, so each can load the map data while the first tiles are being asked for.
    if (!workers.length) for (let index = 0; index < count; index++) start(index);
    const id = nextId++;
    const index = load.indexOf(Math.min(...load));
    load[index]++;
    return new Promise((resolve, reject) => {
      const finish = (): void => { waiting.delete(id); load[index]--; abort.removeEventListener('abort', cancel); changed(); };
      const cancel = (): void => {
        workers[index]?.postMessage({ type: 'cancel', id });
        finish();
        if (!load[index]) clearTimeout(stalls[index]);
        reject(new DOMException('Tile no longer needed', 'AbortError'));
      };
      const full: Job = { ...job, id };
      waiting.set(id, {
        worker: index,
        job: full,
        done: (reply) => {
          finish();
          if ('bitmap' in reply) resolve(reply.bitmap);
          else reject(new Error(reply.error));
        },
      });
      abort.addEventListener('abort', cancel);
      (workers[index] ?? start(index)).postMessage({ type: 'paint', job: full });
      // Only the first tile of an idle worker starts the clock, so a stream of new requests cannot hold it off.
      if (load[index] === 1) watch(index);
      changed();
    });
  }

  const tell = (next: Mark[]): void => { marks = next; for (const worker of workers) worker?.postMessage({ type: 'marks', marks: next }); };

  return { paint, tell, busy: () => waiting.size, broken: () => broken };
}
