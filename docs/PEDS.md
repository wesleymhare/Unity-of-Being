# Peds

The people of Unity of Being and Third Place are called **peds** (owner, 24 Dec 2026). They follow the new 3D Vicki: same
Blender method, plainer clothes, light enough for a crowd. Invisible Hand's profile pictures are a different look; "we'll find
a way to reocncile it with invisible hand". Vicki herself stays the Third Place player and is not a ped.

- **Now:** 48 peds. Today 24, the Eastern Mediterranean pack 3, Classical 5, Medieval 6, Early modern 5, Industrial 5. Eighteen
  poses: walking (8), standing, talking, sitting, lying, working, waving, dancing (2), on the phone, crouching.
- **Adults only** (owner: "no kids in UoB or any of our games obv"). Older people are in every age. Two use wheelchairs, one has a
  prosthetic leg and one a white cane.
- **To add more:** rows in `cast.py`, clothes in `wardrobe.py`, in the Third Place repo.

## Rebuild

`powershell -ExecutionPolicy Bypass -File ..\Third-Place\peds3d\build.ps1` writes `public/data/street/peds.bin`, `.json` and `.webp`
here. Third Place's flat map uses small pictures of the same peds: `node peds3d/sprites.mjs` there. See `peds3d/README.md`.

## In Street

They keep to pavements, cross at streets, thin out at night, stop to talk, sit, and use hand-built houses ([STREET.md](STREET.md), "Life in the streets"). Press one for a card, then press the ground to
send them there, or follow them with the camera. Drawn only when the camera is near enough to see them.

Bodies, clothes and skins: MakeHuman system assets (CC0) through MPFB; hair and faces repainted here.
