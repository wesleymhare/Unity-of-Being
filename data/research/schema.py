"""The fixed vocabulary shared by the batch writer and the checker."""

ALLOWED_TECH = ['Stone', 'Bronze', 'Iron', 'Steel', 'Gunpowder', 'Industrial', 'Nuclear']
ALLOWED_ARMS = ['infantry', 'cavalry', 'archers', 'chariots', 'navy', 'artillery', 'mixed']
WEALTH_BASES = ['GDP', 'revenue', 'treasury']
CONFIDENCE = ['high', 'medium', 'low']
PROMPT_VERSION = 2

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
TECH_NOT_BEFORE = {'Stone': -10000, 'Bronze': -3300, 'Iron': -1200, 'Steel': -500,
                   'Gunpowder': 900, 'Industrial': 1760, 'Nuclear': 1945}

# Sources that are not sources.
BAD_SOURCES = {'n/a', 'na', 'none', 'unknown', 'various', 'general knowledge', 'common knowledge',
               'scholarly consensus', 'historical records', 'historians', 'estimate', 'estimates'}
