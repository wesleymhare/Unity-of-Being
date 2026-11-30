"""Checks for the tile research packets. Made-up replies, temporary files; no historical certification."""
import copy
import os
import tempfile
import unittest
import json
from unittest.mock import patch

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

    def test_capital_only_import_does_not_complete_full_era_research(self):
        era_id = next(e['id'] for e in t.ERA_DATA if e['start'] <= 2026 <= e['end'])
        row = next(r for r in self.alive[era_id] if r['qid'] == 'Q30')
        store = empty()
        store['tags'] = {era_id: {'Q30': {'tier': 'great', 'by': 'ai'}}}
        with tempfile.TemporaryDirectory() as folder:
            manifest = {'kind': 'era', 'qid': 'Q30', 'name': row['name'],
                        'slots': [{'era': era_id, 'year': 2026}]}
            t.write_packet(folder, 'era-002', 'Source-only capital test fixture', manifest)
            with open(os.path.join(folder, 'capital-source-audit.json'), 'w', encoding='utf-8') as f:
                json.dump([{'packet': 'era-002', 'qid': 'Q30'}], f)
            with patch.object(t, 'HERE', folder):
                made = t.era_packets(store, {era_id: [row]}, folder)
            self.assertEqual(made, ['era-003'])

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
        good = {'era': 'e', 'tier': 'major', 'gdp_per_person_2011usd': 1200, 'troops_per_1000': 500, 'production_index': 1,
                'luxury_index': 1, 'tech_lag': 0, 'src': 'Example work, table 1', 'method': 'average', 'conf': 'low'}
        store = empty()
        accepted, problems = t.take_rates([good, {**good, 'tier': 'minor', 'src': 'various'}], manifest, store)
        self.assertEqual(accepted, 1)
        self.assertNotIn('troops_per_1000', store['rates']['e']['major'])
        self.assertNotIn('minor', store['rates']['e'])
        self.assertTrue(problems)
        self.assertEqual(store['rates']['e']['major']['gdp_per_person_2011usd'], 1200)
        # a figure in grams of gold is far below any yearly output in dollars
        store = empty()
        t.take_rates([{**good, 'gdp_per_person_2011usd': 4}], manifest, store)
        self.assertNotIn('gdp_per_person_2011usd', store['rates']['e']['major'])

    def test_packets_ask_for_2011_dollars_not_gold(self):
        for prompt in (t.RATE_PROMPT, t.ERA_PROMPT):
            self.assertIn('gdp_per_person_2011usd', prompt)
            self.assertIn('2011', prompt)
            self.assertNotIn('wealth_t_gold', prompt)
            self.assertNotIn('gold-equivalent', prompt)
        for _, text, _ in t.rate_packets(self.alive):
            self.assertIn('gdp_per_person_2011usd', text)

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
            'population': 50000000, 'troops': 33000,
            'tech': 'The Long 19th Century', 'gdp_per_person_2011usd': 5000, 'wealth_note': 'made up',
            'src': 'Example work, table 2', 'conf': 'low', 'source_refs': {}, 'methods': {}, 'missing_reasons': {}}],
            'where': {'src': 'Example atlas', 'production': [place, {**place, 'size': 'big'}]}}
        store = empty()
        accepted, problems = t.take_era(copy.deepcopy(reply), manifest, store, known)
        saved = store['polities']['Q30']
        self.assertEqual(saved['slots']['history-42']['troops'], 33000)
        self.assertEqual(saved['where']['production']['items'], [place])
        self.assertEqual(accepted, 5)
        self.assertTrue(problems)
        self.assertEqual(saved['slots']['history-42']['gdp_per_person_2011usd'], 5000)
        # output alone is enough to keep a slot; a total or an old gold figure is held
        only = {k: v for k, v in reply['slots'][0].items() if k not in ('population', 'troops', 'tech')}
        store = empty()
        self.assertEqual(t.take_era({'qid': 'Q30', 'slots': [only]}, manifest, store, known)[0], 1)
        self.assertIn('history-42', store['polities']['Q30']['slots'])
        wrong = {**only, 'gdp_per_person_2011usd': 250000000000, 'wealth_t_gold': 15000, 'wealth_basis': 'GDP'}
        accepted, problems = t.take_era({'qid': 'Q30', 'slots': [wrong]}, manifest, empty(), known)
        self.assertEqual(accepted, 0)
        self.assertTrue(any('wealth_t_gold' in p for p in problems))
        self.assertEqual(t.take_era({'qid': 'Q30', 'slots': [{**only, 'src': 'various'}]}, manifest, empty(), known)[0], 0)
        reply['slots'][0]['troops_basis'] = 'mobilised'
        store = empty()
        t.take_era(reply, manifest, store, known)
        self.assertEqual(store['polities']['Q30']['slots']['history-42']['troops'], 33000)
        reply['slots'][0]['troops'] = {'land': 33000}
        store = empty()
        _, problems = t.take_era(reply, manifest, store, known)
        self.assertNotIn('troops', store['polities']['Q30']['slots']['history-42'])
        self.assertTrue(any('type breakdown' in p for p in problems))
        self.assertEqual(t.take_era({'qid': 'Q1'}, manifest, empty(), known)[0], 0)


    def test_annual_output_total_requires_date_bounds_and_preserves_population(self):
        manifest = {'qid': 'Q30', 'name': 'United States', 'slots': [{'era': 'history-45', 'year': 2022}]}
        known = {'Q30': ('United States', [(1776, 2026)])}
        slot = {'era': 'history-45', 'year': 2022, 'identity_status': 'valid', 'scope': 'Source country',
                'src': 'Maddison Project Database 2023, Full data row 100', 'conf': 'medium',
                'wealth_total_2011usd': 1000000000, 'wealth_from': 2016, 'wealth_to': 2026}
        reply = {'qid': 'Q30', 'slots': [slot], 'where': {'src': 'Maddison Project Database 2023'}}
        store = empty()
        accepted, problems = t.take_era(copy.deepcopy(reply), manifest, store, known)
        self.assertEqual(accepted, 1)
        self.assertFalse(problems)
        saved = store['polities']['Q30']['slots']['history-45']
        self.assertEqual(saved['wealth_total_2011usd'], 1000000000)
        self.assertNotIn('population', saved)
        for changes in ({'wealth_from': None}, {'wealth_to': 2021}, {'wealth_from': True},
                        {'wealth_total_2011usd': -1}, {'wealth_total_2011usd': 1e18}, {'src': 'various'}):
            bad = {**reply, 'slots': [{**slot, **changes}]}
            self.assertEqual(t.take_era(bad, manifest, empty(), known)[0], 0)

    def test_troop_only_partial_keeps_existing_output_and_its_source_year(self):
        store = empty()
        original = {'year': 2022, 'scope': 'Original scope', 'src': 'Existing income source', 'conf': 'medium',
                    'wealth_total_2011usd': 1230000000, 'wealth_from': 2016, 'wealth_to': 2026}
        store['polities']['Q30'] = {'name': 'United States', 'slots': {'history-45': copy.deepcopy(original)}, 'where': {}}
        manifest = {'version': 5, 'qid': 'Q30', 'name': 'United States', 'slots': [{'era': 'history-45', 'year': 2025}]}
        reply = {'qid': 'Q30', 'slots': [{'era': 'history-45', 'year': 2025, 'identity_status': 'valid',
                 'scope': 'Military count scope', 'troops': 0, 'src': 'Dated troop source, table 2', 'conf': 'medium'}],
                 'where': {'src': 'Dated troop source, table 2', 'cities': [{'name': 'Outside scope', 'lat': 1, 'lng': 1}]}}
        n, problems = t.take_era(reply, manifest, store, {'Q30': ('United States', [(1776, 2026)])})
        saved = store['polities']['Q30']['slots']['history-45']
        self.assertEqual(n, 1)
        self.assertTrue(all(saved[k] == v for k, v in original.items()))
        self.assertEqual((saved['troops'], saved['troops_year']), (0, 2025))
        self.assertNotIn('cities', store['polities']['Q30']['where'])
        self.assertTrue(any('current TBD scope' in p for p in problems))
        reply['slots'][0]['troops'] = 500
        t.take_era(reply, manifest, store, {'Q30': ('United States', [(1776, 2026)])})
        self.assertEqual(saved['troops'], 0)


