"""Regression tests for the research prompt/manifest contract, not a historical certification."""
import copy
import importlib.util
import json
import os
import tempfile
import unittest

from ingest import audit_contract, check_snapshot, merge
from schema import identity_problem

spec = importlib.util.spec_from_file_location('batches', os.path.join(os.path.dirname(__file__), 'make-batches.py'))
writer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(writer)


class Workflow(unittest.TestCase):
    def setUp(self):
        self.snap = {'year': 150, 'identity_status': 'valid', 'scope': 'whole polity',
                     'population': 10000, 'troops': None, 'tech': None, 'wealth_t_gold': None,
                     'src': 'Example work, population table', 'conf': 'low',
                     'source_refs': {'population': 'Example work, table 1'},
                     'methods': {'population': 'dated census estimate'},
                     'missing_reasons': {'troops': 'no permanent force count', 'tech': 'no evidence',
                                         'wealth': 'no supported monetary conversion'}}
        self.reply = [{'qid': 'Q1', 'snapshots': [self.snap]}]
        self.manifest = {'version': 2, 'expected': [{'qid': 'Q1', 'year': 150}]}

    def test_reasoned_gaps_are_complete_attempts(self):
        self.assertEqual(audit_contract(self.reply, self.manifest), [])

    def test_missing_duplicate_and_unrequested_years(self):
        self.assertTrue(audit_contract([], self.manifest))
        self.reply[0]['snapshots'].append(copy.deepcopy(self.snap))
        self.assertTrue(any('duplicate' in p for p in audit_contract(self.reply, self.manifest)))
        self.reply[0]['snapshots'][1]['year'] = 200
        self.assertTrue(any('unrequested' in p for p in audit_contract(self.reply, self.manifest)))

    def test_unexplained_null_and_total_without_status_gate(self):
        self.snap['missing_reasons'].pop('wealth')
        self.assertTrue(any('wealth null' in p for p in audit_contract(self.reply, self.manifest)))
        self.snap['troops'] = 100
        self.snap['troops_basis'] = 'mobilised'
        self.snap['missing_reasons']['wealth'] = 'No conversion available'
        self.snap['source_refs']['troops'] = 'Dated personnel count, table 2'
        self.snap['methods']['troops'] = 'One scoped headcount; no overlapping figures added'
        self.assertFalse(audit_contract(self.reply, self.manifest))
        saved = check_snapshot(self.snap, [(1, 200)], [])['army']
        self.assertEqual(saved['n'], 100)
        self.assertTrue(saved['troop_total'])
        self.assertNotIn('troops_basis', saved)

    def test_total_bounds_zero_and_existing_values(self):
        for value in (True, -1, float('inf'), {'land': 10}, 10001):
            self.snap['troops'] = value
            self.assertNotIn('army', check_snapshot(self.snap, [(1, 200)], []))
        self.snap['troops'] = 0
        entry = check_snapshot(self.snap, [(1, 200)], [])['army']
        self.assertEqual(entry['n'], 0)
        stats = {'Q1': {'army': [{**entry, 'n': 25}]}}
        merge(stats, 'Q1', {'army': entry})
        self.assertEqual(stats['Q1']['army'][0]['n'], 25)

    def test_current_packet_has_one_total_and_no_type_requests(self):
        self.assertNotIn('troops_basis', writer.PROMPT)
        self.assertNotIn('main_arm', writer.PROMPT)
        self.assertIn('ONE numerical total', writer.PROMPT)

    def test_reviewed_date_guard(self):
        self.assertIsNotNone(identity_problem('Q79965', 1635))
        self.assertIsNone(identity_problem('Q79965', 1495))

    def test_owner_era_and_legacy_compatibility(self):
        self.snap.update(tech=['Iron'], main_arm='infantry')
        out = check_snapshot(self.snap, [(1, 200)], [])
        self.assertEqual(out['tech']['v'], 'Cosmopolitan empires · infantry')
        self.assertEqual(out['tech']['legacyTech'], ['Iron'])
        self.snap.update(year=1925, tech=['Roaring 20s'])
        self.assertIn('Roaring 20s', check_snapshot(self.snap, [(1900, 1930)], [])['tech']['v'])

    def test_future_era_refused(self):
        self.snap.update(tech=['Digital globalization and now'])
        problems = []
        self.assertNotIn('tech', check_snapshot(self.snap, [(1, 200)], problems))
        self.assertTrue(problems)

    def test_long_conversion_and_scope_preserved(self):
        self.snap.update(wealth_t_gold=10, wealth_basis='revenue', wealth_note='period conversion evidence ' * 10)
        self.snap['source_refs']['wealth'] = 'Historical revenue work, table 3'
        self.snap['methods']['wealth'] = 'nearby dated revenue; low confidence'
        fields = check_snapshot(self.snap, [(1, 200)], [])
        self.assertIn(self.snap['wealth_note'].strip(), fields['wealth']['v'])
        self.assertEqual(fields['wealth']['scope'], 'whole polity')
        self.assertEqual(fields['wealth']['src'], self.snap['source_refs']['wealth'])

    def test_impossible_identity_is_not_numeric_data(self):
        self.snap['identity_status'] = 'invalid'
        self.assertTrue(audit_contract(self.reply, self.manifest))
        self.assertEqual(check_snapshot(self.snap, [(1, 200)], []), {})

    def test_no_year_zero_or_out_of_range_year(self):
        self.assertEqual(writer.sample_years(-1, 0, [(-1, 0)]), [-1])
        self.assertEqual(writer.sample_years(0, 0, [(0, 0)]), [])

    def test_refresh_preserves_numbering_and_reply_files(self):
        old_out = writer.OUT
        with tempfile.TemporaryDirectory() as folder:
            writer.OUT = folder
            try:
                path = os.path.join(folder, 'batch-002.md')
                with open(path, 'w', encoding='utf-8') as f:
                    f.write('# Batch 002\n| 1 | Q79965 | Golden Horde | 1294 to 1695 | 50, 65 | 1355, 1495, 1635 |\n')
                writer.refresh_prompts()
                with open(os.path.join(folder, 'batch-002.json'), encoding='utf-8') as f:
                    manifest = json.load(f)
                self.assertEqual([x['year'] for x in manifest['expected']], [1355, 1495])
                self.assertFalse(os.path.exists(os.path.join(folder, 'batch-001.md')))
            finally:
                writer.OUT = old_out


if __name__ == '__main__':
    unittest.main()
