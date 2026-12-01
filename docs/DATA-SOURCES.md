# Data sources: licences checked, and what we use

**Historical wealth, 30 November 2026.** 174 dated annual-output estimates for 79 polities. Each accepted record cites the Full data worksheet row and country/year from Bolt and van Zanden's [Maddison Project Database 2023](https://doi.org/10.34894/INZBF2), CC BY 4.0. Original-paper credits are in the existing public Maddison bibliography. The unit conversion uses the same unrounded inputs and gold-equivalent rule as the 2022 anchors. The source series use present-day borders. Reused the previously reviewed country joins, screened the 2015 outline against 2022 (85% minimum intersection over union), and required 99% overlap between the observation-year and 2015 map outlines. These are approximate scope checks on simplified polygons. Earlier periods are restricted to selected sovereign states. Bounds are clipped to the era, mapped interval and five years either side of the observation. Each is an estimate across that window. Workbook hash, inputs, exact dates, citations and match scores are in `data/research/wealth-history-source-audit.json`. `collect-historical-wealth.py` stages the source records, grouped per polity for the receiver.


## Actual troop fills, 30 Nov 2026
World Bank WDI **MS.MIL.TOTL.P1**, original source IISS, *The Military Balance*. The [indicator-specific official glossary](https://databank.worldbank.org/metadataglossary/world-development-indicators/series/MS.MIL.TOTL.P1) explicitly declares **CC BY-4.0**. Attribution, original provider and licence URL are retained in every accepted source record. The definition includes active armed forces and qualifying active paramilitary personnel, excludes non-active reservists, and warns that some national figures are estimates; no branches were inferred or summed by this project.

**434 actual source totals imported through receive.py:** 131 postwar-era anchors, 133 anchors for 1995–2000 and 170 digital-era anchors. Digital-era source year is 2020, the latest non-null observation in the retrieved series, not a claim of measured current strength. Historical series 1985–2000 uses the closest available dated observation to each era midpoint (newer year breaks ties), and requires that exact country QID to exist on the map in the observation year. No current-country proxy was assigned to a different historical state. Five published zero values are retained; missing values are not zero.

Raw API values, indicator metadata and the licence page are preserved under ignored data/raw/wdi-troops[-history]-2026-11-30. SHA256s, ISO3/QID joins, quantities, dates, coverage and references are in troop-source-audit.json and troop-history-source-audit.json. Automatic replies/manifests era-213–646 are already received, not owner paste tasks or complete full-era research. Existing wealth/population/technology entries, all existing place records, city data, terrain and boundaries are preserved. Remaining empty values are not inferred from this source.

## Larger source pass, 29 Nov 2026
- **GeoNames:** cities500.zip, countryInfo.txt, admin1CodesASCII.txt from https://download.geonames.org/export/dump/; official readme and About page explicitly apply CC BY 4.0. Commercial reuse with credit. Sources retained in data/raw/geonames with SHA256 in tile-names-audit.json; visible GeoNames/licence credit in Help and tile cards. Only exact-tile live settlement points are used; undated population fields rank names but are not imported as observations. Adds 18,689 settlement labels (24,676 named tiles total); all 84,551 titles stay unique.
- **Wikidata CC0 bulk:** preserved snapshots for 120 screened city QIDs and active states' P36 statement/rank/start/end. 57 recent, referenced whole-entity populations accepted, with dates, claim IDs and source references; 63 held. P17 plus exact map-point holder must match. Different city boundaries are not normalised; cards retain this limitation and unverified source labels. 175 additional capital flags are current snapshot records only (2026); 47 ambiguous/unmatched joins held. Reviewed CC0 English labels correct selected aliases, including Astana; original numeric replies remain unchanged.
- **MPD2023 CC BY 4.0:** official workbook verified through its exact Full data 2022 rows, source units and both Sources/Maddison original sources bibliographies. 141 compatible annual output anchors reconstructed from unrounded GDP/person × population in thousands × 1000; 134 allocated to map tiles and seven flagged without usable population tiles. 28 country records held for identifier, realm/dependency or territorial-scope review. Inputs/source rows/workbook SHA256 are in bulk-source-audit.json; held reasons in bulk-source-held.json. Conversion to project gold-equivalent/year and population allocation are identified as project modifications. Public data/maddison-sources.html preserves every source-sheet paper and the Bolt/van Zanden 2024 dataset citation, linked from Help/tile cards. Modern GDP is not silently assigned to ancient empires. No new troop, production, food, luxury, happiness or control figures inferred.

## Low-hanging-fruit pass, 29 Nov 2026
- **Natural Earth populated places + physical label areas:** [terms](https://www.naturalearthdata.com/about/terms-of-use/) explicitly place the map data in the public domain and permit commercial use without required credit. Downloaded 7,342 settlement points and 1,047 physical label-area records to `data/raw/low-hanging-fruit/`. Tile names use location/label data only; POP_MAX is a naming tie-break, not a newly dated historical population. [Populated places documentation](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/) describes mixed metro estimates; [physical labels documentation](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-physical-labels/) warns polygons are approximate label areas. Raw hashes in tile-names-audit.json.
- **Wikidata P36 capital claims:** [structured-data licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) confirms CC0. Raw 10-country snapshot `data/raw/wikidata-capitals-2026-11-29.json` retained; SHA256 and entity/claim/coordinate provenance in `data/research/capital-source-audit.json` and source replies. Joined capital IDs to Natural Earth coordinates. Ten documented influence flags imported; no population, troop, technology, tier or economic figures inferred. Dated start qualifiers permit 2016–2026 bounds for seven records; London, Madrid, Amsterdam lack a usable start here and are limited to retrieval year 2026.
- **Small city expansion, later 29 Nov:** Wikidata structured P1082/P585 population observations and P36/P17 capital/country claims, CC0 (licensing rechecked); Natural Earth coordinates public domain. Source snapshot `data/raw/wikidata-city-expansion-2026-11-29.json`; audit preserves SHA256, revision/claim IDs, observation dates, scope and corroboration links. Four additions: Reykjavík 138,772 (2025 municipality), Kigali 1,745,555 (2022 administrative city, including rural residents), Doha 1,186,023 (2020 municipality), Port Moresby 364,125 (2011 National Capital District). Statistics Iceland, Rwanda NISR and PNG NSO corroborate the respective observations. Doha's official reference URL was inaccessible on review; the Wikidata statement is retained as an unverified source claim, not independently verified census data. The conflicting preferred Port Moresby 2012/317,374 claim was rejected in favour of the official-corroborated 2011 claim. Abuja and Suva populations remain held. Six capital flags are dated to retrieval year 2026 only. These flags do not establish ancient capitals. Administrative city totals are not a uniform metropolitan population series; card scope/source labels disclose this.
- **Maddison MPD2023:** official release rechecked, CC BY4.0 with original-paper attribution conditions. No new country-income figures imported in this pass: existing values are preserved and the owner removed GDP/person from requested display. No military dataset with unresolved commercial terms was imported.

Checked on 7 Nov 2026 by reading the source's own page or record (not a mirror). The site may be run
commercially, so "commercial use OK" matters. Re-check a licence before relying on a new dataset.

## In use
### Source-report spot-check, 29 Nov 2026
The pasted source-coverage report is a proposal, not a replacement for the checked records below. Its original and review are in `data/research/replies/source-coverage-001-original.txt` and `source-coverage-001-review.md`.
- **HYDE3.3 correction to the older table below:** Utrecht University's [release README](https://raw.githubusercontent.com/UtrechtUniversity/Hyde-Platform/master/backend/README-HYDE-MODEL-v3.3.txt) applies CC BY 3.0 to HYDE data. This supersedes the older CC BY 4.0 label for that release; it also contradicts the new report's unverified NC-SA assertion. Still reconcile the exact version used by our derived grids.
- [Stadester's current repository](https://github.com/ConfoederatioVF/Stadester) and [LICENSE](https://raw.githubusercontent.com/ConfoederatioVF/Stadester/main/LICENSE) show MIT. Upstream inputs and the local downloaded revision require their own provenance check; a current README may describe a newer population model than ours.
- MPD2023 release page requires original-paper citations for graphical use as well as subsets under 12 countries. Its published licence remains CC BY 4.0.
- The new report's Reba/SEDAC restriction is not yet independently confirmed. Do not replace or remove existing data solely on that report.

| Data | Licence | Commercial use | Checked at |
|---|---|---|---|
| Cliopatria polity borders | CC BY 4.0 | yes, with credit | repo `LICENSE.md`; Zenodo record 13363121 lists `cc-by-4.0` |
| Maddison Project Database 2023 (population and GDP per person from 1 CE) | CC BY 4.0 | yes, with credit | GGDC page: "licensed under a Creative Commons Attribution 4.0 International License" |
| World Bank open data | CC BY 4.0 | yes, with credit | as stated in the app already; not re-checked 7 Nov |
| RESOLVE Ecoregions 2017 | CC BY 4.0 | yes, with credit | not re-checked 7 Nov |
| Natural Earth | public domain | yes | naturalearthdata.com |
| Wikidata | CC0 | yes | Wikidata terms (not re-checked 7 Nov) |
| Wikipedia text | CC BY-SA | yes, with credit and share-alike | Wikipedia terms |
| Wikimedia Commons images | per file | depends on the file | licence on each file page |
| OpenStreetMap | ODbL | yes, with credit | embed only |

## Checked, not used yet (safe if we do)
| Data | Licence | Notes |
|---|---|---|
| HYDE 3.3 (population, built-up area and land use, 10,000 BCE to 2023 CE) | CC BY 4.0 | Utrecht University record 94FNH0; 5 arc-minute ESRI ASCII grids. Good for a Biomes "land use" or a population-density layer. A newer HYDE 3.4/3.5 exists; use the latest when we do. |
| CHELSA-TraCE21k (temperature and precipitation every 100 years for 21,000 years) | CC BY-SA (EnviDat page header); the description text says CC BY 2.0 | Both allow commercial use. If the SA applies, layers derived from it must be shared under the same licence, which suits this open project. 30 arc-second global grids are very large: download only a few time slices and coarsen. See `docs/PLAN-REALISTIC-CLIMATE.md`. |

## Not safe for a commercial site
| Data | Why |
|---|---|
| Seshat Databank variables (army size, hierarchy...) | Seshat's download page and user agreement are reported as CC BY-NC-SA (non-commercial; seen in search results, the live page needs a login). Only the Cliopatria borders are CC BY. A mirror claims CC0 for the GitHub copy; the owner would have to confirm in writing. |
| Correlates of War (military personnel and spending, 1816-2022) | Not redistributable without written permission of the project. |
| CShapes 2.0 | CC BY-NC. |
| Euratlas | Proprietary. |
| SIPRI Military Expenditure Database | No explicit licence found, so treated as not reusable. |

## Not yet checked (hosts not reachable from the build environment)
- World Historical Gazetteer (advertises CC BY 4.0 datasets), Pleiades (CC BY per older sources) and
  ORBIS (no licence statement found). Useful for Societies hubs and ancient places.
- PaleoClim: no licence statement found.

## Rule of thumb
Prefer CC BY, CC0 and public domain. CC BY-SA is acceptable when the share-alike condition is met.
Do not ship NC or "ask permission" data. Credit every dataset in `index.html` (Sources) and `README.md`.
