"""Writes the Markdown batch files you paste into a chat model (DeepSeek, ChatGPT...).

Each file holds the instructions plus a table of polities and the years to answer for. The reply
(one JSON array) comes back to data/research/ingest.py, which checks it and merges it into
public/data/polity-stats.json. See docs/RESEARCH-BATCHES.md.

Run from the repo root:
    python data/research/make-batches.py                  # polities that lasted 100+ years, 20 per file
    python data/research/make-batches.py --min-years 50 --size 12
"""
import argparse
import json
import math
import os
import re
import sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schema import ALLOWED_ARMS, ALLOWED_TECH, WEALTH_BASES, PROMPT_VERSION, RESEARCH_END, ERA_DATA  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROPS = os.path.join(ROOT, 'public', 'data', 'polities-props.json')
OUT = os.path.join(ROOT, 'data', 'research', 'batches')


def fmt_year(y):
    return f'{-y} BCE' if y < 0 else f'{y or 1} CE'


RUN_GAP = 60  # records closer than this many years belong to one continuous run


def polities():
    """One entry per continuous run of a polity (Wikidata id).

    The map's records are time slices, and one Wikidata id can carry unrelated periods (the Roman
    Republic and a Napoleonic namesake). Records are joined into runs, split where there is a gap of
    more than RUN_GAP years, and each run is asked about separately, only for years the map really covers.
    """
    groups = defaultdict(list)
    for p in json.load(open(PROPS, encoding='utf-8')):
        if p.get('g') or not p.get('q'):  # realm-group label shapes are not polities
            continue
        groups[p['q']].append(p)
    out = []
    for qid, recs in groups.items():
        recs.sort(key=lambda r: r['s'])
        runs = []
        for r in recs:
            if runs and r['s'] <= runs[-1][-1]['e'] + RUN_GAP:
                runs[-1].append(r)
            else:
                runs.append([r])
        for run in runs:
            first = run[0]
            big = max(run, key=lambda r: r.get('sz', 0))  # the centre of its largest shape
            out.append({
                'qid': qid, 'name': first['n'], 'wiki': first.get('w') or first['n'],
                's': min(r['s'] for r in run), 'e': max(r['e'] for r in run),
                'lng': big['lx'], 'lat': big['ly'],
                'size': max(r.get('sz', 0) for r in run),
                'covered': [(r['s'], r['e']) for r in run],
            })
    return out


def snap_to_map(y, covered):
    """The nearest year the map has a shape for (a gap such as the Xin interregnum is skipped)."""
    if any(s <= y <= e for s, e in covered):
        return y
    best = min(covered, key=lambda c: min(abs(y - c[0]), abs(y - c[1])))
    return best[0] if abs(y - best[0]) <= abs(y - best[1]) else best[1]


def sample_years(s, e, covered):
    """One to three years spread through the run (none is year 0, which does not exist)."""
    span = e - s
    if span < 30:
        fractions = [0.5]
    elif span < 150:
        fractions = [0.25, 0.75]
    else:
        fractions = [0.15, 0.5, 0.85]
    years = []
    for f in fractions:
        y = s + span * f
        y = int(round(y / 5.0) * 5) if span >= 30 else int(round(y))
        y = snap_to_map(min(max(y, s), e), covered)
        if y == 0:
            alternatives = [v for a, b in covered for v in (a, b, -1, 1) if v != 0 and a <= v <= b]
            if not alternatives:
                continue
            y = min(alternatives, key=lambda v: (abs(v), -v))
        if y not in years:
            years.append(y)
    return years


