"""Owner-approved category replacement. Preserve the original research; date mapping is an estimate."""
import json
from pathlib import Path
from schema import ALLOWED_TECH, LEGACY_TECH, calendar_era

ROOT = Path(__file__).resolve().parents[2]
path = ROOT / 'public/data/polity-stats.json'
stats = json.loads(path.read_text(encoding='utf-8'))
original = {qid: data['tech'] for qid, data in stats.items() if data.get('tech')}
backup = ROOT / 'data/research/legacy-tech-before-history-eras-2026-11-27.json'
if not backup.exists():
    backup.write_text(json.dumps(original, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
count = 0
for data in stats.values():
    for entry in data.get('tech', []):
        tags = [t.strip() for t in entry['v'].split('·')[0].split(',')]
        if all(t in ALLOWED_TECH for t in tags):
            continue
        if not tags or not all(t in LEGACY_TECH for t in tags):
            raise ValueError(f'Unrecognised tech value; refusing silent conversion: {entry}')
        entry['legacyTech'] = entry['v']
        entry['legacySource'] = entry.get('src')
        entry['legacyMethod'] = entry.get('method')
        entry['legacyBy'] = entry.get('by')
        label = calendar_era(entry['y'])
        arm = entry['v'].split('·', 1)[1].strip() if '·' in entry['v'] else ''
        entry['v'] = label + (f' · {arm}' if arm else '')
        entry['classification'] = 'calendar-era-migration'
        entry['by'] = 'ai'
        entry['conf'] = 'low'
        entry['src'] = 'Owner history-era scheme, Lonesome Road tab 03 (27 Nov 2026)'
        entry['method'] = 'Category estimated from snapshot date, not independently researched local capability; original material tags/source retained in legacy fields.'
        count += 1
path.write_text(json.dumps(stats, ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')
print(f'Migrated {count} tech entries; preserved originals in {backup.name}.')
