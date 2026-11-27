# Batch 001 — second response reviewed (26 November 2026)

Raw: batch-001-revision-02.json. 20 polities, 59 snapshots (the invalid Golden Horde 1635 request
was removed), 59 population figures, 50 troop figures, 56 technology entries, 9 wealth estimates.
The earlier Moscow streltsy error was corrected. This is improved research, not fully verified history.

Merged the reviewed subset using the established importer: 162 provisional fields (58 population,
41 standing troops, 56 technology, 7 wealth). All remain AI-filled/unverified with the reply's confidence.
No curated entries removed. Full original response preserved. No extra owner correction round requested.

Held 12 individual fields; exact values/reasons in batch-001-exclusions.json:
- All 3 British army counts: explicitly acknowledged mismatch with empire-wide population scope.
- British 1955 population: 500m not adequately supported for the post-independence territorial scope.
- Tsardom 1695 force total: includes levies.
- 3 Han force totals: combined conscripts/frontier troops, no permanent-force separation.
- 2 Golden Horde force totals: standing vs mobilised cavalry not established.
- Roman 300 wealth: earlier currency conversion carried through debasement without a defensible bridge.
- Byzantine 1340 wealth: hyperpyron fine-gold content for that date not established.

Accepted wealth estimates remain low-confidence calculations. This review does not certify the
underlying sources or conversions. Spot check: MeasuringWorth's own nominal-GDP series reports
US 1815 GDP 935 million dollars:
https://www.measuringworth.com/datasets/usgdp/result.php?use%5B%5D=NOMINALGDP&year_result=2020&year_source=1790
No sweeping source-verification claim is made for the rest of the response.

Prompt workflow changed at the source: all 35 numbered files upgraded in place to v2 with identity,
territory, standing-force definitions, conversions, references, methods, null reasons and a final self-audit.
New manifest checks detect missing/duplicate/substituted snapshots before writes. Explained gaps are
allowed; the assistant reviews locally rather than automatically asking the owner to repaste.
Next paste is data/research/batches/batch-002.md. No Git, publication or desktop control used.
