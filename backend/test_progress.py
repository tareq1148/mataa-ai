from studio import Ask,events,api
from fastapi.testclient import TestClient
import json

def test_stream():
    r=TestClient(api).post('/ask/stream',json={'text':'عندي ٥ آلاف وأبغى قطع PC'},headers={'origin':'http://localhost:8046','x-mataa':'chat'})
    assert r.status_code==200 and r.headers['content-type'].startswith('text/event-stream')
    data=[json.loads(line[6:]) for line in r.text.splitlines() if line]
    assert [e['agent'] for e in data if e.get('status')=='start']==['plan','report']
    assert data[-1]['result']['searched'] is False

def test_basket(monkeypatch):
    import studio
    from types import SimpleNamespace
    data=dict(answer='ok',basket=True,items=[dict(name='a',price=19.95),dict(name='b',price=20)])
    response=SimpleNamespace(output=[],output_text=json.dumps(data),usage=None)
    class Stream:
        def __enter__(self):return self
        def __exit__(self,*args):pass
        def __iter__(self):return iter([])
        def get_final_response(self):return response
    monkeypatch.setattr(studio.app,'tracing',lambda:False)
    monkeypatch.setattr(studio,'OpenAI',lambda **kw:SimpleNamespace(responses=SimpleNamespace(stream=lambda **kw:Stream())))
    d=list(events(Ask(text='basket',web=False)))
    assert [e['agent'] for e in d if e.get('status')=='done']==['plan','advisor','review','budget','report']
    assert d[-1]['result']['subtotal_halala']==3995

def test_followup():
    data=Ask(text='وش أرخص بديل قريب منها؟',history=[dict(q='سماعات',a='[{"name":"Q30"},{"name":"Q20"}]')])
    answer=list(events(data))[-1]['result']
    assert not answer['searched'] and 'Q30' in answer['quick'][0]
