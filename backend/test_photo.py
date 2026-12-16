import io,base64
from PIL import Image
import studio
from photo import Identification
from fastapi.testclient import TestClient
from studio import api
client=TestClient(api)
def send(data,web=True):
    return client.post('/ask',json=dict(image=data,web=web),headers={'origin':'http://localhost:8046','x-mataa':'chat'})
def picture():
    buf=io.BytesIO()
    Image.new('RGB',(12,12)).save(buf,'PNG')
    return 'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
def test_invalid():
    assert send('data:image/jpeg;base64,YWJj').status_code==422
def test_unclear(monkeypatch):
    monkeypatch.setattr(studio,'identify',lambda *_:Identification(confidence='unclear',description='',search_terms='',clarification='صورة أوضح؟'))
    r=send(picture())
    assert r.json()['answer']=='صورة أوضح؟' and not r.json()['searched']
def test_offline_search(monkeypatch):
    monkeypatch.setattr(studio,'identify',lambda *_:Identification(confidence='similar',description='سماعة',search_terms='headset',clarification=''))
    r=send(picture(),False)
    assert not r.json()['searched'] and 'سماعة' in r.json()['answer']
