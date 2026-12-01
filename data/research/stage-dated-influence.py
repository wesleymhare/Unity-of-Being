"""Stage verified capital influence only, grouped by polity for the normal receiver."""
import json
from collections import defaultdict
from pathlib import Path

import tiles_research as t

here = Path(__file__).resolve().parent
raw = here.parent / 'raw' / 'factbook-capitals'
audit = here / 'dated-influence-source-audit.json'
assert not audit.exists(), 'Preserve previously staged evidence'
rows = json.loads((raw / 'verified.json').read_text(encoding='utf8'))
groups = defaultdict(list)
for row in rows:
    groups[row['qid']].append(row)
store = t.load_store()
number = max(int(p.stem[4:]) for p in Path(t.ERA_DIR).glob('era-*.json'))
assert number + len(groups) < 1000
for qid, group in sorted(groups.items()):
    number += 1
    packet = f'era-{number:03d}'
    entries = []
    requested = {}
    for r in group:
        r['packet'] = packet
        if 'statement' in r:
            source = f"Wikidata P36 (CC0), {r['statement']}. Point: {r['coord']}."
        else:
            source = (f"US Central Intelligence Agency, The World Factbook {r['year']}, "
                      f"{r['country']}, Government / Capital, line {r['line']}. "
                      f"https://www.gutenberg.org/ebooks/{r['book']}. Natural Earth point {r['ne_id']} (public domain).")
        for f in r.get('factbook', []):
            source += f" Also recorded in The World Factbook {f['year']}, https://www.gutenberg.org/ebooks/{f['book']}."
        entries.append(dict(place=r['place'], lat=r['lat'], lng=r['lng'], flags=['capital'],
                            note=source, **{'from':r['from'], 'to':r['to']}))
        requested[r['era']] = r['from']
    old_source = store['polities'].get(qid, {}).get('where', {}).get('influence', {}).get('src')
    source = old_source or 'Dated capital evidence from Wikidata and the CIA World Factbook. See the individual place notes.'
    slots = [dict(era=era, year=year) for era, year in requested.items()]
    manifest = dict(kind='era',version=5,qid=qid,name=group[0]['name'],slots=slots)
    reply = dict(qid=qid,slots=[dict(**s,scope=group[0]['name'],identity_status='valid',src=source,conf='medium') for s in slots],
                 where=dict(src=source,influence=entries))
    accepted, problems = t.take_era(reply,manifest,store)
    assert accepted==len(entries) and not problems,(qid,problems)
    assert t.write_packet(t.ERA_DIR,packet,f'# {packet}: automatically received capital influence observations\n',manifest)
    with (here/'replies'/f'{packet}-source-dated-influence.json').open('x',encoding='utf8') as f:
        json.dump(reply,f,ensure_ascii=False,indent=2)
audit.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Staged',len(rows),'records for',len(groups),'polities')
