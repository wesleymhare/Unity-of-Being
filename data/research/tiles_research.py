"""Packets and checkers for the Tiles research: tier tags, great powers, tier rates, great-power eras.

    python data/research/tiles_research.py packets      # write any packet that does not exist yet
    python data/research/tiles_research.py era-packets  # add packets for newly named great powers

Replies are received with data/research/receive.py. Accepted values go to data/research/tile-research.json,
all marked by="ai" (unverified). Nothing here changes the app or polity-stats.json. Method:
docs/RESEARCH-BATCHES.md, "Tile research packets".
"""
import importlib.util
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ingest import check_snapshot, known_polities, num  # noqa: E402
from schema import ALLOWED_TECH, BAD_SOURCES, CONFIDENCE, ERA_DATA, identity_problem, TROOPS_LIMIT  # noqa: E402

_spec = importlib.util.spec_from_file_location('batches', os.path.join(HERE, 'make-batches.py'))
batches = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(batches)

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
TILE_DIR = os.path.join(HERE, 'tile-batches')
ERA_DIR = os.path.join(HERE, 'era-batches')
STORE = os.path.join(HERE, 'tile-research.json')

TIERS = ['great', 'major', 'minor', 'undeveloped']
RATE_TIERS = ['major', 'minor', 'undeveloped']
TAG_SIZE = 120
CANDIDATES = 60          # largest polities offered per era in the great-power packet
GREAT_PER_ERA = 15
SLOTS_PER_PACKET = 8
LAST_TAGGED_START = 1776  # eras starting before this are tagged by the model; later ones by data
SIZES = ['minor', 'major', 'dominant']
CONTROL = ['core', 'controlled', 'nominal']
ARMS_OF_SERVICE = ['land', 'cavalry', 'navy', 'air']
FLAGS = ['capital', 'holy_site', 'cultural_centre', 'trade_hub', 'migrant_destination', 'pilgrimage_tourism', 'backwater']
ERA_BY_ID = {e['id']: e for e in ERA_DATA}
# Wealth is researched in one unit for every era, the one the map's own estimate uses (owner, 28 Nov).
GDP = 'gdp_per_person_2011usd'
GDP_LIMITS = (200, 250000)   # outside this it is probably a total, or another unit


# ---------------------------------------------------------------- shared helpers

def alive_by_era():
    """era id -> list of {qid, name, s, e, size, covered}, ordered by first year then id."""
    runs = batches.polities()
    with open(batches.PROPS, encoding='utf-8') as f:
        props = json.load(f)
    records = {}
    for p in props:
        if p.get('g') or not p.get('q'):
            continue
        records.setdefault(p['q'], []).append(p)
    qids = sorted({r['qid'] for r in runs})
    out = {}
    for era in ERA_DATA:
        rows = []
        for qid in qids:
            inside = [r for r in records[qid] if r['s'] <= era['end'] and r['e'] >= era['start']]
            if not inside:
                continue
            covered = sorted((max(r['s'], era['start']), min(r['e'], era['end'])) for r in inside)
            big = max(inside, key=lambda r: r.get('sz', 0))
            rows.append({'qid': qid, 'name': big['n'], 's': covered[0][0], 'e': max(b for _, b in covered),
                         'size': big.get('sz', 0), 'covered': covered})
        rows.sort(key=lambda r: (r['s'], r['qid']))
        if rows:
            out[era['id']] = rows
    return out


def load_store(path=STORE):
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    return {'version': 1, 'tags': {}, 'rates': {}, 'polities': {}}


def save_json(path, data):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write('\n')


def write_packet(folder, packet_id, text, manifest):
    """Never overwrites: a packet the owner may already have pasted keeps its contents."""
    path = os.path.join(folder, packet_id + '.md')
    if os.path.exists(path):
        return False
    os.makedirs(folder, exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text.rstrip() + '\n')
    save_json(os.path.join(folder, packet_id + '.json'), manifest)
    return True


def good_source(src):
    return isinstance(src, str) and len(src.strip()) >= 8 and src.strip().lower().rstrip('.') not in BAD_SOURCES


