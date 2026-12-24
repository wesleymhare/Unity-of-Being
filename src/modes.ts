/**
 * Learn, Tile mode and Worldbuild (owner, 22 Dec 2026: "get rid of play mode... make tile mode a mode called
 * turn-based... painted a mode called worldbuild, and learn will be the default mode"; docs/MODES.md).
 * Owner, 23 Dec 2026: Turn-based is renamed Tile mode (its attacks are real time); the id stays `turns`.
 * Owner, 23 Dec 2026: Street is a light city builder in 3D (docs/STREET.md), loaded when first opened. Text is not
 * built yet.
 *
 * Each mode brings its own view, tools and lens list, which drops down under the mode's button:
 *   Learn       the map, every map lens (historical; see src/learn.ts)
 *   Tile mode   the tile board and its tile lenses (yields), with the Conquest button
 *   Worldbuild  opens painted; Map, Painted and Tiles, no lens menu, with the Edit button
 *   Street      covers the map with its own page (src/street/ui.ts)
 */
export type Mode = 'learn' | 'turns' | 'world' | 'street';

const VIEWS: Record<Mode, { painted: boolean; tiles: boolean }> = {
  learn: { painted: false, tiles: false },
  turns: { painted: false, tiles: true },
  world: { painted: true, tiles: true },
  street: { painted: false, tiles: false },
};

export function initModes(onChange: () => void = () => {}): { mode: () => Mode } {
  const byId = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const learn = byId('learn-btn'), turns = byId('turns-btn'), world = byId('world-btn'), street = byId('street-btn');
  const conquest = byId('conquest-btn'), edit = byId('edit-btn');
  const mapBtn = byId('map-btn'), paintedBtn = byId('painted-btn'), tilesBtn = byId('tiles-btn');
  const viewSwitch = byId('view-switch'), lensMenu = byId('lens-menu');
  const learnSlot = byId('learn-slot'), turnsSlot = byId('turns-slot');
  const pressed = (b: HTMLElement): boolean => b.getAttribute('aria-pressed') === 'true';
  let chosen: Mode = 'learn';
  let mode: Mode = 'learn';

  const sync = (): void => {
    const previous = mode;
    // An open editor or a running conquest says which mode this is, however it was started.
    if (pressed(edit)) chosen = 'world';
    else if (pressed(conquest)) chosen = 'turns';
    mode = chosen;
    for (const [button, its] of [[learn, 'learn'], [turns, 'turns'], [world, 'world'], [street, 'street']] as const) {
      button.setAttribute('aria-pressed', String(mode === its));
    }
    document.body.dataset.mode = mode;
    conquest.hidden = mode !== 'turns';
    edit.hidden = mode !== 'world';
    viewSwitch.hidden = mode !== 'world';
    const allowed = VIEWS[mode];
    paintedBtn.hidden = !allowed.painted;
    tilesBtn.hidden = !allowed.tiles;
    // A view the mode does not offer goes back to the map.
    if ((!allowed.painted && pressed(paintedBtn)) || (!allowed.tiles && pressed(tilesBtn))) mapBtn.click();
    // One menu element: the map lenses in Learn, the tile lenses once the board is up (src/hex/tiles.ts).
    lensMenu.hidden = mode === 'world' || mode === 'street';
    if (!lensMenu.hidden) (mode === 'learn' ? learnSlot : turnsSlot).append(lensMenu);
    if (previous !== mode) onChange();
  };

  const openStreet = async (): Promise<void> => {
    street.setAttribute('aria-busy', 'true');
    try {
      const { showStreet } = await import('./street/ui.ts');
      if (mode === 'street') showStreet(true);
    } catch (error) {
      console.error('Street did not open', error);
      street.title = 'Street did not open. Check the connection and try again.';
      if (mode === 'street') enter('learn');
    } finally { street.removeAttribute('aria-busy'); }
  };
  const closeStreet = async (): Promise<void> => { (await import('./street/ui.ts')).showStreet(false); };

  const enter = (next: Mode): void => {
    if (mode === 'street' && next !== 'street') void closeStreet().catch(() => {});
    const changed = next !== mode;
    if (next !== 'world' && pressed(edit)) edit.click();
    if (next !== 'turns' && pressed(conquest)) conquest.click();
    chosen = next;
    sync();
    // Tile mode reopens the board each time, so a failed load can be retried.
    if (next === 'learn') mapBtn.click();
    else if (next === 'street') void openStreet();
    else if (next === 'turns') tilesBtn.click();
    else if (changed) paintedBtn.click();
  };
  learn.addEventListener('click', () => enter('learn'));
  turns.addEventListener('click', () => enter('turns'));
  world.addEventListener('click', () => enter('world'));
  street.addEventListener('click', () => enter('street'));

  const watch = new MutationObserver(sync);
  for (const b of [conquest, edit, paintedBtn, tilesBtn]) watch.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  sync();
  return { mode: () => mode };
}
