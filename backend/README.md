# MATAA AI | المرحلة الأولى

تشخيص محلي للميزانية باستخدام FastAPI وLangGraph وPostgreSQL. لم تُنفذ بعد منظومة الوكلاء الكاملة. الأسعار التجريبية لا تمثل السوق.

## التشغيل على تثبيت مستقل

استخدم Python 3.12 وقاعدة PostgreSQL فارغة مخصصة للتجربة. من مجلد backend شغّل الأوامر التالية في PowerShell. لا تستبدل ملف إعداد موجود.

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    if (!(Test-Path .env)) { Copy-Item .env.example .env }

اضبط DATABASE_URL في .env على اتصال القاعدة المحلية. بيئة التطوير الحالية توفره منفصلًا في .env.db. لا تشارك ملف الإعداد.

    .\.venv\Scripts\python.exe init_db.py
    .\.venv\Scripts\python.exe -m pytest -q
    .\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8041

افتح http://127.0.0.1:8041/docs لتشغيل GET /health وPOST /diagnostics/local. يحفظ الفحص سلة تجريبية في القاعدة ولا يتصل بمزود خارجي.

## اختبار حي اختياري مدفوع

ضع OPENAI_API_KEY ومفاتيح مشروع Langfuse وعنوانه في .env. اختر نموذجًا يدعم البحث. اختبر من نفس البيئة عبر الأمر التالي.

    python -c "from app import live; print(live())"

هذا الفحص يطلب بحثًا عن Sony WH-1000XM5 ويعيد روابط الاستشهاد. قارنها بصفحة المتجر. تحقق من ظهور mataa.live.check في لوحة Langfuse، فمعرّف التتبع وحده لا يؤكد وصول البيانات. لم يتم اختبار الخدمات الخارجية بعد.

