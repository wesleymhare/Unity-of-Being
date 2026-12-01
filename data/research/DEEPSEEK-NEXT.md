# DeepSeek research pass 1

Find published observations for the blank fields in the table. Each row is one polity and historical era. The year identifies the common reference date for that row. Prefer a reusable dataset covering several rows. Use evidence covering the named historical government's territory. Return null and a short reason if the date, scope, commercial reuse permission or field definition cannot be verified. Published scholarly estimates with a documented method are welcome. Leave trend fitting and extrapolation for a separate later pass.

Troops means one national military personnel total. Preserve the source's coverage in the note. Exclude paper establishments, battle contingents, casualties, and cumulative enlistments. Wealth means annual economic output in 2011 international dollars. Where possible return a published aggregate, or reconstruct it using compatible, same-year, same-scope source GDP per person and population. Record both inputs and units. The local receiver handles allocation and game-gold conversion. For tech, choose the closest supported label from the list below, explain which regular capability supports it, and give a source. The calendar alone is insufficient.

For each non-null value include source title, URL, exact table/row or page, observation year, territorial scope, unit, reuse license and license URL, and method. Return one JSON array, in table order, with keys packet, qid, era, year, scope, troops, wealth_total_2011usd, tech, evidence, missing_reasons. Evidence and missing_reasons are objects keyed by field. Skip fields already filled as indicated by the table. Keep references compact by reusing source IDs and defining them once in the first evidence object. Use only sources you can inspect.

Technology labels with earliest eligible year
Dawn of man (-300000), Ice age (-115000), Neolithic (-10000), Copper age (-5000), Bronze Age (-3300), Iron Age (-1200), High axial age (-600), Cosmopolitan empires (-336), The Iron Century (843), High Middle Ages (1024), Renaissance (1350), Early modern and Enlightenment (1573), Revolutionary Era (1776), The Long 19th Century (1848), Roaring 20s (1918), Depression and World War II (1929), Postwar era (1947), Era of optimism (1995), Digital globalization and now (2001)

| Packet | Polity ID | Polity | Era | Year | Blank fields |
|---|---|---|---|---:|---|
| era-947 | Q15180 | Union of Soviet Socialist Republics | history-43 | 1938 | troops, wealth_total_2011usd, tech |
| era-947 | Q15180 | Union of Soviet Socialist Republics | history-44 | 1970 | troops, tech |
| era-948 | Q34266 | Russian Empire | history-40 | 1734 | wealth_total_2011usd, tech |
| era-948 | Q34266 | Russian Empire | history-41 | 1811 | wealth_total_2011usd, tech |
| era-948 | Q34266 | Russian Empire | history-42 | 1909 | troops, wealth_total_2011usd, tech |
| era-949 | Q30 | United States of America | history-42 | 1909 | troops, wealth_total_2011usd, tech |
| era-949 | Q30 | United States of America | owner-1918 | 1923 | troops, wealth_total_2011usd, tech |
| era-949 | Q30 | United States of America | history-43 | 1938 | troops, wealth_total_2011usd, tech |
| era-949 | Q30 | United States of America | history-44 | 1985 | wealth_total_2011usd, tech |
| era-949 | Q30 | United States of America | owner-1995 | 1998 | wealth_total_2011usd, tech |
| era-950 | Q80702 | Spanish Empire | history-40 | 1675 | wealth_total_2011usd, tech |
| era-951 | Q188712 | Empire of Japan | history-42 | 1909 | troops, wealth_total_2011usd, tech |
| era-951 | Q188712 | Empire of Japan | owner-1918 | 1923 | troops, wealth_total_2011usd, tech |
| era-951 | Q188712 | Empire of Japan | history-43 | 1938 | troops, wealth_total_2011usd, tech |
| era-952 | Q7318 | Nazi Germany | history-43 | 1938 | troops, wealth_total_2011usd, tech |
| era-953 | Q12560 | Ottoman Empire | history-40 | 1670 | wealth_total_2011usd, tech |
| era-954 | Q200686 | French Fifth Republic | owner-1995 | 1998 | troops, wealth_total_2011usd, tech |
| era-955 | Q215443 | Swedish Empire | history-40 | 1697 | wealth_total_2011usd, tech |
| era-956 | Q71084 | First French Empire | history-41 | 1811 | wealth_total_2011usd, tech |
| era-957 | Q43287 | German Empire | history-42 | 1909 | troops, wealth_total_2011usd, tech |
| era-958 | Q28513 | Austria-Hungary | history-42 | 1909 | troops, wealth_total_2011usd, tech |
| era-959 | Q66504140 | Habsburg Monarchy | history-40 | 1675 | wealth_total_2011usd, tech |
| era-960 | Q131964 | Austrian Empire | history-41 | 1809 | wealth_total_2011usd, tech |
| era-961 | Q70802 | French Third Republic | history-42 | 1909 | troops, wealth_total_2011usd, tech |
| era-961 | Q70802 | French Third Republic | owner-1918 | 1923 | troops, wealth_total_2011usd, tech |
| era-961 | Q70802 | French Third Republic | history-43 | 1938 | troops, wealth_total_2011usd, tech |
| era-962 | Q207162 | Kingdom of France | history-40 | 1678 | wealth_total_2011usd, tech |
| era-963 | Q23666 | Kingdom of Great Britain | history-40 | 1774 | wealth_total_2011usd, tech |
| era-963 | Q23666 | Kingdom of Great Britain | history-41 | 1798 | wealth_total_2011usd, tech |
| era-964 | Q27306 | Kingdom of Prussia | history-40 | 1740 | wealth_total_2011usd, tech |
| era-964 | Q27306 | Kingdom of Prussia | history-41 | 1797 | wealth_total_2011usd, tech |
| era-965 | Q172579 | Kingdom of Italy | history-42 | 1909 | troops, wealth_total_2011usd, tech |
| era-965 | Q172579 | Kingdom of Italy | history-43 | 1938 | troops, wealth_total_2011usd, tech |
| era-966 | Q170072 | Dutch Republic | history-40 | 1672 | wealth_total_2011usd, tech |
