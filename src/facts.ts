/**
 * The info box of whatever is selected in the editor (owner, 26 Dec 2026: "add and modify the info boxes of new things",
 * "make the righthand stuff be the infobox stuff"): lines of a name and a value. A real thing starts with what the record
 * says and keeps only what was changed; a new one starts with the lines its kind usually has, empty.
 */
import type { Fact } from './edit.ts';

/** The lines a new thing starts with. */
export const LINES: Record<string, string[]> = {
  '': ['Capital', 'Ruler', 'Government', 'Population', 'Language', 'Religion', 'Army', 'Wealth'],
  polities: ['Capital', 'Ruler', 'Government', 'Population', 'Language', 'Religion', 'Army', 'Wealth'],
  peoples: ['Homeland', 'Population', 'Language', 'Family', 'Religion', 'Way of life', 'Dress'],
  societies: ['Kind', 'Power', 'Seat', 'Leader', 'Connects', 'Goods'],
  ideologies: ['Founder', 'Main idea', 'Government', 'Followers', 'Rivals'],
  worldviews: ['Founder', 'Gods', 'Holy places', 'Scriptures', 'Followers'],
  biomes: ['Temperature', 'Rainfall', 'Vegetation', 'Animals', 'Resources'],
  pin: ['Kind', 'Founded', 'Population', 'Ruler'], name: ['Kind'], line: ['Kind', 'Length'], arrow: ['Who', 'When', 'Why'],
};
export interface Subject { id: string; own: Fact[]; base: { label: string; value: string }[]; lines: string[]; set(next: Fact[]): void }

/** What is shown: the record's lines with the changes laid over them, then the added ones. An empty change hides a line. */
export function merged(base: { label: string; value: string }[], own: Fact[]): { label: string; value: string; real?: string; mine: boolean }[] {
  const mine = new Map(own), seen = new Set<string>();
  const rows = base.filter((b) => !seen.has(b.label) && seen.add(b.label)).map((b) => ({ label: b.label, value: mine.get(b.label) ?? b.value, real: b.value, mine: mine.has(b.label) }));
  return [...rows.filter((r) => !r.mine || r.value), ...own.filter(([label]) => !seen.has(label)).map(([label, value]) => ({ label, value, mine: true }))];
}
export const withFact = (own: Fact[], label: string, value: string | null): Fact[] => {
  const at = own.findIndex(([l]) => l === label), next = own.filter(([l]) => l !== label);
  if (value !== null) next.splice(at < 0 ? next.length : at, 0, [label, value]);
  return next;
};

export function drawFacts(box: HTMLElement, s: Subject): void {
  box.replaceChildren();
  const rows = merged(s.base, s.own), have = new Set(rows.map((r) => r.label)), hints = s.base.length ? [] : s.lines.filter((l) => !have.has(l));
  const line = (label: string, value: string, real: string | undefined, mine: boolean): void => {
    const row = document.createElement('div'), name = document.createElement(real === undefined && mine ? 'input' : 'span'), text = document.createElement('textarea'), off = document.createElement('button');
    row.className = 'fact'; row.classList.toggle('mine', mine);
    name.className = 'fact-name'; if (name instanceof HTMLInputElement) { name.value = label; name.maxLength = 40; name.setAttribute('aria-label', 'What this line is'); } else name.textContent = label;
    text.rows = 1; text.maxLength = 400; text.value = value; text.placeholder = '—'; text.setAttribute('aria-label', label);
    off.type = 'button'; off.textContent = real !== undefined && mine ? '↺' : '×'; off.title = real !== undefined && mine ? 'Put back' : 'Remove'; off.setAttribute('aria-label', `${off.title}: ${label}`); off.hidden = !mine && real === undefined;
    const fit = (): void => { text.style.height = 'auto'; text.style.height = `${text.scrollHeight + 2}px`; };
    text.addEventListener('input', fit);
    text.addEventListener('change', () => { const v = text.value.trim(); s.set(withFact(s.own, label, v === real || (!v && real === undefined && !mine) ? null : v)); });
    if (name instanceof HTMLInputElement) name.addEventListener('change', () => { const l = name.value.trim(); if (l && !have.has(l)) s.set(s.own.map(([a, b]): Fact => (a === label ? [l, b] : [a, b]))); else name.value = label; });
    off.addEventListener('click', () => { off.blur(); s.set(withFact(s.own, label, real === undefined || mine ? null : '')); });
    row.append(name, text, off); box.append(row); fit();
  };
  for (const r of rows) line(r.label, r.value, r.real, r.mine);
  for (const l of hints) line(l, '', undefined, false);
  const add = document.createElement('button');
  add.type = 'button'; add.className = 'fact-add'; add.textContent = '+ Add a line';
  add.addEventListener('click', () => { let n = 1, l = 'New line'; while (have.has(l)) l = `New line ${++n}`; add.blur(); s.set([...s.own, [l, '']]);
    // The new line is named first.
    setTimeout(() => { const mine = [...box.querySelectorAll<HTMLInputElement>('input.fact-name')].find((x) => x.value === l); mine?.focus(); mine?.select(); }, 60); });
  box.append(add);
}
