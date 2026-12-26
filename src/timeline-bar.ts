/**
 * The timeline bar (owner choice, 27 Nov 2026: mockup B's dock on top, mockup C's overview and zoom
 * strips below, no event dots). It rearranges the existing controls (play, steps, year label and its
 * editor, speed, the #year range) so src/main.ts keeps driving them, and adds:
 *  - the era name under the year (click: the era's page, as the old carets did),
 *  - an overview strip of every era to scale, with the #year range on it and a bracket over the zoom window,
 *  - a zoom strip (500 years) with ticks, to drag the year finely.
 * The dock centres the year between its step arrows; the speed list shows only while playing.
 */
import { REAL, changeEra, dropEra, eraIndex, splitEra } from './eras.ts';
import type { Era } from './edit.ts';
import './timeline-bar.css';

const STEP_LABEL: Record<string, string> = { '-100': '«', '-10': '‹', '10': '›', '100': '»' };
/** Years the zoom strip spans. */
const ZOOM_YEARS = 500;
const fmt = (y: number): string => (y < 0 ? `${-y} BCE` : `${y} CE`);

export interface TimelineBar {
  update: (year: number) => void;
  /** The eras of the world on screen, or null for history's own, and what keeps a change to them (null outside the editor). */
  eras: (list: Era[] | null, keep: ((next: Era[]) => void) | null) => void;
}

