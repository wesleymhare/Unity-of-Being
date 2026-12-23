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

  // The mode button is what opens its list. A running conquest locks the lens (the toggle is disabled).
  const modeButtons = ['learn-btn', 'turns-btn'].map((id) => document.getElementById(id) as HTMLButtonElement);
  const active = (): HTMLElement => modeButtons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? modeButtons[0];
  for (const button of modeButtons) {
    // Open it unless this button's list is already showing (this runs before src/modes.ts moves the menu).
    button.addEventListener('click', () => setOpen(!toggle.disabled && (!!list.hidden || !button.parentElement!.contains(list))));
  }
  list.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('button')) { setOpen(false); active().focus(); }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!list.hidden && !(event.target as HTMLElement).closest('.mode-slot')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !list.hidden) { setOpen(false); active().focus(); }
  });
  new MutationObserver(name).observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-pressed', 'hidden'] });
  name();

  const edit = document.getElementById('edit')!;
  new ResizeObserver(() => document.documentElement.style.setProperty('--edit-h', `${edit.offsetHeight}px`)).observe(edit);
}
