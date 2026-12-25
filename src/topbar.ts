/**
 * Top bar and the lens list ("Bare", src/bare.css): the list stands open down the left, under the title. It holds the
 * map lenses (wired by src/main.ts) or, on the tile board, the tile lenses (filled by src/hex/tiles.ts). This module
 * keeps it open, tells the styles under it how tall it is, and keeps the map's corner clear of the edit toolbar.
 */
import './topbar.css';
import './bare.css';
import './shell.css';

export function initTopbar(): void {
  const list = document.getElementById('lens-list')!, menu = document.getElementById('lens-menu')!;
  list.hidden = false;
  const root = document.documentElement;
  // Zero when the mode has no lenses: the menu is hidden then.
  new ResizeObserver(() => root.style.setProperty('--lens-h', `${menu.offsetHeight || list.offsetHeight}px`)).observe(list);

  // A phone has no room for a whole rail beside the map (docs/MODES.md, "Phones"): it shows only what is lit, a tap opens
  // the rail, and picking something or touching the map shuts it again.
  const phone = matchMedia('(max-width: 760px)'), rails = '#lens-list, #painted-rail';
  const open = (on: boolean): void => { document.body.classList.toggle('rail-open', on); };
  document.addEventListener('click', (event) => {
    if (!phone.matches) return;
    const button = (event.target as Element).closest<HTMLElement>('.lens-btn, #tile-lenses button'), rail = button?.closest(rails);
    if (button && rail && !document.body.classList.contains('rail-open')) { event.stopPropagation(); event.preventDefault(); open(true); }
    // The tick box under the tile lenses leaves the rail open.
    else if (button || !(event.target as Element).closest(rails)) open(false);
  }, true);

  const edit = document.getElementById('edit')!;
  new ResizeObserver(() => root.style.setProperty('--edit-h', `${edit.offsetHeight}px`)).observe(edit);
}
