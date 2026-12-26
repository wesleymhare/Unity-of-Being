/**
 * Edit mode toolbar: the world (branch) bar along the top of the map and the inspector for the
 * selected polity or province. Map drawing is done by the host (main.ts); this file owns the
 * branch state and the form.
 */
import { mergeInto } from './share.ts';
import { putPlay, type Play } from './plays.ts';
import type { BoundsUi } from './bounds';
import {
  type Bounds, type Branch, type Fact, type Override, type StreetTown, type TileEdit,
  cleanBounds, cleanWarmer,
  MAX_YEAR, MIN_YEAR,
  cleanOverride, deleteBranch, exportBranch, getCurrentId, importBranch, ImportError, listBranches,
  missingKeys, newBranch, persistent, saveBranch, setCurrentId,
} from './edit';

/** A real record the user can edit: a polity, or a province (administrative subdivision) of one. */
export interface RealRecord {
  k: number;
  n: string;
  s: number;
  e: number;
  c: string;
  /** Provinces only: the name of the polity they belong to. */
  parent?: string;
  /** What it is, when it is not a polity or a province: a people, a society, an ecoregion. */
  kind?: string;
}

export interface EditHost {
  /** The world's edits or years played may have changed. */
  onCount?: () => void;
  /** The world, what is selected, or what can be undone changed. */
  onChange?: () => void;
  /** Edit key of every real record -> its index k. */
  index(): Map<string, number>;
  keyOf(k: number): string | undefined;
  real(k: number): RealRecord | undefined;
  /** Provinces of a polity record. */
  provincesOf(k: number): RealRecord[];
  /** The polity record a province belongs to, if it can be found. */
  parentOf(k: number): number | undefined;
  /** Draw the branch: overrides keyed by the real record's index. Resolves to the number of shapes that could not be loaded. */
  apply(ops: Map<number, Override>): Promise<number>;
  fmtYear(year: number): string;
  setActive(on: boolean): void;
  isPolityLens(): boolean;
  /** Called whenever the current branch is drawn (tile edits and capitals live on it). */
  onBranch?(branch: Branch | null): void;
  highlight(k: number | null): void;
  /** The classes a polity can be given under Ideologies and Worldviews, and the one it has. */
  themes(): { rule: { id: string; name: string }[]; faith: { id: string; name: string }[] };
  /** The area drawing on the map (src/bounds.ts). */
  area: Pick<BoundsUi, 'draw' | 'finish' | 'cancel' | 'drawing' | 'view'>;
  /** Learn: the real record only, unless the editor is open. */
  historyOnly(): boolean;
}

export interface EditUi {
  undo(): void; redo(): void; can(): { undo: boolean; redo: boolean };
  /** Shows real history for as long as it is held. */
  peek(on: boolean): void;
  selected(): RealRecord | null;
  /** The changed lines of its info box, and keeping new ones. */
  facts(): Fact[]; setFacts(next: Fact[]): void;
  toggle(): void; refresh(): void; select(k: number | null): void; isOpen(): boolean; branch(): Branch | null;
  editTiles(change: (branch: Branch) => void): Promise<void>;
  /** Strategy keeps its land in a world of its own (src/hex/keeper.ts). */
  keep(id: string, name: string, tiles: Record<string, TileEdit>, play?: Play): string;
  /** Whether a world is chosen, shown or not (Learn keeps it out of sight until the editor opens). */
  world(): boolean;
  /** Every world in this browser, and what the keeper of them does (src/worlds-ui.ts). */
  worlds(): Branch[]; count(b: Branch): number; version: string;
  addWorld(name: string, from?: Branch): Promise<void>; adopt(world: Branch): Promise<void>; merge(theirs: Branch, theirsWin: boolean): Promise<void>;
  renameWorld(name: string): void; removeWorld(id: string): Promise<void>;
  /** That world itself, shown or not. */
  kept(): Branch | null;
  /** Street keeps a city it built in the shown world, or in a new one named after the city. */
  keepTown(place: string, town: StreetTown): void;
  showWorld(id: string): Branch | null;
}

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

