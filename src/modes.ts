/**
 * The modes (docs/MODES.md): Learn, Biomes, Tile mode, Painted, Strategy and Street. The ids `turns` (Tile mode) and
 * `world` (Painted) are older names.
 *
 *   Learn       the map, every map lens (historical; see src/learn.ts)
 *   Biomes      the land without people: climate and ecoregions, back to the forming of the earth (src/deep-time.ts)
 *   Tile mode   the tile board and its tile lenses (yields)
 *   Painted     the painted world and its looks
 *   Strategy    the game (owner, 24 Dec 2026: "Get rid of play. Strategy will be the play mode"): it starts when the
 *               mode opens and waits while another mode or the editor has the map
 *   Characters, Life  rooms that cover the map with their own pages (src/rooms.ts)
 *   Street      covers the map with its own page (src/street/ui.ts), loaded when first opened
 *
 * Every mode has Edit. The editor stays open from one mode to the next, on the same world, and every mode but Learn
 * shows that world with the editor shut. What is edited from Learn never becomes part of Learn.
 */
import { ROOMS, showRoom, type RoomMode } from './rooms.ts';
import { link } from './street/link.ts';

export type Mode = 'learn' | 'biomes' | 'turns' | 'world' | 'grand' | 'street' | RoomMode;
export type Way = 'look' | 'play' | 'edit';

const VIEWS: Record<Mode, { painted: boolean; tiles: boolean }> = {
  // Painted is allowed where a map style may bring the painted world in (src/skins.ts).
  learn: { painted: true, tiles: false },
  biomes: { painted: false, tiles: false },
  turns: { painted: false, tiles: true },
  world: { painted: true, tiles: false },
  // Its armies march on the tile board.
  grand: { painted: true, tiles: true },
  street: { painted: false, tiles: false },
  court: { painted: false, tiles: false },
  life: { painted: false, tiles: false },
};
const EDIT_HELP: Record<Mode, string> = {
  learn: 'Edit: start your own alt-history from the real map',
  biomes: 'Edit: make your world warmer or colder',
  turns: 'Edit: give tiles away, move capitals and set moods',
  world: 'Edit: paint land, coasts, towns and landmarks, and change its countries',
  grand: 'Edit: pause the game and change the world it is played in',
  street: 'Edit: build the town. Off, you only watch and direct its people',
  court: '', life: '',
};

/** Set while Street is being opened again on a freshly loaded page. */
const AGAIN = 'uob-street-again';

