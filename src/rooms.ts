/**
 * Rooms: modes with pages of their own (public/rooms), shown over the map in a frame (owner, 26 Dec 2026: "all the UoB new
 * stuff just integrate it all in abundant with choices"). Characters holds the realm of 1188, the character maker and the
 * looks editor; Life holds the tree of life and the peoples, languages and societies editor. A page keeps its state in this
 * browser, apart for each world (public/rooms/room.js). Nothing made in a room is shown in Learn.
 */
import { getCurrentId } from './edit.ts';
import './rooms.css';

export type RoomMode = 'court' | 'life';
type Page = [folder: string, name: string];
export const ROOMS: Record<RoomMode, Page[]> = {
  court: [['characters', 'Realm of 1188'], ['cast', 'Make characters'], ['looks', 'Faces and clothes']],
  life: [['life', 'Tree of life'], ['peoples', 'Peoples, languages and societies']],
};

/** What a page still owes the reader. */
const NOTES: Record<string, string> = {
  characters: 'A game. Provinces and who runs them are not checked against sources yet',
  life: 'Rounded dates and traits, not checked against sources yet',
};

let host: HTMLElement | null = null;
const last: Partial<Record<RoomMode, number>> = {};

/** Opens a page of a room, the one last open there unless `page` names one. Null shuts the room. */
export function showRoom(room: RoomMode | null, page = room ? last[room] ?? 0 : 0): void {
  host?.remove();
  host = null;
  if (!room) return;
  last[room] = page;
  const [folder, name] = ROOMS[room][page];
  host = document.createElement('section');
  host.id = 'room';
  const tabs = document.createElement('nav');
  ROOMS[room].forEach(([, label], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (i === page) b.setAttribute('aria-current', 'page');
    b.addEventListener('click', () => showRoom(room, i));
    tabs.append(b);
  });
  const note = NOTES[folder];
  if (note) tabs.append(Object.assign(document.createElement('span'), { textContent: note }));
  const frame = document.createElement('iframe');
  frame.title = name;
  frame.src = `${import.meta.env.BASE_URL}rooms/${folder}/index.html?world=${encodeURIComponent(getCurrentId() ?? 'first')}&game=uob`;
  host.append(tabs, frame);
  document.body.append(host);
}

/** Opens a room's page from anywhere else on the map. */
export function visitRoom(room: RoomMode, page: number): void {
  last[room] = page;
  document.getElementById(`${room}-btn`)!.click();
}

/** A way into the peoples page from Learn, under the lenses it belongs to. */
export function linkRooms(): void {
  const b = document.createElement('button');
  b.type = 'button';
  b.id = 'own-peoples';
  b.textContent = 'Make your own peoples';
  b.addEventListener('click', () => visitRoom('life', 1));
  document.body.append(b);
}
