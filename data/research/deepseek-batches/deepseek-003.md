# deepseek-003 | 1776–1945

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
{"packet":"deepseek-003","sources":{"a":["author and title","source URL","licence name","terms URL"]},"rows":[[1,{"t":[123,"a","table or record locator"]}],[2,{}]]}

| ID | QID | Polity | Era | Year | Fields |
|---|---|---|---|---:|---|
| 1 | Q15180 | Union of Soviet Socialist Republics | history-43 | 1938 | w f p l y |
| 2 | Q34266 | Russian Empire | history-42 | 1909 | t w e i f p l y |
| 3 | Q34266 | Russian Empire | history-41 | 1811 | w e i f p l y |
| 4 | Q30 | United States of America | history-43 | 1938 | w i f p l y |
| 5 | Q30 | United States of America | history-42 | 1909 | w i f p l y |
| 6 | Q30 | United States of America | owner-1918 | 1923 | w i f p l y |
| 7 | Q188712 | Empire of Japan | history-43 | 1938 | t w e f p l y |
| 8 | Q7318 | Nazi Germany | history-43 | 1938 | t w e i f p l y |
| 9 | Q71084 | First French Empire | history-41 | 1811 | w e i f p l y |
| 10 | Q43287 | German Empire | history-42 | 1909 | t w e i f p l y |
| 11 | Q28513 | Austria-Hungary | history-42 | 1909 | t w e i f p l y |
| 12 | Q131964 | Austrian Empire | history-41 | 1809 | w e i f p l y |
| 13 | Q188712 | Empire of Japan | owner-1918 | 1923 | t w e f p l y |
| 14 | Q70802 | French Third Republic | owner-1918 | 1923 | t w e i f p l y |
| 15 | Q70802 | French Third Republic | history-43 | 1938 | t w e i f p l y |
| 16 | Q70802 | French Third Republic | history-42 | 1909 | t w e i f p l y |
| 17 | Q188712 | Empire of Japan | history-42 | 1909 | t w e f p l y |
| 18 | Q23666 | Kingdom of Great Britain | history-41 | 1798 | w e i f p l y |
| 19 | Q27306 | Kingdom of Prussia | history-41 | 1797 | w e i f p l y |
| 20 | Q172579 | Kingdom of Italy | history-43 | 1938 | t w e f p l y |
| 21 | Q172579 | Kingdom of Italy | history-42 | 1909 | t w e f p l y |
| 22 | Q139319 | Russian Republic | owner-1918 | 1918 | t w e r i f p l y |
| 23 | Q139319 | Russian Republic | history-42 | 1917 | t w e r i f p l y |
| 24 | Q15180 | Union of Soviet Socialist Republics | owner-1918 | 1925 | t w e r f p l y |
| 25 | Q236036 | Republics of the Soviet Union | owner-1918 | 1920 | t w e r i f p l y |
| 26 | Q8680 | British Colonial Empire | owner-1918 | 1923 | t w e r i f p l y |
| 27 | Q8680 | British Colonial Empire | history-42 | 1882 | t w e r i f p l y |
| 28 | Q8680 | British Colonial Empire | history-43 | 1937 | t w e r i f p l y |
| 29 | Q16 | Canada | history-43 | 1938 | t w e r i f p l y |
| 30 | Q223 | Greenland | history-43 | 1934 | t w e r i f p l y |
| 31 | Q8733 | Qing Dynasty | history-41 | 1812 | t w e r i f p l y |
| 32 | Q8733 | Qing Dynasty | history-42 | 1880 | t w e r i f p l y |
| 33 | Q19951607 | French Africa | history-43 | 1937 | t w e r i f p l y |
| 34 | Q80702 | Spanish Empire | history-41 | 1812 | t w e r i f p l y |
| 35 | Q148 | Republic of China | history-43 | 1938 | t w e r i f p l y |
| 36 | Q19951607 | French Africa | history-42 | 1882 | t w e r i f p l y |
| 37 | Q19951607 | French Africa | owner-1918 | 1923 | t w e r i f p l y |
| 38 | Q179848 | British Africa | owner-1918 | 1923 | t w e r i f p l y |
| 39 | Q148 | Republic of China | history-42 | 1914 | t w e r i f p l y |
| 40 | Q175379 | Empire of China | history-42 | 1916 | t w e r i f p l y |
| 41 | Q31113 | Kuomintang | history-43 | 1929 | t w e r i f p l y |
| 42 | Q179848 | British Africa | history-42 | 1901 | t w e r i f p l y |
| 43 | Q179848 | British Africa | history-43 | 1937 | t w e r i f p l y |
| 44 | Q31113 | Kuomintang | owner-1918 | 1923 | t w e r i f p l y |
| 45 | Q408 | Commonwealth of Australia | history-43 | 1937 | t w e r f p l y |
| 46 | Q31113 | Kuomintang | history-42 | 1917 | t w e r i f p l y |
| 47 | Q408 | Commonwealth of Australia | history-42 | 1911 | t w e r f p l y |
| 48 | Q408 | Commonwealth of Australia | owner-1918 | 1923 | t w e r f p l y |
| 49 | Q155 | Brazilian Republic | history-42 | 1905 | t e r i f p l y |
| 50 | Q155 | Brazilian Republic | owner-1918 | 1923 | t e r i f p l y |
