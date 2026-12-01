"""Stage reviewed numerical anchors from two licensed historical datasets."""
import csv
import hashlib
import json
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from decimal import Decimal
from pathlib import Path

import tiles_research as t
here = Path(__file__).resolve().parent
root = here.parents[1]
audit = here/'historical-totals-source-audit.json'
assert not audit.exists()
rows = []
props = json.loads((root/'public/data/polities-props.json').read_text(encoding='utf8'))
army = root/'data/raw/mass-army'
meta = json.loads((army/'metadata.json').read_text(encoding='utf8'))['data']['latestVersion']
assert meta['license']['rightsIdentifier']=='CC0-1.0'
observations = army/'observations.tab'
raw = observations.read_bytes()
file_meta = next(f['dataFile'] for f in meta['files'] if f['dataFile']['id']==2460911)
assert file_meta['filename']=='OSS_mobil_repl_data.tab'
army_hash = hashlib.sha256(raw).hexdigest()
with observations.open() as f:
    soldiers = {(r['country'],int(r['year'])):(n,r['military1']) for n,r in enumerate(csv.DictReader(f,delimiter='\t'),2) if r['military1']}
# Author appendix identifies the underlying counts and flags paper establishments.
picks = [
    ('AustriaHungary','Q66504140',1675,'Hochedlinger, effective strength'),
    ('AustriaHungary','Q131964',1809,'Rothenberg, Napoleonic mobilization'),
    ('France','Q207162',1678,'Lynn, effective wartime strength'),
    ('France','Q58296',1794,'Bertaud, troop estimate reported to the Assembly'),
    ('France','Q219817',1796,'Bertaud, troop estimate reported to the Assembly'),
    ('France','Q71084',1811,'Imperial Army estimate'),
    ('Netherlands','Q170072',1672,'Van Nimwegen, effective strength'),
    ('Ottoman','Q12560',1670,'Murphey and coauthors; published total includes an estimated provincial component'),
    ('Prussia/Germany','Q27306',1740,'Jany, actual or adjusted strength'),
    ('Prussia/Germany','Q27306',1797,'Jany, actual or adjusted strength'),
    ('Russia/Soviet Union','Q34266',1734,'Pintner, historical estimate'),
    ('Russia/Soviet Union','Q34266',1811,'Russian State Military Archives via Beskrovny'),
    ('Spain','Q80702',1675,'Parker, Spanish military estimate'),
    ('Sweden','Q215443',1697,'Nordmann, Swedish military estimate'),
    ('United Kingdom','Q330362',1652,'Firth, Commonwealth army strength'),
    ('United Kingdom','Q179876',1678,'Childs, English army strength'),
    ('United Kingdom','Q23666',1774,'Floud et al. and parliamentary returns, effective strength'),
    ('United Kingdom','Q23666',1798,'Floud et al. and parliamentary returns, effective strength'),
]
appendix = 'https://scheve-research.org/wp-content/uploads/2020/09/onorato-et-al-online-appendix-proof.pdf'
for country,qid,year,detail in picks:
    line,n=soldiers[country,year]
    total=Decimal(n)*1000
    assert total==total.to_integral_value()
    src=(f'Onorato, Scheve and Stasavage, Technology and the Era of the Mass Army (2014), '
         f'{country}, {year}, military1, row {line}. CC0: https://doi.org/10.7910/DVN/25198')
    method=(f'{detail}. Source estimates of troops under national command for foreign defense; early reporting coverage varies. '
            f'Source in thousands times 1000. See the country section of {appendix}.')
    rows.append(dict(qid=qid,year=year,src=src,field='troops',value=int(total),method=method,
                     row=line,raw_value=n,sha256=army_hash,scope=country))
# Exact historical territories from Full data, restricted to years before dissolution/secession.
target={('SUN',1970):'Q15180',('YUG',1970):'Q83286',('CSK',1960):'Q33946',('SDN',1985):'Q1049',('SDN',1998):'Q1049'}
book=root/'data/raw/maddison/mpd2023_web.xlsx'
digest=hashlib.sha256(book.read_bytes()).hexdigest()
assert digest==json.loads((root/'data/raw/maddison/reviewed-2022.json').read_text(encoding='utf8'))['source_sha256']
with zipfile.ZipFile(book) as z:
    strings=[''.join(e.itertext()) for e in ET.fromstring(z.read('xl/sharedStrings.xml'))]
    for _,r in ET.iterparse(z.open('xl/worksheets/sheet5.xml')):
        if not r.tag.endswith('}row'): continue
        c={i.get('r')[0]:i.findtext('{*}v') for i in r}
        if r.get('r')!='1' and c.get('A') and c.get('D'):
            code,year=strings[int(c['A'])],int(c['D'])
            if (code,year) in target:
                assert c.get('E') and c.get('F')
                g,p=float(c['E']),float(c['F'])
                scope=strings[int(c['B'])]
                src=f'Bolt and van Zanden, Maddison Project Database 2023, CC BY 4.0. {scope} ({code}), {year}, Full data row {r.get("r")}. https://doi.org/10.34894/INZBF2'
                rows.append(dict(qid=target[code,year],year=year,field='wealth_total_2011usd',value=g*p*1000,
                                 src=src,method='Annual output at 2011 international prices: original GDP/person times population in thousands times 1000.',
                                 row=int(r.get('r')),gdppc=g,pop_thousands=p,scope=scope,sha256=digest))
        r.clear()
assert len(rows)==len(picks)+len(target)
groups=defaultdict(list)
store=t.load_store()
for r in rows:
    q,y=r['qid'],r['year']
    mapped=[p for p in props if p.get('q')==q and not p.get('g') and p['s']<=y<=p['e']]
    assert len(mapped)==1,(q,y)
    m=mapped[0]
    era=next(e for e in t.ERA_DATA if e['start']<=y<=e['end'])
    old=store['polities'].get(q,{}).get('slots',{}).get(era['id'],{})
    assert old.get(r['field']) is None and (r['field']=='troops' or old.get('year',y)==y)
    r.update(era=era['id'],name=m['n'])
    field='troops' if r['field']=='troops' else 'wealth'
    slot=dict(era=r['era'],year=y,identity_status='valid',scope=m['n']+'; '+r['scope'],conf='medium',src=r['src'],
              methods={field:r['method']},source_refs={field:r['src']},**{r['field']:r['value']})
    if field=='wealth':
        slot.update(wealth_from=max(era['start'],m['s'],y-5),wealth_to=min(era['end'],m['e'],y+5))
    else:
        slot['troops_note']=r['method']
    groups[q].append((r,slot))
number=max(int(p.stem[4:]) for p in Path(t.ERA_DIR).glob('era-*.json'))
for q,rs in groups.items():
    number+=1
    packet=f'era-{number:03d}'
    slots=[s for _,s in rs]
    manifest=dict(kind='era',version=5,qid=q,name=rs[0][0]['name'],slots=[dict(era=s['era'],year=s['year']) for s in slots])
    reply=dict(qid=q,slots=slots,where={'src':slots[0]['src']})
    n,problems=t.take_era(reply,manifest,store)
    assert n==len(slots) and not problems,(q,problems)
    assert t.write_packet(t.ERA_DIR,packet,f'# {packet}: automatic historical numerical observations\n',manifest)
    with (here/'replies'/f'{packet}-source-historical-totals.json').open('x',encoding='utf8') as f:
        json.dump(reply,f,indent=2,ensure_ascii=False)
    for r,_ in rs:r['packet']=packet
audit.write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
print(len(rows),'historical numerical values')