export function initTimelineBar(min: number, max: number, go: (year: number) => void): TimelineBar {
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
  const right = document.createElement('div');
  right.className = 'tb-right';
  right.append(speed, play);
  // src/main.ts labels the play button "Pause" while the years are running.
  const showSpeed = (): void => { speed.hidden = play.getAttribute('aria-label') !== 'Pause'; };
  new MutationObserver(showSpeed).observe(play, { attributes: true, attributeFilter: ['aria-label'] });
  showSpeed();
  // Wrappers keep the class "step": src/main.ts wires hold-to-repeat onto `.step button` after this runs.
  const group = (...buttons: (HTMLButtonElement | null)[]): HTMLElement => {
    const g = document.createElement('span'); g.className = 'step tb-steps'; g.setAttribute('role', 'group');
    g.append(...buttons.filter((x): x is HTMLButtonElement => !!x)); return g;
  };
  const back = group(step('-100'), step('-10')), ahead = group(step('10'), step('100'));
  back.setAttribute('aria-label', 'Earlier'); ahead.setAttribute('aria-label', 'Later');
  const middle = document.createElement('div');
  middle.className = 'tb-middle';
  middle.append(back, yearWrap, ahead);
  dock.append(middle, right);
  if (deep) dock.append(deep);
  era.addEventListener('click', () => {
    if (keep) { panel.hidden = !panel.hidden; fill(); return; }
    if (list !== REAL && list[eraIndex(list, year)]?.n !== REAL[eraIndex(REAL, year)]?.n) { panel.hidden = !panel.hidden; fill(); return; }
    // The era-timeline module owns the era page; its (hidden) marker for the current era opens it.
    root.querySelector<HTMLButtonElement>('.era-marker[data-current]')?.click();
  });

  // ---- Overview (C, top) ----------------------------------------------------------------------------
  const over = document.createElement('div');
  over.className = 'tb-over';
  const bands = document.createElement('div');
  bands.className = 'tb-bands';
  const span = max - min;
  let list = REAL, keep: ((next: Era[]) => void) | null = null;
  function drawBands(): void {
    bands.replaceChildren(...list.map((e) => { const d = document.createElement('div'); d.style.flex = String(e.e - e.s + 1); d.style.background = e.c; d.title = `${e.n} · ${fmt(e.s)} – ${fmt(e.e)}`; return d; }));
  }
  drawBands();
  const bracket = document.createElement('div');
  bracket.className = 'tb-bracket';
  over.append(bands, bracket, slider);
  const overRow = document.createElement('div');
  overRow.className = 'tb-over-row';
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

  const width = ZOOM_YEARS;
  let year = Number(slider.value), w0 = min, dragging = false, drawnKey = '';
  const locked = (): boolean => slider.disabled;

  function windowFor(y: number): void {
    if (dragging) return;
    if (!drawnKey || y < w0 + width * 0.1 || y > w0 + width * 0.9) w0 = Math.round(y - width / 2);
    w0 = Math.max(min, Math.min(max - width, w0));
  }
  function drawZoom(): void {
    const key = String(w0);
    if (key !== drawnKey) {
      drawnKey = key;
      inner.replaceChildren();
      const w1 = w0 + width;
      const tick = 10, label = 100;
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
  new ResizeObserver(() => { drawnKey = ''; drawZoom(); }).observe(zoom);

  // ---- The eras of a world --------------------------------------------------------------------------
  const panel = document.createElement('section');
  panel.id = 'era-edit'; panel.hidden = true; panel.setAttribute('aria-label', 'Era');
  document.body.append(panel);
  function fill(): void {
    if (panel.hidden) return;
    const i = eraIndex(list, year), x = list[i];
    if (!x) { panel.hidden = true; return; }
    if (panel.contains(document.activeElement) && panel.dataset.era === `${i}`) return;
    panel.dataset.era = String(i);
    panel.innerHTML = keep ? `<label class="wide"><input data-f="n" maxlength="60" aria-label="Name"></label><label>From <input data-f="s" type="number"></label><label>To <input data-f="e" type="number"></label><label>Color <input data-f="c" type="color"></label>
      <label class="wide">Its story <textarea data-f="t" rows="3" maxlength="4000"></textarea></label><div class="wide"><button type="button" data-do="split">New era from ${fmt(year)}</button><button type="button" data-do="drop">Remove</button><button type="button" data-do="real">Put all back</button></div>` : '<h3></h3><p></p>';
    if (!keep) { panel.querySelector('h3')!.textContent = `${x.n}, ${fmt(x.s)} to ${fmt(x.e)}`; panel.querySelector('p')!.textContent = x.t ?? ''; return; }
    for (const f of panel.querySelectorAll<HTMLInputElement>('[data-f]')) {
      const key = f.dataset.f as keyof Era;
      f.value = String(x[key] ?? '');
      f.addEventListener('change', () => {
        const v = f.value.trim(), n = Number.parseInt(v, 10), next: Era = { ...x };
        if (key === 's' || key === 'e') { if (!Number.isFinite(n)) return; next[key] = n; } else if (key === 't') { if (v) next.t = v; else delete next.t; } else if (v) next[key] = v;
        f.blur(); keep?.(changeEra(list, i, next));
      });
    }
    const real = panel.querySelector<HTMLButtonElement>('[data-do="real"]')!;
    real.disabled = list === REAL;
    panel.querySelector<HTMLButtonElement>('[data-do="split"]')!.disabled = year <= x.s;
    panel.querySelector('[data-do="split"]')!.addEventListener('click', (e) => { (e.target as HTMLElement).blur(); keep?.(splitEra(list, year)); });
    panel.querySelector('[data-do="drop"]')!.addEventListener('click', (e) => { (e.target as HTMLElement).blur(); keep?.(dropEra(list, i)); });
    real.addEventListener('click', () => { real.blur(); keep?.([]); });
  }
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target as Node) && !root.contains(e.target as Node)) panel.hidden = true; });

  function update(y: number): void {
    year = y;
    const current = list[eraIndex(list, y)];
    era.textContent = current?.n ?? 'Between eras';
    era.disabled = !current;
    era.title = keep ? 'Change this era' : 'About this era';
    fill();
    windowFor(y);
    drawZoom();
  }
  update(year);
  return { update, eras: (next, hold) => {
    const shown = next ?? REAL;
    if (shown === list && !!hold === !!keep) { keep = hold; return; }
    keep = hold; if (!keep && list !== shown) panel.hidden = true;
    list = shown; panel.dataset.era = ''; drawBands(); update(year);
  } };
}