class Places(unittest.TestCase):
    """Great-power places: everything has a location, and every population or troop number has a year."""
    manifest = {'qid': 'Q30', 'name': 'United States', 'slots': [{'era': 'history-42', 'year': 1883}]}
    known = {'Q30': ('United States', [(1776, 2026)])}
    region = {'name': 'North-east', 'lat': 42.0, 'lng': -74.0, 'control': 'core',
              'units': [{'country': 'United States', 'unit': 'New York'}, {'country': 'United States', 'unit': 'Maine'}],
              'shares': [{'year': 1883, 'pop_share': 0.3}]}
    city = {'name': 'New York', 'lat': 40.7, 'lng': -74.0, 'capital': False,
            'populations': [{'year': 1883, 'population': 1900000}]}

    def take(self, where, store=None):
        store = empty() if store is None else store
        reply = {'qid': 'Q30', 'slots': [], 'where': {'src': 'Example atlas', **copy.deepcopy(where)}}
        accepted, problems = t.take_era(reply, self.manifest, store, self.known)
        entry = store['polities'].get('Q30', {'where': {}})
        return {k: v['items'] for k, v in entry['where'].items()}, accepted, problems, store

    def test_packet_asks_for_locations_units_and_years(self):
        for words in ('"year","troops"', '"place","lat","lng","effect"', 'contract version 5'):
            self.assertIn(words, t.ERA_PROMPT)
        self.assertNotIn('troops_basis', t.ERA_PROMPT)
        self.assertNotIn('"type": "land"', t.ERA_PROMPT)
        self.assertNotIn('"cities":', t.ERA_PROMPT)

    def test_complete_places_are_kept(self):
        saved, accepted, problems, _ = self.take({'regions': [self.region], 'cities': [self.city]})
        self.assertEqual(saved, {'regions': [self.region], 'cities': [self.city]})
        self.assertEqual(accepted, 2)
        self.assertFalse([p for p in problems if p.startswith('where')])

    def test_places_without_a_location_are_held(self):
        nowhere = {k: v for k, v in self.region.items() if k not in ('lat', 'lng')}
        no_units = {**self.region, 'units': []}
        bad_unit = {**self.region, 'units': [{'unit': 'New York'}]}
        famine = {'place': 'Somewhere', 'effect': 'famine', 'note': 'made up'}
        saved, accepted, problems, _ = self.take({'regions': [nowhere, no_units, bad_unit], 'food_notes': [famine]})
        self.assertEqual((saved, accepted), ({}, 0))
        self.assertTrue(problems)

    def test_numbers_without_a_usable_year_are_held_but_the_place_stays(self):
        city = {**self.city, 'population': 5, 'populations': [
            {'population': 7}, {'year': 0, 'population': 7}, {'year': 1200, 'population': 7},
            {'year': 1900, 'population': 3000000}]}
        garrison = {'place': 'Fort', 'lat': 40.0, 'lng': -75.0, 'troops': 500}
        dated = {**garrison, 'place': 'Camp', 'year': 1883}
        saved, _, problems, _ = self.take({'cities': [city], 'garrisons': [garrison, dated]})
        self.assertEqual(saved['cities'], [{**self.city, 'populations': [{'year': 1900, 'population': 3000000}]}])
        self.assertEqual(saved['garrisons'], [{**garrison, 'troops': None, 'year': None}, dated])
        self.assertEqual(len([p for p in problems if p.startswith('where.')]), 4)

    def test_shares_over_one_hold_only_that_year(self):
        a = {**self.region, 'shares': [{'year': 1860, 'pop_share': 0.7}, {'year': 1883, 'pop_share': 0.4}]}
        b = {**a, 'name': 'South', 'shares': [{'year': 1860, 'pop_share': 0.7}, {'year': 1883, 'pop_share': 0.4}]}
        saved, _, problems, store = self.take({'regions': [a, b]})
        self.assertEqual([r['shares'] for r in saved['regions']], [[{'year': 1883, 'pop_share': 0.4}]] * 2)
        self.assertTrue(any('1860' in p for p in problems))
        # a later packet cannot push an earlier year over 1, and cannot rewrite it
        c = {**self.region, 'name': 'West', 'shares': [{'year': 1883, 'pop_share': 0.5}, {'year': 1900, 'pop_share': 0.1}]}
        again = {**a, 'shares': [{'year': 1883, 'pop_share': 0.9}, {'year': 1910, 'pop_share': 0.2}]}
        saved, _, _, _ = self.take({'regions': [c, again]}, store)
        by_name = {r['name']: r['shares'] for r in saved['regions']}
        self.assertEqual(by_name['West'], [{'year': 1900, 'pop_share': 0.1}])
        self.assertEqual(by_name['North-east'], [{'year': 1883, 'pop_share': 0.4}, {'year': 1910, 'pop_share': 0.2}])

    def test_a_city_gains_years_from_a_later_packet(self):
        _, _, _, store = self.take({'cities': [self.city]})
        later = {**self.city, 'lat': 40.71, 'populations': [{'year': 1900, 'population': 3400000}]}
        saved, _, _, _ = self.take({'cities': [later]}, store)
        self.assertEqual(len(saved['cities']), 1)
        self.assertEqual([r['year'] for r in saved['cities'][0]['populations']], [1883, 1900])


if __name__ == '__main__':
    unittest.main()
