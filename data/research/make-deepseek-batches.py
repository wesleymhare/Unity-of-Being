"""Write the next five multi-polity DeepSeek packets from the current data gaps."""
import json
from collections import defaultdict
from pathlib import Path

import deepseek_batch as batch
import tiles_research as tiles

GROUPS = (
    ('2001–2026', 2001, 2026),
    ('1947–2000', 1947, 2000),
    ('1776–1945', 1776, 1945),
    ('1024–1775', 1024, 1775),
    ('Through 1023', -300000, 1023),
)
PER_PACKET = 50
HERE = Path(__file__).resolve().parent


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def prompt(packet, period, rows):
    table = '\n'.join(f"| {r['id']} | {r['qid']} | {r['name'].replace('|', '/')} | {r['era']} | {r['year']} | {' '.join(r['fields'])} |"
                      for r in rows)
    tech = ' / '.join(f"{e['label']} ({e['start']})" for e in tiles.ERA_DATA)
    return f"""# {packet} | {period}

Fill the listed fields for each historical polity at its reference year. Match the named territory. Use only data with verified terms allowing commercial reuse, sharing and any required adaptation. Cite the original data provider. Reuse source IDs across rows. Skip unknown values and restricted or unlicensed sources.

- t: national troop headcount, one number. Exclude paper strengths, casualties, reserves available for call-up, single battles and cumulative enlistment.
- w: annual GDP in 2011 international dollars for the polity's territory. Use compatible published total or same-year GDP per person × source population. Exclude treasury and revenue.
- e: exact tech label supported by documented technology in regular use. Earliest eligible years: {tech}.
- r: tier. great = one of the few powers with reach far beyond its borders, major = regionally influential organized state, minor = local state with settled institutions, undeveloped = thinly organized society without regular taxation or urban institutions.
- i: one documented influence location as [flag, place, latitude, longitude]. Flags: {', '.join(tiles.FLAGS)}.
- f: one documented food condition as [effect, place, latitude, longitude]. Effects: famine, surplus, irrigation.
- p / l / y: published annual production / luxury output / edible food output, in that order. Each value is [quantity, original unit including commodity and basis]. Keep the source's units.

Return one compact JSON object. Each source is [author and title, original data URL, exact licence name, licence or public-domain terms URL]. Each field is [value, source ID, exact page/table/series row]. Include every row ID once, using an empty object if nothing qualifies. Output only JSON.

Schema example with placeholders:
{{"packet":"{packet}","sources":{{"a":["author and title","source URL","licence name","terms URL"]}},"rows":[[1,{{"t":[123,"a","table or record locator"]}}],[2,{{}}]]}}

| ID | QID | Polity | Era | Year | Fields |
|---|---|---|---|---:|---|
{table}
"""


def main():
    store = tiles.load_store()
    coverage = read(HERE / 'coverage.json')['slots']
    shapes = defaultdict(list)
    for record in read(Path(tiles.ROOT) / 'public/data/polities-props.json'):
        if record.get('q') and not record.get('g'):
            shapes[record['q']].append(record)
    previously_asked = {(r['qid'], r['era'])
                        for path in Path(batch.FOLDER).glob('deepseek-*.json')
                        for r in read(path)['rows']}
    priorities = {}
    for number in range(947, 967):
        old = read(HERE / 'era-batches' / f'era-{number}.json')
        for slot in old['slots']:
            priorities[old['qid'], slot['era']] = slot['year']

    next_number = max((int(p.stem.split('-')[1]) for p in Path(batch.FOLDER).glob('deepseek-*.json')), default=0)
    for period, start, end in GROUPS:
        candidates = [r for r in coverage if start <= tiles.ERA_BY_ID[r['era']]['start'] <= end
                      and (r['qid'], r['era']) not in previously_asked]
        candidates.sort(key=lambda r: ((r['qid'], r['era']) not in priorities, r['tier'] != 'great',
                                       -r['size_proxy'], r['qid'], r['reference_year']))
        rows = []
        for r in candidates:
            qid, era = r['qid'], r['era']
            key = (qid, era)
            saved = store['polities'].get(qid, {}).get('slots', {}).get(era, {})
            year = saved.get('year', priorities.get(key, r['reference_year']))
            interval = next((b for b in r['map_intervals'] if b[0] <= year <= b[1]), None)
            names = {p['n'] for p in shapes[qid] if p['s'] <= year <= p['e']}
            if interval is None or len(names) != 1 or tiles.identity_problem(qid, year):
                continue
            fields = [code for code in ('t', 'w', 'e', 'r', 'i', 'f') if not batch.has_value(store, qid, era, year, code)]
            if not fields:
                continue
            rows.append(dict(id=len(rows)+1, qid=qid, name=next(iter(names)), era=era, year=year,
                             fields=fields+list(batch.LEADS),
                             wealth_window=[max(year-5, interval[0]), min(year+5, interval[1])]))
            if len(rows) == PER_PACKET:
                break
        if not rows:
            continue
        next_number += 1
        packet = f'deepseek-{next_number:03d}'
        assert tiles.write_packet(batch.FOLDER, packet, prompt(packet, period, rows),
                                  {'kind':'deepseek','rows':rows})
        print(f"{packet}: {len(rows)} rows, {sum(len(r['fields'])-len(batch.LEADS) for r in rows)} existing fields to fill")


if __name__ == '__main__':
    main()