PROMPT = f"""You are researching starting statistics for historical polities, not designing game balance.
This is contract version {PROMPT_VERSION}. Complete your source, identity and consistency checks BEFORE
returning the answer. Return your corrected final result in one response; do not ask the owner to run
separate research passes. Estimates are wanted where defensible, with the method stated.

FIRST: IDENTITY AND TERRITORY
- The table's dates and labels are MAP COVERAGE, NOT certified dates of historical existence.
- Check that the named polity actually existed in each requested year. Do not silently use a successor,
  predecessor, a namesake or today's state. For an impossible or unresolved identity, retain that year
  with identity_status="invalid", four null values and missing_reasons explaining the problem.
- For valid entries use identity_status="valid" and scope: a short description of the territory covered.
  Use that SAME scope for people, troops and wealth. Empire-wide population cannot be paired silently
  with metropolitan-only troops or revenue. Exclude former colonies already independent that year.
- A point labelled Centre is just a map anchor; it is NOT an instruction to use only that province.

RESEARCH ALL FOUR FIELDS FOR EVERY REQUESTED YEAR
1. population: people within the stated polity/scope, not today's borders. A nearby dated count may be
   interpolated/extrapolated conservatively; state the reference year and method in methods.population.
2. troops: ONE numerical total of military personnel for the stated scope and reference period, or null.
   Use a dated headcount or a defensible estimate. Do not split it into force types or require a service-
   status classification. Do not add overlapping counts. Exclude casualties, authorised establishments,
   cumulative enlistments across a whole war, and the entire recruitable population. Describe the source's
   coverage and date in troops_note and methods.troops; explain any estimate and uncertainty.
3. tech: ONE era from the owner's history scheme below, replacing the former material tags.
   Choose the closest supported era of the polity's regular technological/institutional capability;
   don't claim the calendar alone proves its capabilities. Older eras can persist locally; don't use
   an era before its starting date. If insufficient evidence, null with a reason.
   Explain the classification in methods.tech and cite its basis.
   Era reference (label, start/end CE; negative = BCE):
   {json.dumps([[e['label'], e['start'], e['end']] for e in ERA_DATA])}
   The editorial gap in 1946 is "Between eras"; do not invent a new historical era for it.
4. wealth_t_gold: tonnes of gold-equivalent. Actively research/estimate this field for EVERY snapshot;
   do not skip the entire column because no source states a ready-made gold number. Prefer annual GDP,
   else annual state revenue, else treasury stock; wealth_basis is {json.dumps(WEALTH_BASES)}.
   Use a documented period-specific monetary/metal conversion. wealth_note must show the original
   amount and units, conversion rate and arithmetic yielding tonnes (1 tonne = 1,000,000 grams).
   Do not multiply historical GDP in modern international dollars by today's gold price. Do not confuse
   annual revenue/output with a stock of treasury gold. methods.wealth explains estimates and coverage.

EVIDENCE AND GAPS
- src: real work(s) with author/year/title or real article titles; add section/table/page or a specific
  dated figure where available. source_refs maps each non-null field (population, troops, tech, wealth)
  to the particular reference and locator supporting it. Reuse compact references where appropriate.
- Do not fabricate citations, page numbers, access claims, exact-year measurements or precision.
  Use only commercially reusable source data; state the dataset licence and its source URL in methods.
  If you cannot browse, say so in methods; distinguish remembered estimates from inspected evidence.
- conf: "high", "medium" or "low"; interpolations and uncertain reconstructions are normally low.
- A defensible estimate is better than an unexplained null. If evidence or a monetary conversion is
  genuinely unavailable, use null and a SPECIFIC missing_reasons entry (population, troops, tech,
  wealth). A reasoned null is an acceptable completed attempt; an omitted field is not.

FINAL SELF-CHECK (do this silently before answering)
- Every table polity/year appears exactly once. No omitted or substituted years; no year zero.
- Identity/territorial scope checked, one troop total without double counting, technology dated.
- All four fields explicitly answered or null with a reason. All wealth nulls individually justified.
- Gold conversion arithmetic/units checked. Troops/population sensible. No invented sources.
- Fix inconsistencies in this SAME response. Do not claim uncertain estimates are verified facts.

OUTPUT: ONLY one JSON array in one ```json block. Keep the table order. No prose outside the JSON.
Use this shape (the placeholders below describe types, NOT historical example numbers):
[{{"qid":"Q...","name":"name from table","snapshots":[{{
 "year":150,"identity_status":"valid","scope":"territory and services included",
 "population":null,"troops":null,"troops_note":"",
 "tech":null,"wealth_t_gold":null,"wealth_basis":null,"wealth_note":"",
 "src":"specific real reference(s)","conf":"low",
 "source_refs":{{}},"methods":{{}},
 "missing_reasons":{{"population":"specific gap","troops":"specific gap","tech":"specific gap","wealth":"specific gap"}}
}}]}}]
Replace all placeholders. Include source_refs/methods entries for non-null fields. Do not return a
filled-in copy of the null template. Keep prose concise so the full array fits in one response."""


