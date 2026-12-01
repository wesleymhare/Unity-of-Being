# deepseek-005 | Through 1023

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
{"packet":"deepseek-005","sources":{"a":["author and title","source URL","licence name","terms URL"]},"rows":[[1,{"t":[123,"a","table or record locator"]}],[2,{}]]}

| ID | QID | Polity | Era | Year | Fields |
|---|---|---|---|---:|---|
| 1 | Q8575586 | Umayyad Caliphate | history-36 | 706 | t w e r f p l y |
| 2 | Q9683 | Tang Dynasty | history-36 | 732 | t w e r f p l y |
| 3 | Q15146034 | Göktürk Khaganate | history-36 | 570 | t w e r i f p l y |
| 4 | Q188836 | Xiongnu | history-36 | -28 | t w e r i f p l y |
| 5 | Q12536 | Abbasid Caliphate | history-36 | 796 | t w e r f p l y |
| 6 | Q861054 | Xianbei | history-36 | 148 | t w e r i f p l y |
| 7 | Q12536 | Abbasid Caliphate | history-37 | 933 | t w e r f p l y |
| 8 | Q12544 | Roman Empire | history-36 | 300 | t w e r i f p l y |
| 9 | Q12490507 | Rashidun Caliphate | history-36 | 649 | t w e r f p l y |
| 10 | Q831218 | Uyghur Khaganate | history-36 | 796 | t w e r i f p l y |
| 11 | Q1277895 | Türgesh | history-36 | 720 | t w e r i f p l y |
| 12 | Q389688 | Achaemenid Empire | history-35 | -444 | t w e r i f p l y |
| 13 | Q155361 | Rouran Khaganate | history-36 | 478 | t w e r i f p l y |
| 14 | Q389688 | Achaemenid Empire | history-36 | -332 | t w e r i f p l y |
| 15 | Q1661685 | Sasanian Empire | history-36 | 429 | t w e r i f p l y |
| 16 | Q2320005 | Ptolemaic Kingdom | history-36 | -180 | t w e r i f p l y |
| 17 | Q83958 | Macedonian Empire | history-36 | -314 | t w e r i f p l y |
| 18 | Q1068371 | Han Dynasty | history-36 | 30 | t w e r i f p l y |
| 19 | Q504769 | Xin Dynasty | history-36 | 18 | t w e r i f p l y |
| 20 | Q831218 | Uyghur Khaganate | history-37 | 846 | t w e r i f p l y |
| 21 | Q7352 | Western Jin | history-36 | 345 | t w e r i f p l y |
| 22 | Q2431480 | Tibetan Empire | history-36 | 732 | t w e r i f p l y |
| 23 | Q2431480 | Tibetan Empire | history-37 | 846 | t w e r i f p l y |
| 24 | Q7405 | Sui Dynasty | history-36 | 607 | t w e r i f p l y |
| 25 | Q41761342 | White Huns | history-36 | 485 | t w e r i f p l y |
| 26 | Q62943 | Maurya Empire | history-36 | -244 | t w e r i f p l y |
| 27 | Q175881 | Roman Republic | history-36 | -184 | t w e r i f p l y |
| 28 | Q486181 | Samanid Empire | history-37 | 942 | t w e r i f p l y |
| 29 | Q45813 | Huns | history-36 | 287 | t w e r i f p l y |
| 30 | Q9683 | Tang Dynasty | history-37 | 876 | t w e r f p l y |
| 31 | Q42834 | Western Roman Empire | history-36 | 435 | t w e r f p l y |
| 32 | Q1986139 | Parthian Empire | history-36 | -1 | t w e r i f p l y |
| 33 | Q705904 | Seleucid Empire | history-36 | -191 | t w e r i f p l y |
| 34 | Q320930 | Wei | history-36 | -204 | t w e r i f p l y |
| 35 | Q7462 | Northern Song | history-37 | 992 | t w e r i f p l y |
| 36 | Q131802 | Scythia | history-34 | -626 | t w e r i f p l y |
| 37 | Q131802 | Scythia | history-35 | -468 | t w e r i f p l y |
| 38 | Q4958 | Liao Dynasty | history-37 | 967 | t w e r i f p l y |
| 39 | Q49697 | Liu Song Dynasty | history-36 | 452 | t w e r i f p l y |
| 40 | Q1108445 | Kievan Rus' | history-37 | 952 | t w e r f p l y |
| 41 | Q2477776 | Kimek-Kipchak confederation | history-37 | 933 | t w e r i f p l y |
| 42 | Q45310 | Saffarid Dynasty | history-37 | 882 | t w e r i f p l y |
| 43 | Q2477776 | Kimek-Kipchak confederation | history-36 | 796 | t w e r i f p l y |
| 44 | Q12844800 | Ghaznavid Empire | history-37 | 992 | t w e r i f p l y |
| 45 | Q112039853 | Byzantine Empire | history-36 | 738 | t w e r i f p l y |
| 46 | Q1183338 | Median Kingdom | history-35 | -576 | t w e r i f p l y |
| 47 | Q25979 | Kushan Empire | history-36 | 194 | t w e r i f p l y |
| 48 | Q11774 | Gupta Empire | history-36 | 439 | t w e r i f p l y |
| 49 | Q7183 | Qin Dynasty | history-36 | -211 | t w e r i f p l y |
| 50 | Q62456 | Southern Qi | history-36 | 494 | t w e r i f p l y |
