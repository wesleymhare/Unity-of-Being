"""Checks a chat model's reply to a batch file and merges the good parts into public/data/polity-stats.json.

    python data/research/ingest.py data/research/replies/batch-001.json [more files...]
    python data/research/ingest.py --dry-run data/research/replies/batch-001.json

A reply file is the model's JSON array (a ```json fence around it is fine). Checking is field by field:
a bad field is dropped and reported, the rest of the snapshot is kept; a snapshot with no usable source,
confidence or year is dropped whole. Everything accepted is stored with by="ai", so the app shows it as
unverified. Nothing is merged into curated (by="curated") entries. Rejections go to
data/research/ingest-log.md.
"""
import argparse
import json
import os
import re
import sys
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schema import (ALLOWED_ARMS, ALLOWED_TECH, BAD_SOURCES, CONFIDENCE, TECH_NOT_BEFORE,  # noqa: E402
                    WEALTH_BASES, identity_problem, LEGACY_TECH, calendar_era, TROOPS_LIMIT)


def audit_contract(reply, manifest):
    """Preflight the whole v2 reply before any merge. Explained gaps are valid, not re-paste requests."""
    problems, seen = [], set()
    expected = {(p['qid'], p['year']) for p in manifest['expected']}
    for item in reply if isinstance(reply, list) else []:
        if not isinstance(item, dict):
            problems.append('polity must be an object')
            continue
        for snap in item.get('snapshots', []):
            if not isinstance(snap, dict):
                problems.append('snapshot must be an object')
                continue
            if not isinstance(item.get('qid'), str) or not isinstance(snap.get('year'), int) or isinstance(snap.get('year'), bool):
                problems.append('snapshot needs string qid and integer year')
                continue
            key = (item.get('qid'), snap.get('year'))
            if key in seen:
                problems.append(f'{key}: duplicate snapshot')
            seen.add(key)
            prefix = f'{key}: '
            status = snap.get('identity_status')
            if status not in ('valid', 'invalid'):
                problems.append(prefix + 'identity_status required')
            if status == 'valid' and not str(snap.get('scope') or '').strip():
                problems.append(prefix + 'territorial scope required')
            reasons = snap.get('missing_reasons') or {}
            refs = snap.get('source_refs') or {}
            methods = snap.get('methods') or {}
            if not all(isinstance(x, dict) for x in (reasons, refs, methods)):
                problems.append(prefix + 'missing_reasons, source_refs and methods must be objects')
                continue
            for field, raw in [('population', 'population'), ('troops', 'troops'), ('tech', 'tech'), ('wealth', 'wealth_t_gold')]:
                if raw not in snap:
                    problems.append(prefix + raw + ' omitted (use null with reason)')
                elif snap[raw] is None:
                    if not str(reasons.get(field) or '').strip():
                        problems.append(prefix + field + ' null without explanation')
                elif status == 'invalid':
                    problems.append(prefix + 'invalid identity cannot carry numeric/technology data')
                elif not str(refs.get(field) or '').strip() or not str(methods.get(field) or '').strip():
                    problems.append(prefix + field + ' needs reference and method')
            if snap.get('troops') is not None and (not num(snap['troops']) or snap['troops'] < 0):
                problems.append(prefix + 'troops must be one nonnegative total number or null')
            if snap.get('wealth_t_gold') is not None and not str(snap.get('wealth_note') or '').strip():
                problems.append(prefix + 'wealth needs amount, conversion and arithmetic')
    for key in sorted(expected - seen):
        problems.append(f'{key}: missing requested snapshot')
    for key in sorted(seen - expected, key=str):
        problems.append(f'{key}: unrequested snapshot')
    return problems

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROPS = os.path.join(ROOT, 'public', 'data', 'polities-props.json')
STATS = os.path.join(ROOT, 'public', 'data', 'polity-stats.json')
LOG = os.path.join(ROOT, 'data', 'research', 'ingest-log.md')


def count_text(n):
    """'about 60 million', 'about 45,000'."""
    n = float(n)
    if n >= 1e9:
        return f'about {n / 1e9:.1f} billion'.replace('.0 ', ' ')
    if n >= 1e6:
        digits = 1 if n < 1e7 else 0
        return f'about {n / 1e6:.{digits}f} million'.replace('.0 ', ' ')
    if n >= 1e4:
        return f'about {int(round(n, -3)):,}'
    return f'about {int(round(n, -1 if n >= 100 else 0)):,}'


