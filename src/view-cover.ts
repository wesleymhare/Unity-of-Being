/**
 * A cover over the map while the Tiles or Painted view fills in (owner, 29 Nov 2026: "when they load they break
 * for a few secs"). Their layers arrive piece by piece (sea before land, painted tiles one at a time), so the
 * view stays hidden until the map has drawn all it asked for. Only the map is covered: the view switch,
 * zoom buttons, legend and timeline stay usable.
 */
import type { Map as MapLibre } from 'maplibre-gl';
import './view-cover.css';

/** Never keep the map hidden longer than this, whatever is still loading. */
const LIMIT_MS = 30000;

let cover: HTMLDivElement | null = null;
let timer = 0;
/** Each show or lift starts a new turn, so a late callback from an earlier one does nothing. */
let turn = 0;

export function liftCover(): void {
  turn++;
  window.clearTimeout(timer);
  cover?.classList.add('hide');
}

export function showCover(map: MapLibre, message: string): void {
  if (!cover) {
    cover = document.createElement('div');
    cover.className = 'view-cover hide';
    cover.setAttribute('role', 'status');
    cover.innerHTML = '<span></span><i aria-hidden="true"></i>';
    map.getContainer().append(cover);
  }
  turn++;
  cover.firstElementChild!.textContent = message;
  cover.classList.remove('hide');
  window.clearTimeout(timer);
  timer = window.setTimeout(liftCover, LIMIT_MS);
}

/** Call once the view's layers are in place: lifts the cover when the map has nothing left to draw, and
 *  whatever else the view waits for is `ready` (it must ask the map to redraw as it gets there). */
export function liftWhenDrawn(map: MapLibre, ready: () => boolean = () => true): void {
  const mine = turn, look = (): void => { if (mine !== turn) return; if (ready()) liftCover(); else map.once('idle', look); };
  map.once('idle', look);
  map.triggerRepaint();
}
