"""The fixed vocabulary shared by the batch writer and the checker."""

import json
from pathlib import Path

ERA_DATA = json.loads((Path(__file__).resolve().parents[2] / 'src/data/history-eras.json').read_text(encoding='utf-8'))['eras']
ALLOWED_TECH = [e['label'] for e in ERA_DATA] + ['Between eras']
LEGACY_TECH = ['Stone', 'Bronze', 'Iron', 'Steel', 'Gunpowder', 'Industrial', 'Nuclear']


def calendar_era(year):
    return next((e['label'] for e in ERA_DATA if e['start'] <= year <= e['end']), 'Between eras')
ALLOWED_ARMS = ['infantry', 'cavalry', 'archers', 'chariots', 'navy', 'artillery', 'mixed']
WEALTH_BASES = ['GDP', 'revenue', 'treasury']
CONFIDENCE = ['high', 'medium', 'low']
PROMPT_VERSION = 4
# Broad input guard, not a historical estimate or a force classification.
TROOPS_LIMIT = 100_000_000

# Reviewed exceptions to the map's date ranges, not a blanket historical certification.
# Library of Congress, Mongolia: A Country Study, Historical Setting (Great Horde destroyed 1502):
# https://www.marines.mil/Portals/1/Publications/Mongolia%20Study_3.pdf
RESEARCH_END = {'Q79965': 1502}


def identity_problem(qid, year):
    end = RESEARCH_END.get(qid)
    if end is not None and isinstance(year, int) and year > end:
        return f'{qid} at {year}: beyond reviewed historical end {end}; map coverage is not evidence of continued existence'
    return None

# The earliest year each technology can honestly be "in regular military use" for a polity.
TECH_NOT_BEFORE = {e['label']: e['start'] for e in ERA_DATA}

# Sources that are not sources.
BAD_SOURCES = {'n/a', 'na', 'none', 'unknown', 'various', 'general knowledge', 'common knowledge',
               'scholarly consensus', 'historical records', 'historians', 'estimate', 'estimates'}
