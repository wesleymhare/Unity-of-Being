/** The look of Street mode, shared by the page (view.ts) and the offline picture (data/street-picture.mjs). */
export const LOOK = {
  fov: 27, pitch: 0.74,
  /** A low warm sun and a blue sky, so that shade is cool. */
  sun: [-0.86, 1, 0.5] as [number, number, number], sunColour: '#ffe3b4', sunPower: 3.75,
  sky: '#b4cdf2', earth: '#a88a62', skyPower: 1.62,
  /** Leaves throw their shade from this far behind, so that a crown does not blacken itself. */ leafShade: 0.2,
  paper: '#93bccb',
};
