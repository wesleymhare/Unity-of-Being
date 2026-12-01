# deepseek-004 | 1024–1775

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
{"packet":"deepseek-004","sources":{"a":["author and title","source URL","licence name","terms URL"]},"rows":[[1,{"t":[123,"a","table or record locator"]}],[2,{}]]}

| ID | QID | Polity | Era | Year | Fields |
|---|---|---|---|---:|---|
| 1 | Q34266 | Russian Empire | history-40 | 1734 | w e i f p l y |
| 2 | Q80702 | Spanish Empire | history-40 | 1675 | w e i f p l y |
| 3 | Q12560 | Ottoman Empire | history-40 | 1670 | w e i f p l y |
| 4 | Q215443 | Swedish Empire | history-40 | 1697 | w e i f p l y |
| 5 | Q66504140 | Habsburg Monarchy | history-40 | 1675 | w e i f p l y |
| 6 | Q207162 | Kingdom of France | history-40 | 1678 | w e i f p l y |
| 7 | Q23666 | Kingdom of Great Britain | history-40 | 1774 | w e i f p l y |
| 8 | Q27306 | Kingdom of Prussia | history-40 | 1740 | w e i f p l y |
| 9 | Q170072 | Dutch Republic | history-40 | 1672 | w e i f p l y |
| 10 | Q186096 | Tsardom of Russia | history-40 | 1646 | t w e r f p l y |
| 11 | Q12557 | Mongol Empire | history-38 | 1250 | t w e r f p l y |
| 12 | Q7313 | Yuan Dynasty | history-39 | 1362 | t w e r i f p l y |
| 13 | Q7313 | Yuan Dynasty | history-38 | 1322 | t w e r i f p l y |
| 14 | Q8733 | Qing Dynasty | history-40 | 1710 | t w e r i f p l y |
| 15 | Q190513 | Khanate of Sibir | history-39 | 1500 | t w e r i f p l y |
| 16 | Q186096 | Tsardom of Russia | history-39 | 1560 | t w e r f p l y |
| 17 | Q190513 | Khanate of Sibir | history-40 | 1580 | t w e r i f p l y |
| 18 | Q79965 | Golden Horde | history-38 | 1322 | t w e r i f p l y |
| 19 | Q79965 | Golden Horde | history-39 | 1461 | t w e r i f p l y |
| 20 | Q170770 | Grand Principality of Moscow | history-39 | 1448 | t w e r i f p l y |
| 21 | Q19927420 | Mongol Khanate | history-39 | 1520 | t w e r i f p l y |
| 22 | Q9903 | Ming Dynasty | history-39 | 1474 | t w e r i f p l y |
| 23 | Q151536 | Novgorod Republic | history-39 | 1416 | t w e r i f p l y |
| 24 | Q4332415 | Four Oirats | history-39 | 1438 | t w e r i f p l y |
| 25 | Q8959 | Northern Yuan | history-39 | 1407 | t w e r i f p l y |
| 26 | Q151536 | Novgorod Republic | history-38 | 1202 | t w e r i f p l y |
| 27 | Q484195 | Timurid Empire | history-39 | 1440 | t w e r f p l y |
| 28 | Q2477776 | Kimek-Kipchak confederation | history-38 | 1130 | t w e r i f p l y |
| 29 | Q1923401 | Dzungar Khanate | history-40 | 1682 | t w e r i f p l y |
| 30 | Q3708094 | Great Seljuk Empire | history-38 | 1120 | t w e r i f p l y |
| 31 | Q62623 | Kalmar Union | history-39 | 1464 | t w e r i f p l y |
| 32 | Q2553863 | White Horde | history-39 | 1374 | t w e r i f p l y |
| 33 | Q63134381 | Khwarezmid Empire | history-38 | 1218 | t w e r i f p l y |
| 34 | Q12560 | Ottoman Empire | history-39 | 1461 | t w e r i f p l y |
| 35 | Q1433867 | Kazakh Khanate | history-40 | 1674 | t w e r f p l y |
| 36 | Q178084 | Ilkhanate | history-38 | 1318 | t w e r i f p l y |
| 37 | Q155594 | House of Oldenburg | history-39 | 1454 | t w e r i f p l y |
| 38 | Q1433867 | Kazakh Khanate | history-39 | 1520 | t w e r i f p l y |
| 39 | Q3402317 | Tümed | history-39 | 1560 | t w e r i f p l y |
| 40 | Q3402317 | Tümed | history-40 | 1636 | t w e r i f p l y |
| 41 | Q1062546 | Later Jin Dynasty | history-40 | 1632 | t w e r f p l y |
| 42 | Q9903 | Ming Dynasty | history-40 | 1608 | t w e r i f p l y |
| 43 | Q63149558 | Afsharid Iran | history-40 | 1745 | t w e r i f p l y |
| 44 | Q80702 | Spanish Empire | history-39 | 1544 | t w e r i f p l y |
| 45 | Q33296 | Mughal Empire | history-40 | 1674 | t w e r f p l y |
| 46 | Q862304 | Kara-Khitans | history-38 | 1172 | t w e r i f p l y |
| 47 | Q644979 | Blue Horde | history-39 | 1406 | t w e r i f p l y |
| 48 | Q487829 | Chagatai Khanate | history-38 | 1322 | t w e r i f p l y |
| 49 | Q487829 | Chagatai Khanate | history-39 | 1406 | t w e r i f p l y |
| 50 | Q12844800 | Ghaznavid Empire | history-38 | 1108 | t w e r i f p l y |
