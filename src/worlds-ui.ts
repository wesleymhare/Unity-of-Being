/**
 * The circle at the top is the keeper of worlds (owner, 26 Dec 2026: "the central manager... saving and loading as easy
 * and simple as possible"). Resting on it or pressing it shows the world in hand and the others in this browser: open,
 * fork, name, share, save to a file, open one, and put a friend's copy together with one's own. Worlds save themselves.
 */
import { exportBranch, ImportError, type Branch } from './edit.ts';
import type { EditUi } from './edit-ui.ts';
import { conflicts, LINK_MOST, pack, packed, read } from './share.ts';
import './worlds-ui.css';

export function initWorlds(edit: EditUi, host: { /** Shows a world that was just opened, whatever mode is on. */ reveal(): void }): { redraw(): void } {
  const circle = document.getElementById('changes')!, panel = document.createElement('section');
  panel.id = 'worlds'; panel.hidden = true; panel.setAttribute('aria-label', 'Your worlds');
  panel.innerHTML = `<header><input id="world-name" maxlength="80" aria-label="Name of this world" autocomplete="off"><p id="world-state"></p></header>
    <div id="world-does"><button type="button" data-do="new">New</button><button type="button" data-do="fork">Fork</button><button type="button" data-do="share">Share link</button><button type="button" data-do="save">Save file</button><button type="button" data-do="load">Load</button></div>
    <p id="world-said" role="status" hidden></p>
    <form id="world-in" hidden><input id="world-link" placeholder="Paste a link" aria-label="Paste a link" autocomplete="off"><button type="button" data-do="file">Choose a file</button></form>
    <div id="world-got" hidden><b></b><p></p><button type="button" data-do="take">Open as my fork</button><button type="button" data-do="mine">Merge, keep mine</button><button type="button" data-do="theirs">Merge, take theirs</button></div>
    <div id="world-list" role="list"></div><input id="world-file" type="file" accept="application/json,.json" hidden>`;
  document.body.append(panel);
  circle.setAttribute('role', 'button'); circle.tabIndex = 0; circle.setAttribute('aria-haspopup', 'dialog'); circle.title = '';
  const $ = <T extends HTMLElement>(id: string): T => panel.querySelector<T>(`#${id}`)!, name = $<HTMLInputElement>('world-name'), said = $('world-said'), list = $('world-list'), form = $('world-in'), got = $('world-got'), link = $<HTMLInputElement>('world-link'), file = $<HTMLInputElement>('world-file');
  let pinned = false, timer = 0, incoming: Branch | null = null;
  const say = (text: string): void => { said.textContent = text; said.hidden = !text; };
  const ago = (t: number): string => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
  const many = (b: Branch): string => { const n = edit.count(b); return `${n} change${n === 1 ? '' : 's'}`; };

  function show(on: boolean): void {
    if (panel.hidden === !on) return;
    panel.hidden = !on; circle.setAttribute('aria-expanded', String(on));
    if (on) { say(''); form.hidden = true; got.hidden = true; incoming = null; redraw(); } else pinned = false;
  }
  function redraw(): void {
    if (panel.hidden) return;
    const now = edit.kept(), all = edit.worlds();
    if (document.activeElement !== name) name.value = now?.name ?? 'Real history';
    name.disabled = !now;
    $('world-state').textContent = now ? `${many(now)}, saved in this browser ${ago(now.updated)}` : 'No changes. Your first one starts a world.';
    for (const b of panel.querySelectorAll<HTMLButtonElement>('[data-do="fork"], [data-do="share"], [data-do="save"]')) b.disabled = !now;
    list.replaceChildren();
    const row = (b: Branch | null): void => {
      const line = document.createElement('div'), open = document.createElement('button'), title = document.createElement('b'), about = document.createElement('small');
      line.setAttribute('role', 'listitem'); line.className = 'world'; open.type = 'button'; open.setAttribute('aria-current', String((b?.id ?? '') === (now?.id ?? '')));
      title.textContent = b?.name ?? 'Real history';
      const from = b?.parent ? all.find((x) => x.id === b.parent)?.name : '';
      about.textContent = b ? `${many(b)}, ${ago(b.updated)}${from ? `, forked from ${from}` : ''}` : 'As it happened';
      open.append(title, about); open.addEventListener('click', () => { edit.showWorld(b?.id ?? ''); if (b) host.reveal(); redraw(); });
      line.append(open);
      if (b) {
        const off = document.createElement('button'); off.type = 'button'; off.className = 'world-off'; off.textContent = '×'; off.title = 'Delete'; off.setAttribute('aria-label', `Delete ${b.name}`);
        off.addEventListener('click', () => { if (off.dataset.sure) void edit.removeWorld(b.id).then(redraw); else { off.dataset.sure = '1'; off.textContent = 'Delete for good?'; off.classList.add('sure'); } });
        line.append(off);
      }
      list.append(line);
    };
    [...all].sort((a, b) => b.updated - a.updated).forEach(row); row(null);
  }
  async function take(text: string): Promise<void> {
    try {
      incoming = await read(text, edit.version);
      const now = edit.kept(), n = now ? conflicts(now, incoming) : 0;
      got.hidden = false; form.hidden = true;
      got.querySelector('b')!.textContent = incoming.name; got.querySelector('p')!.textContent = `${many(incoming)}${now ? n ? `. ${n} differ${n === 1 ? 's' : ''} from yours in ${now.name}` : `. Nothing in it clashes with ${now.name}` : ''}`;
      const [mine, theirs] = ['mine', 'theirs'].map((k) => got.querySelector<HTMLButtonElement>(`[data-do="${k}"]`)!);
      mine.hidden = !now; theirs.hidden = !now || !n; mine.textContent = n ? 'Merge, keep mine' : 'Merge into mine';
      say('');
    } catch (error) { say(error instanceof ImportError ? error.message : 'That is not a world, or it was cut short on the way.'); }
  }
  const download = (b: Branch): void => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportBranch(b)], { type: 'application/json' })); a.download = `${b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'world'}.uob-branch.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  async function share(b: Branch): Promise<void> {
    const url = `${location.origin}${location.pathname}${location.hash || "#"}&w=${await pack(b)}`;
    if (url.length > LINK_MOST) { download(b); say('Too big for a link, so it was saved as a file to send instead.'); return; }
    try { await navigator.clipboard.writeText(url); say('Link copied. Whoever opens it gets a fork of their own.'); } catch { form.hidden = false; link.value = url; link.select(); say('Copy this link.'); }
  }
  panel.addEventListener('click', (e) => {
    const does = (e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do, now = edit.kept();
    if (!does) return;
    pinned = true;
    if (does === 'new') void edit.addWorld('New world').then(() => { host.reveal(); redraw(); name.focus(); name.select(); });
    else if (does === 'fork' && now) void edit.addWorld(`${now.name.replace(/ \(fork( \d+)?\)$/, '')} (fork${edit.worlds().some((w) => w.name.endsWith('(fork)')) ? ` ${edit.worlds().length}` : ''})`, now).then(() => { say('This is your fork. The one it came from stays as it was.'); redraw(); });
    else if (does === 'share' && now) void share(now);
    else if (does === 'save' && now) download(now);
    else if (does === 'load') { form.hidden = !form.hidden; got.hidden = true; link.value = ''; if (!form.hidden) link.focus(); }
    else if (does === 'file') file.click();
    else if (incoming && does === 'take') { const b = incoming; void edit.adopt(b).then(() => { host.reveal(); got.hidden = true; redraw(); }); }
    else if (incoming && (does === 'mine' || does === 'theirs')) { const b = incoming; void edit.merge(b, does === 'theirs').then(() => { host.reveal(); got.hidden = true; say('Merged. Undo takes it back.'); redraw(); }); }
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  link.addEventListener('input', () => { if (packed(link.value) && document.activeElement === link) void take(link.value); });
  file.addEventListener('change', () => { const f = file.files?.[0]; file.value = ''; if (f) void f.text().then(take); });
  name.addEventListener('change', () => edit.renameWorld(name.value));
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });

  // Resting on the circle shows it; pressing keeps it.
  const near = (on: boolean) => (e: PointerEvent): void => { if (e.pointerType !== 'mouse') return; window.clearTimeout(timer); timer = window.setTimeout(() => { if (on) show(true); else if (!pinned && !panel.contains(document.activeElement)) show(false); }, on ? 120 : 350); };
  for (const x of [circle, panel]) { x.addEventListener('pointerenter', near(true)); x.addEventListener('pointerleave', near(false)); }
  const press = (): void => { if (panel.hidden || !pinned) { show(true); pinned = true; } else show(false); };
  circle.addEventListener('click', (e) => { if (!(e.target as Element).closest('#years-played')) press(); });
  circle.addEventListener('keydown', (e) => { if (e.target === circle && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); press(); } });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target as Node) && !circle.contains(e.target as Node)) show(false); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { e.stopImmediatePropagation(); show(false); circle.focus(); } }, true);
  return { redraw };
}
