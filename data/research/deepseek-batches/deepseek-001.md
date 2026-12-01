# deepseek-001 | 2001–2026

Fill the listed fields for each historical polity at its reference year. Match the named territory. Use only data with verified terms allowing commercial reuse, sharing and any required adaptation. Cite the original data provider. Reuse source IDs across rows. Skip unknown values and restricted or unlicensed sources.

- t: national troop headcount, one number. Exclude paper strengths, casualties, reserves available for call-up, single battles and cumulative enlistment.
- w: annual GDP in 2011 international dollars for the polity's territory. Use compatible published total or same-year GDP per person × source population. Exclude treasury and revenue.
- e: exact tech label supported by documented technology in regular use. Earliest eligible years: Dawn of man (-300000) / Ice age (-115000) / Neolithic (-10000) / Copper age (-5000) / Bronze Age (-3300) / Iron Age (-1200) / High axial age (-600) / Cosmopolitan empires (-336) / The Iron Century (843) / High Middle Ages (1024) / Renaissance (1350) / Early modern and Enlightenment (1573) / Revolutionary Era (1776) / The Long 19th Century (1848) / Roaring 20s (1918) / Depression and World War II (1929) / Postwar era (1947) / Era of optimism (1995) / Digital globalization and now (2001).
- r: tier. great = one of the few powers with reach far beyond its borders, major = regionally influential organized state, minor = local state with settled institutions, undeveloped = thinly organized society without regular taxation or urban institutions.
- i: one documented influence location as [flag, place, latitude, longitude]. Flags: capital, holy_site, cultural_centre, trade_hub, migrant_destination, pilgrimage_tourism, backwater.
- f: one documented food condition as [effect, place, latitude, longitude]. Effects: famine, surplus, irrigation.
- p / l / y: published annual production / luxury output / edible food output, in that order. Each value is [quantity, original unit including commodity and basis]. Keep the source's units.

Return one compact JSON object. Each source is [author and title, original data URL, exact licence name, licence or public-domain terms URL]. Each field is [value, source ID, exact page/table/series row]. Include every row ID once, using an empty object if nothing qualifies. Output only JSON.

Schema example with placeholders:
{"packet":"deepseek-001","sources":{"a":["author and title","source URL","licence name","terms URL"]},"rows":[[1,{"t":[123,"a","table or record locator"]}],[2,{}]]}

| ID | QID | Polity | Era | Year | Fields |
|---|---|---|---|---:|---|
| 1 | Q159 | Russia | history-45 | 2020 | w e r i f p l y |
| 2 | Q16 | Canada | history-45 | 2022 | e r f p l y |
| 3 | Q350186 | Denmark | history-45 | 2008 | t w e r i f p l y |
| 4 | Q223 | Greenland | history-45 | 2021 | t w e r i f p l y |
| 5 | Q30 | United States | history-45 | 2020 | w e r f p l y |
| 6 | Q148 | China | history-45 | 2020 | w e r i f p l y |
| 7 | Q408 | Commonwealth of Australia | history-45 | 2014 | t w e r f p l y |
| 8 | Q155 | Brazil | history-45 | 2022 | e r f p l y |
| 9 | Q232 | Kazakhstan | history-45 | 2022 | e r f p l y |
| 10 | Q200686 | French Fifth Republic | history-45 | 2008 | t w e r i f p l y |
| 11 | Q414 | Argentina | history-45 | 2022 | e r i f p l y |
| 12 | Q668 | India | history-45 | 2020 | w e r i f p l y |
| 13 | Q711 | Mongolia | history-45 | 2022 | e r i f p l y |
| 14 | Q262 | Algeria | history-45 | 2022 | e r i f p l y |
| 15 | Q1049 | Sudan | history-45 | 2022 | e r i f p l y |
| 16 | Q34 | Sweden | history-45 | 2022 | e r i f p l y |
| 17 | Q5062192 | Mexico | history-45 | 2008 | t w e r i f p l y |
| 18 | Q20 | Norway | history-45 | 2022 | e r i f p l y |
| 19 | Q96 | Mexico | history-45 | 2022 | e r i f p l y |
| 20 | Q974 | Democratic Republic of the Congo | history-45 | 2022 | e r i f p l y |
| 21 | Q851 | Saudi Arabia | history-45 | 2022 | e r f p l y |
| 22 | Q794 | Iran | history-45 | 2022 | e r i f p l y |
| 23 | Q1016 | Libya | history-45 | 2022 | e r i f p l y |
| 24 | Q17435890 | Libyan Arab Republic | history-45 | 2007 | t w e r i f p l y |
| 25 | Q252 | Indonesia | history-45 | 2022 | e r f p l y |
| 26 | Q298 | Chile | history-45 | 2022 | e r i f p l y |
| 27 | Q33 | Finland | history-45 | 2020 | w e r f p l y |
| 28 | Q258 | South Africa | history-45 | 2022 | e r i f p l y |
| 29 | Q212 | Ukraine | history-45 | 2020 | w e r i f p l y |
| 30 | Q912 | Mali | history-45 | 2022 | e r i f p l y |
| 31 | Q657 | Chad | history-45 | 2022 | e r i f p l y |
| 32 | Q216632 | Mali Federation | history-45 | 2008 | t w e r i f p l y |
| 33 | Q598570 | Ukraine | history-45 | 2008 | t w e r i f p l y |
| 34 | Q419 | Peru | history-45 | 2022 | e r i f p l y |
| 35 | Q916 | Angola | history-45 | 2022 | e r i f p l y |
| 36 | Q1032 | Niger | history-45 | 2022 | e r i f p l y |
| 37 | Q43 | Türkiye | history-45 | 2022 | e r i f p l y |
| 38 | Q142 | France | history-45 | 2020 | w e r f p l y |
| 39 | Q79 | Egypt | history-45 | 2022 | e r i f p l y |
| 40 | Q1025 | Mauritania | history-45 | 2022 | e r i f p l y |
| 41 | Q750 | Bolivia | history-45 | 2022 | e r i f p l y |
| 42 | Q115 | Ethiopia | history-45 | 2022 | e r i f p l y |
| 43 | Q739 | Colombia | history-45 | 2022 | e r i f p l y |
| 44 | Q843 | Pakistan | history-45 | 2020 | w e r i f p l y |
| 45 | Q1030 | Namibia | history-45 | 2022 | e r i f p l y |
| 46 | Q924 | Tanzania | history-45 | 2022 | e r f p l y |
| 47 | Q717 | Venezuela | history-45 | 2022 | e r i f p l y |
| 48 | Q1033 | Nigeria | history-45 | 2022 | e r f p l y |
| 49 | Q23666 | Kingdom of Great Britain | history-45 | 2008 | t w e r i f p l y |
| 50 | Q889 | Afghanistan | history-45 | 2022 | e r i f p l y |