def era_line(era_id):
    e = ERA_BY_ID[era_id]
    return f"| {era_id} | {e['label']} | {batches.fmt_year(e['start'])} to {batches.fmt_year(e['end'])} |"


ERA_HEAD = '| Era id | Era | Dates |\n|---|---|---|\n'


# ---------------------------------------------------------------- tier tags

TAG_PROMPT = """You are sorting historical polities into four rough tiers, one tag per polity per era. The tags set
default statistics on a map until a polity is researched properly. They describe state organisation and
reach in that era only, not the worth of any people.

- "great": one of the few leading powers of that era in the world, able to project force far beyond its
  borders. Expect only 5 to 15 in a whole era, across ALL packets, so most packets have a few or none.
- "major": a large or well organised state that mattered across its region: standing institutions,
  regular revenue, cities.
- "minor": a smaller or local state with settled farming and some institutions.
- "undeveloped": thinly organised chiefdoms, confederations, or mobile or foraging peoples without
  cities or regular taxation.
- "unsure": you cannot identify the polity. Use this instead of guessing.

The name and years come from a map and are not proof that the polity existed. Judge each row for its own
era; the same polity may get different tags in different eras.

OUTPUT: ONLY one JSON array in one ```json block, no prose. One entry per row, in table order:
[["era id", "Wikidata id", "tag"], ...]
Answer every row exactly once."""


def tag_packets(alive):
    rows = [(era_id, p) for era_id, ps in alive.items() if ERA_BY_ID[era_id]['start'] < LAST_TAGGED_START for p in ps]
    parts = [rows[i:i + TAG_SIZE] for i in range(0, len(rows), TAG_SIZE)]
    for i, part in enumerate(parts, 1):
        packet_id = f'tags-{i:03d}'
        eras = list(dict.fromkeys(era_id for era_id, _ in part))
        table = '\n'.join(
            f"| {n} | {era_id} | {p['qid']} | {p['name']} | {batches.fmt_year(p['s'])} to {batches.fmt_year(p['e'])} |"
            for n, (era_id, p) in enumerate(part, 1))
        text = (f'# {packet_id} of {len(parts):03d}: tier tags\n\n{TAG_PROMPT}\n\n## Eras\n\n{ERA_HEAD}'
                + '\n'.join(era_line(e) for e in eras)
                + '\n\n## Rows\n\n| # | Era id | Wikidata | Polity | On the map in this era |\n|---|---|---|---|---|\n' + table)
        yield packet_id, text, {'kind': 'tags', 'expected': [[era_id, p['qid']] for era_id, p in part]}


def take_tags(reply, manifest, store):
    expected = {tuple(x) for x in manifest['expected']}
    seen, problems = {}, []
    if not isinstance(reply, list):
        return 0, ['the reply must be a JSON array']
    for row in reply:
        if not (isinstance(row, list) and len(row) == 3 and all(isinstance(x, str) for x in row)):
            problems.append(f'unreadable row {row!r}')
            continue
        era_id, qid, tier = row
        key = (era_id, qid)
        if key not in expected:
            problems.append(f'{key}: not asked for')
        elif tier not in TIERS + ['unsure']:
            problems.append(f'{key}: unknown tag {tier!r}')
        else:
            seen.setdefault(key, set()).add(tier)
    accepted = 0
    for key in sorted(expected):
        tags = seen.get(key)
        if not tags:
            problems.append(f'{key}: no usable tag')
        elif len(tags) > 1:
            problems.append(f'{key}: conflicting tags {sorted(tags)}')
        elif tags == {'unsure'}:
            problems.append(f'{key}: model was unsure')
        else:
            store['tags'].setdefault(key[0], {})[key[1]] = {'tier': next(iter(tags)), 'by': 'ai'}
            accepted += 1
    for era_id in sorted({k[0] for k in expected}):
        great = sum(1 for v in store['tags'].get(era_id, {}).values() if v['tier'] == 'great')
        if great > GREAT_PER_ERA:
            problems.append(f'{era_id}: {great} great powers so far (expected at most {GREAT_PER_ERA}); review the list')
    return accepted, problems


