import { HISTORY_ERAS, eraAt, markerPositions, type HistoryEra } from './history-eras';
import './era-timeline.css';

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag); if (text) el.textContent = text; return el;
}
export function initEraTimeline(min: number, max: number, pause: () => void, inspect: (open: boolean) => void): { update: (year: number) => void } {
  const track = document.getElementById('era-markers')!;
  const dialog = node('dialog'); dialog.id = 'era-dialog'; dialog.setAttribute('aria-labelledby', 'era-title');
  const close = node('button', 'Close'); close.type = 'button'; close.className = 'era-close';
  const body = node('article'); dialog.append(close, body); document.body.append(dialog);
  close.onclick = () => dialog.close();
  dialog.addEventListener('click', (event) => { if (event.target === dialog) {
    const r = dialog.getBoundingClientRect();
    const e = event as MouseEvent;
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  } });
  let opener: HTMLElement | undefined;
  dialog.addEventListener('close', () => { inspect(false); opener?.focus(); });
  function open(era: HistoryEra, from?: HTMLElement): void {
    pause(); if (from) opener = from;
    body.replaceChildren();
    const title = node('h2', era.label); title.id = 'era-title'; title.className = 'era-frame-title';
    const frame = node('iframe'); frame.className = 'era-source-frame'; frame.title = `${era.label} - Lonesome Road History`;
    frame.src = `${import.meta.env.BASE_URL}reference/lonesome-road/lonesome-road.html?tab=history`;
    frame.addEventListener('load', () => {
      const original = frame.contentWindow as (Window & {
        oiGo?: (tab: string) => void; hsGo?: (index: number) => void;
        HS_STAGES?: Record<string, unknown>[]; HS_ENV?: unknown[]; HS_IM?: unknown[];
        HS_PAST?: Record<string, unknown>; HS_NOW?: number;
      }) | null;
      const doc = frame.contentDocument;
      if (doc) {
        const trim = doc.createElement('style');
        trim.textContent = '.oi-tabs, #hs2-title, #hs2-cnote { display: none !important; }';
        doc.head.append(trim);
      }
      if (!original?.HS_STAGES || !original.hsGo || !doc) return;
      // The copied page keeps its archive intact; speculative future stages are omitted in this popup.
      while (original.HS_STAGES[original.HS_STAGES.length - 1]?.fork) {
        const last = original.HS_STAGES.length - 1;
        original.HS_STAGES.pop(); original.HS_ENV?.pop(); original.HS_IM?.pop();
        if (original.HS_PAST) delete original.HS_PAST[String(last)];
      }
      // These two owner additions have no counterpart in the original file. Use its own renderer.
      for (const extra of HISTORY_ERAS.filter((e) => e.origin === 'owner')) {
        const before = extra.start === 1918 ? 'Depression and total war' : 'Digital globalization and now';
        const at = original.HS_STAGES.findIndex((stage) => stage.n === before);
        if (at < 0 || original.HS_STAGES.some((stage) => stage.n === extra.stage.n)) continue;
        original.HS_STAGES.splice(at, 0, { ...extra.stage, g: 'soc', ya: 2026 - extra.start });
        original.HS_ENV?.splice(at, 0, extra.environmental ?? ''); original.HS_IM?.splice(at, 0, null);
        if (original.HS_PAST) original.HS_PAST = Object.fromEntries(Object.entries(original.HS_PAST).map(([key, value]) => [Number(key) >= at ? String(Number(key) + 1) : key, value]));
      }
      original.HS_NOW = original.HS_STAGES.findIndex((stage) => stage.now);
      original.oiGo?.('home');
      const index = original.HS_STAGES.findIndex((stage) => stage.n === era.stage.n);
      if (index >= 0) original.hsGo(index);
      doc.getElementById('oi-p-home')?.scrollIntoView({ block: 'start' });
      doc.addEventListener('keydown', (event) => { if (event.key === 'Escape') dialog.close(); });
    });
    body.append(title, frame);
    if (!dialog.open) { inspect(true); dialog.showModal(); } close.focus();
  }
  const buttons = HISTORY_ERAS.filter((e) => e.end >= min && e.start <= max).map((era) => {
    const b = node('button', '▾'); b.type = 'button'; b.className = 'era-marker'; b.dataset.era = era.id;
    b.title = `${era.label} · ${era.stage.e}`;
    b.setAttribute('aria-label', `About ${era.label}: ${era.stage.e}`);
    b.setAttribute('aria-haspopup', 'dialog'); b.onclick = (event) => {
      if (!event.detail) { open(era, b); return; }
      const x = event.clientX - track.getBoundingClientRect().left;
      const nearest = markerPositions(min, max, track.clientWidth).reduce((a, c) => Math.abs(c.x - x) < Math.abs(a.x - x) ? c : a);
      open(nearest.era, b);
    }; track.append(b);
    return { era, b };
  });
  function layout(): void {
    const positions = markerPositions(min, max, track.clientWidth);
    for (const [i, { x }] of positions.entries()) {
      const b = buttons[i].b;
      b.style.left = `${x}px`;
    }
    document.documentElement.style.removeProperty('--era-marker-height');
  }
  new ResizeObserver(layout).observe(track); layout();
  return { update(year) {
    const current = eraAt(year);
    const label = document.querySelector('#year-wrap .year-kicker');
    if (label) label.textContent = 'Year';
    for (const { era, b } of buttons) b.toggleAttribute('data-current', current?.id === era.id);
  } };
}
