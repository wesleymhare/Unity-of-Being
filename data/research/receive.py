"""The one command for research replies: check them, keep what passes, say what to paste next.

    python data/research/receive.py                      # every new reply in data/research/replies/
    python data/research/receive.py <reply file> [...]   # particular files
    python data/research/receive.py --dry-run [...]      # check only, write nothing
    python data/research/receive.py --status             # only show what to paste next

A reply is saved as data/research/replies/<packet name>.json (a ```json fence around it is fine) and is
never edited. Owners can double-click "Receive replies.cmd" instead.
"""
import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import tiles_research as tiles  # noqa: E402
import deepseek_batch as deepseek  # noqa: E402
from ingest import load_reply  # noqa: E402

REPLIES = os.path.join(HERE, 'replies')
BATCHES = os.path.join(HERE, 'batches')
RECEIVED = os.path.join(HERE, 'received.json')
LOG = os.path.join(HERE, 'ingest-log.md')
PACKET = re.compile(r'(batch|tags|powers|rates|era|deepseek)-\d{3}')
FOLDER = {'batch': BATCHES, 'tags': tiles.TILE_DIR, 'powers': tiles.TILE_DIR, 'rates': tiles.TILE_DIR,
          'era': tiles.ERA_DIR, 'deepseek': deepseek.FOLDER}
# Queues the owner has paused (docs/HANDOFF.md): not offered as next, and their replies are held unread.
# Remove an entry only when HANDOFF.md says the queue is open again.
PAUSED = {'rates': 'paused 29 Nov: every rates-001 row was held after review (data/research/replies/rates-001-review.md)'}


def load_received():
    if os.path.exists(RECEIVED):
        with open(RECEIVED, encoding='utf-8') as f:
            return json.load(f)
    return {}


def packet_ids(kind):
    folder = FOLDER[kind]
    if not os.path.isdir(folder):
        return []
    return sorted(n[:-5] for n in os.listdir(folder) if re.fullmatch(kind + r'-\d{3}\.json', n))


def status():
    received = load_received()
    print('\nNext to paste (the .md file), then save the reply as data/research/replies/<same name>.json')
    queues = [('deepseek', 'bulk DeepSeek'), ('rates', 'tier rates'), ('powers', 'great powers from 1776'), ('tags', 'tier tags before 1776'),
              ('era', 'great-power eras'), ('batch', 'polity figures')]
    for kind, label in [q for q in queues if q[0] not in PAUSED]:
        ids = packet_ids(kind)
        left = [i for i in ids if i not in received]
        if left:
            path = os.path.relpath(os.path.join(FOLDER[kind], left[0] + '.md'), tiles.ROOT).replace('\\', '/')
            print(f'  {label}: {path}  ({len(left)} of {len(ids)} left)')
        elif ids:
            print(f'  {label}: all {len(ids)} received')
        elif kind == 'era':
            print('  great-power eras: none yet; they appear after the great powers or tags replies')
    for kind, label in [q for q in queues if q[0] in PAUSED]:
        print(f'  {label}: do not paste, {PAUSED[kind]}')


def receive_batch(packet, path, dry):
    """Polity-figure packets keep the established ingest.py contract check and merge."""
    base = [sys.executable, os.path.join(HERE, 'ingest.py')]
    batch = ['--batch', os.path.join(BATCHES, packet + '.md'), path]
    check = subprocess.run(base + ['--dry-run'] + batch)
    if check.returncode != 0:
        print(f'{packet}: held. Nothing written. Give the reply to ChatGPT to review (docs/RESEARCH-BATCHES.md).')
        return False
    if dry:
        return False
    return subprocess.run(base + batch).returncode == 0


