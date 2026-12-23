import json,re,time,html
from urllib.parse import urljoin,urlparse
import requests
from bs4 import BeautifulSoup
BASE='https://www.marmiton.org'
session=requests.Session()
session.headers['User-Agent']='Cookis recipe catalog (personal project)'
def get(url):
    r=session.get(url,timeout=25);r.raise_for_status();return BeautifulSoup(r.text,'html.parser')
def nodes(x):
    if isinstance(x,dict):
        yield x
        for v in x.values():yield from nodes(v)
    elif isinstance(x,list):
        for v in x:yield from nodes(v)
def clean(x):
    return html.unescape(BeautifulSoup(str(x),'html.parser').get_text(' ',strip=True)).replace('<','').replace('>','').replace('"','”')
def ingredient(s):
    s=clean(s)
    m=re.match(r'^\s*(\d+(?:[.,]\d+)?(?:\s*/\s*\d+)?)\s*(.*)$',s)
    if not m:return [s,None,'']
    n=m[1].replace(',','.'); n=float(n.split('/')[0])/float(n.split('/')[1]) if '/' in n else float(n)
    rest=m[2];u=re.match(r'^(kg|mg|g|cl|ml|l|cuillères? à soupe|cuillères? à café|sachets?|pincées?)\b\s*(?:d[eu]\s+|d[’\']\s*)?(.*)$',rest,re.I)
    return [clean(u[2] if u else rest),n,clean(u[1]) if u else '']
def duration(s):
    m=re.search(r'PT(?:(\d+)H)?(?:(\d+)M)?',str(s));return int(m[1] or 0)*60+int(m[2] or 0) if m else 0
top=get(BASE+'/recettes/top-internautes.aspx')
links=list(dict.fromkeys(urljoin(BASE,a['href']).split('?')[0] for a in top.select('a[href]') if re.search(r'/recettes/recette_[^/]+\.aspx',a['href'])))
rows=[]
for url in links:
    try:
        page=get(url); data=None
        for tag in page.select('script[type="application/ld+json"]'):
            try:
                for x in nodes(json.loads(tag.get_text())):
                    if 'Recipe' in ([x.get('@type')] if isinstance(x.get('@type'),str) else x.get('@type') or []):data=x;break
            except (ValueError,TypeError):continue
            if data:break
        if not data:continue
        a=data.get('aggregateRating',{}); rating=float(str(a.get('ratingValue',0)).replace(',','.'));count=int(a.get('ratingCount') or a.get('reviewCount') or 0)
        if rating<=4.5 or count<=250:continue
        cat=clean(data.get('recipeCategory','')).lower()
        section='Entrées' if any(k in cat for k in ['entrée','amuse','apéritif']) else 'Desserts' if any(k in cat for k in ['dessert','confiserie','gâteau']) else 'Boissons' if 'boisson' in cat else 'Plats'
        y=re.search(r'\d+',str(data.get('recipeYield',''))); portions=int(y[0]) if y else 0
        if not portions:continue
        ingredients=[ingredient(s) for s in data.get('recipeIngredient',[])]
        steps=[clean(x['text']) for x in nodes(data.get('recipeInstructions',[])) if x.get('text') and isinstance(x['text'],str)]
        if not steps and isinstance(data.get('recipeInstructions'),str):steps=[clean(data['recipeInstructions'])]
        if not ingredients or not steps:continue
        image=data.get('image','');image=image[0] if isinstance(image,list) and image else image;image=image.get('url','') if isinstance(image,dict) else image
        if not isinstance(image,str) or not image.startswith('https://assets.afcdn.com/'):image=''
        slug=urlparse(url).path.split('recette_')[-1].removesuffix('.aspx')
        rows.append(dict(recipe=[section,clean(data['name']),portions,duration(data.get('totalTime','')),slug,'🍴',ingredients,steps],photo=image,rating=[rating,count]))
        print('Imported',slug,flush=True)
    except Exception as e:print('Skipped',url,str(e),flush=True)
    finally:time.sleep(1.5)
if not rows:raise RuntimeError('No recipes imported; preserving existing catalog')
with open('cookis-top.json','w',encoding='utf-8') as f:json.dump(rows,f,ensure_ascii=False,indent=2)
print('Total',len(rows))
