/**
 * Keeps a Strategy game and a world in step (docs/MODES.md, "One world"). Leaving Strategy writes the land that changed
 * hands into a world of the game's own, which every other mode shows and can edit; coming back takes those edits in.
 */
import type { Branch, StreetTown, TileEdit } from '../edit.ts';
import { takeEdits, takeTowns, tilesOfGame, type Playable } from '../shared-world.ts';

import { recorder, type Play, type Played } from '../plays.ts';

export interface WorldHost {
  /** The world being shown, or null for real history. */
  branch: () => Branch | null;
  /** Save tiles into world `id`, or into a new copy of the shown world called `name` when `id` is ''. Shows it and returns its id. */
  keep: (id: string, name: string, tiles: Record<string, TileEdit>, play?: Play) => string;
  /** Show a world by id ('' for real history). Returns it, or null when it is gone. */
  showWorld: (id: string) => Branch | null;
}

const same = (a: Record<string, TileEdit>, b: Record<string, TileEdit>): boolean => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k].o === b[k]?.o);
};

export function createKeeper(host: WorldHost) {
  let id = '', origin = '', written: Record<string, TileEdit> = {}, built: Record<string, StreetTown> | undefined, began = 0;
  let film: ReturnType<typeof recorder> | null = null;
  return {
    /** A game sets out from the shown world. */
    begin(): void { const from = host.branch(); id = ''; origin = from?.id ?? ''; written = structuredClone(from?.tiles ?? {}); built = structuredClone(from?.towns); began = Date.now(); film = null; },
    /** A nation is taken: its play is written down from here, to be watched back. */
    film(game: Played, nation: string, year: number): void { film = recorder(game, nation, year, Date.now()); },
    /** The game went on to `year`. */
    see(year: number): void { film?.see(year); },
    /** Write the game's gains into its world. Returns the world's name when there was something to keep. */
    save(game: Playable, name: string, year: number): string {
      const tiles = tilesOfGame(game, written, year);
      const still = same(tiles, written);
      if (still && !id) return '';
      id = host.keep(id, name, tiles, film?.play);
      if (still) return '';
      written = structuredClone(tiles);
      return name;
    },
    /** Show the game's world again and take in what was edited or built there. Returns how many tiles changed hands. */
    load(game: Playable, year: number): number {
      // A game played on real history joins the world that was started since, by building or editing in another mode.
      const since = host.branch();
      if (!id && !origin && since && since.created >= began) origin = since.id;
      const world = host.showWorld(id || origin);
      if (!world && (id || origin)) return 0; // The world was deleted: the game goes on as it was.
      const moved = takeEdits(game, written, world?.tiles);
      takeTowns(game, built, world?.towns, year);
      written = structuredClone(world?.tiles ?? {}); built = structuredClone(world?.towns);
      film?.skip();
      return moved;
    },
    /** Back to the world the game set out from. */
    drop(): void { host.showWorld(origin); id = ''; },
  };
}
