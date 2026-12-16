"""Read product-level SAR evidence from supported public storefronts."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from time import monotonic
from urllib.parse import urlsplit, urljoin, unquote, quote
from zoneinfo import ZoneInfo
import json, re
import httpx
from bs4 import BeautifulSoup

HOSTS={'dawaerstore.com','safaelectronics.com','via.net.sa','gear-up.me','onlypc-sa.com'}
ARDUINO='https://dawaerstore.com/product-category/'+quote('microcontrollers-متحكمات/arduino-أردوينو/')
CAT=re.compile(r'/(product-category|product-tag|category|categories|collections|search)/')

def clean(url):
    try:
        p=urlsplit(url)
        if p.scheme!='https' or p.netloc.removeprefix('www.') not in HOSTS:return ''
        if not p.path.strip('/') or '\\' in p.path or '..' in unquote(p.path):return ''
        return 'https://'+p.netloc+p.path
    except ValueError:return ''

def read(url):
    start=monotonic()
    with httpx.stream('GET',url,timeout=5,follow_redirects=False,trust_env=False) as res:
        if res.status_code!=200 or 'text/html' not in res.headers.get('content-type',''):return
        raw=bytearray()
        for part in res.iter_bytes():
            raw.extend(part)
            if len(raw)>2500000 or monotonic()-start>7:return
    return BeautifulSoup(bytes(raw),'html.parser',from_encoding='utf-8')

def tokens(text):
    text=re.sub('(?:أ|ا)ردوينو','arduino',text.lower())
    text=re.sub('[أا]ونو','uno',text)
    return set(re.findall(r'[a-z0-9]+|[\u0621-\u064a]+',text))-{'board','development','module','لوحة','تطوير','usb','cable','with','the','for','original','microcontroller'}

def compatible(query,title):
    target,actual=tokens(query),tokens(title)
    if 'uno' in target and 'arduino' in target:
        if actual & {'shield','case','kit','حافظة','حقيبة','صندوق','مجموعة'}:return False
        return {'arduino','uno'}<=actual and target & {'r3','r4','ch340','wifi'}<=actual
    codes={t for t in target if re.search(r'\d',t) and len(t)>1}
    return bool(target) and codes<=actual and len(actual&target)>=min(2,len(target))

def product(soup,url,query):
    heading=soup.select_one('h1')
    if not heading or CAT.search(url):return
    name=heading.get_text(' ',strip=True)
    if not compatible(query,name):return
    prices=set()
    stock=None
    # Restrict DOM extraction to the main offer, never related products or crossed-out prices.
    main=soup.select_one('.summary .price')
    if main:
        for old in main.select('del'):old.decompose()
        text=main.get_text(' ',strip=True).replace('٬',',').replace('٫','.')
        if re.search(r'ر\.?\s*س|SAR|⃁',text,re.I):
            prices.update(float(v.replace(',','')) for v in re.findall(r'\d[\d,]*(?:\.\d+)?',text))
    status=soup.select_one('.summary .stock')
    if status:
        if 'out-of-stock' in status.get('class',[]):stock=False
        elif 'in-stock' in status.get('class',[]):stock=True
    for tag in soup.select('script[type="application/ld+json"]'):
        try:
            doc=json.loads(tag.get_text())
        except (ValueError,RecursionError):continue
        objects=doc if isinstance(doc,list) else doc.get('@graph',[doc]) if isinstance(doc,dict) else []
        if not isinstance(objects,list):continue
        for item in objects:
            if not isinstance(item,dict) or item.get('@type')!='Product':continue
            if tokens(str(item.get('name','')))!=tokens(name):continue
            offers=item.get('offers',[])
            for offer in offers if isinstance(offers,list) else [offers]:
                if not isinstance(offer,dict) or offer.get('priceCurrency')!='SAR':continue
                if re.fullmatch(r'\d+(?:\.\d+)?',str(offer.get('price'))):prices.add(float(offer['price']))
                if stock is None:
                    stock={'InStock':True,'OutOfStock':False}.get(str(offer.get('availability')).split('/')[-1])
    if len(prices)!=1:return
    price=prices.pop()
    if not 0<price<1e8:return
    checked=datetime.now(ZoneInfo('Asia/Riyadh')).strftime('%d/%m/%Y %H:%M')
    return dict(name=name[:175],price=price,url=url,checkedAt=checked,stock=stock,
                label='سعر صفحة المتجر · مطابقة الصورة غير مؤكدة',note='راجع الإصدار قبل الشراء.')

def inspect_page(url,query):
    try:
        soup=read(url)
        if not soup:return None,[]
        if not CAT.search(url):return product(soup,url,query),[]
        children=[]
        for a in soup.select('a.woocommerce-LoopProduct-link[href], .products a[href], .product-item a[href]'):
            child=clean(urljoin(url,a['href']))
            if child and urlsplit(child).netloc==urlsplit(url).netloc and not CAT.search(child) and compatible(query,a.get_text(' ',strip=True)):
                children.append(child)
        return None,children
    except Exception as err:
        print('store read failed',urlsplit(url).hostname,type(err).__name__,flush=True)
        return None,[]

def candidates(query,sources):
    urls=list(dict.fromkeys(filter(None,map(clean,sources))))
    if {'uno','arduino'}<=tokens(query) and not any('dawaerstore.com/product-category/' in u and 'arduino' in u for u in urls):
        urls.insert(0,ARDUINO)
    return urls[:5]

def collect(query,urls):
    found={}
    with ThreadPoolExecutor(max_workers=5) as pool:
        children=[]
        for item,links in pool.map(lambda u:inspect_page(u,query),urls):
            if item:found[item['url']]=item
            children.extend(links)
        pending=[u for u in dict.fromkeys(children) if u not in found][:5]
        for item,_ in pool.map(lambda u:inspect_page(u,query),pending):
            if item:found[item['url']]=item
    return sorted(found.values(),key=lambda x:(x['stock'] is False,'r4' in x['name'].lower(),'r3' not in x['name'].lower()))

