import pytest
from app import app, build_graph, live, connect
from fastapi import HTTPException
from fastapi.testclient import TestClient

@pytest.mark.parametrize('fee,price,count,status',[(None,295000,0,'partial'),(5000,295000,0,'within_budget'),(8000,295000,2,'over_budget'),(8000,285000,1,'within_budget')])
def test_graph(fee,price,count,status):
    graph=build_graph(lambda n:dict(subtotal=price,shipping=fee))
    r=graph.invoke(dict(subtotal=295000,shipping=fee,budget=300000,retries=0))
    assert (r['retries'],r['status'])==(count,status)

def test_no_fake(monkeypatch):
    monkeypatch.delenv('OPENAI_API_KEY',raising=False)
    with pytest.raises(HTTPException) as err:
        live()
    assert err.value.status_code==503

def test_db():
    client=TestClient(app)
    assert client.get('/health').json()['database']
    r=client.post('/diagnostics/local').json()
    assert (r['mode'],r['total'],r['retries'])==('fixture',293000,1)
    with connect() as db:
        assert db.execute("SELECT count(*) FROM events WHERE run_id=%s",(r['run_id'],)).fetchone()[0]==3
        rows=db.execute("""SELECT array_agg(o.price_halala ORDER BY o.price_halala),s.shipping_halala
            FROM items i JOIN offers o ON (i.run_id,i.offer_id)=(o.run_id,o.id)
            JOIN shipments s ON (i.run_id,i.basket_id,i.shipment_id)=(s.run_id,s.basket_id,s.id)
            WHERE i.run_id=%s GROUP BY s.id,s.shipping_halala ORDER BY min(o.price_halala) DESC""",(r['run_id'],)).fetchall()
        assert rows==[([95000,200000],8000),([85000,200000],8000)]
        assert [sum(prices)+fee for prices,fee in rows]==[303000,293000]
