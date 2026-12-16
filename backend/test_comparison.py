from studio import Ask, comparison, comparison_result
from types import SimpleNamespace

def test_specs_not_shipping():
    for q in ['قارن بين ESP32 و Ardiouno','كم تصل سرعة ESP32؟']:
        body=Ask(text=q)
        assert comparison(body)
        result=comparison_result(SimpleNamespace(output=[],output_text='ESP32 يصل إلى 240 MHz و Arduino Uno R3\nفيديو للتعلم'),body)
        assert '240' in result['answer'] and 'فيديو' not in result['answer']
    assert not comparison(Ask(text='قارن أسعار السماعات مع الشحن'))
