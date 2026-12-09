#!/usr/bin/env python3
"""Build the photo sphere on the photography home page.
Picks up to PER_STORY photos from each story, writes 300px square thumbs to
public/photography/sphere/ and the list to src/data/sphere.json. Re-run after adding stories."""
import json, os, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PER_STORY = 8
GROUPS = {
    'cities': 'Cities', 'rugby': 'Rugby', 'live': 'Live music',
}
BY_STORY = {
    'live-music': 'Live music', 'patterns': 'Pattern & form', 'minimalist': 'Pattern & form',
    'smoke-photography': 'Pattern & form', 'colour': 'Pattern & form', 'two-up-photography': 'Pattern & form',
    'people': 'People', 'asheville-pride': 'People', 'spring-fling-2023': 'People', 'sandy-mush-community-center': 'People',
    'food': 'Food',
    'fog-lifting': 'Nature', 'fallen': 'Nature', 'big-skies': 'Nature', 'animals-we-live-with': 'Nature',
}
SKIP = {'azelia-design-portfolio', 'best-of'}

src_dir = os.path.join(ROOT, 'src/content/photography')
out_dir = os.path.join(ROOT, 'public/photography/sphere')
os.makedirs(out_dir, exist_ok=True)
items = []
for f in sorted(os.listdir(src_dir)):
    slug = f[:-3]
    if not f.endswith('.md') or slug in SKIP: continue
    text = open(os.path.join(src_dir, f)).read()
    g = re.search(r'^group:\s*"(\w+)"', text, re.M)
    cat = BY_STORY.get(slug) or (GROUPS.get(g.group(1)) if g else None)
    if not cat: continue
    title = re.search(r'^title:\s*"(.*)"', text, re.M).group(1)
    imgs = re.findall(r'<img src="(/photography/[^"]+)"[^>]*alt="([^"]*)"', text)
    seen, uniq = set(), []
    for s, a in imgs:
        if s not in seen: seen.add(s); uniq.append((s, a))
    if not uniq: continue
    step = max(1, len(uniq) // PER_STORY)
    for s, a in uniq[::step][:PER_STORY]:
        path = os.path.join(ROOT, 'public', s.lstrip('/'))
        if not os.path.exists(path): continue
        name = os.path.basename(s)
        thumb = os.path.join(out_dir, name)
        if not os.path.exists(thumb):
            im = Image.open(path); im.load(); im = im.convert('RGB')
            w, h = im.size; m = min(w, h)
            im = im.crop(((w - m) // 2, (h - m) // 2, (w - m) // 2 + m, (h - m) // 2 + m)).resize((300, 300), Image.LANCZOS)
            im.save(thumb, quality=72, optimize=True, progressive=True)
        items.append({'thumb': f'/photography/sphere/{name}', 'full': s, 'alt': a, 'type': cat, 'story': title, 'href': f'/{slug}/'})

os.makedirs(os.path.join(ROOT, 'src/data'), exist_ok=True)
json.dump(items, open(os.path.join(ROOT, 'src/data/sphere.json'), 'w'), indent=1)
from collections import Counter
print(len(items), Counter(i['type'] for i in items))
