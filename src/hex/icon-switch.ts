/** The choice of resource icons, shown on the Tiles legend and in edit mode's How it looks. */
import { ICON_STYLES, depositImage, iconStyle, setIconStyle, type IconStyle } from './deposit-art.ts';
import type { Img } from './art.ts';

const picture = ({ width, height, data }: Img): string => {
  const c = document.createElement('canvas'); c.width = width; c.height = height;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  return c.toDataURL();
};
let samples: Record<string, string> | undefined;

/** The buttons, as markup: the legend is rewritten whole each time it changes. */
export function iconSwitch(): string {
  if (!samples) {
    const now = iconStyle(); samples = {};
    for (const k of Object.keys(ICON_STYLES) as IconStyle[]) { setIconStyle(k); samples[k] = picture(depositImage('r:horses')!); }
    setIconStyle(now);
  }
  return `<div class="icon-switch" role="group" aria-label="Resource icons">${Object.entries(ICON_STYLES).map(([k, name]) =>
    `<button type="button" data-icons="${k}" aria-pressed="${iconStyle() === k}"><img src="${samples![k]}" alt="" width="26" height="26">${name}</button>`).join('')}</div>`;
}

/** Calls `changed` whenever a style is picked, wherever the buttons are. */
export function onIconStyle(changed: () => void): void {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-icons]');
    if (!b) return;
    setIconStyle(b.dataset.icons as IconStyle);
    for (const x of document.querySelectorAll<HTMLElement>('[data-icons]')) x.setAttribute('aria-pressed', String(x.dataset.icons === iconStyle()));
    changed();
  });
}
