"""Builds public/data/painted/height.png, the elevation the Painted view paints from.

Input:  data/raw/terrarium/4/<x>/<y>.png (AWS Terrain Tiles; `npm run data:hex:download`)
Output: one grey 2048 x 2048 Web Mercator picture of the world, row 0 at 85.05 N. A grey value v means
        (v / 255)^2 * 9000 metres above sea level, so low ground keeps fine steps; sea is 0.
Needs:  Pillow and numpy.
"""
import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
TILES, SIZE, TOP = 16, 2048, 9000.0

world = np.zeros((TILES * 256, TILES * 256), dtype=np.float32)
for x in range(TILES):
    for y in range(TILES):
        px = np.asarray(Image.open(ROOT / 'data' / 'raw' / 'terrarium' / '4' / str(x) / f'{y}.png').convert('RGB'), dtype=np.float32)
        h = px[..., 0] * 256 + px[..., 1] + px[..., 2] / 256 - 32768
        world[y * 256:(y + 1) * 256, x * 256:(x + 1) * 256] = np.clip(h, 0, TOP)

step = TILES * 256 // SIZE
small = world.reshape(SIZE, step, SIZE, step).mean(axis=(1, 3))
grey = np.round(np.sqrt(small / TOP) * 255).astype(np.uint8)
out = ROOT / 'public' / 'data' / 'painted'
out.mkdir(parents=True, exist_ok=True)
Image.fromarray(grey, 'L').save(out / 'height.png', optimize=True)
print(f'height.png: {SIZE} x {SIZE}, {(out / "height.png").stat().st_size / 1e6:.1f} MB, highest {small.max():.0f} m')
