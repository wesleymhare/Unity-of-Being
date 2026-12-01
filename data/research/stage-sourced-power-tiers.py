"""Stage named great-power classifications from the CC0 mass-army replication sample."""
import csv
import json
from pathlib import Path

import tiles_research as t

here = Path(__file__).resolve().parent
root = here.parents[1]
audit = here/'great-power-sample-source-audit.json'
assert not audit.exists()
raw = root/'data/raw/mass-army'
metadata = json.loads((raw/'metadata.json').read_text(encoding='utf8'))['data']['latestVersion']
assert metadata['license']['rightsIdentifier']=='CC0-1.0'
with (raw/'observations.tab').open() as file:
    sample = {(r['country'],int(r['year'])):n for n,r in enumerate(csv.DictReader(file,delimiter='\t'),2)}
# One representative, historically identified government per national lineage and era.
# The sample is partial. Its absence says nothing about any other polity's rank.
groups = [
 ('AustriaHungary','Q66504140',[1675]), ('AustriaHungary','Q131964',[1809]), ('AustriaHungary','Q28513',[1909]),
 ('France','Q207162',[1678]), ('France','Q71084',[1811]), ('France','Q70802',[1909,1923,1938]),
 ('France','Q200686',[1998]), ('Netherlands','Q170072',[1672]), ('Ottoman','Q12560',[1670]),
 ('Prussia/Germany','Q27306',[1740,1797]), ('Prussia/Germany','Q43287',[1909]), ('Prussia/Germany','Q7318',[1938]),
 ('Russia/Soviet Union','Q34266',[1734,1811,1909]), ('Russia/Soviet Union','Q15180',[1938,1969]),
 ('Spain','Q80702',[1675]), ('Sweden','Q215443',[1697]), ('United Kingdom','Q23666',[1756,1798]),
 ('China','Q148',[1969,1998]), ('Italy','Q172579',[1909,1938]), ('Japan','Q188712',[1909,1923,1938]),
 ('USA','Q30',[1909,1923,1938,1969,1998])]
props=json.loads((root/'public/data/polities-props.json').read_text(encoding='utf8'))
store=t.load_store()
rows=[]
for series,qid,years in groups:
    for year in years:
        line=sample[series,year]
        mapped=[r for r in props if r.get('q')==qid and not r.get('g') and r['s']<=year<=r['e']]
        if len(mapped)!=1:
            continue  # A shared map ID cannot distinguish the governments.
        era=next(e['id'] for e in t.ERA_DATA if e['start']<=year<=e['end'])
        assert qid not in store['tags'].get(era,{})
        rows.append(dict(era=era,qid=qid,year=year,series=series,name=mapped[0]['n'],row=line,tier='great',
                         source='Onorato, Scheve and Stasavage (2014), great-power sample, CC0 replication archive https://doi.org/10.7910/DVN/25198 ; see Online Appendix, Data on Military Mobilization.'))
packet='tags-015'
manifest=dict(kind='tags',expected=[[r['era'],r['qid']] for r in rows])
reply=[[r['era'],r['qid'],'great'] for r in rows]
n,problems=t.take_tags(reply,manifest,store)
assert n==len(rows) and not problems
assert t.write_packet(t.TILE_DIR,packet,'# Automatic historical great-power sample, already sourced\n',manifest)
with (here/'replies'/f'{packet}-source-great-powers.json').open('x',encoding='utf8') as file:
    json.dump(reply,file,indent=2)
audit.write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
print(len(rows),'positive great-power classifications')
