# Evidence pilot: England and Wales around 1700

Research a small calibration case for an historical map. We need traceable observations, not plausible-looking game numbers. Use web browsing. If browsing or a source is unavailable, say so; do not present remembered numbers as retrieved evidence. This is a review-only pilot, not a reply for the automatic receiver.

Target: England and Wales, reference year 1700. Check the political identity and territory in that year. Exclude Scotland, Ireland and overseas possessions from domestic population and GDP. Military sources may cover other territories or forces abroad: preserve their actual scope and flag the mismatch. Do not force unlike series into a ratio.

Find the following, preferring published datasets, scholarly reconstructions, historical statistics and specialist research. Two or three strong sources are better than a long generic bibliography.

1. Population: one estimate at 1700, or the nearest defensible dated observation within 1680–1720. State whether it includes Wales and give the original date and territorial scope.
2. Annual GDP per person: a matching observation if available. Record its exact original unit, price/PPP benchmark, dataset version, series name and year. Prefer the Maddison Project Database 2023 or a published reconstruction with a clearly identified series. Do not substitute modern UK geography silently. If only another dollar benchmark is available, keep that value; return null for 2011 international dollars unless a documented compatible rebasing method is available. Ordinary US inflation is not by itself a demonstrated PPP-series conversion.
3. Standing or permanently embodied military personnel: distinguish land army, cavalry included in the army, navy personnel, militia, wartime mobilisation, authorised establishment and actual strength. Do not add cavalry twice or count ships as personnel. Give the exact year, force definition and state/territorial scope. If no scope-compatible figure exists, leave the derived troops-per-1,000 rate null.
4. Spatial check: London population and one other substantial town, each dated and with its city-boundary definition. Seek one published regional population distribution covering the target territory; if unavailable, report the gap. Do not invent county shares or coordinates. Give coordinates only with an identified geographical source.

For EVERY numeric observation provide:
- value or published range, original unit, actual year and territory;
- full citation plus a direct URL and page/table/series locator;
- what you actually opened (full text, table, dataset, abstract or search snippet);
- whether the value was transcribed, calculated by you, or reconstructed by the source;
- limitations, including disagreement between sources. A source's estimate is not a census merely because it has a number.

Output a concise Markdown evidence report:

## Scope
Identity, included/excluded territory, and unresolved mismatches.

## Observations
A table with columns: statistic | value/range | unit | year | territory/definition | citation and locator | access checked | limitations.

## Calculations
Show arithmetic only for compatible observations. Troops per 1,000 = personnel / population × 1,000; report null if dates, scope or force definitions do not support it. For any GDP rebasing, show the original value, documented method and every input. Preserve original evidence if a transformation is not defensible. Do not manufacture a confidence interval; distinguish published bounds from your own uncertainty.

## Map implications
Which observations could calibrate polity totals, which constrain city tiles, and which still need geographical reconciliation? Note that a city's people are part of the total, not an addition to it. Source observations remain tied to their actual years; do not turn a nearby year into a 1700 observation. Missing regional shares will leave the map's population grid as the provisional distribution.

## What this does NOT establish
Explain what cannot be inferred about other countries, earlier eras or major/minor tiers from this one case. Do not supply production/luxury multipliers or automatic technology lags. List any additional evidence needed before a fallback could be calibrated across a region or era.

Use nulls and explicit gaps freely. Do not fill the report with guessed values to make it look complete.
