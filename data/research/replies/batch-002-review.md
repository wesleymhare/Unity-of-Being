# Batch 002 review — 26 Nov 2026

Original preserved: batch-002.json (20 polities, 56 snapshots). Strict v2 preflight found 54 issues:
53 missing technology methods plus one mobilised-force classification. No strict automatic import.
Reviewed subset imported through the documented review path: 112 provisional AI-filled fields,
47 population, 13 standing troops, 47 technology, 5 wealth. 22 fields held in batch-002-exclusions.json.
All original nulls/reasons and proposed identity flags are preserved; they are not accepted map edits.
Technology classifications have per-field references but omit methods; kept only as unverified AI
classification estimates, not passed off as satisfying the v2 contract or independently verified.

Held entire numeric snapshots for Macedon identity conflicts, Roman Republic territory/population
confusion, and the China identifier mismatch. Held Achaemenid royal-guard-only counts and HRE 1680
army coverage as incomplete polity-wide forces. Japan 1980 is a model-proposed identity problem, not
an accepted change to the map's Japan record. See exclusions for precise fields/values.

Confirmed identifier problem: https://www.wikidata.org/wiki/Q148 is People's Republic of China.
The source map includes both PRC and ROC records under Q148 in 2000. The reply's ROC/Taiwan figures
must not be stored under that key. This is an upstream map/prompt identity defect, not just a model
mistake; no silent identifier remap or map regeneration was done here.

No additional correction paste requested. Next research packet is batch-003.md. Unfilled fields
remain game estimates. Full source and gold-conversion verification is not claimed.
