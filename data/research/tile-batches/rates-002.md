# rates-002: tier rates

Estimate typical per-person figures for three tiers of non-great-power states in each history era.
They are world-wide defaults for polities nobody has researched yet, so give a sober middle value.

Tiers: "major" (large or well organised regional state), "minor" (small settled state with some
institutions), "undeveloped" (thinly organised, without cities or regular taxation).

For every era and tier give:
- gdp_per_person_2011usd: ANNUAL economic output (GDP) per person in 2011 international dollars, the unit
  of the Maddison Project Database, in every era. Not money of that period and not gold. If your source uses
  another unit (such as 1990 dollars), convert it and say how in method.
- troops_per_1000: one total military-personnel count per 1,000 people. State coverage and source date;
  do not divide into force types or require a service-status classification. This queue remains paused.
- production_index and luxury_index: output of ordinary goods and of high-value trade goods per person,
  relative to the "major" tier of the SAME era, which is 1.
- tech_lag: 0 if this tier usually used the era's own level of technology, 1 if one era behind.
- src: real works (author, year, title). method: how you reached the numbers, briefly. conf: "high",
  "medium" or "low". Do not invent sources or precision; null with a reason in method is acceptable.

OUTPUT: ONLY one JSON array in one ```json block, no prose, one object per era and tier:
[{"era":"era id","tier":"major","gdp_per_person_2011usd":null,"troops_per_1000":null,"production_index":null,
"luxury_index":null,"tech_lag":null,"src":"","method":"","conf":"low"}]

## Eras (answer all three tiers for each)

| Era id | Era | Dates |
|---|---|---|
| history-41 | Revolutionary Era | 1776 CE to 1847 CE |
| history-42 | The Long 19th Century | 1848 CE to 1917 CE |
| owner-1918 | Roaring 20s | 1918 CE to 1928 CE |
| history-43 | Depression and World War II | 1929 CE to 1945 CE |
| history-44 | Postwar era | 1947 CE to 1994 CE |
| owner-1995 | Era of optimism | 1995 CE to 2000 CE |
| history-45 | Digital globalization and now | 2001 CE to 2026 CE |