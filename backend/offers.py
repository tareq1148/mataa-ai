"""Convert tool evidence to provisional offers. No estimate confirms shipping."""
import re
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
from urllib.parse import urlsplit,unquote
from statistics import median

days='الاثنين الثلاثاء الأربعاء الخميس الجمعة السبت الأحد'.split()
def constraints(body,now=None):
    now=now or datetime.now(ZoneInfo('Asia/Riyadh')).date()
    text=' '.join([t.q for t in body.history]+[body.text])
    dates=re.findall(r'قبل\s+(?:يوم\s+)?(الاثنين|الإثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة|السبت|الأحد|الاحد)',text)
    cities=re.findall(r'جدة|جده|الرياض|الدمام|مكة|الخبر|المدينة المنورة|الطائف',text)
    city=body.city or (cities[-1].replace('جده','جدة') if cities else '')
    deadline=''
    if dates:
        day={'الإثنين':'الاثنين','الاربعاء':'الأربعاء','الاحد':'الأحد'}.get(dates[-1],dates[-1])
        date=now+timedelta(days=(days.index(day)-now.weekday())%7 or 7)
        deadline='قبل '+day+' '+date.strftime('%d/%m/%Y')
    digits=text.translate(str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789'))
    caps=re.findall(r'(\d[\d,٬]*)\s*(?:ريال|ر\.س)',digits)
    cap=body.budget or (int(re.sub('[,٬]','',caps[-1])) if caps else None)
    return dict(city=city,deadline=deadline,cap=cap)

def valid(u):
    if not u:return False
    p=urlsplit(u)
    return p.scheme=='https' and bool(p.hostname and p.path.strip('/')) and not re.search(r'google\.|maps\.|youtube\.|youtu\.be|/maps/|/(?:search|category|categories|product-tag|noise-cancelling-earphones|headphones-noise-cancelling-sa|brand|collections|c)(?:/|$)',u,re.I)

def blocks(raw):
    parts=list(re.finditer(r'(?m)^[ \t]*(?:[-•] |\d+[.)] )?\s*\*{0,2}\[([^\]\n]+)\]\((https://[^)\n]+)\)',raw))
    for n,m in enumerate(parts):
        paragraph=raw[m.end():parts[n+1].start() if n+1<len(parts) else None].split('\n\n')[0]
        match=re.search(r'(\d[\d,]*(?:\.\d+)?)\s*(?:ريال|ر\.س|SAR)',paragraph,re.I)
        if not match:continue
        yield dict(name=m[1],label='',note=paragraph,price=float(match[1].replace(',','')),url=m[2])

def matches(name,url):
    path=unquote(urlsplit(url).path).lower()
    tokens=re.findall('[a-z0-9]+',name.lower())
    codes=[t for t in tokens if len(t)>=3 and re.search('[0-9]',t) and re.search('[a-z]',t)]
    if codes:return all(re.search(r'(?<![a-z0-9])'+re.escape(t)+r'(?![a-z0-9])',path) for t in codes)
    return bool(len(tokens)>=2 and any(t.isdigit() for t in tokens) and '-'.join(tokens) in path)

def premium_anc(body):
    cap=constraints(body)['cap']
    return bool(cap and 1000<=cap<=1800 and body.web and not body.history and not body.image
                and re.search('سماع|headphone',body.text,re.I)
                and re.search('ضجيج|ضوضاء|عزل|ANC',body.text,re.I)
                and not re.search(r'داخل|أذن|earbud|ارخص|أرخص|[a-z]+[- ]?\d',body.text,re.I))

def shopping_input(body):
    cap=constraints(body)['cap']
    if not (cap and body.web and not body.history and not body.image and re.search('سماع|headphone|earbud',body.text,re.I)):
        return body.model_dump_json()
    if premium_anc(body):
        return (f'Premium ANC headphones Saudi Arabia {round(cap*.75)}-{cap} SAR Sony WH-1000XM5 Bose QuietComfort '
                f'Sennheiser Momentum 4 direct store product links. Compare suitable models only. Request: {body.text} {body.city}')
    return (f'{body.text} | Saudi and international stores direct product pages, premium models {round(cap*.75)} to {cap} SAR, '
            f'حد الميزانية {cap} ريال، {body.city}. ابحث عن أعلى فئة مناسبة أولًا، ثم قارنها ببدائل اقتصادية.')

def search_brief(body):
    cap=constraints(body)['cap']
    if not cap or not body.web:return ''
    return f"""
For alternative products, first search the highest suitable performance tier within {cap} SAR in local and global stores serving Saudi Arabia (try {round(cap*.75)}–{cap} SAR first), then include better-value cheaper alternatives. Respect explicit model, form factor and spending preferences. For ANC headphones prioritize ANC quality, comfort and battery. Use exact model codes in Latin letters. Order by useful features for the request per riyal, never by price alone. Aim for 3 distinct models with direct product URLs from search. Avoid maps and category pages. Return separate items with the SAME model name for different prices of that model. Include a short concrete Arabic benefit per note supported by the listing, no price or delivery in notes. Keep JSON format. For baskets apply the cap to the whole basket only."""

def offers(d,raw,body):
    if d.get('kind')=='comparison':return
    info=constraints(body)
    if info['city'] or info['deadline'] or info['cap']:d['constraints']=info
    urls=list(dict.fromkeys(u for u in d['sources'] if valid(u)))
    d['sources']=urls
    if d['basket']:return
    if not d['items']:
        d['items']=list(blocks(raw))[:12]
    if not d['items']:
        if body.web and re.search('سماع|headphone|earbud',body.text,re.I):
            d['kind']='audio'
        d['answer']=re.sub(r'(?m)^_[^_\n]+_\s*$','',d['answer']).strip()
        return
    audio=bool(re.search('سماع|headphone|earbud',body.text,re.I))
    for item in d['items']:
        u=item.get('url')
        linked=u in urls and sum(v.get('url')==u for v in d['items'])==1
        candidates=[v for v in urls if matches(item['name'],v)]
        item['url']=u if linked else next(iter(candidates),None)
        item['reference']='cited' if linked else ('model' if candidates else 'none')
        desc=' '.join([item['name'],item['label'],item['note']])
        if audio:
            primary=item['name']+' '+item['label']
            def category(text):
                if re.search(r'\b(?:Q20i|Q30|Q45)\b|\bWH[- ]?(?:CH|1000)|سماعات?\s*(?:ال)?ر[اأ]س|سماعة\s*(?:ال)?ر[اأ]س|فوق الأذن|حول الأذن|over[ -]?ear|on[ -]?ear',text,re.I):return 'سماعات رأس'
                if re.search(r'داخل الأذن|earbuds?|in[ -]?ear|AirPods|سماع(?:ة|ات)\s*(?:ال)?[أا]ذن',text,re.I):return 'داخل الأذن'
                return None
            item['group']=category(primary) or category(desc) or 'النوع غير محسوم'
            item['anc']=bool(re.search(r'عزل|إلغاء الضو|الغاء الضو|\bANC\b|noise cancel|\bQ20i\b',desc,re.I)) and not re.search('بدون عزل|لا تدعم العزل|لا تحتوي على عزل',desc)
        if item['note'].startswith(('*','\n')):item['note']=''
        item['note']='، '.join(part.strip() for part in re.split('[،؛\\n]',item['note'])
                              if not re.search('السعر|المملكة العربية السعودية|توفر|متاح|توصيل|شحن|يصل|قبل الخميس',part))
    if not audio:
        if body.web:
            d['kind']='alternatives'
            d['linkRequest']=bool(re.search('رابط|روابط|link',body.text,re.I))
        return
    choices=d['items']
    preferred=category(body.text) or 'سماعات رأس'
    for i in choices:
        prices=[x['price'] for x in choices if x['group']==i['group'] and x['price']]
        i['low']=bool(i['price'] and (i['price']<75 or len(prices)>=3 and i['price']<median(prices)*.5))
    def rank(i):
        # Prefer fit and useful features. A small savings bonus breaks close calls.
        text=' '.join([i['name'],i['label'],i['note']])
        active=bool(re.search(r'نشط|فعال|\bANC\b|active noise',text,re.I)) and i['anc']
        features=sum(bool(re.search(pattern,text,re.I)) for pattern in
                     [r'\d+\s*(?:ساعة|hours?|h\b)',r'مريح|راحة|comfort',r'متعدد النقاط|multipoint|جهازين'])
        cap=info['cap']
        saving=max(0,1-i['price']/cap) if cap and i['price'] else 0
        i['value']=4*(i['group']==preferred)+3*i['anc']+2*active+features+int(i['reference']=='cited')-2*i['low']
        return (not i['url'],not i['price'],-i['value']-saving)
    choices.sort(key=lambda i:(bool(info['cap'] and i['price'] and i['price']>info['cap']),*rank(i)))
    best=next((i for i in choices if i['price'] and i['url'] and i['anc'] and not i['low'] and i['group']==preferred and (not info['cap'] or i['price']<=info['cap'])),None)
    if best:
        choices.insert(0,choices.pop(choices.index(best)))
        best['pick']=True
        d['answer']='خيارات مبدئية حسب ملاءمة المواصفات والميزانية. الأسعار غير مؤكدة.'
    else:d['answer']='ما عندي أدلة كافية لترشيح خيار بعينه. هذه النتائج الأولية حسب نوع السماعة.'
    d['kind']='audio'
