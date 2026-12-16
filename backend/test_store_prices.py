from bs4 import BeautifulSoup
import store_prices as prices

def html(text):
    return BeautifulSoup(text,'html.parser')

def test_category_and_sale(monkeypatch):
    url='https://dawaerstore.com/shop/uno/'
    pages={prices.ARDUINO:html('<div class="products"><a href="/shop/uno/">Arduino Uno R3</a><a href="/shop/nano/">Arduino Nano</a></div>'),
           url:html('<h1>Arduino UNO R3</h1><div class="summary"><p class="price"><del>ر.س 90</del>ر.س 60.00</p><p class="stock out-of-stock"></p></div><p class="price">ر.س 10</p>')}
    monkeypatch.setattr(prices,'read',pages.get)
    rows=prices.collect('أردوينو أونو',[prices.ARDUINO])
    assert len(rows)==1 and rows[0]['url']==url and rows[0]['price']==60
    assert rows[0]['checkedAt'] and rows[0]['stock'] is False

def test_reject_other_versions_and_ambiguous_prices():
    assert not prices.compatible('Arduino UNO R3','Arduino Uno R4 Wifi')
    assert not prices.compatible('Arduino Uno','Arduino Nano')
    for price in ['USD 60','ر.س 48 - 60','']:
        doc=html(f'<h1>Arduino Uno</h1><div class="summary"><p class="price">{price}</p></div>')
        assert not prices.product(doc,'https://dawaerstore.com/shop/uno/','Arduino Uno')

def test_json_price():
    doc=html('<h1>Model Q20i</h1><script type="application/ld+json">{"@type":"Product","name":"Model Q20i","offers":{"price":"199.50","priceCurrency":"SAR","availability":"https://schema.org/InStock"}}</script>')
    row=prices.product(doc,'https://gear-up.me/sar/model-q20i','Model Q20i')
    assert row['price']==199.5 and row['stock']

def test_no_generic_store_links():
    assert not prices.clean('https://example.org/')
    assert prices.clean('https://dawaerstore.com/shop/uno/?utm_source=openai')=='https://dawaerstore.com/shop/uno/'