export function initEditUi(host: EditHost): EditUi {
  const panel = $('edit');
  const tag = $('alt-tag');
  const select = $<HTMLSelectElement>('edit-branch');
  const status = $('edit-status');
  const selText = $('edit-sel');
  const selKind = $('edit-kind');
  const form = $<HTMLFormElement>('edit-form');
  const menu = $('edit-menu');
  const fName = $<HTMLInputElement>('edit-name');
  const fColour = $<HTMLInputElement>('edit-colour');
  const fFrom = $<HTMLInputElement>('edit-from');
  const fTo = $<HTMLInputElement>('edit-to');
  const fHide = $<HTMLInputElement>('edit-hide');
  const fSplit = $<HTMLButtonElement>('edit-split');
  const chips = $('edit-provs');
  const file = $<HTMLInputElement>('edit-file');
  const fLore = $<HTMLTextAreaElement>('edit-lore');
  const fRule = $<HTMLSelectElement>('edit-rule'), fFaith = $<HTMLSelectElement>('edit-faith');
  const spanFrom = $<HTMLInputElement>('edit-span-from'), spanTo = $<HTMLInputElement>('edit-span-to'), warmer = $<HTMLInputElement>('edit-warmer');
  {
    const lists = host.themes();
    for (const [box, list] of [[fRule, lists.rule], [fFaith, lists.faith]] as const) {
      box.append(new Option('As in history', ''), ...[...list].sort((a, b) => a.name.localeCompare(b.name)).map((t) => new Option(t.name, t.id)));
    }
  }

  const keyToK = host.index();
  const knownKeys = new Set(keyToK.keys());
  const baseVersion = `${keyToK.size}`;

  let branches: Branch[] = [];
  let current: Branch | null = null;
  let selected: RealRecord | null = null;
  let open = false;

  /** The world being shown: none in Learn while the editor is shut. */
  const shown = (): Branch | null => (peeking || (host.historyOnly() && !open) ? null : current);
  let peeking = false;
  // Undo for the whole world, whichever tool made the change. Games played and cities built are not taken back.
  const KEPT = ['ops', 'tiles', 'capitals', 'happiness', 'marks', 'bounds', 'warmer', 'lands', 'blank', 'blanks', 'notes', 'pulls', 'eras'] as const;
  const picture = (b: Branch): string => JSON.stringify(KEPT.map((key) => b[key] ?? null));
  let was = '', undone: string[] = [], redone: string[] = [];
  const wind = (from: string[], to: string[]): void => {
    const state = from.pop();
    if (!current || state === undefined) return;
    to.push(was);
    const values = JSON.parse(state) as unknown[], world = current as unknown as Record<string, unknown>;
    KEPT.forEach((key, i) => { if (values[i] === null) delete world[key]; else world[key] = values[i]; });
    was = state;
    current.did = Math.max(0, did(current) + (from === undone ? -1 : 1));
    void persist().then(showSelection);
  };
  /** What the person did, not what it touched: one stroke of a brush is one change, however many tiles it covered. */
  const did = (b: Branch | null): number => {
    if (!b || !KEPT.some((key) => { const v = b[key]; return v && (typeof v !== 'object' || Object.keys(v).length); })) return 0;
    // Worlds from before this was counted: what lies in them, with land given to one owner in one year as one change.
    return Math.max(1, b.did ?? Object.keys(b.ops).length + new Set(Object.values(b.tiles ?? {}).map((t) => `${t.o}|${t.y}`)).size + Object.keys(b.capitals ?? {}).length + (b.lands?.length ?? 0) + (b.notes?.length ?? 0) + (b.blank ? 1 : 0) + (b.blanks?.length ?? 0) + (b.marks?.length ? 1 : 0) + (b.bounds ? 1 : 0) + (b.warmer ? 1 : 0));
  };
  let lastDid = 0;
  const say = (text: string): void => { status.textContent = text; status.hidden = !text; };

  /** Overrides of the current branch as {record index: override}, dropping keys that no longer exist. */
  function opsByIndex(): Map<number, Override> {
    const out = new Map<number, Override>(), world = shown();
    if (!world) return out;
    for (const [key, o] of Object.entries(world.ops)) {
      const k = keyToK.get(key);
      if (k !== undefined) out.set(k, o);
    }
    return out;
  }

  function redraw(): void {
    host.onBranch?.(shown());
    void host.apply(opsByIndex()).then((failed) => {
      if (failed) say(`${failed} changed shape(s) could not be loaded just now, so the real map is shown there. Check your connection.`);
    });
    const count = did(current);
    tag.hidden = !shown() || open;
    tag.textContent = current ? `Alt-history: ${current.name}${count ? ` · ${count} edit${count === 1 ? '' : 's'}` : ''}` : '';
    $('way-edit').classList.toggle('on-branch', !!shown());
    $('changes-count').textContent = String(shown() ? count : 0); $('changes-word').textContent = count === 1 && shown() ? 'change' : 'changes';
    host.onCount?.(); host.onChange?.();
  }

  function fillSelect(): void {
    select.replaceChildren();
    const real = document.createElement('option');
    real.value = '';
    real.textContent = 'Real history (no edits)';
    select.append(real);
    for (const b of branches.slice().sort((a, c) => c.updated - a.updated)) {
      const option = document.createElement('option');
      option.value = b.id;
      option.textContent = b.name;
      select.append(option);
    }
    select.value = current?.id ?? '';
    for (const id of ['edit-rename', 'edit-copy', 'edit-delete', 'edit-export']) $<HTMLButtonElement>(id).disabled = !current;
  }

  const degrees = (v: number): string => (v ? `${Math.abs(v)} °C ${v > 0 ? 'warmer' : 'colder'}` : 'as it was');
  function showLimits(): void {
    const b = current?.bounds, now: string[] = [];
    if (b?.area) now.push('drawn area');
    if (b?.from !== undefined || b?.to !== undefined) now.push(`${host.fmtYear(b.from ?? MIN_YEAR)} – ${host.fmtYear(b.to ?? MAX_YEAR)}`);
    if (current?.warmer) now.push(degrees(current.warmer));
    $('edit-limits-now').textContent = now.length ? `· ${now.join(' · ')}` : '· whole earth, all years';
    spanFrom.value = String(b?.from ?? MIN_YEAR); spanTo.value = String(b?.to ?? MAX_YEAR);
    warmer.value = String(current?.warmer ?? 0); $('edit-warmer-out').textContent = degrees(Number(warmer.value));
    $('edit-area-done').hidden = !host.area.drawing();
    $<HTMLButtonElement>('edit-area-all').disabled = !b?.area;
  }
  function limit(change: (b: Bounds) => void): void {
    void ensureBranch().then(async (branch) => {
      const next: Bounds = { ...branch.bounds };
      change(next);
      const clean = cleanBounds(next);
      if (clean) branch.bounds = clean; else delete branch.bounds;
      await persist();
    });
  }

  function describe(): void {
    showLimits();
    if (!current) { say(''); return; }
    const parts: string[] = [];
    const lost = missingKeys(current, knownKeys).length;
    if (!persistent) parts.push('This browser blocks storage, so the world lasts only until you close the page. Export it to keep it.');
    if (lost) parts.push(`${lost} edit(s) point at records the map no longer has and are ignored.`);
    say(parts.join(' '));
  }

  const overrideOf = (k: number): Override | undefined => {
    const key = host.keyOf(k);
    return key && current ? current.ops[key] : undefined;
  };

  function showSelection(): void {
    form.hidden = !selected;
    if (!selected) {
      selKind.textContent = '';
      selText.textContent = '';
      return;
    }
    const isProvince = selected.parent !== undefined;
    const o = overrideOf(selected.k);
    selKind.textContent = selected.kind ?? (isProvince ? 'Province' : 'Polity');
    selKind.className = `edit-kind ${isProvince ? 'prov' : 'pol'}`;
    selText.textContent = `${o?.name ?? selected.n} · ${host.fmtYear(selected.s)} – ${host.fmtYear(selected.e)}`;
    fName.value = o?.name ?? selected.n;
    fColour.value = o?.colour ?? selected.c;
    fFrom.value = String(o?.from ?? selected.s);
    fTo.value = String(o?.to ?? selected.e);
    fHide.checked = !!o?.hide;
    $('edit-themes').hidden = isProvince || !!selected.kind; form.dataset.kind = selected.kind ?? '';
    fLore.value = o?.lore ?? '';
    fRule.value = o?.rule ?? ''; fFaith.value = o?.faith ?? '';
    $<HTMLButtonElement>('edit-reset').disabled = !o;

    // Provinces: chips to open each one, and the split button.
    chips.replaceChildren();
    fSplit.hidden = true;
    if (!isProvince) {
      const provs = host.provincesOf(selected.k);
      if (provs.length) {
        fSplit.hidden = false;
        fSplit.textContent = o?.split ? `Undo split (${provs.length} provinces)` : `Split into ${provs.length} provinces`;
        fSplit.setAttribute('aria-pressed', String(!!o?.split));
        for (const prov of provs.slice(0, 40)) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'edit-chip';
          chip.textContent = prov.n;
          chip.addEventListener('click', () => api.select(prov.k));
          chips.append(chip);
        }
      }
    } else {
      const parent = host.parentOf(selected.k);
      if (parent !== undefined) {
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'edit-chip';
        back.textContent = `← ${selected.parent}`;
        back.addEventListener('click', () => api.select(parent));
        chips.append(back);
      }
    }
  }

  async function choose(next: Branch | null): Promise<void> {
    host.area.cancel();
    current = next;
    was = next ? picture(next) : ''; undone = []; redone = [];
    setCurrentId(next?.id ?? null);
    fillSelect();
    describe();
    showSelection();
    redraw();
  }

  async function addBranch(branch: Branch): Promise<void> {
    branches.push(branch);
    await saveBranch(branch);
    await choose(branch);
  }

  async function ensureBranch(): Promise<Branch> {
    if (current) return current;
    const branch = newBranch('My alt-history', baseVersion);
    await addBranch(branch);
    return branch;
  }

  async function persist(counts = true): Promise<void> {
    if (!current) return;
    current.baseVersion = baseVersion;
    const now = picture(current);
    if (now !== was) {
      // Several saves within a moment are one movement of the hand.
      const at = performance.now(), before = JSON.parse(was || '[]') as unknown[];
      if (counts && at - lastDid > 350) current.did = (current.did ?? (before.some((v) => v && Object.keys(v as object).length) ? did(current) - 1 : 0)) + 1;
      lastDid = at;
      undone.push(was); if (undone.length > 40) undone.shift(); redone = []; was = now;
    }
    await saveBranch(current);
    fillSelect();
    describe();
    redraw();
  }

  // ---- branch buttons (in the ⋯ menu)
  const closeMenu = (): void => { menu.hidden = true; $('edit-menu-btn').setAttribute('aria-expanded', 'false'); };
  $('edit-menu-btn').addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    $('edit-menu-btn').setAttribute('aria-expanded', String(!menu.hidden));
  });
  select.addEventListener('change', () => { void choose(branches.find((b) => b.id === select.value) ?? null); });
  $('edit-new').addEventListener('click', () => {
    closeMenu();
    const name = window.prompt('Name your new world:', 'My alt-history');
    if (name) void addBranch(newBranch(name, baseVersion));
  });
  $('edit-copy').addEventListener('click', () => {
    closeMenu();
    if (!current) return;
    const name = window.prompt('Name the copy:', `${current.name} (copy)`);
    if (name) void addBranch(newBranch(name, baseVersion, current));
  });
  $('edit-rename').addEventListener('click', () => {
    closeMenu();
    if (!current) return;
    const name = window.prompt('Rename this world:', current.name);
    if (name?.trim()) { current.name = name.trim().slice(0, 80); void persist(); }
  });
  $('edit-delete').addEventListener('click', () => {
    closeMenu();
    if (!current || !window.confirm(`Delete "${current.name}"? This cannot be undone (export it first to keep a copy).`)) return;
    const gone = current;
    branches = branches.filter((b) => b.id !== gone.id);
    void deleteBranch(gone.id).then(() => choose(null));
  });
  $('edit-export').addEventListener('click', () => {
    closeMenu();
    if (!current) return;
    const blob = new Blob([exportBranch(current)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${current.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'world'}.uob-branch.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  });
  $('edit-import').addEventListener('click', () => { closeMenu(); file.click(); });
  file.addEventListener('change', () => {
    const chosen = file.files?.[0];
    file.value = '';
    if (!chosen) return;
    void chosen.text().then(async (text) => {
      try {
        // The checker for painted marks knows every picture, so it is fetched only when a file has some.
        const { cleanMarks } = text.includes('"marks"') ? await import('./painted/marks.ts') : { cleanMarks: undefined };
        await addBranch(importBranch(text, baseVersion, cleanMarks));
      } catch (error) {
        say(error instanceof ImportError ? error.message : 'Could not read that file.');
      }
    });
  });

  // ---- place, time and climate
  $('edit-area-draw').addEventListener('click', () => {
    if (host.area.drawing()) { host.area.cancel(); return; }
    host.area.draw((area) => { showLimits(); $('edit-area-draw').textContent = 'Draw an area to keep'; describe(); if (area) limit((b) => { b.area = area; }); }, say);
    $('edit-area-draw').textContent = 'Stop drawing'; showLimits();
  });
  $('edit-area-done').addEventListener('click', () => host.area.finish());
  $('edit-area-view').addEventListener('click', () => { host.area.cancel(); limit((b) => { b.area = host.area.view(); }); });
  $('edit-area-all').addEventListener('click', () => { host.area.cancel(); limit((b) => { delete b.area; }); });
  for (const box of [spanFrom, spanTo]) box.addEventListener('change', () => {
    const from = Number.parseInt(spanFrom.value, 10), to = Number.parseInt(spanTo.value, 10);
    if (!Number.isFinite(from) || !Number.isFinite(to) || from > to) { say('The first year must not be later than the last.'); return; }
    limit((b) => { b.from = from; b.to = to; });
  });
  warmer.addEventListener('input', () => { $('edit-warmer-out').textContent = degrees(Number(warmer.value)); });
  warmer.addEventListener('change', () => { const v = cleanWarmer(Number(warmer.value)); void api.editTiles((b) => { if (v) b.warmer = v; else delete b.warmer; }); });

  // ---- inspector
  function save(change: (o: Override) => void): void {
    if (!selected) return;
    const real = selected;
    void ensureBranch().then(async (branch) => {
      const key = host.keyOf(real.k);
      if (!key) return;
      const next: Override = { ...(branch.ops[key] ?? {}) };
      change(next);
      const clean = cleanOverride(next, real);
      if (clean) branch.ops[key] = clean;
      else delete branch.ops[key];
      await persist();
      showSelection();
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!selected) return;
    const from = Number.parseInt(fFrom.value, 10);
    const to = Number.parseInt(fTo.value, 10);
    if (![from, to].every((v) => Number.isFinite(v) && v >= MIN_YEAR && v <= MAX_YEAR)) {
      say(`Years must be whole numbers from ${MIN_YEAR} (3400 BCE) to ${MAX_YEAR}. Negative means BCE.`);
      return;
    }
    if (from > to) {
      say('"From" must not be later than "To".');
      return;
    }
    say('');
    // Read the form now: creating the first world redraws the form from the real data.
    const values = { name: fName.value, colour: fColour.value, hide: fHide.checked, rule: fRule.value, faith: fFaith.value, lore: fLore.value };
    save((o) => { o.name = values.name; o.colour = values.colour; o.from = from; o.to = to; o.hide = values.hide; o.rule = values.rule || undefined; o.faith = values.faith || undefined; o.lore = values.lore.trim() || undefined; });
  });
  fSplit.addEventListener('click', () => {
    const on = fSplit.getAttribute('aria-pressed') !== 'true';
    save((o) => { o.split = on; });
  });
  $('edit-reset').addEventListener('click', () => {
    if (!selected || !current) return;
    const key = host.keyOf(selected.k);
    if (key) delete current.ops[key];
    void persist().then(showSelection);
  });
  // Every change is kept at once.
  form.addEventListener('change', (event) => { if (!(event.target as Element).closest('.desk-facts')) form.requestSubmit(); });
  $('edit-fold').addEventListener('click', () => {
    const folded = form.classList.toggle('folded');
    $('edit-fold').textContent = folded ? '▾' : '▴';
    $('edit-fold').setAttribute('aria-expanded', String(!folded));
  });

  // ---- open / close
  const setOpen = (on: boolean): void => {
    open = on;
    panel.hidden = !on;
    document.body.classList.toggle('editing', on);
    $('edit-btn').setAttribute('aria-pressed', String(on));
    host.setActive(on);
    if (!on) { selected = null; host.highlight(null); closeMenu(); host.area.cancel(); }
    showSelection();
    redraw();
  };
  $('edit-close').addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open && !(event.target instanceof HTMLInputElement)) setOpen(false);
  });

  const ready = listBranches().then((all) => {
    branches = all;
    const remembered = getCurrentId();
    current = all.find((b) => b.id === remembered) ?? null;
    was = current ? picture(current) : '';
    fillSelect();
    describe();
    showSelection();
    redraw();
  });

  const api: EditUi = {
    undo: () => wind(undone, redone), redo: () => wind(redone, undone), can: () => ({ undo: undone.length > 0, redo: redone.length > 0 }),
    peek: (on) => { if (peeking !== on) { peeking = on; redraw(); } },
    selected: () => selected,
    facts: () => (selected && overrideOf(selected.k)?.facts) || [],
    setFacts: (next) => save((o) => { if (next.length) o.facts = next; else delete o.facts; }),
    /** Whether the edit panel is open (edit mode on). */
    isOpen: () => open,
    branch: shown,
    /** Another mode: show or put away the world. */
    refresh: redraw,
    /** Change the current branch's tile edits (creating a branch if there is none), then save and redraw. */
    editTiles: async (change: (branch: Branch) => void): Promise<void> => {
      const branch = await ensureBranch();
      change(branch);
      if (branch.tiles && !Object.keys(branch.tiles).length) delete branch.tiles;
      if (branch.capitals && !Object.keys(branch.capitals).length) delete branch.capitals;
      if (branch.marks && !branch.marks.length) delete branch.marks;
      if (branch.happiness && !Object.keys(branch.happiness).length) delete branch.happiness;
      if (branch.notes && !branch.notes.length) delete branch.notes;
      if (branch.eras && !branch.eras.length) delete branch.eras;
      await persist();
    },
    keep: (id, name, tiles, play) => {
      let world = branches.find((b) => b.id === id);
      if (!world) { world = newBranch(name, baseVersion, current ?? undefined); branches.push(world); }
      world.tiles = tiles;
      if (play) putPlay(world, play);
      if (current !== world) { was = picture(world); undone = []; redone = []; }
      current = world;
      setCurrentId(world.id);
      void persist(false);
      return world.id;
    },
    worlds: () => branches, count: did, version: baseVersion,
    addWorld: (name, from) => addBranch(newBranch(name, baseVersion, from)), adopt: (world) => ready.then(() => addBranch(world)),
    merge: async (theirs, win) => { const mine = await ensureBranch(); mergeInto(mine, theirs, win); await persist(); showSelection(); },
    renameWorld: (name) => { if (current && name.trim()) { current.name = name.trim().slice(0, 80); void persist(); } },
    removeWorld: async (id) => { branches = branches.filter((b) => b.id !== id); await deleteBranch(id); if (current?.id === id) await choose(null); else fillSelect(); },
    world: () => !!current, kept: () => current,
    keepTown: (place, town) => {
      if (!current) { current = newBranch(`${town.n}, from ${town.y < 0 ? `${-town.y} BCE` : `${town.y} CE`}`, baseVersion); branches.push(current); setCurrentId(current.id); }
      (current.towns ??= {})[place] = town;
      void persist();
    },
    showWorld: (id) => {
      const world = branches.find((b) => b.id === id) ?? null;
      if (world !== current && (world || !id)) void choose(world);
      return world;
    },
    toggle: () => setOpen(!open),
    select: (k: number | null) => {
      selected = k === null ? null : host.real(k) ?? null;
      host.highlight(selected ? selected.k : null);
      form.classList.remove('folded');
      $('edit-fold').textContent = '▴';
      showSelection();
      host.onChange?.();
    },
  };
  return api;
}
