# rates-001: tier rates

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
| history-32 | Copper age | 5000 BCE to 3301 BCE |
| history-33 | Bronze Age | 3300 BCE to 1201 BCE |
| history-34 | Iron Age | 1200 BCE to 601 BCE |
| history-35 | High axial age | 600 BCE to 337 BCE |
| history-36 | Cosmopolitan empires | 336 BCE to 842 CE |
| history-37 | The Iron Century | 843 CE to 1023 CE |
| history-38 | High Middle Ages | 1024 CE to 1349 CE |
| history-39 | Renaissance | 1350 CE to 1572 CE |
| history-40 | Early modern and Enlightenment | 1573 CE to 1775 CE |