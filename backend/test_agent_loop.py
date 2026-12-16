from types import SimpleNamespace as Obj
import json
import pytest
import studio,agents,monitor

@pytest.mark.parametrize("failed",[True,False])
def test_correction(monkeypatch,failed):
    monkeypatch.setattr(studio.app,'tracing',lambda:False)
    requests=[]
    def decide(agent,payload,api):
        if agent is agents.planner:
            return agents.Plan(intent='alternatives',priority='value',target=3)
        return agents.Verdict(decision='retry',issue='links')
    monkeypatch.setattr(agents,'decide',decide)
    class Stream:
        def __enter__(self):return self
        def __exit__(self,*args):pass
        def __iter__(self):return iter([])
        def get_final_response(self):
            return Obj(output=[],usage=None,output_text=json.dumps(dict(answer='ok',
                items=[dict(name='candidate'+str(len(requests)),price=100)])))
    def start(**kwargs):
        requests.append(kwargs['input'])
        if failed and len(requests)>1:raise TimeoutError()
        return Stream()
    monkeypatch.setattr(studio,'OpenAI',lambda **kw:Obj(responses=Obj(stream=start)))
    steps=list(studio.events(studio.Ask(text='wireless headphones')))
    assert [e['agent'] for e in steps if e.get('status')=='start']==['plan','research','review','research','review','report']
    assert len(requests)==2 and 'candidate1' in requests[1]
    rows=steps[-1]['result']['items']
    assert rows[0]['name']=='candidate1' and len(rows)==(1 if failed else 2)

def test_tracing_failure(monkeypatch):
    monkeypatch.setattr(studio.app,'tracing',lambda:True)
    def unavailable():raise TimeoutError()
    monkeypatch.setattr(monitor,'client',unavailable)
    assert 'result' in list(studio.events(studio.Ask(text='عندي ٥ آلاف وأبغى قطع PC')))[-1]

def test_wrong_decision():
    with pytest.raises(ValueError):agents.Verdict(decision='run code',issue='none')
