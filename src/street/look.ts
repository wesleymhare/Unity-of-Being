/** The look of Street mode, shared by the page (view.ts) and the offline picture (data/street-picture.mjs). */
export const LOOK = {
  fov: 27, pitch: 0.78,
  sun: [-0.62, 1, 0.5] as [number, number, number], sunColour: '#fff3d6', sunPower: 2.7,
  sky: '#e4f3ff', earth: '#b9b48c', skyPower: 1.9,
  /** The edge line is each face's own colour, this much darker. */ edge: 0.3, /** Its width in screen pixels. */ edgeWidth: 0.75,
  paper: '#9fd8ee',
};