# ---------------------------------------------------------------- great powers from 1776

POWERS_PROMPT = f"""Name the great powers of each era below: the few leading powers in the world at that time, able to
project force far beyond their borders. Give 3 to {GREAT_PER_ERA} per era. A power that was great for only part of
an era may be listed. The tables show the largest shapes on a map, which is NOT a ranking: leave out large
but weak states and colonies, and you may add a polity that is not in the table if you know its correct
Wikidata id.

OUTPUT: ONLY one JSON object in one ```json block, no prose. Keys are era ids, values are Wikidata ids:
{{"era id": ["Q...", "Q..."]}}"""


def power_packets(alive):
    eras = [e for e in alive if ERA_BY_ID[e]['start'] >= LAST_TAGGED_START]
    sections = []
    for era_id in eras:
        top = sorted(alive[era_id], key=lambda p: -p['size'])[:CANDIDATES]
        e = ERA_BY_ID[era_id]
        sections.append(f"## {era_id}: {e['label']}, {e['start']} to {e['end']}\n\n| Wikidata | Polity |\n|---|---|\n"
                        + '\n'.join(f"| {p['qid']} | {p['name']} |" for p in top))
    text = f'# powers-001: great powers from 1776\n\n{POWERS_PROMPT}\n\n' + '\n\n'.join(sections)
    yield 'powers-001', text, {'kind': 'powers', 'eras': eras}


def take_powers(reply, manifest, store, alive):
    problems, accepted = [], 0
    if not isinstance(reply, dict):
        return 0, ['the reply must be a JSON object']
    for era_id in manifest['eras']:
        ids = reply.get(era_id)
        if not isinstance(ids, list) or not ids:
            problems.append(f'{era_id}: no list')
            continue
        known = {p['qid'] for p in alive[era_id]}
        ids = list(dict.fromkeys(str(q) for q in ids))
        good = [q for q in ids if q in known]
        problems.extend(f'{era_id}: {q} is not on the map in this era' for q in ids if q not in known)
        if not 3 <= len(good) <= GREAT_PER_ERA:
            problems.append(f'{era_id}: {len(good)} usable names (need 3 to {GREAT_PER_ERA}); era held')
            continue
        for q in good:
            store['tags'].setdefault(era_id, {})[q] = {'tier': 'great', 'by': 'ai'}
        accepted += len(good)
    return accepted, problems


# ---------------------------------------------------------------- tier rates

RATE_PROMPT = """Estimate typical per-person figures for three tiers of non-great-power states in each history era.
They are world-wide defaults for polities nobody has researched yet, so give a sober middle value.

Tiers: "major" (large or well organised regional state), "minor" (small settled state with some
institutions), "undeveloped" (thinly organised, without cities or regular taxation).

For every era and tier give:
- gdp_per_person_2011usd: ANNUAL economic output (GDP) per person in 2011 international dollars, the unit
  of the Maddison Project Database, in every era. Not money of that period and not gold. If your source uses
  another unit (such as 1990 dollars), convert it and say how in method.
- troops_per_1000: one total military-personnel count per 1,000 people. State coverage and source date;
  do not divide into force types or require a service-status classification. This queue remains paused.
- production_index and luxury_index: output of ordinary goods and of high-value trade goods per person,
  relative to the "major" tier of the SAME era, which is 1.
- tech_lag: 0 if this tier usually used the era's own level of technology, 1 if one era behind.
- src: real works (author, year, title). method: how you reached the numbers, briefly. conf: "high",
  "medium" or "low". Do not invent sources or precision; null with a reason in method is acceptable.

OUTPUT: ONLY one JSON array in one ```json block, no prose, one object per era and tier:
[{"era":"era id","tier":"major","gdp_per_person_2011usd":null,"troops_per_1000":null,"production_index":null,
"luxury_index":null,"tech_lag":null,"src":"","method":"","conf":"low"}]"""
RATE_LIMITS = {GDP: GDP_LIMITS, 'troops_per_1000': (0, 100), 'production_index': (0, 10),
               'luxury_index': (0, 10)}


