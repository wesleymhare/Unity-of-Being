/**
 * The mini map at the bottom right (mockup H, docs/MOCKUPS.md): the same lens and style as the main map, seen from
 * further out, with a frame round what is on screen. Click or drag on it to go there.
 */
import * as maplibregl from 'maplibre-gl';
import type { Map as MapLibre, StyleSpecification } from 'maplibre-gl';

export function initOverview(main: MapLibre): void {
  const box = document.createElement('div'), pane = document.createElement('div'), frame = document.createElement('i');
  box.id = 'overview'; box.setAttribute('aria-label', 'Overview map: click to go there'); box.append(pane, frame);
  const fold = document.createElement('button'), KEY = 'uob-overview-shut';
  fold.type = 'button';
  const shut = (on: boolean): void => {
    document.body.classList.toggle('overview-shut', on);
    fold.textContent = on ? '+' : '−'; fold.title = on ? 'Show the mini map' : 'Hide the mini map'; fold.setAttribute('aria-label', fold.title);
  };
  let kept: string | null = null;
  try { kept = localStorage.getItem(KEY); } catch { /* private browsing */ }
  shut(kept === '1'); box.append(fold);
  fold.addEventListener('pointerdown', (event) => event.stopPropagation());
  fold.addEventListener('click', () => { const on = !document.body.classList.contains('overview-shut'); shut(on); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* not kept */ } });
  document.body.append(box);
  const small = new maplibregl.Map({ container: pane, style: { version: 8, sources: {}, layers: [] }, center: main.getCenter(), zoom: 0, interactive: false, attributionControl: false, renderWorldCopies: true });
  // Patterns a style has added to the main map are borrowed as the small one asks for them.
  small.setMissingStyleImageResolver((id) => {
    const image = main.getImage(id);
    if (image && !small.hasImage(id)) small.addImage(id, image.data, { pixelRatio: image.pixelRatio });
  });

  const place = (): void => {
    if (!pane.offsetWidth) return;
    small.jumpTo({ center: main.getCenter(), zoom: Math.max(0, main.getZoom() - 2.6) });
    const bounds = main.getBounds(), a = small.project(bounds.getNorthWest()), b = small.project(bounds.getSouthEast());
    Object.assign(frame.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${Math.max(6, b.x - a.x)}px`, height: `${Math.max(6, b.y - a.y)}px` });
  };
  let drawn = '', wait = 0;
  const copy = (): void => {
    if (!pane.offsetWidth) return;
    const style = main.getStyle() as StyleSpecification;
    // Names would be unreadable this small.
    const layers = style.layers.filter((layer) => layer.type !== 'symbol' && (layer.type as string) !== 'custom');
    const wanted = JSON.stringify(layers);
    if (wanted === drawn) return;
    drawn = wanted;
    small.setStyle({ ...style, layers });
  };
  const soon = (): void => { window.clearTimeout(wait); wait = window.setTimeout(() => { small.resize(); copy(); place(); }, 250); };
  main.on('move', place);
  main.on('idle', soon);
  new ResizeObserver(soon).observe(box);
  const go = (event: PointerEvent): void => {
    const rect = box.getBoundingClientRect();
    main.jumpTo({ center: small.unproject([event.clientX - rect.left, event.clientY - rect.top]) });
  };
  box.addEventListener('pointerdown', (event) => { box.setPointerCapture(event.pointerId); go(event); });
  box.addEventListener('pointermove', (event) => { if (box.hasPointerCapture(event.pointerId)) go(event); });
  soon();
}
