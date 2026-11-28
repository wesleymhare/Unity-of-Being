"""Checks for the tile research packets. Made-up replies, temporary files; no historical certification."""
import copy
import os
import tempfile
import unittest

import tiles_research as t


def empty():
    return {'version': 1, 'tags': {}, 'rates': {}, 'polities': {}}


class Packets(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.alive = t.alive_by_era()

    def test_tags_cover_every_early_row_once(self):
        asked = [tuple(x) for _, _, m in t.tag_packets(self.alive) for x in m['expected']]
        early = [(e, p['qid']) for e, rows in self.alive.items() if t.ERA_BY_ID[e]['start'] < 1776 for p in rows]
        self.assertEqual(sorted(asked), sorted(early))
        self.assertEqual(len(asked), len(set(asked)))

    def test_tags_keep_good_rows_and_hold_the_rest(self):
        manifest = {'expected': [['e', 'Q1'], ['e', 'Q2'], ['e', 'Q3']]}
        store = empty()
        accepted, problems = t.take_tags([['e', 'Q1', 'major'], ['e', 'Q2', 'huge'], ['e', 'Q9', 'minor']], manifest, store)
        self.assertEqual(accepted, 1)
        self.assertEqual(store['tags'], {'e': {'Q1': {'tier': 'major', 'by': 'ai'}}})
        self.assertTrue(any('Q9' in p for p in problems) and any('Q3' in p for p in problems))

    def test_powers_need_known_ids(self):
        manifest = {'eras': ['history-41']}
        ids = [p['qid'] for p in self.alive['history-41'][:3]]
        store = empty()
        self.assertEqual(t.take_powers({'history-41': ids + ['Q0']}, manifest, store, self.alive)[0], 3)
        self.assertEqual(t.take_powers({'history-41': ids[:2]}, manifest, empty(), self.alive)[0], 0)

    def test_rates_need_source_and_range(self):
        manifest = {'expected': [['e', 'major'], ['e', 'minor']]}
        good = {'era': 'e', 'tier': 'major', 'gold_g_per_person': 4, 'troops_per_1000': 500, 'production_index': 1,
                'luxury_index': 1, 'tech_lag': 0, 'src': 'Example work, table 1', 'method': 'average', 'conf': 'low'}
        store = empty()
        accepted, problems = t.take_rates([good, {**good, 'tier': 'minor', 'src': 'various'}], manifest, store)
        self.assertEqual(accepted, 1)
        self.assertNotIn('troops_per_1000', store['rates']['e']['major'])
        self.assertNotIn('minor', store['rates']['e'])
        self.assertTrue(problems)

    def test_great_power_gets_one_packet_once(self):
        row = self.alive['history-41'][0]
        store = empty()
        store['tags'] = {'history-41': {row['qid']: {'tier': 'great', 'by': 'ai'}}}
        with tempfile.TemporaryDirectory() as folder:
            self.assertEqual(t.era_packets(store, self.alive, folder), ['era-002'])
            self.assertEqual(t.era_packets(store, self.alive, folder), [])
            manifest = t.era_manifests(folder)['era-002']
            year = manifest['slots'][0]['year']
            self.assertTrue(any(a <= year <= b for a, b in row['covered']))
            self.assertTrue(os.path.exists(os.path.join(folder, 'era-002.md')))

    def test_era_reply(self):
        manifest = {'qid': 'Q30', 'name': 'United States', 'slots': [{'era': 'history-42', 'year': 1883}]}
        known = {'Q30': ('United States', [(1776, 2026)])}
        place = {'what': 'cotton', 'place': 'Mississippi', 'lat': 33.0, 'lng': -90.0, 'size': 'major'}
        reply = {'qid': 'Q30', 'slots': [{
            'era': 'history-42', 'year': 1883, 'identity_status': 'valid', 'scope': 'states and territories',
            'population': 50000000, 'troops': {'land': 25000, 'navy': 8000, 'air': None}, 'troops_basis': 'standing',
            'tech': 'The Long 19th Century', 'wealth_t_gold': 15000, 'wealth_basis': 'GDP', 'wealth_note': 'made up',
            'src': 'Example work, table 2', 'conf': 'low', 'source_refs': {}, 'methods': {}, 'missing_reasons': {}}],
            'where': {'src': 'Example atlas', 'production': [place, {**place, 'size': 'big'}],
                      'regions': [{'name': 'A', 'pop_share': 0.7, 'control': 'core'},
                                  {'name': 'B', 'pop_share': 0.7, 'control': 'core'}]}}
        store = empty()
        accepted, problems = t.take_era(copy.deepcopy(reply), manifest, store, known)
        saved = store['polities']['Q30']
        self.assertEqual(saved['slots']['history-42']['troops'], {'land': 25000, 'navy': 8000})
        self.assertEqual(saved['where']['production']['items'], [place])
        self.assertNotIn('regions', saved['where'])
        self.assertEqual(accepted, 5)
        self.assertTrue(problems)
        reply['slots'][0]['troops_basis'] = 'mobilised'
        store = empty()
        t.take_era(reply, manifest, store, known)
        self.assertNotIn('troops', store['polities']['Q30']['slots']['history-42'])
        self.assertEqual(t.take_era({'qid': 'Q1'}, manifest, empty(), known)[0], 0)


if __name__ == '__main__':
    unittest.main()
