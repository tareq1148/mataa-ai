from studio import Ask
from offers import constraints,offers
from datetime import date
def test_day():
    c=constraints(Ask(text='سماعة بـ١٢٠٠ ريال لجدة قبل الخميس'),date(2026,12,16))
    assert c==dict(city='جدة',cap=1200,deadline='قبل الخميس 17/12/2026')
def test_map():
    d=dict(items=[],sources=['https://google.com/maps/search/test','https://shop.example/q20i-anc'],basket=False,answer='test')
    offers(d,"**[Anker Q20i](https://google.com/maps/search/test)**\n_جدة_\nسماعات رأس عزل السعر 129 ريال\n\n**[R50i](https://google.com/maps/search/test)**\nسماعات أذن عزل السعر 58.94 ريال",Ask(text='سماعة لجدة قبل الخميس',budget=1200))
    assert len(d['items'])==2 and len(d['sources'])==1
    a,b=d['items']
    assert a['reference']=='model' and a['pick'] and b['low'] and b['url'] is None
    assert b['group']!=a['group']

def test_high_tier_query():
    from offers import shopping_input,premium_anc
    body=Ask(text='سماعة بعزل ضجيج، ميزانيتي ١٢٠٠ ريال والتوصيل لجدة قبل الخميس')
    assert premium_anc(body) and '900-1200 SAR' in shopping_input(body)
    assert not premium_anc(Ask(text='سماعة داخل الأذن بعزل ضجيج',budget=1200))

def test_fit_beats_low_price():
    names=['Q20i','Sony WH-1000XM5']
    links=['https://shop.example/'+x.replace(' ','-') for x in names]
    d=dict(basket=False,sources=links,items=[
        dict(name=names[0],label='',note='عزل',price=129,url=links[0]),
        dict(name=names[1],label='',note='عزل نشط، بطارية 30 ساعة، تصميم مريح',price=999,url=links[1])])
    offers(d,'',Ask(text='سماعة رأس بعزل ضجيج',budget=1200))
    assert d['items'][0]['name']==names[1]
    assert d['items'][0]['value']>d['items'][1]['value']

