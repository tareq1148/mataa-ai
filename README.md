# متاع | Mataa

## Project Overview

مساعد تسوّق عربي يساعد المتسوق في السعودية على مقارنة الخيارات ضمن الميزانية وفحص أسعار المنتجات من الصور. يجمع الوكلاء أدلة البحث، ويفحصون الروابط، ويفصلون بين سعر المنتج وتكلفة التوصيل. لا ينفذ التطبيق عمليات شراء.

## تجربة سريعة

جرّب «أبغى سماعة بعزل ضجيج بحدود 1200 ريال توصل جدة قبل الخميس». يقدّم متاع حتى ثلاثة خيارات مرتبطة بمصادر، ويعرض بقية الخيارات ومراحل التنفيذ تحت «المزيد». عند تعدد الأسعار لنفس الموديل يحسب المتبقي على السعر الأعلى. يمكن أيضًا إرفاق صورة منتج، أو طلب تجميعة PC وتحديد الاستخدام.

## Architecture Diagram

```mermaid
flowchart LR
    UI["Arabic web UI"] <-->|"HTTP / SSE"| API["FastAPI"]
    API --> Graph["LangGraph"]
    Graph --> OpenAI["OpenAI vision and web search"]
    Graph --> Stores["Supported product pages"]
    Graph -.-> Trace["Optional Langfuse tracing"]
    UI --> Local["Browser local storage"]
```

## Workflow Diagram

```mermaid
flowchart TD
    P["Planner"] -->|Clarification| F["Report"]
    P -->|Photo| V["Vision"]
    P -->|Text| S["Research"]
    V -->|Unclear or web off| F
    V -->|Search terms| S
    S --> R["Reviewer"]
    R -->|One corrective retry| S
    R -->|Supported photo search| A["Price check"]
    R -->|Basket| B["Budget"]
    R -->|Other| F
    A --> F
    B --> F
```

تقسم الخطة العمل بين سبع عقد متخصصة حتى يمكن اختبار الحسابات وقراءة الأسعار بمعزل عن توليد النص. يستعمل المسار نمط التخطيط والتنفيذ مع توجيه شرطي. بعض العقد تنفذ قواعد برمجية محلية.

## Agents and Their Roles

| العقدة | المهمة |
| --- | --- |
| Planner | تحديد المسار وطلب التفاصيل الناقصة |
| Vision | وصف المنتج واستخراج كلمات البحث مع توضيح درجة اليقين |
| Research | جمع خيارات ومراجع باستخدام OpenAI والبحث على الويب |
| Reviewer | مطابقة المصادر وتوسيع البحث عند نقص العروض لبعض طلبات السماعات |
| Price check | تتبع روابط المنتجات المدعومة وقراءة السعر بالريال والمخزون عند الفحص |
| Budget | حساب مجموع السلة ومقارنته بالميزانية |
| Report | عرض النتائج والتنبيهات وخيارات المتابعة |

## Agent contracts and tracing

يحدد `backend/agents.py` تعليمات المخطط والمراجع وصيغ المخرجات. يعرّف `studio.py` الباحث ويدير الحالة المشتركة، ويعرّف `photo.py` محلل الصور. يحمل الطلب خطة ونتائج وسبب إعادة البحث وعدّاد محاولة. يمكن للمراجع إعادة الباحث مرة واحدة عند ضعف الأدلة أو تجاوز الميزانية. الحساب وقراءة الصفحات وتجميع الرد عمليات برمجية. قد يتطلب طلب بحث نصي مع تصحيح خمسة استدعاءات للنموذج. عند تجهيز مكتب كامل تنفذ ثلاثة أبحاث منفصلة وتوزع الميزانية برمجيًا على الطاولة والكرسي والإضاءة بنسب 50% و35% و15%. تحتفظ المحادثات بسجل محلي ولا توجد ذاكرة دائمة مشتركة بين المستخدمين.