def gold_text(t):
    t = float(t)
    if t >= 100:
        return f'{int(round(t, -1 if t < 1000 else -2)):,}'
    return f'{t:.1f}'.rstrip('0').rstrip('.') if t < 10 else f'{int(round(t))}'


def num(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and value == value


def load_reply(path):
    text = open(path, encoding='utf-8').read()
    fence = re.search(r'```(?:json)?\s*(.*?)```', text, re.S)
    return json.loads(fence.group(1) if fence else text)


def known_polities():
    """Wikidata id -> (name, [(start, end) of every map record]); a year must fall inside one of them."""
    spans = {}
    for p in json.load(open(PROPS, encoding='utf-8')):
        if p.get('g') or not p.get('q'):
            continue
        name, runs = spans.setdefault(p['q'], (p['n'], []))
        runs.append((p['s'], p['e']))
    return spans


def check_snapshot(snap, runs, problems):
    """Returns {key: entry} for the fields of one snapshot that pass, or {} if it cannot be used."""
    year = snap.get('year')
    if not isinstance(year, int) or isinstance(year, bool) or year == 0 or not any(s <= year <= e for s, e in runs):
        problems.append(f'year {year!r} is not a year the map has this polity; snapshot dropped')
        return {}
    src = snap.get('src')
    if not isinstance(src, str) or len(src.strip()) < 8 or src.strip().lower().rstrip('.') in BAD_SOURCES:
        problems.append(f'{year}: no real source ({src!r}); snapshot dropped')
        return {}
    conf = snap.get('conf')
    if conf not in CONFIDENCE:
        problems.append(f'{year}: confidence {conf!r} is not one of {CONFIDENCE}; snapshot dropped')
        return {}
    base = {'y': year, 'src': src.strip(), 'conf': conf, 'by': 'ai'}
    if snap.get('identity_status') == 'invalid':
        return {}
    if snap.get('scope'):
        base['scope'] = snap['scope']
    out = {}

    pop = snap.get('population')
    if pop is not None:
        if num(pop) and 100 <= pop <= 2.5e9:
            out['population'] = {**base, 'v': count_text(pop), 'n': pop}
        else:
            problems.append(f'{year}: population {pop!r} out of range (100 to 2.5 billion); field dropped')
            pop = None

    troops = snap.get('troops')
    if troops is not None:
        # One point-in-time personnel total; no force or service-status categories inferred.
        limit = min(pop if num(pop) else TROOPS_LIMIT, TROOPS_LIMIT)
        if num(troops) and 0 <= troops <= limit:
            note = snap.get('troops_note')
            note = f' ({note.strip()})' if isinstance(note, str) and len(note.strip()) >= 2 else ''
            out['army'] = {**base, 'v': f'{count_text(troops)}{note}', 'n': troops,
                           'troop_total': snap.get('identity_status') == 'valid' and bool(str(snap.get('scope') or '').strip())}
        else:
            problems.append(f'{year}: troops {troops!r} is not one nonnegative total within the population/input limit; field dropped')

    tech = snap.get('tech')
    if tech is not None:
        tags = tech if isinstance(tech, list) else [tech]
        legacy = tags and all(t in LEGACY_TECH for t in tags)
        old_tags = list(tags)
        if legacy:
            tags = [calendar_era(year)]
        bad = [t for t in tags if t not in ALLOWED_TECH or year < TECH_NOT_BEFORE.get(t, -10 ** 9)]
        arm = snap.get('main_arm')
        if tags and len(tags) == 1 and not bad and (arm is None or arm in ALLOWED_ARMS):
            out['tech'] = {**base, 'v': ', '.join(tags) + (f' · {arm}' if arm else '')}
            if legacy:
                out['tech']['legacyTech'] = old_tags
                out['tech']['classification'] = 'calendar-era-migration'
        else:
            problems.append(f'{year}: tech {tech!r}/{arm!r} not in the allowed lists or too early for {year}; field dropped')

    wealth = snap.get('wealth_t_gold')
    if wealth is not None:
        basis = snap.get('wealth_basis')
        if num(wealth) and 0 < wealth <= 2e6 and basis in WEALTH_BASES:
            unit = {'GDP': 'a year (economic output)', 'revenue': 'a year (state revenue)', 'treasury': '(treasury)'}[basis]
            note = snap.get('wealth_note')
            note = f'; {note.strip()}' if isinstance(note, str) and len(note.strip()) >= 3 else ''
            out['wealth'] = {**base, 'v': f'about {gold_text(wealth)} t of gold-equivalent {unit}{note}', 'n': wealth}
            out['wealth']['basis'] = basis
        else:
            problems.append(f'{year}: wealth {wealth!r}/{basis!r} not a positive tonnage with basis {WEALTH_BASES}; field dropped')

    for key, entry in out.items():
        field = 'troops' if key == 'army' else key
        refs, methods = snap.get('source_refs') or {}, snap.get('methods') or {}
        if isinstance(refs, dict) and refs.get(field):
            entry['src'] = refs[field]
        if isinstance(methods, dict) and methods.get(field):
            entry['method'] = methods[field]
    return out


def merge(stats, qid, year_entries):
    for key, entry in year_entries.items():
        slot = stats.setdefault(qid, {}).setdefault(key, [])
        # TBD fill only. A replacement, including an AI figure, needs a separate source review.
        if any(e.get('y') == entry['y'] for e in slot):
            continue
        slot.append(entry)
        slot.sort(key=lambda e: e.get('y', 0))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='+')
    ap.add_argument('--dry-run', action='store_true', help='check only, write nothing')
    ap.add_argument('--batch', help='v2 batch Markdown or manifest JSON; checks exact requested coverage before merge')
    args = ap.parse_args()
    known = known_polities()

    # Contract failure leaves both stats and log untouched, including for multiple input files.
    if args.batch:
        manifest_path = os.path.splitext(args.batch)[0] + '.json'
        manifest = json.load(open(manifest_path, encoding='utf-8'))
        contract_errors = []
        for path in args.files:
            reply = load_reply(path)
            contract_errors.extend(audit_contract(reply, manifest))
            if not contract_errors:
                for item in reply:
                    qid = item['qid']
                    if qid not in known:
                        contract_errors.append(f'unknown Wikidata id {qid}')
                        continue
                    for snap in item['snapshots']:
                        issue = identity_problem(qid, snap['year'])
                        if issue:
                            contract_errors.append(issue)
                        check_snapshot(snap, known[qid][1], contract_errors)
        if contract_errors:
            print('\n'.join(contract_errors))
            print('Contract check failed; nothing written. Review locally; reasoned gaps are allowed.')
            return 1

    stats = json.load(open(STATS, encoding='utf-8')) if os.path.exists(STATS) else {}
    if not isinstance(stats, dict):
        stats = {}
    log = [f'\n## {date.today().isoformat()}\n']
    accepted = rejected = 0
    for path in args.files:
        try:
            reply = load_reply(path)
        except (OSError, ValueError) as error:
            print(f'{path}: cannot read ({error})')
            log.append(f'- {os.path.basename(path)}: unreadable ({error})')
            continue
        if not isinstance(reply, list):
            print(f'{path}: the reply must be a JSON array')
            continue
        for item in reply:
            qid = item.get('qid') if isinstance(item, dict) else None
            if qid not in known:
                rejected += 1
                log.append(f'- {os.path.basename(path)}: unknown Wikidata id {qid!r}; polity dropped')
                continue
            runs = known[qid][1]
            problems = []
            for snap in item.get('snapshots') or []:
                issue = identity_problem(qid, snap.get('year')) if isinstance(snap, dict) else None
                if issue:
                    problems.append(issue)
                    continue
                fields = check_snapshot(snap if isinstance(snap, dict) else {}, runs, problems)
                for key, entry in list(fields.items()):
                    if any(old.get('y') == entry['y'] for old in stats.get(qid, {}).get(key, [])):
                        problems.append(f'{entry["y"]}: existing {key} preserved; replacement requires review')
                        del fields[key]
                if fields and not args.dry_run:
                    merge(stats, qid, fields)
                accepted += len(fields)
            rejected += len(problems)
            log.extend(f'- {os.path.basename(path)} · {known[qid][0]} ({qid}): {p}' for p in problems)
    if args.dry_run:
        print('\n'.join(line for line in log if line.startswith('- ')))
    else:
        with open(STATS, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(stats, f, ensure_ascii=False, indent=1, sort_keys=True)
            f.write('\n')
        with open(LOG, 'a', encoding='utf-8', newline='\n') as f:
            f.write('\n'.join(log) + '\n')
    print(f'accepted {accepted} fields, rejected {rejected} ({"dry run, nothing written" if args.dry_run else "merged; see data/research/ingest-log.md"})')
    return 0


if __name__ == '__main__':
    sys.exit(main())
