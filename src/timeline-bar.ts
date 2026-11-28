/**
 * The timeline bar (owner choice, 27 Nov 2026: mockup B's dock on top, mockup C's overview and zoom
 * strips below, no event dots). It rearranges the existing controls (play, steps, year label and its
 * editor, speed, the #year range) so src/main.ts keeps driving them, and adds:
 *  - the era name under the year (click: the era's page, as the old carets did),
 *  - an overview strip of every era to scale, with the #year range on it and a bracket over the zoom window,
 *  - a zoom strip (100, 500 or 2,000 years) with ticks, to drag the year finely.
 */
import { HISTORY_ERAS, eraAt } from './history-eras';
import './timeline-bar.css';

const STEP_LABEL: Record<string, string> = { '-100': '«', '-10': '‹', '10': '›', '100': '»' };
const fmt = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);
/** Muted band colour for an era, steady across reloads. */
const bandColour = (i: number): string => `hsl(${(i * 47 + 20) % 360} 26% 33%)`;

export function initTimelineBar(min: number, max: number, go: (year: number) => void): { update: (year: number) => void } {
  const root = document.getElementById('timeline')!;
  const play = document.getElementById('play')!;
  const yearWrap = document.getElementById('year-wrap')!;
  const speed = root.querySelector('.speed') as HTMLElement;
  const slider = document.getElementById('year') as HTMLInputElement;
  const deep = document.getElementById('deep-btn');
  root.classList.add('tb');

  // ---- Dock (B) -----------------------------------------------------------------------------------
  const dock = document.createElement('div');
  dock.className = 'tb-dock';
  const step = (value: string): HTMLButtonElement | null => {
    const b = root.querySelector<HTMLButtonElement>(`.step button[data-step="${value}"]`);
    if (b) { b.textContent = STEP_LABEL[value]; b.classList.add('tb-step'); }
    return b;
  };
  const era = document.createElement('button');
  era.type = 'button'; era.className = 'tb-era'; era.title = 'About this era';
  yearWrap.append(era);
  const zoomSel = document.createElement('select');
  zoomSel.className = 'tb-zoom-sel'; zoomSel.setAttribute('aria-label', 'Zoom strip span');
  for (const [v, t] of [['100', '100 yr'], ['500', '500 yr'], ['2000', '2,000 yr']]) zoomSel.append(new Option(t, v, v === '500', v === '500'));
  const right = document.createElement('div');
  right.className = 'tb-right';
  right.append(speed, zoomSel);
  // Wrappers keep the class "step": src/main.ts wires hold-to-repeat onto `.step button` after this runs.
  const group = (...buttons: (HTMLButtonElement | null)[]): HTMLElement => {
    const g = document.createElement('span'); g.className = 'step tb-steps'; g.setAttribute('role', 'group');
    g.append(...buttons.filter((x): x is HTMLButtonElement => !!x)); return g;
  };
  const back = group(step('-100'), step('-10')), ahead = group(step('10'), step('100'));
  back.setAttribute('aria-label', 'Earlier'); ahead.setAttribute('aria-label', 'Later');
  dock.append(play, back, yearWrap, ahead, right);
  era.addEventListener('click', () => {
    // The era-timeline module owns the era page; its (hidden) marker for the current era opens it.
    root.querySelector<HTMLButtonElement>('.era-marker[data-current]')?.click();
  });

  // ---- Overview (C, top) ----------------------------------------------------------------------------
  const over = document.createElement('div');
  over.className = 'tb-over';
  const bands = document.createElement('div');
  bands.className = 'tb-bands';
  const span = max - min;
  const eras = HISTORY_ERAS.filter((e) => e.end >= min && e.start <= max);
  let cursor = min;
  eras.forEach((e, i) => {
    const s = Math.max(min, e.start), t = Math.min(max, e.end);
    if (s > cursor) { const gap = document.createElement('div'); gap.style.flex = String(s - cursor); gap.className = 'tb-gap'; bands.append(gap); }
    const d = document.createElement('div');
    d.style.flex = String(t - s + 1); d.style.background = bandColour(i); d.title = `${e.label} · ${fmt(e.start)} – ${fmt(e.end)}`;
    bands.append(d);
    cursor = t + 1;
  });
  const bracket = document.createElement('div');
  bracket.className = 'tb-bracket';
  over.append(bands, bracket, slider);
  const overRow = document.createElement('div');
  overRow.className = 'tb-over-row';
  if (deep) overRow.append(deep);
  overRow.append(over);

  // ---- Zoom (C, bottom) -----------------------------------------------------------------------------
  const zoom = document.createElement('div');
  zoom.className = 'tb-zoomstrip';
  zoom.setAttribute('role', 'slider'); zoom.setAttribute('aria-label', 'Year, zoomed'); zoom.tabIndex = -1;
  const inner = document.createElement('div');
  inner.className = 'tb-zoom-inner';
  const knob = document.createElement('div');
  knob.className = 'tb-knob';
  zoom.append(inner, knob);

  root.replaceChildren(dock, overRow, zoom, ...[...root.children].filter((c) => c.classList.contains('controls') || c.classList.contains('step') || c.classList.contains('scrub')));
  // The emptied old rows stay (hidden) so nothing that looks them up breaks.

  let year = Number(slider.value), w0 = min, width = 500, dragging = false, drawnKey = '';
  const locked = (): boolean => slider.disabled;

  function windowFor(y: number): void {
    width = Number(zoomSel.value);
    if (dragging) return;
    if (y < w0 + width * 0.1 || y > w0 + width * 0.9 || drawnKey.split('|')[1] !== String(width)) w0 = Math.round(y - width / 2);
    w0 = Math.max(min, Math.min(max - width, w0));
  }
  function drawZoom(): void {
    const key = `${w0}|${width}`;
    if (key !== drawnKey) {
      drawnKey = key;
      inner.replaceChildren();
      const w1 = w0 + width;
      eras.forEach((e, i) => {
        const s = Math.max(w0, e.start), t = Math.min(w1, e.end + 1);
        if (t <= s) return;
        const d = document.createElement('div');
        d.className = 'tb-zband';
        d.style.left = `${((s - w0) / width) * 100}%`; d.style.width = `${((t - s) / width) * 100}%`; d.style.background = bandColour(i);
        inner.append(d);
      });
      const tick = width <= 100 ? 5 : width <= 500 ? 10 : 50, label = width <= 100 ? 20 : width <= 500 ? 100 : 500;
      for (let y = Math.ceil(w0 / tick) * tick; y <= w1; y += tick) {
        const x = ((y - w0) / width) * 100, major = y % label === 0;
        const t = document.createElement('div');
        t.className = major ? 'tb-tick major' : 'tb-tick'; t.style.left = `${x}%`;
        inner.append(t);
        if (major && x > 1 && x < 96) {
          const l = document.createElement('div');
          l.className = 'tb-tlabel'; l.style.left = `${x}%`; l.textContent = y === 0 ? '1 CE' : fmt(y);
          inner.append(l);
        }
      }
    }
    knob.style.left = `${((year - w0) / width) * 100}%`;
    bracket.style.left = `${((w0 - min) / span) * 100}%`;
    bracket.style.width = `${Math.max(0.6, (width / span) * 100)}%`;
  }
  const yearAt = (clientX: number): number => {
    const r = zoom.getBoundingClientRect();
    const y = Math.round(w0 + ((clientX - r.left) / r.width) * width);
    return Math.max(min, Math.min(max, y === 0 ? 1 : y));
  };
  zoom.addEventListener('pointerdown', (event) => {
    if (locked()) return;
    dragging = true; zoom.setPointerCapture(event.pointerId); go(yearAt(event.clientX));
  });
  zoom.addEventListener('pointermove', (event) => { if (dragging && !locked()) go(yearAt(event.clientX)); });
  const stop = (): void => { if (!dragging) return; dragging = false; windowFor(year); drawZoom(); };
  zoom.addEventListener('pointerup', stop);
  zoom.addEventListener('pointercancel', stop);
  zoomSel.addEventListener('change', () => { drawnKey = ''; w0 = Math.round(year - Number(zoomSel.value) / 2); windowFor(year); drawZoom(); });
  new ResizeObserver(() => { drawnKey = ''; drawZoom(); }).observe(zoom);

  function update(y: number): void {
    year = y;
    const current = eraAt(y);
    era.textContent = current?.label ?? 'Between eras';
    era.disabled = !current;
    windowFor(y);
    drawZoom();
  }
  update(year);
  return { update };
}
