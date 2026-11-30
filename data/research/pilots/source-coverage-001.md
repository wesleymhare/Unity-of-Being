# Source coverage 001: reusable evidence for an historical world map

Use web browsing to find a small, practical source plan for population, GDP per person, standing military personnel, historical cities and regional population shares. We need reusable published data, not model-generated figures for every polity and tile.

Project facts supplied by the owner:
- The map already has changing historical polity polygons from Cliopatria, a roughly 50 km hex grid, historical population rasters derived from HYDE via Stadester (32 snapshots), historical city points from Reba, Reitsma & Seto (2016), and Maddison Project Database 2023 income/population series. Do not pretend to inspect project files.
- A prior England-1700 pilot found scope and citation problems. Dataset rows can follow modern-country boundaries while our map uses historical states. Broad era names are not observation dates.
- Every tile can receive a computed baseline; direct evidence should override only matching geography, dates and definitions. Unknowns are allowed. Population, income, military and technology must not all be inferred from political size.
- The website may be used commercially. Existing project notes flag Correlates of War redistribution as requiring permission and Seshat variables as noncommercial/restricted. Check current official metadata if relevant; do not assume either is available for reuse or use a mirror to bypass conditions. This task authorizes research of source pages, not account registration, bulk downloads or permission requests.

TASK: return at most SIX genuinely useful source records, including the existing population, income and city sources where they belong. Prefer machine-readable data with broad coverage, exact geography and stable citations. Supplement these with a military personnel source or a regional historical population source only if it materially closes a gap. If no suitably reusable source exists, report the gap rather than pad the list.

For EACH record provide:
1. Exact dataset/title, authors, version, official landing URL, direct data/access link and documentation URL. Homepages alone are insufficient. Indicate which pages/tables/files you actually opened; a snippet is only a lead.
2. Variables and original units, temporal coverage, time-step and geographic coverage/resolution. Explicitly distinguish modern countries, historical polities, regions, cities and grids. Note boundary changes and splices.
3. Missingness and comparability: observed versus reconstructed, establishment versus actual military strength, city proper versus urban area, source-year differences, PPP benchmarks for income. Do not assume a globally constant conversion between international-dollar series.
4. Exact licence/terms URL and a SHORT relevant excerpt. Distinguish documentation/code licence from underlying data licence. Report commercial use, redistribution and derived-data obligations as supported, uncertain or restricted. Do not infer permission from free access.
5. A practical join method to historical polygons: spatial intersection for grids, coordinates for cities, or explicit boundary crosswalk for country series. State what would remain an approximation. Administrative naming is not enough to establish matching territory. A national mean must not be passed off as measured tile income.
6. At most TWO small numeric sample observations that you can directly verify in an accessible table/data file, retaining their original units, actual year, geographic scope and row/table locator. Samples are optional: return null if you only accessed metadata. Do not reconstruct inaccessible rows from memory.
7. Reuse payoff: which broad periods/regions/variables it covers, which gaps remain, and approximate file size/access friction if documented.

OUTPUT: concise Markdown with:
- one source comparison table (source, variable, period, geography, access format, licence status);
- numbered source records containing the evidence above;
- an ordered recommendation: what the project can reuse first, what requires geographical reconciliation, and what genuinely needs targeted historical research;
- a short gap list by period/region/statistic. Separate absence in a dataset from evidence you could not access.

Do not generate worldwide tier rates, production/luxury multipliers, technology lags or lists of every polity. Do not turn a few sample rows into universal historical rules. This report will be reviewed locally; it is NOT input for an automatic data importer.
