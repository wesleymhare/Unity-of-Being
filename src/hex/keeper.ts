/**
 * Keeps a Strategy game and a world in step (docs/MODES.md, "One world"). Leaving Strategy writes the land that changed
 * hands into a world of the game's own, which every other mode shows and can edit; coming back takes those edits in.
 */
import type { Branch, TileEdit } from '../edit.ts';
import { takeEdits, tilesOfGame, type Playable } from '../shared-world.ts';

export interface WorldHost {
  /** The world being shown, or null for real history. */
  branch: () => Branch | null;
  /** Save tiles into world `id`, or into a new copy of the shown world called `name` when `id` is ''. Shows it and returns its id. */
  keep: (id: string, name: string, tiles: Record<string, TileEdit>) => string;
  /** Show a world by id ('' for real history). Returns it, or null when it is gone. */
  showWorld: (id: string) => Branch | null;
}

const same = (a: Record<string, TileEdit>, b: Record<string, TileEdit>): boolean => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k].o === b[k]?.o);
};

export function createKeeper(host: WorldHost) {
  let id = '', origin = '', written: Record<string, TileEdit> = {};
  return {
    /** A game sets out from the shown world. */
    begin(): void { const from = host.branch(); id = ''; origin = from?.id ?? ''; written = structuredClone(from?.tiles ?? {}); },
    /** Write the game's gains into its world. Returns the world's name when there was something to keep. */
    save(game: Playable, name: string, year: number): string {
      const tiles = tilesOfGame(game, written, year);
      if (same(tiles, written)) return '';
      id = host.keep(id, name, tiles);
      written = structuredClone(tiles);
      return name;
    },
    /** Show the game's world again and take in what was edited there. Returns how many tiles changed hands. */
    load(game: Playable): number {
      const world = host.showWorld(id || origin);
      if (!world && (id || origin)) return 0; // The world was deleted: the game goes on as it was.
      const moved = takeEdits(game, written, world?.tiles);
      written = structuredClone(world?.tiles ?? {});
      return moved;
    },
    /** Back to the world the game set out from. */
    drop(): void { host.showWorld(origin); id = ''; },
  };
}
