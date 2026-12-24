/**
 * Learn, Tile mode, Painted and Street, each with Play and Edit (owner, 24 Dec 2026: "rename worldbuild to
 * painted. make a play/edit toggle for every mode for worldbuilding and easy playing"; docs/MODES.md).
 * The ids `turns` (Tile mode) and `world` (Painted) are older names. Text is not built yet.
 *
 * Each mode brings its own view and lens list, which drops down under the mode's button:
 *   Learn       the map, every map lens (historical; see src/learn.ts)
 *   Tile mode   the tile board and its tile lenses (yields)
 *   Painted     opens painted; Map, Painted and Tiles, no lens menu
 *   Strategy    provinces and fronts (grand strategy, src/grand/); its map styles are chosen in src/skins.ts
 *   Street      covers the map with its own page (src/street/ui.ts), loaded when first opened
 *
 * Play is the conquest (src/hex/conquest-ui.ts) from the shown year; Edit is the alt-history editor (src/edit-ui.ts),
 * with the painting tools over the painted view. Pressing the lit one again stops it, and the mode is only looked
 * at. Street is always one or the other. What is played or edited from Learn never becomes part of Learn.
 */
export type Mode = 'learn' | 'turns' | 'world' | 'grand' | 'street';
export type Way = 'look' | 'play' | 'edit';

const VIEWS: Record<Mode, { painted: boolean; tiles: boolean }> = {
  // Painted is allowed where a map style may bring the painted world in (src/skins.ts).
  learn: { painted: true, tiles: false },
  turns: { painted: false, tiles: true },
  world: { painted: true, tiles: true },
  grand: { painted: true, tiles: false },
  street: { painted: false, tiles: false },
};
const CONQUER = 'Play: take a nation of this year and conquer', HELP: Record<Mode, { play: string; edit: string }> = {
  learn: { play: `${CONQUER}. A what-if; Learn keeps the real record`, edit: 'Edit: start your own alt-history from the real map' },
  turns: { play: 'Play: take a nation of this year and march its armies, turn by turn', edit: 'Edit: give tiles away, move capitals and set moods' },
  world: { play: `${CONQUER} the painted world`, edit: 'Edit: paint land, coasts, towns and landmarks, and change its countries' },
  grand: { play: 'Play: take a nation of this year and push its fronts, province by province', edit: 'Edit: start your own alt-history from the real map' },
  street: { play: 'Play: follow and direct the people of your town', edit: 'Edit: build the town' },
};

export function initModes(onChange: () => void = () => {}, before: () => void = () => {}): { mode: () => Mode; way: () => Way } {
  const byId = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const learn = byId('learn-btn'), turns = byId('turns-btn'), world = byId('world-btn'), grand = byId('grand-btn'), street = byId('street-btn');
  const conquest = byId('conquest-btn'), edit = byId('edit-btn'), playWay = byId('way-play'), editWay = byId('way-edit');
  const mapBtn = byId('map-btn'), paintedBtn = byId('painted-btn'), tilesBtn = byId('tiles-btn'), paint = byId('painted-build');
  const viewSwitch = byId('view-switch'), lensMenu = byId('lens-menu'), note = byId('way-note');
  const learnSlot = byId('learn-slot'), turnsSlot = byId('turns-slot');
  const pressed = (b: HTMLElement): boolean => b.getAttribute('aria-pressed') === 'true';
  let chosen: Mode = 'learn', mode: Mode = 'learn', streetWay: 'play' | 'edit' = 'edit';
  const way = (): Way => (mode === 'street' ? streetWay : pressed(conquest) ? 'play' : pressed(edit) ? 'edit' : 'look');

  const sync = (): void => {
    const previous = mode;
    mode = chosen;
    for (const [button, its] of [[learn, 'learn'], [turns, 'turns'], [world, 'world'], [grand, 'grand'], [street, 'street']] as const) {
      button.setAttribute('aria-pressed', String(mode === its));
    }
    const now = way();
    document.body.dataset.mode = mode;
    document.body.dataset.way = now;
    for (const [button, its] of [[playWay, 'play'], [editWay, 'edit']] as const) {
      button.setAttribute('aria-pressed', String(now === its));
      button.title = HELP[mode][its];
    }
    note.hidden = (mode !== 'learn' && mode !== 'grand') || now === 'look';
    note.textContent = now === 'play' ? 'What if? This is a game, not history' : 'Your alt-history, not the real record';
    viewSwitch.hidden = mode !== 'world';
    const allowed = VIEWS[mode];
    paintedBtn.hidden = !allowed.painted;
    tilesBtn.hidden = !allowed.tiles;
    // A view the mode does not offer goes back to the map.
    if ((!allowed.painted && pressed(paintedBtn)) || (!allowed.tiles && pressed(tilesBtn))) mapBtn.click();
    // The painting tools go away with the editor.
    if (now !== 'edit' && pressed(paint)) paint.click();
    // One menu element: the map lenses in Learn, the tile lenses once the board is up (src/hex/tiles.ts).
    lensMenu.hidden = mode === 'world' || mode === 'grand' || mode === 'street';
    if (!lensMenu.hidden) (mode === 'learn' ? learnSlot : turnsSlot).append(lensMenu);
    if (previous !== mode) onChange();
  };

  const openStreet = async (): Promise<void> => {
    street.setAttribute('aria-busy', 'true');
    try {
      const { showStreet } = await import('./street/ui.ts');
      if (mode === 'street') showStreet(true, streetWay);
    } catch (error) {
      console.error('Street did not open', error);
      street.title = 'Street did not open. Check the connection and try again.';
      if (mode === 'street') enter('learn');
    } finally { street.removeAttribute('aria-busy'); }
  };
  const closeStreet = async (): Promise<void> => { (await import('./street/ui.ts')).showStreet(false); };

  /** Ends the game and shuts the editor. */
  const stop = (): void => {
    if (pressed(edit)) edit.click();
    if (pressed(conquest)) conquest.click();
  };
  const enter = (next: Mode): void => {
    if (mode === 'street' && next !== 'street') void closeStreet().catch(() => {});
    const changed = next !== mode;
    if (changed) { before(); stop(); }
    chosen = next;
    sync();
    // Tile mode reopens the board each time, so a failed load can be retried.
    // Pressing the mode you are in again must not strip the painted land a map style put there.
    if (next === 'learn' || next === 'grand') { if (changed) mapBtn.click(); }
    else if (next === 'street') void openStreet();
    else if (next === 'turns') tilesBtn.click();
    else if (changed) paintedBtn.click();
  };
  const go = (next: 'play' | 'edit'): void => {
    if (mode === 'street') { streetWay = next; sync(); void openStreet(); return; }
    const was = way();
    stop();
    if (was !== next) {
      (next === 'play' ? conquest : edit).click();
      if (next === 'edit' && mode === 'world' && pressed(paintedBtn) && !pressed(paint)) paint.click();
    }
    sync();
  };
  learn.addEventListener('click', () => enter('learn'));
  turns.addEventListener('click', () => enter('turns'));
  world.addEventListener('click', () => enter('world'));
  grand.addEventListener('click', () => enter('grand'));
  street.addEventListener('click', () => enter('street'));
  playWay.addEventListener('click', () => go('play'));
  editWay.addEventListener('click', () => go('edit'));

  const watch = new MutationObserver(sync);
  for (const b of [conquest, edit, paintedBtn, tilesBtn]) watch.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  sync();
  return { mode: () => mode, way };
}
