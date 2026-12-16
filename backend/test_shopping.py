from shopping import build
from app import app
from fastapi.testclient import TestClient

def test_review():
    def item(name,host="sonyworld.sa"):
        return dict(name=name,url="https://"+host+"/products/one",price=849,available=True)
    data=[dict(time="2026-12-15T12:00:00Z",items=[item("WH-1000XM5"),item("WH-1000XM50"),item("WH1000XM5 case for"),item("WH1000XM5","example.invalid")]),dict(error=True)]
    r=build(lambda s:dict(raw=data)).invoke(dict(model="wh-1000xm5"))["report"]
    assert len(r["offers"])==1 and r["offers"][0]["model_title"]=="WH-1000XM5"
    assert r["shipping"] is None and r["offers"][0]["price_halala"]==84900
    assert r["sources"][1]["status"]=="failed"

def test_failed():
    g=build(lambda s:dict(raw=[dict(error=True)]*2))
    assert g.invoke(dict(model="WH-1000XM5"))["report"]["status"]=="unavailable"

def test_input():
    assert TestClient(app).get("/search",params={"model":" "}).status_code==422
