/** Owner's era research checklist. TBD is a review state, never a numeric zero. */
import { eraAt } from './history-eras.ts';
import './research-fields.css';

export const RESEARCH_FIELDS = [
  { group: 'People and places', fields: [
    ['population', 'Population', 'People; existing population grid available as a baseline.'],
    ['regions', 'Regional population shares', 'Named regions, extent and share of the polity total.'],
    ['cities', 'Cities and populations', 'Name, coordinates, population and city extent.'],
    ['capital', 'Capital', 'Capital name and location for the era.'],
  ] },
  { group: 'Economy and resources', fields: [
    ['gdp_per_person_2011usd', 'GDP per person', 'Annual output per person in 2011 international dollars.'],
    ['wealth', 'Wealth / annual output', 'Derived from people × GDP per person; displayed in the game’s gold unit.'],
    ['production', 'Production resources', 'What, location and minor / major / dominant importance.'],
    ['luxuries', 'Luxury resources', 'High-value trade goods: what, location and importance.'],
    ['food', 'Food yield', 'Terrain-derived baseline; review its use for this era.'],
    ['production_yield', 'Production yield', 'Terrain-derived baseline; distinct from located industries.'],
    ['food_notes', 'Food conditions', 'Famine, surplus or irrigation; unknown is not “none”.'],
  ] },
  { group: 'Military and technology', fields: [
    ['standing_troops', 'Standing troops · total', 'Permanently embodied personnel; exclude wartime levies.'],
    ['land', 'Land troops', 'Define whether cavalry is included; never count it twice.'],
    ['cavalry', 'Cavalry', 'Separate count only when the source supports it.'],
    ['navy', 'Naval personnel', 'People, not the number of ships.'],
    ['air', 'Air personnel', 'Record not applicable where supported; do not guess zero.'],
    ['garrisons', 'Garrisons', 'Locations and personnel where known.'],
    ['tech', 'Tech era', 'Supported local capability using the project’s era vocabulary.'],
  ] },
  { group: 'Influence and control', fields: [
    ['influence', 'Influence flags', 'Capital, holy site, cultural centre, trade hub, migration, pilgrimage / tourism, backwater.'],
    ['influence_score', 'Influence score / bracket', 'Computed from supported flags; scoring still to be defined.'],
    ['control', 'Core / control', 'Core, controlled or nominal; tile detail, not a national average.'],
    ['tier', 'Polity tier', 'Great, major, minor or undeveloped; fallback classification.'],
    ['happiness', 'Happiness', 'Game value; existing default is 50%, not a researched historical fact.'],
  ] },
] as const;

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Shared by polity panels in Map/Painted and by the tile card. Values will be reviewed per era. */
export function researchFieldsHtml(year: number, scope: 'polity' | 'tile'): string {
  const era = eraAt(year);
  return `<section class="era-research" aria-label="Era research values">
    <h3>Era research <span class="research-tbd">TBD</span></h3>
    <p class="research-era">${esc(era?.label ?? 'Between eras')} · ${scope === 'tile' ? 'Tile and its polity' : 'Polity'} values</p>
    <p class="research-help">One record per polity and era. TBD means awaiting review, not zero. Population and terrain baselines already exist; existing figures are kept below.</p>
    ${RESEARCH_FIELDS.map((group) => `<section class="research-group"><h4>${group.group}</h4><dl>${group.fields.map(([key, label, help]) => `<dt title="${esc(help)}">${esc(label)}<small>${esc(help)}</small></dt><dd data-research-field="${key}"><span class="research-tbd">TBD</span></dd>`).join('')}</dl></section>`).join('')}
    <p class="research-help">Each filled value needs its source, source date or period, territorial scope, and whether it is sourced, calculated or estimated. Derived fields will follow their inputs.</p>
  </section>`;
}