def rate_packets(alive):
    groups = [[e for e in alive if ERA_BY_ID[e]['start'] < LAST_TAGGED_START],
              [e for e in alive if ERA_BY_ID[e]['start'] >= LAST_TAGGED_START]]
    for i, eras in enumerate(groups, 1):
        packet_id = f'rates-{i:03d}'
        text = (f'# {packet_id}: tier rates\n\n{RATE_PROMPT}\n\n## Eras (answer all three tiers for each)\n\n{ERA_HEAD}'
                + '\n'.join(era_line(e) for e in eras))
        yield packet_id, text, {'kind': 'rates', 'expected': [[e, t] for e in eras for t in RATE_TIERS]}


def take_rates(reply, manifest, store):
    expected = {tuple(x) for x in manifest['expected']}
    problems, accepted, seen = [], 0, set()
    if not isinstance(reply, list):
        return 0, ['the reply must be a JSON array']
    for row in reply:
        if not isinstance(row, dict):
            problems.append('rate row must be an object')
            continue
        key = (row.get('era'), row.get('tier'))
        if key not in expected or key in seen:
            problems.append(f'{key}: not asked for, or repeated')
            continue
        seen.add(key)
        if not good_source(row.get('src')) or row.get('conf') not in CONFIDENCE or not str(row.get('method') or '').strip():
            problems.append(f'{key}: needs a real source, a method and a confidence; row held')
            continue
        entry = {}
        for field, (low, high) in RATE_LIMITS.items():
            value = row.get(field)
            if num(value) and low <= value <= high:
                entry[field] = value
            else:
                problems.append(f'{key}: {field} {value!r} missing or outside {low} to {high}')
        if row.get('tech_lag') in (0, 1) and not isinstance(row.get('tech_lag'), bool):
            entry['tech_lag'] = row['tech_lag']
        if entry:
            entry.update(src=row['src'].strip(), method=row['method'].strip(), conf=row['conf'], by='ai')
            store['rates'].setdefault(key[0], {})[key[1]] = entry
            accepted += 1
    problems.extend(f'{k}: missing' for k in sorted(expected - seen))
    return accepted, problems


# ---------------------------------------------------------------- great-power eras

ERA_PROMPT = f"""You are researching historical statistics for one great power across several history eras. The figures
are divided among map tiles, so WHERE things were matters as much as the totals. This is not game design.
This is era contract version 5. Check identity, sources and consistency BEFORE answering and return one
final, corrected result. Estimates are welcome where defensible, with the method stated. A reasoned null
is a completed answer.

FIRST: IDENTITY AND TERRITORY
- The slot dates and map coverage are NOT proof of existence. Use each slot's reference year for its totals.
- identity_status "valid" or "invalid". For valid slots, scope = the territory covered, in a few words.
  Use that SAME scope for every total in the slot.

SLOT TOTALS (one set per slot)
1. population: people.
2. troops: ONE numerical total of military personnel for the stated scope and reference period, or null.
   Use a dated count or defensible estimate. Do not split by force type or classify service status.
   Avoid overlapping counts, paper establishments, casualties, cumulative enlistments across a war,
   and the entire recruitable population. State the source date/coverage and uncertainty in methods.troops.
3. tech: one of {json.dumps(ALLOWED_TECH)}, never an era before it began.
4. gdp_per_person_2011usd: annual economic output (GDP) per person over the same scope, in 2011
   international dollars, the unit of the Maddison Project Database. Output only, never state revenue or
   treasury; not money of that period and not gold. If your source gives a total or another unit (such as
   1990 dollars), convert it and show the figures and arithmetic in wealth_note.

WHERE (one set of lists for the polity, not one per slot). EVERY item needs "lat" and "lng" in decimal
degrees. Add "from" and "to" years to an item only when it was true for part of the time. EVERY population,
population share or troop number needs the "year" it refers to (negative = BCE, never 0, inside one of the
eras in the table): use the slot reference years, one entry per year you can support, never an undated number.
- garrisons: {{"place","lat","lng","year","troops"}}; one total per place, year and troops
  null if only the location is known; leave the list empty rather than guess.
- influence: places that mattered beyond their size: {{"place","lat","lng","flags": [...]}} with flags only
  from {json.dumps(FLAGS)}.
- food_notes: {{"place","lat","lng","effect": "famine"|"surplus"|"irrigation","note"}}.
- where.src: real works supporting the places.

EVIDENCE
- Each slot needs src (real works, with locators where possible), conf "high"|"medium"|"low",
  source_refs and methods for the totals, and missing_reasons for every null total.
- Use only commercially reusable data and record the dataset licence/source URL in methods.
- TBD scope only: do not supply city records or city populations. Leave regions/control and
  production/luxury quantities out; their numerical method needs owner approval. Food yield and
  happiness remain deferred.
- Never invent citations, page numbers, precision or conversions. If you cannot browse, say so in methods.

OUTPUT: ONLY one JSON object in one ```json block, no prose. Placeholders show types, not example figures:
{{"qid":"Q...","name":"","slots":[{{"era":"era id","year":0,"identity_status":"valid","scope":"",
"population":null,"troops":null,
"tech":null,"gdp_per_person_2011usd":null,"wealth_note":"","src":"","conf":"low",
"source_refs":{{}},"methods":{{}},"missing_reasons":{{}}}}],
"where":{{"src":"","garrisons":[],"influence":[],"food_notes":[]}}}}"""


