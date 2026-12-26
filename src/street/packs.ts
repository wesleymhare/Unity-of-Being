/**
 * Supporter packs: extra looks for people who want to back the project. Building, zones, peds, time of day and
 * building by hand are free, and stay free (docs/PACKS.md).
 *
 * `shop` is the page that sells the pack. While it is empty the pack is open to everyone.
 */
export interface Pack { id: string; name: string; note: string; inside: string[]; show: string[]; shop: string; /** SHA-256 of each code that opens it. */ codes: string[] }
export const PACKS: Pack[] = [{
  id: 'east', name: 'Eastern Mediterranean',
  note: 'Whitewashed island lanes, honey-stone towns, timber bay windows and a harbour light.',
  inside: ['A building style for houses, row houses, apartments and shops', 'Seven landmarks, from a domed mosque to a sail windmill', 'Olive, orange and bougainvillea', 'Walls, arches, domes and courtyard things to build with by hand', 'Three townspeople in linen'],
  show: ['eastHouse0', 'mosque', 'blueChurch', 'sailMill'], shop: '', codes: [],
}, {
  id: 'japan', name: 'Old Japan',
  note: 'Tiled townhouses, a castle keep, a five-storey pagoda and blossom over the lanes.',
  inside: ['A building style for houses, row houses, apartments and shops', 'Eight landmarks, from a castle keep to a hot spring inn', 'Cherry, red maple, garden pine and bamboo'],
  show: ['japanHouse0', 'castleKeep', 'pagoda', 'shrine'], shop: '', codes: [],
}];
const KEY = 'uob-packs';
const opened = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
export const packOf = (id: string): Pack => PACKS.find((p) => p.id === id)!;
export const owns = (id: string): boolean => { const p = packOf(id); return !p.shop || opened().includes(id); };
/** Opens a pack with the code from the shop. The site has no server, so this is trust, not a lock. */
export async function redeem(id: string, code: string): Promise<boolean> {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim().toUpperCase())), hex = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (!packOf(id).codes.includes(hex)) return false;
  localStorage.setItem(KEY, JSON.stringify([...new Set([...opened(), id])]));
  return true;
}
