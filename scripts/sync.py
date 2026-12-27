"""Refresh the static snapshots after editing data/profile.json."""
import argparse
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
profile = json.loads((root / 'data/profile.json').read_text(encoding='utf8'))

for name in ['index.html', 'research/smart-energy-iot.html']:
    path = root / name
    original = path.read_text(encoding='utf8')
    data = profile if name == 'index.html' else {
        k: profile['research'][k] for k in ['bibtex', 'apa']
    }
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    element = f'<script type="application/json" id="profile-data">{payload}</script>'
    html = re.sub(r'<script type="application/json" id="profile-data">.*?</script>\n', '', original)
    html = html.replace('<script type="module"', element + '\n<script type="module"', 1)
    html = re.sub(r'(?<=name="access_key" value=")[^"]*', profile['contact']['web3formsAccessKey'], html)
    for key in ['doi', 'journalUrl', 'pdfUrl', 'title']:
        if profile['research'][key] not in original.split('<script type="application/json"')[0]:
            raise SystemExit(f'Check {key} in {name}')
    if html != original:
        if args.check:
            raise SystemExit(f'Run python scripts/sync.py to update {name}')
        path.write_text(html, encoding='utf8')
