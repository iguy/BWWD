import re, os, glob, json, subprocess, unicodedata, html
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STOP={'a','an','the','of','in','on','with','and','for','to','at','by','from','as','into','its','is','their','his','her','it','s'}
def words(s):
    s=html.unescape(s); s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode()
    s=re.sub(r"[’']s\b",'',s.lower()); s=re.sub(r"[’']",'',s)
    return [w for w in re.split(r'[^a-z0-9]+',s) if w]
TITLE={'animals-we-live-with':'animals-we-live-with','asheville-pride':'asheville-pride','asheville-rugby-september-19-2026':'asheville-rugby',
 'asheville-rugby-september-2026':'asheville-rugby','asheville-rugby':'asheville-rugby','azelia-design-portfolio':'azelia-gothic-fashion',
 'beer-city-7s-rugby-tournament':'beer-city-7s-rugby','best-of':'best-of','big-skies':'big-skies','chicago-architecture':'chicago-architecture',
 'colour':'colour','columbia-rhinos-september-2026':'columbia-rhinos-rugby','fallen':'fallen-leaves','fog-lifting':'fog-lifting',
 'live-music':'live-music','minimalist':'minimalist','new-york-2023':'new-york','patterns':'patterns','people':'people',
 'salt-lake-city':'salt-lake-city','sandy-mush-community-center':'sandy-mush-community-center','smoke-photography':'smoke-photography',
 'spring-fling-2023':'spring-fling','two-up-photography':'two-up'}
LOC={'animals-we-live-with':'sandy-mush-nc','asheville-pride':'asheville-nc','asheville-rugby-september-19-2026':'asheville-nc',
 'asheville-rugby-september-2026':'asheville-nc','asheville-rugby':'asheville-nc','beer-city-7s-rugby-tournament':'asheville-nc',
 'columbia-rhinos-september-2026':'asheville-nc','chicago-architecture':'chicago','salt-lake-city':'salt-lake-city','new-york-2023':'new-york',
 'sandy-mush-community-center':'leicester-nc','spring-fling-2023':'sandy-mush-nc','fog-lifting':'asheville-nc'}
PLACES=[('chicago','chicago'),('salt lake','salt-lake-city'),('new york','new-york'),('london','london'),('asheville','asheville-nc'),('marshall','marshall-nc'),('sandy mush','sandy-mush-nc')]
mapping={}; taken=set()
for md in sorted(glob.glob('src/content/photography/*.md')):
    story=os.path.basename(md)[:-3]; t=open(md).read()
    for fig in re.findall(r'<figure\b.*?</figure>|<img\b[^>]*>', t, re.S):
        tag=re.search(r'<img\b[^>]*>',fig).group(0)
        src=re.search(r'\bsrc="(/photography/[^"]+)"',tag); alt=re.search(r'\balt="([^"]*)"',tag)
        if not src or not alt or not alt.group(1).strip(): continue
        old=src.group(1)
        if old in mapping or not os.path.exists('public'+old): continue
        cap=re.search(r'<figcaption>(.*?)</figcaption>',fig,re.S); captext=(cap.group(1) if cap else '')
        loc=LOC.get(story,'')
        low=(alt.group(1)+' '+captext).lower()
        if not loc:
            for k,v in PLACES:
                if k in low: loc=v; break
        title=TITLE.get(story,story)
        subj=[w for w in words(alt.group(1)) if w not in STOP and w not in ('gary','crossey')][:6]
        locw=loc.split('-') if loc else []
        subj=[w for w in subj if w not in locw]
        parts=['gary','crossey']+subj
        if loc and loc.split('-')[0] not in title: parts+=locw
        parts+=title.split('-')
        base='-'.join(parts)
        folder=os.path.dirname(old); ext=os.path.splitext(old)[1].lower().replace('.jpeg','.jpg')
        new=f'{folder}/{base}{ext}'; i=2
        while new in taken: new=f'{folder}/{base}-{i}{ext}'; i+=1
        taken.add(new)
        if new!=old: mapping[old]=new
        full=re.search(r'\bdata-full="(/photography/[^"]+)"',tag)
        if full and os.path.exists('public'+full.group(1)):
            nf=new[:-len(ext)]+'-full'+os.path.splitext(full.group(1))[1].lower()
            if nf!=full.group(1): mapping[full.group(1)]=nf
json.dump(mapping,open('/home/claude/tools/rename_map2.json','w'),indent=1)
print(len(mapping))
