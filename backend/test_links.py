from types import SimpleNamespace as N
import json
from studio import format_result
def test_links():
    urls=['https://example.com/p/'+str(i) for i in range(12)]
    urls.append('https://example.com/p/b?variant=3&utm_source=abc')
    action=N(sources=[N(url=u) for u in urls])
    items=[dict(name='part',url=u) for u in [urls[10]+'/?utm_source=web#foo','https://other.invalid/a','https://example.com/p/b?variant=3','https://example.com/p/b?variant=5']]
    r=N(output=[N(type='web_search_call',action=action,status='completed')],output_text=json.dumps(dict(answer='ok',items=items)))
    data=format_result(r)
    assert [i['url'] for i in data['items']]==[urls[10],None,urls[-1],None]
    assert len(data['sources'])==13
    r.output_text='[example](https://other.invalid/a)'
    assert format_result(r)['sources']==urls
