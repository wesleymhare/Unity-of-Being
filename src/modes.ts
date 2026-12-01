/**
 * Learn, Play and Edit (owner, 30 Nov 2026: "default mode is 'learn' mode... tile mode is only available in
 * play... painted can be in edit and learn, but not play"; agreed split in docs/MODES.md).
 *
 * The mode follows the existing Play (conquest) and Edit buttons: Edit when the edit panel is open, Play while a
 * conquest runs, otherwise Learn. Each mode offers only its views:
 *   Learn  Map and Painted, every lens            (Tiles hidden)
 *   Play   Map and Tiles, polities lens (main.ts)  (Painted hidden)
 *   Edit   Map, Painted and Tiles
 */
export type Mode = 'learn' | 'play' | 'edit';

const VIEWS: Record<Mode, { painted: boolean; tiles: boolean }> = {
  learn: { painted: true, tiles: false },
  play: { painted: false, tiles: true },
  edit: { painted: true, tiles: true },
};

export function initModes(): { mode: () => Mode } {
  const byId = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const learn = byId('learn-btn'), play = byId('conquest-btn'), edit = byId('edit-btn');
  const mapBtn = byId('map-btn'), paintedBtn = byId('painted-btn'), tilesBtn = byId('tiles-btn');
  const pressed = (b: HTMLElement): boolean => b.getAttribute('aria-pressed') === 'true';
  let mode: Mode = 'learn';

  const sync = (): void => {
    mode = pressed(edit) ? 'edit' : pressed(play) ? 'play' : 'learn';
    learn.setAttribute('aria-pressed', String(mode === 'learn'));
    document.body.dataset.mode = mode;
    const allowed = VIEWS[mode];
    paintedBtn.hidden = !allowed.painted;
    tilesBtn.hidden = !allowed.tiles;
    // A view the mode does not offer goes back to the map.
    if ((!allowed.painted && pressed(paintedBtn)) || (!allowed.tiles && pressed(tilesBtn))) mapBtn.click();
  };
  learn.addEventListener('click', () => {
    if (pressed(edit)) edit.click();
    if (pressed(play)) play.click();
    sync();
  });
  // Play from Edit: close the editor first, so the two never run together.
  play.addEventListener('click', () => { if (pressed(edit) && !pressed(play)) edit.click(); }, { capture: true });
  const watch = new MutationObserver(sync);
  for (const b of [play, edit, paintedBtn, tilesBtn]) watch.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  sync();
  return { mode: () => mode };
}
