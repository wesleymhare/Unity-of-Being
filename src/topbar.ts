/**
 * Top bar (owner's pick, 27 Nov 2026: one bar): the lens dropdown beside the title, Play and Edit on
 * the right, and the Map / Tiles switch at the map's top right. The dropdown holds the map lenses
 * (wired by src/main.ts) or, in the Tiles view, the tile lenses (filled by src/hex/tiles.ts); this
 * module only opens and closes it, names the current lens, and keeps the map's corner clear of the
 * edit toolbar.
 */
import './topbar.css';

export function initTopbar(): void {
  const toggle = document.getElementById('lens-toggle') as HTMLButtonElement;
  const list = document.getElementById('lens-list')!;
  const current = document.getElementById('lens-current')!;
  const tileLenses = document.getElementById('tile-lenses')!;

  const setOpen = (open: boolean): void => { list.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); };
  const name = (): void => {
    const on = tileLenses.hidden ? list.querySelector('.lens-btn.is-active') : tileLenses.querySelector('button[aria-pressed="true"]');
    if (on?.textContent) current.textContent = on.textContent;
  };

  toggle.addEventListener('click', () => setOpen(!!list.hidden));
  list.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('button')) { setOpen(false); toggle.focus(); }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!list.hidden && !(event.target as HTMLElement).closest('.lens-menu')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !list.hidden) { setOpen(false); toggle.focus(); }
  });
  new MutationObserver(name).observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-pressed', 'hidden'] });
  name();

  const edit = document.getElementById('edit')!;
  new ResizeObserver(() => document.documentElement.style.setProperty('--edit-h', `${edit.offsetHeight}px`)).observe(edit);
}
