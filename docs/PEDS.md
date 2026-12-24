# Peds

The people of Unity of Being and Third Place are called **peds** (owner, 24 Dec 2026). They follow the new 3D Vicki: same
Blender method, plainer clothes, light enough for a crowd. Invisible Hand's profile pictures are a different look; "we'll find
a way to reocncile it with invisible hand". Vicki herself stays the Third Place player and is not a ped.

- **Now:** 15 modern peds, and 3 that come with the Eastern Mediterranean pack. Eight walking frames, one standing, one talking.
- **Later:** other eras. Add rows to `cast.py` and clothes to `wardrobe.py`, in the Third Place repo.

## Rebuild

`powershell -ExecutionPolicy Bypass -File ..\Third-Place\peds3d\build.ps1` writes `public/data/street/peds.bin`, `.json` and `.webp`
here. Third Place's flat map uses small pictures of the same peds: `node peds3d/sprites.mjs` there. See `peds3d/README.md`.

## In Street

They keep to pavements, cross at streets, thin out at night and stop to talk. Press one for a card, then press the ground to
send them there, or follow them with the camera. Drawn only when the camera is near enough to see them.

Bodies, clothes and skins: MakeHuman system assets (CC0) through MPFB; hair and faces repainted here.