def receive_tiles(packet, kind, path, dry):
    with open(os.path.join(FOLDER[kind], packet + '.json'), encoding='utf-8') as f:
        manifest = json.load(f)
    try:
        reply = load_reply(path)
    except (OSError, ValueError) as error:
        print(f'{packet}: cannot read the reply ({error}). Nothing written.')
        return False
    store = tiles.load_store()
    complete = False
    alive = tiles.alive_by_era() if kind == 'powers' else None
    if kind == 'deepseek':
        accepted, problems, complete = deepseek.take_reply(packet, reply, manifest, store)
    elif kind == 'tags':
        accepted, problems = tiles.take_tags(reply, manifest, store)
    elif kind == 'powers':
        accepted, problems = tiles.take_powers(reply, manifest, store, alive)
    elif kind == 'rates':
        accepted, problems = tiles.take_rates(reply, manifest, store)
    else:
        accepted, problems = tiles.take_era(reply, manifest, store)
    for line in problems[:40]:
        print('  held:', line)
    if len(problems) > 40:
        print(f'  ... and {len(problems) - 40} more (all in ingest-log.md)')
    print(f'{packet}: accepted {accepted}, held or noted {len(problems)}' + (' (dry run, nothing written)' if dry else ''))
    if dry or not (accepted or complete):
        return False
    if accepted:
        tiles.save_json(tiles.STORE, store)
    if problems:
        with open(LOG, 'a', encoding='utf-8', newline='\n') as f:
            f.write(f'\n## {date.today().isoformat()}\n' + ''.join(f'- {os.path.basename(path)}: {p}\n' for p in problems))
    if kind in ('tags', 'powers'):
        made = tiles.era_packets(store, alive or tiles.alive_by_era())
        if made:
            print(f'new great-power era packets: {made[0]} to {made[-1]} ({len(made)})')
    return True


def find_node():
    """Node if installed, else GitHub Desktop's Electron run as Node (the same choice as data/check.ps1)."""
    node = shutil.which('node')
    if node:
        return node, {}

    def version(path):
        name = os.path.basename(os.path.dirname(path))[4:].split('-')[0]
        return [int(n) for n in name.split('.') if n.isdigit()]

    apps = glob.glob(os.path.join(os.environ.get('LOCALAPPDATA', ''), 'GitHubDesktop', 'app-*', 'GitHubDesktop.exe'))
    return (max(apps, key=version), {'ELECTRON_RUN_AS_NODE': '1'}) if apps else (None, {})


def bake():
    """Puts accepted tile research into the app (public/data/hex/research.json)."""
    node, extra = find_node()
    script = os.path.join(tiles.ROOT, 'data', 'build-research.mjs')
    if node:
        run = subprocess.run([node, script], env={**os.environ, **extra}, capture_output=True, text=True, encoding='utf-8')
        print((run.stdout + run.stderr).strip())
        if run.returncode == 0:
            return True
    print('The replies are saved, but the map was NOT updated: run data/build-research.mjs (docs/HANDOFF.md).')
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='*')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--status', action='store_true')
    args = ap.parse_args()
    if args.status:
        status()
        return 0
    received = load_received()
    files = args.files
    if not files:
        names = sorted(os.listdir(REPLIES))
        files = [os.path.join(REPLIES, n) for n in names
                 if n.endswith('.json') and PACKET.fullmatch(n[:-5]) and n[:-5] not in received]
        if not files:
            print('No new replies.')
    failed, rebake = 0, False
    for path in files:
        match = PACKET.match(os.path.basename(path))
        packet = match.group(0) if match else None
        if not packet or packet not in packet_ids(match.group(1)):
            print(f'{path}: the file name does not match a packet (for example tags-001.json)')
            failed += 1
            continue
        kind = match.group(1)
        if kind in PAUSED:
            print(f'{packet}: held, nothing written. This queue is {PAUSED[kind]}. See docs/HANDOFF.md.')
            failed += 1
            continue
        ok =receive_batch(packet, path, args.dry_run) if kind == 'batch' else receive_tiles(packet, kind, path, args.dry_run)
        if ok:
            received[packet] = {'file': os.path.basename(path), 'date': date.today().isoformat()}
            tiles.save_json(RECEIVED, received)
            rebake = rebake or kind != 'batch'
        elif not args.dry_run:
            failed += 1
    if rebake and not bake():
        failed += 1
    status()
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
