/**
 * The modes (docs/MODES.md). Layer test, owner 23 Dec 2026: "one place in every mode", Biomes as its own full
 * mode, Learn confined to human history, Street and Text on 2026 only for now.
 *
 *   Learn       the map and its historical lenses (see src/learn.ts)
 *   Biomes      the map with the biome lens
 *   Tile mode   the tile board and its tile lenses, with the Conquest button (id stays `turns`)
 *   Worldbuild  the painted world with the Edit button (its Map/Painted/Tiles switch removed, owner 23 Dec 2026)
 *   Street      Third Place (src/embed.ts)
 *   Text        Invisible Hand (src/embed.ts)
 */
export type Mode = 'learn' | 'biomes' | 'turns' | 'world' | 'street' | 'text';

const VIEWS: Record<Mode, { painted: boolean; tiles: boolean }> = {
  learn: { painted: false, tiles: false },
  biomes: { painted: false, tiles: false },
  turns: { painted: false, tiles: true },
  world: { painted: true, tiles: false },
  street: { painted: false, tiles: false },
  text: { painted: false, tiles: false },
};

/** The only year a mode covers, for modes that are not on the timeline yet. */
export const FIXED_YEAR: Partial<Record<Mode, number>> = { street: 2026, text: 2026 };

export function initModes(onChange: (mode: Mode) => void = () => {}, initial: Mode = 'learn'): { mode: () => Mode } {
  const byId = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const buttons: [HTMLButtonElement, Mode][] = [[byId('learn-btn'), 'learn'], [byId('biomes-btn'), 'biomes'], [byId('turns-btn'), 'turns'],
    [byId('world-btn'), 'world'], [byId('street-btn'), 'street'], [byId('text-btn'), 'text']];
  const conquest = byId('conquest-btn'), edit = byId('edit-btn');
  const mapBtn = byId('map-btn'), paintedBtn = byId('painted-btn'), tilesBtn = byId('tiles-btn');
  const viewSwitch = byId('view-switch'), lensMenu = byId('lens-menu');
  const learnSlot = byId('learn-slot'), turnsSlot = byId('turns-slot');
  const biomeLens = byId('lens-biomes'), polityLens = byId('lens-polities');
  const pressed = (b: HTMLElement): boolean => b.getAttribute('aria-pressed') === 'true';
  let chosen: Mode = initial;
  let mode: Mode = initial;

  const sync = (): void => {
    const previous = mode;
    // An open editor or a running conquest says which mode this is, however it was started.
    if (pressed(edit)) chosen = 'world';
    else if (pressed(conquest)) chosen = 'turns';
    mode = chosen;
    for (const [button, its] of buttons) button.setAttribute('aria-pressed', String(mode === its));
    document.body.dataset.mode = mode;
    conquest.hidden = mode !== 'turns';
    edit.hidden = mode !== 'world';
    viewSwitch.hidden = true; // no mode offers a choice of views
    const allowed = VIEWS[mode];
    paintedBtn.hidden = !allowed.painted;
    tilesBtn.hidden = !allowed.tiles;
    // A view the mode does not offer goes back to the map.
    if ((!allowed.painted && pressed(paintedBtn)) || (!allowed.tiles && pressed(tilesBtn))) mapBtn.click();
    // One menu element: the map lenses in Learn, the tile lenses once the board is up (src/hex/tiles.ts).
    lensMenu.hidden = mode !== 'learn' && mode !== 'turns';
    if (!lensMenu.hidden) (mode === 'learn' ? learnSlot : turnsSlot).append(lensMenu);
    if (previous !== mode) onChange(mode);
  };

  const enter = (next: Mode): void => {
    const changed = next !== mode;
    if (next !== 'world' && pressed(edit)) edit.click();
    if (next !== 'turns' && pressed(conquest)) conquest.click();
    chosen = next;
    sync();
    // Tile mode reopens the board each time, so a failed load can be retried.
    if (next === 'turns') tilesBtn.click();
    else if (next === 'world') { if (changed) paintedBtn.click(); }
    else mapBtn.click();
    // The biome lens belongs to Biomes mode alone.
    if (next === 'biomes') biomeLens.click();
    else if (pressed(biomeLens)) polityLens.click();
  };
  for (const [button, its] of buttons) button.addEventListener('click', () => enter(its));

  const watch = new MutationObserver(sync);
  for (const b of [conquest, edit, paintedBtn, tilesBtn]) watch.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  sync();
  return { mode: () => mode };
}
