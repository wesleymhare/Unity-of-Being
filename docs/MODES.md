# Learn, Play and Edit (owner, 30 Nov 2026)

Owner: "we can keep pops outside of play too because they are historically accurate. play mode can just be for
fun. maybe default mode is 'learn' mode? and then tile mode is only available in play. so polity, society, etc are
in learn mode, tile and polity are in play. painted can be in edit and learn, but not play." Agreed split ("eh sure
that works for now"):

| Mode | Map lenses | Painted | Tiles | Shows |
| --- | --- | --- | --- | --- |
| **Learn** (default) | all | yes | no | historical figures, including population |
| **Play** | Polities only | no | yes | the conquest game; game yields when built ([YIELDS.md](YIELDS.md)) |
| **Edit** | Polities | yes | yes | alt-history edits (tile edits need Tiles) |

`src/modes.ts`: the top bar has Learn, Play and Edit. The mode follows the existing buttons: Edit while the edit
panel is open, Play while a conquest runs, otherwise Learn. The view switch hides the views a mode does not offer,
and a hidden view goes back to the map. Learn ends Play or closes Edit; Play from Edit closes the editor first.
Edit stays disabled during Play (as before), so leave Play through Learn or "Return to history". A `tiles=1` link
opens on the map in Learn.

Not done yet: yields in Play only (YIELDS.md); Tiles' browse-mode yield cells and plates still show in Edit.