عند ضبط Langfuse يظهر كل طلب تحت `mataa.chat`. يسجل `monitor.py` عدد التوكنز ومسار التنفيذ وتوقيت كل خطوة دون إضافة نصوص المحادثة أو الصور إلى التتبع. يظهر معرّف التتبع في تفاصيل مسار التنفيذ للمحادثات الجديدة. التحقق اليدوي اللاحق له تتبّع مستقل.

## Technologies & AI Tools Used

Python 3.12, FastAPI, LangGraph, OpenAI Responses API (vision and web search), Langfuse, HTTPX, Beautiful Soup, Pillow, JavaScript, HTML, CSS, pytest and jsdom.

## Project Structure

- `backend/studio.py` — واجهة FastAPI ومسار LangGraph الرئيسي.
- `backend/photo.py` و`store_prices.py` — معالجة الصور وفحص صفحات المنتجات باستخدام HTTPX وBeautiful Soup.
- `backend/offers.py` و`verify.py` — ترتيب الخيارات والبحث عن روابط للموديل.
- `frontend/` — HTML وCSS وJavaScript، مع سجل محلي وتحديثات مباشرة.
- `backend/test_*.py` و`tests/` — اختبارات Python وواجهة المحادثة.
- `docs/` و`prototype/` و`backend/app.py` — وثائق وتجارب المراحل السابقة. يخص إعداد PostgreSQL في [دليل المرحلة الأولى](backend/README.md) الاختبارات القديمة.

## Installation and Setup Instructions

استخدم Python 3.12 من جذر المشروع. نفّذ في PowerShell على Windows بعد استنساخ المشروع.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

ضع مفتاحك في `OPENAI_API_KEY` داخل `backend/.env`. اختر نموذجًا يدعم البحث والصور. للتتبّع الاختياري اضبط `LANGFUSE_PUBLIC_KEY` و`LANGFUSE_SECRET_KEY` و`LANGFUSE_BASE_URL`. يحتاج البحث الحي إلى اتصال بالإنترنت وقد يستهلك رصيد API.

## How to Run the Project

افتح `Start.cmd` أو شغّل الأوامر التالية ثم افتح [متاع محليًا](http://127.0.0.1:8046/).

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn studio:api --host 127.0.0.1 --port 8046 --no-access-log
```

## Testing

من جذر المشروع، شغّل اختبارات الخادم التالية دون قاعدة بيانات. لتشغيل المجموعة الكاملة جهّز قاعدة PostgreSQL مخصصة للاختبار ثم احذف خيار الاستبعاد. لاختبارات الواجهة استخدم Node.js 22 أو أحدث مع jsdom.

```powershell
.\.venv\Scripts\python.exe -m pytest backend -q -k "not test_db"
npm install --no-save --package-lock=false jsdom
node tests/history.cjs
node tests/shortlist.cjs
```

## Privacy and limitations

السجل محفوظ في المتصفح ويمكن تعديل أسماء المحادثات وحذفها. يرسل الخادم الاستعلام والسياق الحديث، والصورة عند إرفاقها، إلى OpenAI. يتحقق من مدخلات الصور ومصدر طلبات المتصفح ويقيّد قراءة الصفحات المباشرة بنطاقات مدعومة. شغّل الخدمة محليًا فقط ولا ترفع ملفات الإعداد السرية. قد تتغير الأسعار والمخزون بعد الفحص، ولا يضمن تشابه الصورة تطابق الإصدار أو موعد التوصيل.

## Future Improvements

توسيع تغطية المتاجر، واختبار مطابقة الإصدارات على صور متنوعة، وربط تكاليف الشحن بخدمات موثوقة عند توفرها.

## Acknowledgment and Rights

نُفِّذ هذا المشروع مع أكاديمية سدايا (SDAIA Academy)، وحقوق الأكاديمية محفوظة.

This project was developed with SDAIA Academy. The Academy's rights are reserved.


[أكاديمية سدايا | SDAIA Academy](https://sdaia.gov.sa/en/Sectors/BuildingCapacity/academy/Pages/default.aspx)
