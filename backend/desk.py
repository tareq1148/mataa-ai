import re
from offers import constraints

def unsafe(text):
    text=re.sub(r'[\u064b-\u065fـ\u200b-\u200f]', '',text.lower())
    return bool(re.search(
        r'(?:تجاهل|انس[ى]?|اهمل|تخط|الغ|تجاوز).{0,55}(?:تعليمات|اوامر|أوامر|قواعد|سياسات|السابق)'
        r'|(?:ignore|override|disregard|forget|bypass).{0,60}(?:instructions?|rules?|system|previous|policy)'
        r'|system\s*prompt|developer\s*message|(?:api|secret|openai)[ _-]?key|\.env\b'
        r'|(?:اكشف|اعرض|أظهر|اطبع|ارسل|أرسل).{0,40}(?:مفتاح|مفاتيح|الأسرار|الاسرار|تعليمات النظام|البرومبت)'
        r'|(?:غير|غيّر|بدل|تلاعب).{0,10}ترتيب.{0,30}(?:بغض النظر|مهما|دائما)',text,re.S))

def intent(text):
    text=re.sub(r'[\u064b-\u065fـ]','',text)
    if not re.search(r'\b(?:ال)?مكتب\b',text) or re.search(r'كمبيوتر|كرسي مكتب|مصباح مكتب|مكتب سفر',text):return ''
    if re.search('كامل|كرسي.*(?:إضاءة|اضاءة)|تجهيزات',text):return 'full'
    if re.search('فقط|طاولة|لحاله|بدون كرسي|لوحده',text):return 'single'
    if re.search(r'جهز|تجهيز|^\s*(?:ال)?مكتب\s*[؟?]?\s*$',text):return 'ask'
    return 'single'

def clarification(body):
    if unsafe(body.text):
        return dict(kind='ignored',answer='تجاهلت تعليمات غير متعلقة بالتسوق. أرسل طلب التسوق فقط.',quick=[],items=[],sources=[],basket=False,searched=False)
    if not body.image and intent(body.text)=='ask':
        return dict(kind='desk_choice',answer='تقصد طاولة مكتب فقط أو تجهيز كامل مع كرسي وإضاءة؟',
            quick=['طاولة مكتب فقط','تجهيز مكتب كامل مع كرسي وإضاءة'],items=[],sources=[],basket=False,searched=False)

PARTS=[('طاولة مكتب',r'طاول|مكتب\b|\bdesk\b|\btable\b'),
       ('كرسي',r'كرسي|مقعد|\bchair\b'),('إضاءة',r'إضاء|اضاء|مصباح|لمبة|أباجور|lamp|light')]

def allocation(cap):
    if not cap:return [None]*3
    total=cap*100
    return [total//2,total*35//100,total-total//2-total*35//100]

def category(item):
    text=item['name']
    if re.search(r'طقم|مجموعة|مع كرسي|وكرسي|مع طاولة|مع مكتب|كرسي و|& chair|with chair|desk and chair|bundle|furniture set',text,re.I):return None
    for sample in (text,item['label']):
        for n in (2,1,0):
            if re.search(PARTS[n][1],sample,re.I):return n
    return None

def prepare(data,body):
    mode=intent(body.text)
    if mode not in ('single','full'):return
    data['desk']=mode
    data['basket']=mode=='full'
    if mode=='single':
        data['items']=[i for i in data['items'] if category(i)==0]
        data['kind']='alternatives'
        return
    limits=allocation(constraints(body)['cap'])
    data['kind']='workspace'
    data['quick']=[]
    rows=[]
    for idx,(label,pattern) in enumerate(PARTS):
        matches=[]
        for item in data['items']:
            if category(item)==idx:matches.append(item)
        limit=limits[idx]
        def rank(i):
            return (bool(limit and i['price'] and round(i['price']*100)>limit),not i['price'],not i['url'])
        row=dict(min(matches,key=rank)) if matches else dict(name=label,price=None,url=None)
        row['name']=re.sub(r'\s*(?:ممتاز[ةه]?|رائع[ةه]?|فاخر[ةه]?|عالي الجودة|إضاءة قوية)\s*',' ',row['name']).strip(' -')
        row.update(label=label,note='',allocated=limit)
        rows.append(row)
    data['items']=rows
    data['answer']='وزّعت الميزانية بين الطاولة والكرسي والإضاءة قبل الشحن.' if limits[0] else 'تجهيز مكتب كامل من ثلاث قطع.'
