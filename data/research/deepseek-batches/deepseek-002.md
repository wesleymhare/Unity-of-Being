# deepseek-002 | 1947–2000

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
{"packet":"deepseek-002","sources":{"a":["author and title","source URL","licence name","terms URL"]},"rows":[[1,{"t":[123,"a","table or record locator"]}],[2,{}]]}

| ID | QID | Polity | Era | Year | Fields |
|---|---|---|---|---:|---|
| 1 | Q30 | United States of America | history-44 | 1985 | w i f p l y |
| 2 | Q30 | United States of America | owner-1995 | 1998 | w i f p l y |
| 3 | Q200686 | French Fifth Republic | owner-1995 | 1998 | w i f p l y |
| 4 | Q15180 | Union of Soviet Socialist Republics | history-44 | 1970 | f p l y |
| 5 | Q159 | Russian Federation | owner-1995 | 1998 | w e r i f p l y |
| 6 | Q159 | Russian Federation | history-44 | 1992 | w e r i f p l y |
| 7 | Q16 | Canada | history-44 | 1985 | e r i f p l y |
| 8 | Q16 | Canada | owner-1995 | 1998 | e r i f p l y |
| 9 | Q350186 | Denmark | history-44 | 1970 | t w e r i f p l y |
| 10 | Q350186 | Denmark | owner-1995 | 1998 | t w e r i f p l y |
| 11 | Q19951607 | French Africa | history-44 | 1952 | t w e r i f p l y |
| 12 | Q200686 | French Fifth Republic | history-44 | 1976 | t w e r i f p l y |
| 13 | Q408 | Commonwealth of Australia | history-44 | 1970 | t w e r f p l y |
| 14 | Q408 | Commonwealth of Australia | owner-1995 | 1998 | t w e r f p l y |
| 15 | Q155 | Federated Republic of Brazil | history-44 | 1985 | e r f p l y |
| 16 | Q155 | Republic of Brazil | owner-1995 | 1998 | e r f p l y |
| 17 | Q179848 | British Africa | history-44 | 1954 | t w e r i f p l y |
| 18 | Q232 | Kazakhstan | history-44 | 1993 | e r f p l y |
| 19 | Q232 | Kazakhstan | owner-1995 | 1998 | e r f p l y |
| 20 | Q17427 | Communist Party of China | history-44 | 1948 | t w e r i f p l y |
| 21 | Q414 | Argentine Republic | history-44 | 1985 | e r i f p l y |
| 22 | Q414 | Argentine Republic | owner-1995 | 1998 | e r i f p l y |
| 23 | Q668 | Republic of India | history-44 | 1985 | w e r i f p l y |
| 24 | Q668 | Republic of India | owner-1995 | 1998 | w e r i f p l y |
| 25 | Q212056 | Mongolian People's Republic | history-44 | 1969 | t w e r i f p l y |
| 26 | Q711 | Mongolia | history-44 | 1992 | e r i f p l y |
| 27 | Q711 | Mongolia | owner-1995 | 1998 | e r i f p l y |
| 28 | Q262 | People's Democratic Republic of Algeria | history-44 | 1985 | e r i f p l y |
| 29 | Q262 | People's Democratic Republic of Algeria | owner-1995 | 1998 | e r i f p l y |
| 30 | Q876185 | British East Africa | history-44 | 1964 | t w e r i f p l y |
| 31 | Q8680 | British Colonial Empire | history-44 | 1970 | t w e r i f p l y |
| 32 | Q1049 | Republic of Sudan | history-44 | 1985 | e r i f p l y |
| 33 | Q1049 | Republic of Sudan | owner-1995 | 1998 | e r i f p l y |
| 34 | Q258 | South Africa | history-44 | 1985 | w e r i f p l y |
| 35 | Q34 | Kingdom of Sweden | history-44 | 1985 | e r i f p l y |
| 36 | Q34 | Kingdom of Sweden | owner-1995 | 1998 | e r i f p l y |
| 37 | Q5062192 | Mexico | history-44 | 1970 | t w e r i f p l y |
| 38 | Q5062192 | Mexico | owner-1995 | 1998 | t w e r i f p l y |
| 39 | Q213510 | Belgian Congo | history-44 | 1954 | t w e r i f p l y |
| 40 | Q20 | Kingdom of Norway | history-44 | 1985 | w e r i f p l y |
| 41 | Q20 | Kingdom of Norway | owner-1995 | 1998 | w e r i f p l y |
| 42 | Q824489 | Estado Novo | history-44 | 1970 | t w e r i f p l y |
| 43 | Q6500954 | Zaire | history-44 | 1984 | t w e r i f p l y |
| 44 | Q6500954 | Zaire | owner-1995 | 1995 | t w e r i f p l y |
| 45 | Q974 | Republic of the Congo | history-44 | 1985 | w e r i f p l y |
| 46 | Q851 | Kingdom of Saudi Arabia | history-44 | 1985 | e r f p l y |
| 47 | Q851 | Kingdom of Saudi Arabia | owner-1995 | 1998 | e r f p l y |
| 48 | Q794 | Islamic Republic of Iran | history-44 | 1985 | e r i f p l y |
| 49 | Q207991 | Pahlavi Dynasty | history-44 | 1962 | t w e r i f p l y |
| 50 | Q794 | Islamic Republic of Iran | owner-1995 | 1998 | e r i f p l y |
