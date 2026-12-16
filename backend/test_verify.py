from types import SimpleNamespace as Obj
import pytest
from studio import Ask
from offers import offers
from verify import product_match, evidence

def test_grouping():
    data=dict(sources=[],basket=False,items=[
        dict(name=name,label='',note='عزل حول الأذن',price=129)
        for name in ['Q20i','سماعات رأس قابلة للطي','سماعات داخل الأذن','سوني']])
    offers(data,'',Ask(text='أبغى سماعة بعزل ضجيج'))
    assert [x['group'] for x in data['items']]==['سماعات رأس']*3+['داخل الأذن']

def test_model():
    assert product_match('ساوندكور كيو ٣٠','https://store.example/life-q30')
    assert product_match('Sony WH-CH710N','https://store.example/whch710n')
    for path in ['q20','q20i-pro','replacement-q20i','category/q20i','q20i2','reviews/q20i']:
        assert not product_match('Soundcore Q20i','https://store.example/'+path)

def test_price_is_per_citation():
    url='https://store.example/q20i'
    search=Obj(type='web_search_call',status='completed',action=Obj(sources=[Obj(url=url)]))
    for line,expected in [('139 SAR',139),('129 SAR or 139 SAR',None),('no price',None)]:
        a=Obj(type='url_citation',url=url,start_index=len(line),end_index=len(line)+3)
        msg=Obj(type='message',content=[Obj(text=line+'[1]',annotations=[a])])
        assert evidence('Q20i',Obj(output=[search,msg]))['links']==[dict(url=url,price=expected)]
        with pytest.raises(ValueError):
            evidence('Q20i',Obj(output=[msg]))
def test_aliexpress_citation_needs_model():
    url='https://www.aliexpress.com/item/1005001234567890.html'
    search=Obj(type='web_search_call',status='completed',action=Obj(sources=[Obj(url=url)]))
    for model,expected in [('5600X',1),('5600G',0),('5600',0)]:
        line='AMD Ryzen 5 '+model
        ref=Obj(type='url_citation',url=url,start_index=len(line),end_index=len(line)+3)
        msg=Obj(type='message',content=[Obj(text=line+'[1]',annotations=[ref])])
        assert len(evidence('AMD Ryzen 5 5600X',Obj(output=[search,msg]))['links'])==expected

