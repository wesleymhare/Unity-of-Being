/**
 * The stat strip (owner, 27 and 29 Nov 2026): one cell per stat, symbol + amount, at the top of the polity panel
 * and the tile card, so every stat has its place before research fills it. A missing amount reads TBD
 * (src/tbd.ts, docs/FILL-VALUES.md). One markup; each view styles it (style.css for Map, painted.css for Painted,
 * tiles.css for Tiles). No DOM, so it runs under Node.
 */
import { tbdHtml, type FillKey } from './tbd.ts';

const gear = (): string => {
  let teeth = '';
  for (let k = 0; k < 8; k++) teeth += `<rect x="10.4" y="1.6" width="3.2" height="5" rx=".6" transform="rotate(${k * 45} 12 12)"/>`;
  return `${teeth}<circle cx="12" cy="12" r="6.6"/><circle cx="12" cy="12" r="2.6" fill="#0008"/>`;
};
const wheat = (): string => [[12, 4.5, 0], [9.3, 9, -35], [14.7, 9, 35], [9.3, 13.5, -35], [14.7, 13.5, 35]]
  .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="2.7" transform="rotate(${r} ${x} ${y})"/>`).join('')
  + '<path d="M11.1 8h1.8v13h-1.8z"/>';

/** Each stat's icon (drawn here, 24 × 24, the project's own) and its colour. */
export const ICON = {
  people: { colour: '#f2cf6b', svg: '<circle cx="9" cy="7.5" r="3.4"/><path d="M2.5 20c0-4 2.9-6.6 6.5-6.6s6.5 2.6 6.5 6.6z"/><circle cx="17" cy="8.8" r="2.7" opacity=".7"/><path d="M15.6 13.9c.5-.2 1-.3 1.6-.3 3 0 4.8 2.4 4.8 6.4h-4.6c0-2.5-.6-4.6-1.8-6.1z" opacity=".7"/>' },
  wealth: { colour: '#f4b63b', svg: '<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#0005" stroke-width="1.3"/><path d="M10.6 7.5h2.8v9h-2.8z" fill="#0005"/>' },
  output: { colour: '#5fd0b0', svg: '<path d="M3 19.5h18V22H3z"/><path d="M3.6 15.8l5.2-5.3 3.5 3.5 5-5-1.8-1.8H21v5.5l-1.8-1.8-6.9 6.9-3.5-3.5-3.4 3.3z"/>' },
  food: { colour: '#8fd16a', svg: wheat() },
  production: { colour: '#ef8a3c', svg: '<path d="M13.2 10.3l7.6 7.6-2.9 2.9-7.6-7.6z"/><path d="M2.5 8.6l5.6-5.6 6.8 6.8-2.3 2.3-1.8-1.8-2.9 2.9z"/>' },
  resources: { colour: '#c49a6c', svg: '<path d="M2 20l3.4-7.6 5.4-2 3 4.3-2.2 5.3z"/><path d="M11.8 20l2.2-6.4 5.2-3 3 5.2-1.2 4.2z" opacity=".75"/><path d="M7.6 9.4l3.3-5.6 4.4 2.2-1.1 4.5z" opacity=".9"/>' },
  luxuries: { colour: '#c084fc', svg: '<path d="M6.2 3.5h11.6L22 9 12 21 2 9z"/><path d="M2 9h20M9.2 3.5L7 9l5 12 5-12-2.2-5.5" fill="none" stroke="#0004" stroke-width="1.1"/>' },
  influence: { colour: '#60a5fa', svg: '<path d="M12 1.8l2.7 6.5 7 .6-5.3 4.6 1.6 6.9L12 16.7l-6 3.7 1.6-6.9-5.3-4.6 7-.6z"/>' },
  control: { colour: '#ef5350', svg: '<path d="M4.5 2h2.2v20H4.5z"/><path d="M6.7 3h13l-3.4 4.8 3.4 4.8h-13z"/>' },
  tech: { colour: '#a8b8cc', svg: gear() },
  tier: { colour: '#ffd166', svg: '<path d="M3 18h18v3H3z"/><path d="M3.2 16.5L2 6.8l5.6 4.1L12 3.5l4.4 7.4L22 6.8l-1.2 9.7z"/>' },
  troops: { colour: '#e2574c', svg: '<path d="M3 2.5h2l10.2 10.2-2 2L3 4.5z"/><path d="M21 2.5h-2L8.8 12.7l2 2L21 4.5z"/><path d="M4.6 15.2l4.2 4.2-1.3 1.3-1.2-1.2-2 2-1.3-1.3 2-2-1.2-1.2zM19.4 15.2l1.3 1.3-1.2 1.2 2 2-1.3 1.3-2-2-1.2 1.2-1.3-1.3z"/>' },
} as const;

export interface StatPart { label: string; value: string | null }
export interface Stat {
  icon: keyof typeof ICON; label: string;
  /** The amount; null reads TBD. */
  value: string | null;
  /** Which value to fill when null. */
  fill?: FillKey;
  /** The full text, shown on hover (cells clip long values). */
  title?: string;
  /** A breakdown under the amount (troops by type). */
  parts?: StatPart[];
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const amount = (value: string | null, fill: FillKey | undefined): string => (value === null ? (fill ? tbdHtml(fill) : '—') : esc(value));

export function statStripHtml(stats: Stat[], label = 'Stats'): string {
  if (!stats.length) return '';
  const cells = stats.map((s) => {
    const parts = s.parts?.length
      ? `<span class="ss-parts">${s.parts.map((p) => `<span><i>${esc(p.label)}</i> ${amount(p.value, s.fill)}</span>`).join('')}</span>` : '';
    const title = s.title ?? (s.value ?? undefined);
    return `<div class="ss-cell ss-${s.icon}${s.parts ? ' wide' : ''}${s.value === null ? ' open' : ''}"${title ? ` title="${esc(title)}"` : ''}>`
      + `<span class="ss-ico" aria-hidden="true" style="color:${ICON[s.icon].colour}"><svg viewBox="0 0 24 24">${ICON[s.icon].svg}</svg></span>`
      + `<span class="ss-val">${amount(s.value, s.fill)}</span><span class="ss-lbl">${esc(s.label)}</span>${parts}</div>`;
  }).join('');
  return `<div class="stat-strip" role="group" aria-label="${esc(label)}">${cells}</div>`;
}

/** 16,000,000 → 16M; 950,000 → 950K. */
export function shortNumber(v: number): string {
  const a = Math.abs(v);
  const [d, u] = a >= 1e9 ? [1e9, 'B'] : a >= 1e6 ? [1e6, 'M'] : a >= 1e4 ? [1e3, 'K'] : [1, ''];
  const n = v / d;
  return `${n >= 100 || !u ? Math.round(n).toLocaleString('en-US') : n.toFixed(1).replace(/\.0$/, '')}${u}`;
}

/** First of a list, and how many more ("Salt +2"). */
export function firstOf(items: string[]): string | null {
  return items.length ? `${items[0]}${items.length > 1 ? ` +${items.length - 1}` : ''}` : null;
}
