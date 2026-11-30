# rates-001 review — 29 November 2026

Original preserved unchanged as `rates-001-original.txt` (not an auto-discovered JSON reply).
Command: `python data/research/receive.py --dry-run data/research/replies/rates-001-original.txt`.
Result: 27 structurally accepted rows, 0 validator problems. Historical acceptance: 0; all 27 held for review. No store, baked data or queue receipt changed.

Reasons:
- Dollar conversions are not reproducible: original amounts, source tables and conversion arithmetic are missing. Some methods claim roughly converting a larger 1990-dollar value into a smaller 2011-dollar value without an explanation. Do not assume a CPI multiplier solves international-dollar/PPP rebasing.
- DeLong's original text explicitly describes the Maddison baseline as 1990 international dollars; it does not establish this response's 2011-dollar tier values. Author-text mirror: https://www.holtz.org/~holtzorg/Library/Social%20Science/Economics/Estimating%20World%20GDP%20by%20DeLong/Estimating%20World%20GDP.htm . Modern MPD documentation: https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023?lang=en . These spot-checks do not verify every cited work.
- Standing-force rates lack dated army/population observations with matching territories. A nonzero permanently embodied force is inconsistent with the response's explanation of absence of permanent standing forces in the Copper-age undeveloped row.
- Major/minor/undeveloped income differences, 0.7/0.6 and 0.4/0.3 goods indices, and automatic technology lags are assumptions, not demonstrated source findings. Major indices of 1 are definitions only.
- Copper-age methods borrow a Roman ratio without evidence for the transfer. Later methods use selected European examples as worldwide defaults. Broad eras and political size do not by themselves establish income or technology.
- `good_source` checks text length/basic placeholders; `take_rates` checks coverage and bounds. Neither verifies citations, arithmetic or relevance. The CLI's word "accepted" is structural acceptance, not historical approval.

Recommendation (not an owner-approved method change): retain the packet/receiver and population-weighted allocation architecture; prioritize existing datasets and dated source observations, derive fallback rates transparently from reviewed anchors, and keep game assumptions distinct from historical evidence. Pilot one polity/region before scaling. Regional shares still need implementation. Do not ingest this reply as historical calibration or ask for a cosmetic rewrite of the same guesses. Next: agree the fallback-calibration approach, then revise prompts/checks accordingly; preserve existing packet identities and originals.
