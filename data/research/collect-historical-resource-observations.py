"""Add pre-2001 observations from the archived WDI and USDA snapshots."""
import csv
import hashlib
import io
import json
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

import tiles_research as tiles

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RAW = ROOT / 'data/raw/wdi-internet-2026-11-30'
AUDIT = HERE / 'resource-source-observations.json'
PERIODS = (('history-44', 1960, 1994, 1985), ('owner-1995', 1995, 2000, 1998))
GRAINS = {'Wheat', 'Corn', 'Rice, Milled'}


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def main():
    audit = read(AUDIT)
    assert all(r['year'] >= 2001 for r in audit['rows']), 'Preserve the previous historical observations'
    props = defaultdict(list)
    for r in read(ROOT / 'public/data/polities-props.json'):
        if r.get('q') and not r.get('g'):
            props[r['q']].append(r)
    iso = {}
    fips = {}
    for f in read(ROOT / 'data/raw/low-hanging-fruit/natural-earth-countries.geojson')['features']:
        p = f['properties']
        if p['TYPE'] not in {'Sovereign country', 'Country'} or not p.get('WIKIDATAID'):
            continue
        code = p['ISO_A3_EH']
        if len(code) != 3 or not code.isalpha():
            continue
        iso[code] = p['WIKIDATAID']
        fips[p['FIPS_10']] = code
    fips['UR'] = 'SUN'
    # These alternate IDs identify the same national territory in the periods reviewed.
    aliases = {'AUS': 'Q408', 'DNK': 'Q350186', 'FRA': 'Q200686',
               'JPN': 'Q188712', 'MEX': 'Q5062192', 'SUN': 'Q15180',
               'COD': 'Q6500954'}

    def mapped(code, year):
        if code in {'SDN','SSD'} or code == 'DEU' and year < 1991 or code == 'FRA' and year < 1963:
            return None
        candidates = {iso.get(code), aliases.get(code)} - {None}
        records = [m for q in candidates for m in props[q] if m['s'] <= year <= m['e']]
        return records[0] if len(records) == 1 else None

    observations = {}
    def offer(code, year, category, commodity, value, unit, source, locator, revision):
        period = next((p for p in PERIODS if p[1] <= year <= p[2]), None)
        if period is None:
            return
        record = mapped(code, year)
        if record is None:
            return
        era, _, _, target = period
        key = (record['q'], era, commodity)
        score = (abs(year-target), -year, -revision[0], -revision[1])
        if key not in observations or score < observations[key][0]:
            observations[key] = (score, dict(code=code,qid=record['q'],name=record['n'],era=era,year=year,
                category=category,commodity=commodity,value=value,unit=unit,source=source,locator=locator,estimate=source=='usda'))

    industry = RAW/'industry-history.json'
    metadata, rows = read(industry)
    assert metadata['pages']==1
    for r in rows:
        if r['value'] is not None:
            code, year = r['countryiso3code'], int(r['date'])
            offer(code,year,'production_input','Industry value added',r['value'],'percent of GDP',
                  'wdi',f'NV.IND.TOTL.ZS / {code} / {year}',(0,0))
    with zipfile.ZipFile(RAW/'grains.zip') as archive, archive.open('psd_grains_pulses.csv') as file:
        for r in csv.DictReader(io.TextIOWrapper(file,encoding='utf-8-sig')):
            if r['Attribute_Description']!='Production' or r['Commodity_Description'] not in GRAINS or r['Unit_Description']!='(1000 MT)':
                continue
            year = int(r['Market_Year'])
            code = fips.get(r['Country_Code'])
            if not code or not 1960<=year<=2000 or float(r['Value'])<=0:
                continue
            revision = (int(r['Calendar_Year']), int(r['Month']))
            offer(code,year,'food_input',r['Commodity_Description'],float(r['Value']),
                  'thousand metric tonnes per marketing year','usda',
                  f'{r["Country_Name"]} / {r["Commodity_Code"]} / Production / {year} / release {revision[0]}-{revision[1]:02d}',revision)

    # A grain subtotal uses observations from one marketing year only.
    latest_food = {}
    for _, r in observations.values():
        if r['category']=='food_input':
            key = (r['qid'],r['era'])
            target = 1985 if r['era']=='history-44' else 1998
            year = r['year']
            if key not in latest_food or (abs(year-target),-year)<latest_food[key][0]:
                latest_food[key] = ((abs(year-target),-year),year)
    new = [r for _,r in observations.values() if r['category']!='food_input'
           or r['year']==latest_food[r['qid'],r['era']][1]]
    audit['rows'].extend(sorted(new,key=lambda r:(r['era'],r['qid'],r['category'],r['commodity'])))
    audit['raw_sha256'][industry.name]=hashlib.sha256(industry.read_bytes()).hexdigest()
    AUDIT.write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(Counter((x['era'],x['category']) for x in new))


if __name__ == '__main__':
    main()