def reference_year(row):
    mid = int(round((row['s'] + row['e']) / 2))
    year = batches.snap_to_map(mid, row['covered'])
    if year == 0:
        year = next((y for y in (1, -1) if any(a <= y <= b for a, b in row['covered'])), row['e'] or -1)
    return year


def era_manifests(folder):
    if not os.path.isdir(folder):
        return {}
    found = {}
    for name in sorted(os.listdir(folder)):
        if re.fullmatch(r'era-\d{3}\.json', name):
            with open(os.path.join(folder, name), encoding='utf-8') as f:
                found[name[:-5]] = json.load(f)
    return found


def era_packets(store, alive, folder=ERA_DIR):
    """One packet per great power, for the eras that do not have one yet. Largest polities first."""
    # Source-only capital imports fill one place flag, not the polity's whole era research.
    source_only = set()
    for audit_name in ('capital-source-audit.json', 'city-expansion-source-audit.json', 'bulk-source-audit.json', 'troop-source-audit.json', 'troop-history-source-audit.json', 'wealth-history-source-audit.json', 'wealth-reviewed-source-audit.json', 'dated-influence-source-audit.json', 'historical-totals-source-audit.json', 'deepseek-pass-1-source-audit.json'):
        audit_path = os.path.join(HERE, audit_name)
        if os.path.exists(audit_path):
            with open(audit_path, encoding='utf-8') as f:
                source_only.update((r['packet'], r['qid']) for r in json.load(f))
    done = {(m['qid'], s['era']) for name, m in era_manifests(folder).items()
            if (name, m['qid']) not in source_only for s in m['slots']}
    todo = {}
    for era_id, rows in alive.items():
        for row in rows:
            tag = store['tags'].get(era_id, {}).get(row['qid'])
            if tag and tag['tier'] == 'great' and (row['qid'], era_id) not in done:
                todo.setdefault(row['qid'], []).append((era_id, row))
    # era-001 is the superseded hand-written pilot, so generated packets start at 002.
    number = max([int(n[4:7]) for n in os.listdir(folder) if re.match(r'era-\d{3}\.', n)] if os.path.isdir(folder) else [], default=1)
    made = []
    for qid, slots in sorted(todo.items(), key=lambda kv: (-max(r['size'] for _, r in kv[1]), kv[0])):
        for i in range(0, len(slots), SLOTS_PER_PACKET):
            part = slots[i:i + SLOTS_PER_PACKET]
            number += 1
            packet_id = f'era-{number:03d}'
            name = part[-1][1]['name']
            manifest = {'kind': 'era', 'version': 5, 'qid': qid, 'name': name,
                        'slots': [{'era': e, 'year': reference_year(r)} for e, r in part]}
            table = '\n'.join(
                f"| {e} | {ERA_BY_ID[e]['label']} | {r['name']} | {batches.fmt_year(r['s'])} to {batches.fmt_year(r['e'])} | {s['year']} |"
                for (e, r), s in zip(part, manifest['slots']))
            text = (f'# {packet_id}: {name} ({qid})\n\n{ERA_PROMPT}\n\n## Slots for {name}, Wikidata {qid}\n\n'
                    '| Era id | Era | Map name | On the map in this era | Reference year |\n|---|---|---|---|---|\n' + table
                    + '\n\nNegative years are BCE. Answer every slot once, in order.')
            if write_packet(folder, packet_id, text, manifest):
                made.append(packet_id)
    return made


