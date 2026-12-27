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


templates = root / 'templates'
layout = (templates / 'layout.html').read_text(encoding='utf8')
domain = 'https://aryanahirwar.in/'
pages = {
    'hero': ('Home', ''),
    'about': ('About', 'Meet Aryan Ahirwar and explore his education, teaching and research through an interactive terminal.'),
    'research': ('Research', 'Read the classroom energy research and copy its APA or BibTeX citation.'),
    'skills': ('Technical skills', 'Explore six areas of cybersecurity practice, tools and self-assessments.'),
    'projects': ('Open-source projects', 'Search and filter open-source GitHub projects by Aryan Ahirwar.'),
    'training': ('Training', 'Explore cybersecurity training in Hindi and test your knowledge with a bilingual quiz.'),
    'faq': ('Frequently asked questions', 'Answers about Aryan Ahirwar, VIPHACKER.100, research, projects and training.'),
    'contact': ('Contact', 'Contact Aryan Ahirwar about workshops, security reviews or research collaboration.'),
}


def save(name, html):
    path = root / name
    if path.exists() and path.read_text(encoding='utf8') == html:
        return
    if args.check:
        raise SystemExit(f'Run python scripts/sync.py to update {name}')
    path.write_text(html, encoding='utf8')


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def schema(match):
    data = json.loads(match[1])
    types = {'hero': ['ProfilePage', 'Person'], 'about': ['Person'],
             'research': ['ScholarlyArticle'], 'faq': ['FAQPage']}
    nodes = [node for node in data['@graph'] if node['@type'] in types.get(page, [])]
    if not nodes:
        nodes = [{'@type': 'WebPage', 'name': title, 'url': url}]
    data['@graph'] = nodes
    if page == 'faq':
        nodes[0]['@id'] = url
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=2) + '\n</script>'


def check_research(name, html):
    for key in ['doi', 'journalUrl', 'pdfUrl', 'title']:
        if profile['research'][key] not in html.split('<script type="application/json"')[0]:
            raise SystemExit(f'Check {key} in {name}')


for page, (label, description) in pages.items():
    name = 'index.html' if page == 'hero' else page + '.html'
    url = domain if page == 'hero' else domain + name
    title = label + ' | Aryan Ahirwar — VIPHACKER.100'
    content = (templates / (page + '.html')).read_text(encoding='utf8').strip()
    html = layout.replace('{{content}}', content)
    html = re.sub(r'<script type="application/ld\+json">(.*?)</script>', schema, html, flags=re.S)
    if page != 'hero':
        html = re.sub(r'<link rel="preload".*?\n', '', html)
        html = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', html)
        html = html.replace(f'"{domain}"', f'"{url}"').replace('content="profile"', 'content="website"')
        for field, value in [('description', description), ('og:description', description),
                             ('twitter:description', description), ('og:title', title), ('twitter:title', title)]:
            html = re.sub(f'(?<="{field}" content=")[^"]*', value, html)
    for prefix in ['nav', 'drawer']:
        attr = f'data-i18n="{prefix}.{page}"'
        if prefix == 'nav' and page == 'contact':
            attr = 'class="header-contact"'
        html = html.replace(attr, attr + ' aria-current="page"')
    html = re.sub(r'(?<=name="access_key" value=")[^"]*', profile['contact']['web3formsAccessKey'], html)
    if page == 'research':
        check_research(name, html)
    keys = {'about': profile.keys(), 'projects': ['identity', 'repos'],
            'research': ['research'], 'contact': ['contact']}.get(page, [])
    save(name, html.replace('{{profile}}', encode({key: profile[key] for key in keys})))

paper = 'research/smart-energy-iot.html'
html = (root / paper).read_text(encoding='utf8')
check_research(paper, html)
payload = encode({k: profile['research'][k] for k in ['bibtex', 'apa']})
save(paper, re.sub(r'(<script type="application/json" id="profile-data">).*?</script>',
                   lambda match: match[1] + payload + '</script>', html))
