/**
 * Street's place in the one world (docs/MODES.md, "One world"). A town set at a city keeps the city's place and year: going
 * from Street to another mode writes the town into the world and moves the map to that city and year, and a city anywhere
 * else can be opened in Street. No page and no map here, so the map never waits for Street to load.
 */
import type { StreetTown } from '../edit.ts';
import type { Brief } from '../world-brief.ts';

/** A city on the map in a year. */
export interface Visit { /** '' for land where a city is to be founded. */ name: string; lng: number; lat: number; year: number; /** Its tile, when the asker knows it. */ h?: number }
interface Link {
  /** The city Street should open on, until it has. */
  wanted: Visit | null;
  /** Set by src/main.ts: the shown world's towns, whether there is a world at all, saving a town, and moving the map. */
  world: { towns: () => Record<string, StreetTown> | undefined; any: () => boolean; keep: (place: string, town: StreetTown) => void; show: (at: Visit, zoom: number) => void; /** What every mode knows about the place (world-brief.ts). */ know: (at: Visit) => Promise<Brief> } | null;
  /** Set by src/modes.ts. */
  enter: ((mode: 'learn' | 'turns' | 'grand') => void) | null;
  visit: ((at: Visit) => void) | null;
  /** Set by src/street/ui.ts: writes the open town into the world and says where it stands, when it was worked on. */
  leave: (() => Visit | null) | null;
}
export const link: Link = { wanted: null, world: null, enter: null, visit: null, leave: null };

export const yearText = (y: number): string => (y < 0 ? `${-y} BCE` : String(y));
export const placeKey = (name: string, year: number): string => `${name}, ${yearText(year)}`;
/** A place's city and year from its key ("Paris, 1900"), or null for a town that is nowhere. */
export function readPlace(key: string): { name: string; year: number } | null {
  const m = /^(.+), (\d+)( BCE)?$/.exec(key);
  return m ? { name: m[1], year: m[3] ? -Number(m[2]) : Number(m[2]) } : null;
}
/** The button that opens a city in Street, for any panel. `wireVisits` answers it. */
export const visitButton = (at: Visit, esc: (s: string) => string): string =>
  `<button type="button" class="to-street" data-street="${esc(JSON.stringify(at))}">${at.name ? `Build ${esc(at.name)} in Street` : 'Found a city here'}</button>`;
export function wireVisits(panel: HTMLElement): void {
  panel.addEventListener('click', (event) => {
    const text = (event.target as HTMLElement).closest<HTMLElement>('[data-street]')?.dataset.street;
    if (text) { event.stopPropagation(); link.visit?.(JSON.parse(text) as Visit); }
  }, true);
}