def valid_item(kind, item):
    if not isinstance(item, dict):
        return False

    def text(*keys):
        return all(isinstance(item.get(k), str) and item[k].strip() for k in keys)

    def point():
        return num(item.get('lat')) and num(item.get('lng')) and -90 <= item['lat'] <= 90 and -180 <= item['lng'] <= 180

    for k in ('from', 'to'):
        if k in item and item[k] is not None and (not isinstance(item[k], int) or isinstance(item[k], bool)):
            return False
    if kind == 'regions':
        units = item.get('units')
        return (text('name') and point() and item.get('control') in CONTROL and isinstance(units, list) and units != []
                and all(isinstance(u, dict) and isinstance(u.get('country'), str) and u['country'].strip()
                        and (u.get('unit') is None or (isinstance(u['unit'], str) and u['unit'].strip())) for u in units))
    if kind == 'cities':
        return text('name') and point()
    if kind == 'garrisons':
        return text('place') and point()
    if kind in ('production', 'luxuries'):
        return text('what', 'place') and point() and item.get('size') in SIZES
    if kind == 'influence':
        flags = item.get('flags')
        return text('place') and point() and isinstance(flags, list) and flags != [] and all(f in FLAGS for f in flags)
    if kind == 'food_notes':
        return text('place') and point() and item.get('effect') in ('famine', 'surplus', 'irrigation')
    return False


# field of each dated number: (list holding {"year", number}, number key, highest allowed)
SERIES = {'regions': ('shares', 'pop_share', 1), 'cities': ('populations', 'population', 5e7)}


def dated(year, spans):
    """A real year (no year 0) inside one of the packet's eras."""
    return (isinstance(year, int) and not isinstance(year, bool) and year != 0
            and any(a <= year <= b for a, b in spans))


def keep_dated(kind, item, spans, problems):
    """The item with only its dated, in-range numbers. Anything else is held and said so; the place stays."""
    if kind in SERIES:
        field, key, high = SERIES[kind]
        rows = item.get(field) if isinstance(item.get(field), list) else []
        good = {}
        for row in rows:
            if isinstance(row, dict) and dated(row.get('year'), spans) and num(row.get(key)) and 0 <= row[key] <= high:
                good.setdefault(row['year'], row[key])
            else:
                problems.append(f'where.{kind}: {item["name"]}: {key} without a usable year, or out of range; held')
        item = {k: v for k, v in item.items() if k not in (key, 'year')}
        item[field] = [{'year': y, key: good[y]} for y in sorted(good)]
        return item
    if kind == 'garrisons':
        item = {k: v for k, v in item.items() if k != 'type'}
    if kind == 'garrisons' and item.get('troops') is not None:
        troops = item['troops']
        if not (dated(item.get('year'), spans) and num(troops) and 0 <= troops <= TROOPS_LIMIT):
            problems.append(f'where.garrisons: {item["place"]}: troops without a usable year, or out of range; held')
            item = {**item, 'troops': None, 'year': None}
    return item


def merge_places(kind, old, new):
    """Adds new places to earlier ones and never removes or changes what is there; the same city or region
    gains the years it did not have."""
    merged = [dict(x) for x in old]
    for item in new:
        if kind not in SERIES:
            if item not in merged:
                merged.append(item)
            continue
        field = SERIES[kind][0]
        same = ('name', 'control', 'capital', 'from', 'to')
        match = next((m for m in merged if all(m.get(k) == item.get(k) for k in same)), None)
        if match is None:
            merged.append(item)
            continue
        have = {row['year'] for row in match.get(field, [])}
        match[field] = sorted(match.get(field, []) + [r for r in item[field] if r['year'] not in have],
                              key=lambda r: r['year'])
    return merged