def refresh_prompts():
    """Upgrade pending packets only, retaining received packets and all original replies."""
    receipt_path = os.path.join(ROOT, 'data', 'research', 'received.json')
    received = (json.load(open(receipt_path, encoding='utf-8'))
                if os.path.realpath(OUT) == os.path.realpath(os.path.join(ROOT, 'data', 'research', 'batches'))
                and os.path.exists(receipt_path) else {})
    for name in sorted(os.listdir(OUT)):
        if not re.fullmatch(r'batch-\d{3}\.md', name):
            continue
        if name[:-3] in received:
            continue
        path = os.path.join(OUT, name)
        with open(path, encoding='utf-8') as f:
            old = f.read()
        rows, expected, exclusions = [], [], []
        for line in old.splitlines():
            if not re.match(r'\| \d+ \|', line):
                continue
            cells = [c.strip() for c in line.split('|')[1:-1]]
            qid = cells[1]
            years = [int(y.strip()) for y in cells[-1].split(',')]
            kept = [y for y in years if y <= RESEARCH_END.get(qid, 10**9)]
            for y in years:
                if y not in kept:
                    exclusions.append(f'- {qid} / {y}: held out; reviewed historical end {RESEARCH_END[qid]}. Map data is unchanged.')
            if not kept:
                continue
            cells[-1] = ', '.join(map(str, kept))
            rows.append('| ' + ' | '.join(cells) + ' |')
            expected.extend({'qid': qid, 'year': y} for y in kept)
        header = old.splitlines()[0]
        text = (header + '\n\n' + PROMPT + '\n\n## Polities\n\n'
                '| # | Wikidata | Polity | Map coverage (check identity) | Map anchor (lat, lng) | Requested years |\n'
                '|---|---|---|---|---|---|\n' + '\n'.join(rows) + '\n')
        if exclusions:
            text += '\n## Reviewed exclusions\n' + '\n'.join(exclusions) + '\n'
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
        with open(os.path.splitext(path)[0] + '.json', 'w', encoding='utf-8', newline='\n') as f:
            json.dump({'version': PROMPT_VERSION, 'expected': expected}, f, indent=2)
            f.write('\n')
    print('Refreshed prompts and manifests in place; numbering and replies preserved.')



def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--min-years', type=int, default=100, help='only polities that lasted this long')
    ap.add_argument('--size', type=int, default=20, help='polities per file')
    ap.add_argument('--refresh-prompts', action='store_true', help='upgrade existing queue without renumbering')
    args = ap.parse_args()
    if args.refresh_prompts:
        refresh_prompts()
        return
    if args.size < 1:
        ap.error('--size must be positive')

    chosen = [p for p in polities() if p['e'] - p['s'] >= args.min_years and p['qid']]
    # Big, long-lived polities first.
    chosen.sort(key=lambda p: -(p['size'] * math.sqrt(max(p['e'] - p['s'], 1))))
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.startswith('batch-') and old.endswith('.md'):
            os.remove(os.path.join(OUT, old))
    count = math.ceil(len(chosen) / args.size)
    for i in range(count):
        part = chosen[i * args.size:(i + 1) * args.size]
        rows = []
        for n, p in enumerate(part, 1):
            end = min(p['e'], RESEARCH_END.get(p['qid'], p['e']))
            covered = [(a, min(b, end)) for a, b in p['covered'] if a <= end]
            if not covered:
                continue
            years = ', '.join(str(y) for y in sample_years(p['s'], end, covered))
            rows.append(
                f"| {n} | {p['qid']} | {p['name']} (Wikipedia: {p['wiki']}) | {fmt_year(p['s'])} to {fmt_year(p['e'])} "
                f"| {p['lat']:.1f}, {p['lng']:.1f} | {years} |"
            )
        text = (
            f'# Batch {i + 1:03d} of {count:03d}: polities that lasted {args.min_years}+ years\n\n'
            f'{PROMPT}\n\n## Polities\n\n'
            '| # | Wikidata | Polity | Existed | Centre (lat, lng) | Years to answer (CE/BCE) |\n'
            '|---|---|---|---|---|---|\n' + '\n'.join(rows) + '\n\n'
            'Reply now with only the JSON array.\n'
        )
        with open(os.path.join(OUT, f'batch-{i + 1:03d}.md'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
    refresh_prompts()
    print(f'{len(chosen)} polity runs -> {count} files in data/research/batches/ ({args.size} per file)')


if __name__ == '__main__':
    main()
