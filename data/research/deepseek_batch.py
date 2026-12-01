"""Compact multi-polity replies for the existing era receiver."""
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

import tiles_research as tiles

FOLDER = str(Path(__file__).resolve().parent / 'deepseek-batches')
TOTALS = {'t': 'troops', 'w': 'wealth_total_2011usd', 'e': 'tech'}
PLACES = {'i': ('influence', 'flags'), 'f': ('food_notes', 'effect')}
LEADS = ('p', 'l', 'y')


def has_value(store, qid, era, year, code):
    polity = store['polities'].get(qid, {})
    slot = polity.get('slots', {}).get(era, {})
    if code in TOTALS:
        return slot.get(TOTALS[code]) is not None or (code == 'w' and slot.get(tiles.GDP) is not None)
    if code == 'r':
        return qid in store['tags'].get(era, {})
    if code in PLACES:
        kind, _ = PLACES[code]
        return any((item.get('from') or float('-inf')) <= year <= (item.get('to') or float('inf'))
                   for item in polity.get('where', {}).get(kind, {}).get('items', []))
    return False


def citation(parts, locator):
    """Format the provider and reuse terms supplied in the reply's shared source table."""
    if not (isinstance(parts, list) and len(parts) == 4
            and all(isinstance(part, str) and part.strip() for part in [*parts, locator])):
        return None
    title, url, license_name, license_url = parts
    license_label = license_name.lower().replace('–', '-')
    if any(term in license_label for term in ('-nc', 'noncommercial', 'non-commercial', 'all rights reserved')):
        return None
    try:
        parsed = [urlsplit(link) for link in (url, license_url)]
        if not all(link.scheme in ('https', 'http') and link.netloc for link in parsed):
            return None
    except ValueError:
        return None
    return f'{title}, {locator}. {url} | {license_name}: {license_url}'


def take_reply(packet, reply, manifest, store):
    if not (isinstance(reply, dict) and reply.get('packet') == packet
            and isinstance(reply.get('sources'), dict) and isinstance(reply.get('rows'), list)):
        return 0, ['Expected packet ID, sources object and rows array'], False

    submitted = [row for row in reply['rows'] if isinstance(row, list) and len(row) == 2
                 and type(row[0]) is int and isinstance(row[1], dict)]
    expected = {row['id']: row for row in manifest['rows']}
    counts = Counter(row[0] for row in submitted)
    problems = [f'Row {n}: missing or repeated' for n in expected if counts[n] != 1]
    problems.extend(f'Row {n}: outside the packet' for n in counts if n not in expected)
    if problems or len(submitted) != len(reply['rows']):
        return 0, problems or ['Expected each row to have an integer ID and a field object'], False

    known = tiles.known_polities()
    accepted, leads = 0, 0
    for number, values in submitted:
        request = expected[number]
        qid, era, year = request['qid'], request['era'], request['year']
        issue = tiles.identity_problem(qid, year)
        if issue:
            problems.append(f'Row {number}: {issue}')
            continue
        slot = {'era': era, 'year': year, 'scope': request['name'], 'identity_status': 'valid',
                'conf': 'medium', 'source_refs': {}}
        refs = slot['source_refs']
        single = {'qid': qid, 'name': request['name'], 'version': 5,
                  'slots': [{'era': era, 'year': year}]}
        for code, item in values.items():
            if item is None or code not in request['fields'] or has_value(store, qid, era, year, code):
                continue
            ref = None
            if isinstance(item, list) and len(item) == 3 and isinstance(item[1], str):
                ref = citation(reply['sources'].get(item[1]), item[2])
            if ref is None:
                problems.append(f'Row {number}: {code} needs a value, source ID and locator with reuse terms')
                continue
            value = item[0]
            if code in TOTALS:
                field = TOTALS[code]
                slot[field] = value
                refs['wealth' if code == 'w' else field] = ref
            elif code == 'r' and value in tiles.TIERS:
                store['tags'].setdefault(era, {})[qid] = {'tier': value, 'by': 'ai', 'src': ref}
                accepted += 1
            elif code in PLACES and isinstance(value, list) and len(value) == 4:
                kind, key = PLACES[code]
                label, place, lat, lng = value
                point = {'place': place, 'lat': lat, 'lng': lng, 'from': year, 'to': year,
                         key: [label] if code == 'i' else label, 'note': ref}
                if not tiles.valid_item(kind, point):
                    problems.append(f'Row {number}: invalid {kind} record')
                    continue
                old = store['polities'].get(qid, {}).get('where', {}).get(kind, {})
                where = {'src': old.get('src') or ref, kind: [point]}
                count, notices = tiles.take_era({'qid': qid, 'where': where},
                                                {**single, 'slots': []}, store, known)
                accepted += count
                problems.extend(f'Row {number}: {notice}' for notice in notices)
            elif code in LEADS and isinstance(value, list) and len(value) == 2 and tiles.num(value[0]) and isinstance(value[1], str) and value[1].strip():
                leads += 1
            else:
                problems.append(f'Row {number}: invalid {code} record')
        if not refs:
            continue
        if 'wealth' in refs:
            slot['wealth_from'], slot['wealth_to'] = request['wealth_window']
        slot['src'] = ' | '.join(dict.fromkeys(refs.values()))
        count, notices = tiles.take_era({'qid': qid, 'slots': [slot], 'where': {'src': slot['src']}},
                                        single, store, known)
        accepted += count
        problems.extend(f'Row {number}: {notice}' for notice in notices)
    if leads:
        print(f'{packet}: {leads} published quantity leads in the reply for later calibration')
    # A complete research attempt can return empty rows or values held by validation.
    return accepted, problems, True
