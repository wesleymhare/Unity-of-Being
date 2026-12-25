/**
 * The shared tile record (docs/TILES.md, "Modes"): who holds each tile. History comes from the map's
 * polity shapes for the slider year; a mode may lay an override on top (Conquest during a campaign,
 * later edit-mode tile painting). The Tiles view and the regular map both draw from it.
 */
export interface OwnerOverride {
  /** Owner key per listed hex (0 = nobody). Keys are the mode's own (Conquest: nation ids). */
  owner: Int32Array;
  /** Core share 0..1 per listed hex. */
  core: Float32Array;
  colour: (key: number) => string;
  name: (key: number) => string;
  /** The owner key a key is a puppet of (0 = none). */
  overlord?: (key: number) => number;
  /** The army an owner key has now, where the mode keeps one. */
  troops?: (key: number) => number;
  /** Bumped by the mode whenever owner or core changes. */
  version: number;
}

let current: OwnerOverride | null = null;
const listeners = new Set<() => void>();

export const world = {
  /** District on a listed hex, as Tile mode draws it this year; a game of armies reads its shelter from it. */
  quarters: new Map<number, string>(),
  get override(): OwnerOverride | null { return current; },
  /** Install or clear the override; listeners redraw. */
  setOverride(next: OwnerOverride | null): void { current = next; for (const f of listeners) f(); },
  /** The override's owner or core changed in place. */
  changed(): void { if (current) current.version++; for (const f of listeners) f(); },
  onChange(f: () => void): () => void { listeners.add(f); return () => listeners.delete(f); },
};
