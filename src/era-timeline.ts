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
    const title = node('h2', era.label); title.id = 'era-title';
    body.append(node('p', era.stage.e), title);
    if (era.stage.n !== era.label) body.append(node('h3', era.stage.n));
    for (const text of [era.stage.w, era.stage.l]) if (text) body.append(node('p', text));
    if (era.origin === 'owner') body.append(node('p', 'No era description yet.'));
    const sections = node('div'); sections.className = 'era-struggles';
    const stage = era.stage as typeof era.stage & { sb?: string; rb?: string; ib?: string; ur?: string };
    for (const [label, heading, text] of [
      ['Societal struggle', stage.s, [stage.sb, stage.ur].filter(Boolean).join('\n\n')],
      ['Interpersonal struggle', stage.r, stage.rb], ['Individual struggle', stage.i, stage.ib],
      ['Environmental struggle', era.environmental, ''],
    ]) if (heading) {
      const section = node('section'); section.append(node('h4', label), node('strong', heading));
      if (text) section.append(node('p', text)); sections.append(section);
    }
    body.append(sections);
    if (era.progress) {
      const details = node('details'); details.append(node('summary', 'Completed measures'));
      for (const [i, item] of era.progress.entries()) {
        if (!item) continue;
        const section = node('section'); section.append(node('h4', ['Societal', 'Interpersonal', 'Individual'][i] ?? 'Environmental'));
        if (typeof item === 'string') section.append(node('p', item));
        else if (Array.isArray(item)) {
          section.append(node('strong', String(item[0])));
          section.append(node('p', `${item[1]}% → ${item[2]}%`));
          for (const text of item.slice(3)) if (text !== null) section.append(node('p', String(text)));
        }
        details.append(section);
      }
      details.append(node('p', 'Figures are rounded and from general references, and await a source check unless a source is shown.'));
      body.append(details);
    }
    const events = (era.stage as { ev?: unknown[][] }).ev;
    const intermediate = era.intermediate as [string, [string, string][]] | null;
    if (intermediate?.[1]?.length) {
      const details = node('details'); details.append(node('summary', `Between stages · ${intermediate[0]}`));
      for (const [date, text] of intermediate[1]) details.append(node('p', `${date} · ${text}`));
      body.append(details);
    }
    if (events?.length) {
      const heading = node('h3', 'Timeline'); const list = node('ol');
      for (const event of events) {
        const li = node('li'); li.append(node('strong', String(event[0])), node('p', String(event[1])));
        if (typeof event[3] === 'string') li.append(node('p', event[3]));
        if (typeof event[4] === 'string' && /^https?:\/\//.test(event[4])) {
          const link = node('a', String(event[5] || 'Source')); link.href = event[4]; link.target = '_blank'; link.rel = 'noopener noreferrer'; li.append(link);
        }
        list.append(li);
      }
      body.append(heading, list);
    }
    body.append(node('p', era.origin === 'owner' ? 'Era added by the owner, 27 November 2026.' : 'From your Lonesome Road · 03 History.'));
    const nav = node('nav'); nav.setAttribute('aria-label', 'Browse eras');
    const index = HISTORY_ERAS.indexOf(era);
    for (const [label, next] of [['Previous era', index - 1], ['Next era', index + 1]] as const) {
      const b = node('button', label); b.type = 'button'; b.disabled = next < 0 || next >= HISTORY_ERAS.length;
      b.onclick = () => { open(HISTORY_ERAS[next]); close.focus(); }; nav.append(b);
    }
    body.append(nav); dialog.scrollTop = 0;
    if (!dialog.open) { inspect(true); dialog.showModal(); } close.focus();
  }
  const buttons = HISTORY_ERAS.filter((e) => e.end >= min && e.start <= max).map((era) => {
    const b = node('button', '▾'); b.type = 'button'; b.className = 'era-marker'; b.dataset.era = era.id;
    b.title = `${era.label} · ${era.stage.e}`;
    b.setAttribute('aria-label', `About ${era.label}: ${era.stage.e}`);
    b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => open(era, b); track.append(b);
    return { era, b };
  });
  function layout(): void {
    const positions = markerPositions(min, max, track.clientWidth);
    for (const [i, { x, lane }] of positions.entries()) {
      const b = buttons[i].b;
      b.style.left = `${x}px`; b.style.top = `${lane * 24}px`;
      b.style.setProperty('--era-row', `${lane * 24}px`);
    }
    document.documentElement.style.setProperty('--era-marker-height', `${Math.max(1, ...positions.map((p) => p.lane + 1)) * 24}px`);
  }
  new ResizeObserver(layout).observe(track); layout();
  return { update(year) {
    const current = eraAt(year);
    const label = document.querySelector('#year-wrap .year-kicker');
    if (label) label.textContent = current?.label ?? 'Between eras';
    for (const { era, b } of buttons) b.toggleAttribute('data-current', current?.id === era.id);
  } };
}