def overfull_years(regions):
    totals = {}
    for region in regions:
        for row in region.get('shares', []):
            totals[row['year']] = totals.get(row['year'], 0) + row['pop_share']
    return {year for year, total in totals.items() if total > 1.001}


def take_era(reply, manifest, store, known=None):
    known = known or known_polities()
    qid, problems, accepted = manifest['qid'], [], 0
    if not isinstance(reply, dict) or reply.get('qid') != qid:
        return 0, [f'the reply must be one JSON object for {qid}']
    wanted = {(s['era'], s['year']) for s in manifest['slots']}
    seen = set()
    entry = store['polities'].get(qid) or {'name': manifest['name'], 'slots': {}, 'where': {}}
    for slot in reply.get('slots') or []:
        key = (slot.get('era'), slot.get('year')) if isinstance(slot, dict) else (None, None)
        if key not in wanted or key in seen:
            problems.append(f'{key}: slot not asked for, or repeated')
            continue
        seen.add(key)
        year = key[1]
        issue = identity_problem(qid, year)
        if issue or slot.get('identity_status') != 'valid' or not str(slot.get('scope') or '').strip():
            problems.append(issue or f'{key}: identity not confirmed with a scope; slot held')
            continue
        total = slot.get('troops')
        if isinstance(total, dict):
            if total:
                problems.append(f'{key}: troops must be one total number, not a type breakdown; held')
            total = None  # Empty legacy placeholders are gaps, never a fabricated zero.
        fields = check_snapshot({**slot, 'troops': total, 'main_arm': None, 'wealth_t_gold': None},
                                known[qid][1], problems)
        # Output per person is checked here, under the same rules for the year, source and confidence.
        gdp, low, high = slot.get(GDP), *GDP_LIMITS
        usable = (good_source(slot.get('src')) and slot.get('conf') in CONFIDENCE
                  and any(s <= year <= e for s, e in known[qid][1]))
        has_gdp = usable and num(gdp) and low <= gdp <= high
        if usable and gdp is not None and not has_gdp:
            problems.append(f'{key}: {GDP} {gdp!r} is not a number from {low} to {high}; field held')
        wealth = slot.get('wealth_total_2011usd')
        wealth_from, wealth_to = slot.get('wealth_from'), slot.get('wealth_to')
        span = ERA_BY_ID[key[0]]
        has_wealth = (usable and num(wealth) and 0 < wealth <= 1e16
                      and isinstance(wealth_from, int) and not isinstance(wealth_from, bool)
                      and isinstance(wealth_to, int) and not isinstance(wealth_to, bool)
                      and span['start'] <= wealth_from <= year <= wealth_to <= span['end'])
        if wealth is not None and not has_wealth:
            problems.append(f'{key}: invalid annual output total or explicit era bounds; wealth held')
        if slot.get('wealth_t_gold') is not None:
            problems.append(f'{key}: wealth_t_gold is not used for tiles ({GDP} is); field held')
        if not fields and not has_gdp and not has_wealth:
            continue
        saved = {'year': year, 'scope': slot['scope'], 'conf': slot['conf'], 'by': 'ai', 'src': slot['src'].strip(),
                 'source_refs': slot.get('source_refs') or {}, 'methods': slot.get('methods') or {}}
        if 'population' in fields:
            saved['population'] = fields['population']['n']
        if 'army' in fields:
            saved.update(troops=fields['army']['n'], troops_year=year, troops_src=fields['army']['src'],
                         troops_method=fields['army'].get('method'), troops_scope=slot['scope'], troops_conf=slot['conf'])
        if 'tech' in fields:
            saved['tech'] = slot['tech']
        if has_gdp:
            saved.update({GDP: gdp, 'wealth_note': slot.get('wealth_note') or ''})
        if has_wealth:
            saved.update(wealth_total_2011usd=wealth, wealth_from=wealth_from, wealth_to=wealth_to)
        old = entry['slots'].get(key[0])
        if old:
            # Fill blanks only. Troops retain their own source year so an existing wealth anchor
            # does not silently become a figure for the new troop reference year.
            added = 0
            for field in ('population', 'troops', 'tech', GDP, 'wealth_total_2011usd'):
                if field not in saved:
                    continue
                if old.get(field) is not None:
                    problems.append(f'{key}: existing {field} preserved; replacement needs review')
                    continue
                if field != 'troops' and old['year'] != year:
                    problems.append(f'{key}: {field} has a different existing reference year; held for scope review')
                    continue
                old[field] = saved[field]
                if field == 'troops':
                    old.update({k: saved[k] for k in ('troops_year', 'troops_src', 'troops_method', 'troops_scope', 'troops_conf')})
                if field == 'tech':
                    for key_name in ('source_refs', 'methods'):
                        if 'tech' in saved[key_name]:
                            old.setdefault(key_name, {}).setdefault('tech', saved[key_name]['tech'])
                if field == 'wealth_total_2011usd':
                    old.update(wealth_from=wealth_from, wealth_to=wealth_to, wealth_src=saved['src'])
                    for key_name in ('source_refs', 'methods'):
                        if 'wealth' in saved[key_name]:
                            old.setdefault(key_name, {})['wealth'] = saved[key_name]['wealth']
                added += 1
            accepted += added
        else:
            entry['slots'][key[0]] = saved
            accepted += len(fields) + has_gdp + has_wealth
    problems.extend(f'{k}: missing slot' for k in sorted(wanted - seen, key=str))

    where = reply.get('where')
    if not isinstance(where, dict) or not good_source(where.get('src')):
        problems.append('where: missing or without a real source; places held')
    else:
        spans = [(ERA_BY_ID[s['era']]['start'], ERA_BY_ID[s['era']]['end']) for s in manifest['slots']]
        for kind in ('regions', 'cities', 'garrisons', 'production', 'luxuries', 'influence', 'food_notes'):
            items = where.get(kind) or []
            if manifest.get('version', 0) >= 5 and items and kind in ('cities', 'regions', 'production', 'luxuries'):
                problems.append(f'where.{kind}: outside current TBD scope or awaiting method approval; held')
                continue
            good = [x for x in items if valid_item(kind, x)] if isinstance(items, list) else []
            held = (len(items) if isinstance(items, list) else 1) - len(good)
            if held:
                problems.append(f'where.{kind}: {held} item(s) held (missing or invalid fields, such as coordinates)')
            good = [keep_dated(kind, x, spans, problems) for x in good]
            if good:
                # a later packet for the same polity adds to earlier places and never removes them
                old = entry['where'].get(kind, {}).get('items', [])
                merged = merge_places(kind, old, good)
                if kind == 'regions':
                    over = overfull_years(merged)
                    if over:
                        problems.append(f'where.regions: shares exceed 1 in {sorted(over)}; the new shares for those years held')
                        good = [{**x, 'shares': [r for r in x['shares'] if r['year'] not in over]} for x in good]
                        merged = merge_places(kind, old, good)
                entry['where'][kind] = {'items': merged, 'src': where['src'].strip(), 'by': 'ai'}
                accepted += len(good)
    if accepted:
        store['polities'][qid] = entry
    return accepted, problems


def write_all_packets():
    alive = alive_by_era()
    made = []
    for maker in (tag_packets, power_packets, rate_packets):
        for packet_id, text, manifest in maker(alive):
            if write_packet(TILE_DIR, packet_id, text, manifest):
                made.append(packet_id)
    made += era_packets(load_store(), alive)
    return made


if __name__ == '__main__':
    command = sys.argv[1] if len(sys.argv) > 1 else ''
    if command == 'packets':
        result = write_all_packets()
    elif command == 'era-packets':
        result = era_packets(load_store(), alive_by_era())
    else:
        sys.exit(__doc__)
    print(f'{len(result)} new packet(s): {", ".join(result) or "none"}')
