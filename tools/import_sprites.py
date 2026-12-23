#!/usr/bin/env python3
"""Bring new bike pictures into the game.

  python3 tools/import_sprites.py FOLDER

FOLDER holds two PNG files for each bike, both without tires, on the 1110 x 708 template:
  "Classic - rider.png"   the bike with its rider
  "Classic - bike.png"    the same bike without the rider
Each is saved into sprites/ and the bike is switched to its new pictures. The game adds the turning wheels itself."""
import json, re, sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent / 'sprites'
data = json.loads((root / 'sprites.json').read_text())
W, H = data['size']
plain = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
bikes = {plain(b['name']): b for b in data['bikes']}
found = {}
for f in sorted(Path(sys.argv[1]).rglob('*')):
    if f.suffix.lower() not in ('.png', '.webp'): continue
    m = re.match(r'(?:\d+\s+)?(.+?)[\s_-]+(rider|bike)$', f.stem.strip(), re.I)
    key = plain(m[1]) if m else None
    if key not in bikes: print('SKIPPED, no bike of that name:', f.name); continue
    found.setdefault(key, {})[m[2].lower()] = f
for key, pair in found.items():
    b = bikes[key]
    if len(pair) < 2: print('SKIPPED, needs both a rider and a bike picture:', b['name']); continue
    pics = {k: Image.open(f).convert('RGBA') for k, f in pair.items()}
    if any(abs(p.width / p.height - W / H) > .01 for p in pics.values()): print('SKIPPED, not on the template shape:', b['name'], [p.size for p in pics.values()]); continue
    if any(p.getextrema()[3][0] == 255 for p in pics.values()): print('SKIPPED, background is not transparent:', b['name']); continue
    for k, p in pics.items():
        if p.width > W * 2: p = p.resize((W * 2, H * 2), Image.LANCZOS)
        p.save(root / b[k], 'WEBP', quality=92, method=6)
    b['use'] = True
    print('imported', b['name'])
head = {k: v for k, v in data.items() if k != 'bikes'}
(root / 'sprites.json').write_text(json.dumps(head)[:-1] + ',"bikes":[\n' + ',\n'.join(json.dumps(b) for b in data['bikes']) + '\n]}\n')
