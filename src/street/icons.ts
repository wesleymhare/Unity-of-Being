/** Flat icons for Street's bars: a 24 by 24 square, drawn in the button's own colour. All our own. */
const fill = (d: string): string => `<path d="${d}"/>`;
const line = (d: string, w = 2.2): string => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number): string => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const ring = (x: number, y: number, r: number, w = 2.2): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;

const ICONS = {
  more: dot(5, 12, 2.4) + dot(12, 12, 2.4) + dot(19, 12, 2.4),
  move: line('M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3'),
  // ---- What to build ----
  factory: fill('M2 22V11l6 3.5V11l6 3.5V3h5v19z'),
  work: line('M3 8h18v12H3zM9 8V4h6v4M3 13h18'),
  road: '<path fill-rule="evenodd" d="M8 2h8l5 20H3zM11 5v4h2V5zm0 6v4h2v-4zm0 6v4h2v-4z"/>',
  home: fill('M2 11 12 2l10 9h-3v11h-5v-7h-4v7H5V11z'),
  service: fill('M2 8 12 2l10 6zM4 10h4v9H4zm6 0h4v9h-4zm6 0h4v9h-4zM2 20h20v3H2z'),
  bolt: fill('M14 1 4 14h7L9 23l11-14h-7z'),
  drop: fill('M12 2c8 10 9 20 0 20S4 12 12 2z'),
  park: dot(9, 9, 6) + dot(16, 11, 5) + fill('M8 12h3v10H8zm7 2h2.5v8H15z'),
  art: line('M12 4v16M4 9a4 4 0 0 1 8 0 4 4 0 0 1 8 0M3 16v4h18v-4'),
  farm: '<path fill-rule="evenodd" d="m3 11 4-7h10l4 7v11H3zm6 2v9h6v-9z"/>',
  leaf: fill('M4 20C2 7 12 3 21 3c0 11-6 19-17 17z') + line('m3 22 5-6'),
  hill: fill('m1 21 7-13 4 6 4-8 7 15z'),
  dozer: fill('M3 8h10v8H3zm6-4h5v6H9z') + line('M15 12h5v7m-2 1h5') + ring(6, 19, 2.5) + ring(12, 19, 2.5),
  rooms: line('M3 3h18v18H3zM3 11h9M12 3v5m0 6v7'),
  walls: line('M3 5h18v14H3zM3 12h18M9 5v7m7 0v7'),
  door: line('M5 22V3h14v19M2 22h20') + dot(15.5, 13, 1.5),
  floor: line('M3 4h18v16H3zM9 4v16m6-16v16M3 10h6m6 5h6'),
  roof: fill('M1 14 12 4l11 10-2 2-9-8-9 8zM6 16h12v5H6z'),
  sofa: fill('M4 10V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3a3 3 0 0 0-3 3H7a3 3 0 0 0-3-3zm-2 4a2 2 0 0 1 4 0v1h12v-1a2 2 0 0 1 4 0v5H2zm2 6h2v2H4zm14 0h2v2h-2z'),
  flower: dot(12, 5, 3) + dot(17, 9, 3) + dot(15, 14, 3) + dot(9, 14, 3) + dot(7, 9, 3) + line('M12 15v7'),
  // ---- Looking and hands ----
  eye: line('M2 12q10-10 20 0-10 10-20 0z') + dot(12, 12, 3.6),
  hammer: line('m5 20 9-9') + fill('m11 4 4-2 7 7-2 4-4-2-3-3z'),
  map: line('m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15'),
  left: line('M4 9a8.5 8.5 0 1 1 0 7M4 3v6h6'),
  right: line('M20 9a8.5 8.5 0 1 0 0 7M20 3v6h-6'),
  plus: line('M12 5v14M5 12h14', 2.6),
  minus: line('M5 12h14', 2.6),
  pause: fill('M6 4h4v16H6zm8 0h4v16h-4z'),
  play: fill('m7 4 13 8-13 8z'),
  fast: fill('m3 5 9 7-9 7zm9 0 9 7-9 7z'),
  faster: fill('m1 6 7 6-7 6zm7 0 7 6-7 6zm7 0 7 6-7 6z'),
  undo: line('M9 5 4 10l5 5M4 10h10c7 0 7 10-1 10'),
  redo: line('m15 5 5 5-5 5m5-5H10c-7 0-7 10 1 10'),
  people: dot(8, 8, 4) + dot(17, 9, 3.2) + fill('M1 22a7 7 0 0 1 14 0zm12.5-1a5 5 0 0 1 9.500 0z'),
  coin: ring(12, 12, 9) + line('M12 7v10M9 9.5h6m-6 5h6'),
  face: ring(12, 12, 9.5) + dot(8.5, 9.5, 1.5) + dot(15.5, 9.5, 1.5) + line('M8 15q4 3.5 8 0'),
  bell: fill('M5 17q2-2 2-8c1-7 9-7 10 0q0 6 2 8z') + dot(12, 20, 2.4),
  book: line('M12 6v14M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1z', 2),
  gift: line('M4 10h16v11H4zM3 10h18M12 10v11') + ring(9, 7, 2.6, 2) + ring(15, 7, 2.6, 2),
  menu: line('M4 6h16M4 12h16M4 18h16', 2.6),
  bars: fill('M3 13h4v8H3zm7-6h4v14h-4zm7-4h4v18h-4z'),
  sun: dot(12, 12, 4.5) + line('M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.500-1.500m11-11L19 5'),
  close: line('m6 6 12 12M18 6 6 18', 2.6),
  shop: fill('M3 9l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zm2 5h14v8h-5v-5h-4v5H5z'),
  cross: fill('M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'),
  shield: fill('M12 2 21 5v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5z'),
} as const;

export type IconName = keyof typeof ICONS;
export const icon = (name: IconName): string => `<svg class="st-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[name]}</svg>`;
