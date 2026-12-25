/** The look of Street mode, shared by the page (view.ts) and the offline picture (data/street-picture.mjs). */
export const LOOK = {
  fov: 27, pitch: 0.74,
  /** A low warm sun and a blue sky, so that shade is cool. */
  sun: [-0.86, 1, 0.5] as [number, number, number], sunColour: '#ffe3b4', sunPower: 3.75,
  sky: '#b4cdf2', earth: '#a88a62', skyPower: 1.62,
  /** Leaves throw their shade from this far behind, so that a crown does not blacken itself. */ leafShade: 0.2,
  paper: '#93bccb',
};
/** The hour whose light is LOOK's own. */
export const NOON_LOOK = 15;
const rgb = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const blend = (a: string, b: string, k: number): string => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
const ease = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export interface Light { sun: [number, number, number]; sunColour: string; sunPower: number; sky: string; earth: string; skyPower: number; paper: string; /** 0 by day, 1 when lamps and windows are lit. */ lamps: number }
/** The light at an hour of the day, 0 to 24: sun from the east, low gold at both ends, then a blue moon. */
export function daylight(hour: number, season = 'Summer'): Light {
  const t = (((hour % 24) + 24) % 24) - 12, up = 62 - 16.9 * (Math.abs(t) / 3) ** 1.72, day = ease(-2, 14, up), gold = 1 - ease(12, 42, up);
  const round = ((Math.sign(t) * (Math.min(Math.abs(t), 3) * 19.94 + Math.max(0, Math.abs(t) - 3) * 12)) * Math.PI) / 180, high = (Math.max(13, up) * Math.PI) / 180;
  const moon = up < -2;
  // Winter light is paler and cooler, autumn's a little more golden.
  const tone = season === 'Winter' ? ['#e6eeff', 0.45] as const : season === 'Autumn' ? ['#ffc27a', 0.3] as const : null, tinted = (c: string): string => (tone && !moon ? blend(c, tone[0], tone[1]) : c), weak = season === 'Winter' ? 0.8 : 1;
  return {
    sun: moon ? [0.55, 1.1, 0.6] : [-Math.sin(round) * Math.cos(high), Math.sin(high), Math.cos(round) * Math.cos(high)],
    sunColour: moon ? '#a9c0ff' : tinted(blend(LOOK.sunColour, '#ff9d58', gold * 0.75)), sunPower: moon ? 1.15 * ease(-2, -14, up) : LOOK.sunPower * day * weak,
    sky: blend('#4a62a8', blend(LOOK.sky, '#c9a9c4', gold * 0.6), day), earth: blend('#2c2f4c', LOOK.earth, day), skyPower: 1.05 + (LOOK.skyPower - 1.05) * day,
    paper: blend('#1c2a4c', blend(LOOK.paper, '#e9b48f', gold * 0.8), day), lamps: 1 - ease(3, 17, up),
  };
}