export function initModes(onChange: () => void = () => {}, before: () => void = () => {}): { mode: () => Mode; way: () => Way } {
  const byId = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const buttons: [HTMLButtonElement, Mode][] = [[byId('learn-btn'), 'learn'], [byId('biomes-btn'), 'biomes'], [byId('turns-btn'), 'turns'], [byId('world-btn'), 'world'], [byId('grand-btn'), 'grand'], [byId('street-btn'), 'street'], [byId('court-btn'), 'court'], [byId('life-btn'), 'life']];
  const covers = (m: Mode): boolean => m === 'street' || m in ROOMS;
  const street = byId('street-btn'), conquest = byId('conquest-btn'), edit = byId('edit-btn'), editWay = byId('way-edit');
  const mapBtn = byId('map-btn'), paintedBtn = byId('painted-btn'), tilesBtn = byId('tiles-btn'), paint = byId('painted-build');
  const viewSwitch = byId('view-switch'), lensMenu = byId('lens-menu'), note = byId('way-note');
  const learnSlot = byId('learn-slot'), turnsSlot = byId('turns-slot');
  const pressed = (b: HTMLElement): boolean => b.getAttribute('aria-pressed') === 'true';
  const press = (b: HTMLButtonElement, on: boolean): void => { if (pressed(b) !== on) b.click(); };
  let chosen: Mode = 'learn', mode: Mode = 'learn', building = true;
  /** The editor was open when Street covered the map. */
  let kept = false, editing = false;
  const way = (): Way => (mode === 'street' ? (building ? 'edit' : 'look') : pressed(edit) ? 'edit' : pressed(conquest) ? 'play' : 'look');

  const sync = (): void => {
    const previous = mode;
    mode = chosen;
    for (const [button, its] of buttons) button.setAttribute('aria-pressed', String(mode === its));
    const now = way();
    document.body.dataset.mode = mode;
    document.body.dataset.way = now;
    editWay.setAttribute('aria-pressed', String(now === 'edit'));
    editWay.title = EDIT_HELP[mode];
    note.hidden = !((mode === 'learn' && now === 'edit') || (mode === 'grand' && now !== 'look'));
    note.textContent = now === 'play' ? 'What if? This is a game, not history' : 'Your alt-history, not the real record';
    viewSwitch.hidden = true;
    const allowed = VIEWS[mode];
    paintedBtn.hidden = !allowed.painted;
    tilesBtn.hidden = !allowed.tiles;
    // A view the mode does not offer goes back to the map.
    if ((!allowed.painted && pressed(paintedBtn)) || (!allowed.tiles && pressed(tilesBtn))) mapBtn.click();
    // The painting tools go away with the editor.
    if ((now !== 'edit' || mode !== 'world') && pressed(paint)) paint.click();
    // One menu element: the map lenses in Learn, the tile lenses once the board is up (src/hex/tiles.ts).
    // Strategy and Biomes show only their own lens in it (src/shell.css).
    lensMenu.hidden = mode === 'world' || covers(mode);
    editWay.hidden = mode in ROOMS;
    if (!lensMenu.hidden) (mode === 'turns' ? turnsSlot : learnSlot).append(lensMenu);
    if (previous !== mode) onChange();
    // Shutting the editor in Strategy, however it was shut, goes back to the game.
    const was = editing;
    editing = pressed(edit);
    if (was && !editing && previous === mode && mode === 'grand') press(conquest, true);
  };

  const openStreet = async (): Promise<void> => {
    street.setAttribute('aria-busy', 'true');
    try {
      const { showStreet } = await import('./street/ui.ts');
      if (mode === 'street') showStreet(true, building ? 'edit' : 'play');
      sessionStorage.removeItem(AGAIN);
    } catch (error) {
      console.error('Street did not open', error);
      if (mode !== 'street') return;
      // The site was updated while this page was open, so the part it asks for is gone: load the new page, straight into
      // Street. Only once, so a real fault does not go round in circles.
      if (!sessionStorage.getItem(AGAIN)) { sessionStorage.setItem(AGAIN, '1'); location.reload(); return; }
      sessionStorage.removeItem(AGAIN);
      const why = document.createElement('p');
      why.id = 'street-failed'; why.setAttribute('role', 'alert'); why.textContent = `Street did not open: ${error instanceof Error ? error.message : String(error)}`;
      document.body.append(why); setTimeout(() => why.remove(), 12000);
      enter('learn');
    } finally { street.removeAttribute('aria-busy'); }
  };
  const closeStreet = async (): Promise<void> => { (await import('./street/ui.ts')).showStreet(false); };

  const enter = (next: Mode): void => {
    const last = mode, changed = next !== last;
    if (changed) {
      // The town goes into the world, and the map to its city and year, before the next mode reads either.
      const at = last === 'street' ? link.leave?.() : null;
      if (at) link.world?.show(at, next === 'learn' ? 3.8 : 5.2);
      before();
      // The game waits. The editor stays open, except under Street, which covers it.
      press(conquest, false);
      if (covers(next) && !covers(last)) { kept = pressed(edit); press(edit, false); }
    }
    if (last === 'street' && changed) void closeStreet().catch(() => {});
    if (changed && last in ROOMS) showRoom(null);
    chosen = next;
    sync();
    if (next in ROOMS) { showRoom(next as RoomMode); return; }
    // Tile mode reopens the board each time, so a failed load can be retried.
    // Pressing the mode you are in again must not strip the painted land a map style put there.
    if (next === 'street') void openStreet();
    else if (next === 'turns') tilesBtn.click();
    else if (next === 'world') { if (changed) paintedBtn.click(); }
    else if (changed) mapBtn.click();
    if (covers(last) && changed && !covers(next) && kept) press(edit, true);
    if (next === 'grand' && !pressed(edit)) press(conquest, true);
    if (next === 'world' && changed && pressed(edit)) press(paint, true);
  };
  const toggleEdit = (): void => {
    if (mode === 'street') { building = !building; sync(); void openStreet(); return; }
    const on = !pressed(edit);
    if (on) press(conquest, false);
    press(edit, on);
    if (on && mode === 'world' && pressed(paintedBtn)) press(paint, true);
    sync();
  };
  for (const [button, its] of buttons) button.addEventListener('click', () => enter(its));
  link.enter = (next) => {
    // Learn shows real history; the world the town belongs to is seen there through the editor.
    enter(next);
    if (next === 'learn' && link.world?.any()) { press(edit, true); sync(); }
  };
  link.visit = (at) => { link.wanted = at; building = true; if (mode === 'street') void openStreet(); else enter('street'); };
  editWay.addEventListener('click', toggleEdit);

  const watch = new MutationObserver(sync);
  for (const b of [conquest, edit, paintedBtn, tilesBtn]) watch.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  sync();
  if (sessionStorage.getItem(AGAIN)) setTimeout(() => enter('street'));
  return { mode: () => mode, way };
}
