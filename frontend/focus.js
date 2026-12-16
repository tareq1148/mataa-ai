function viewData(raw){
 const r={...raw,items:raw.items.map(x=>({...x}))}
 const generic=u=>/\/(c|categories|category|search|collections|lighting|cat|product-category|all-products)(\/|\?|$)/i.test(u)
 const repeated=new Set(r.items.filter(i=>i.url&&r.items.filter(j=>j.url===i.url&&j.name!==i.name).length>0).map(i=>i.url))
 r.sources=[...new Set(r.sources)].filter(u=>!generic(u)&&!repeated.has(u))
 const uncertain=/(متاح|متوفر|توصيل|يوصل|يصل|شحن|مضمون|delivery|in stock|available|يُشحن|تصل|توصّل|يتوفر|قبل الخميس)/i
 const clean=s=>String(s||'').split(/[\n.؛]+/).filter(x=>!uncertain.test(x)&&!/[{}]|https?:|^\s*~~~/.test(x)).join(' ').replaceAll('*','').trim()
 for(const i of r.items){
   if(!i.url||generic(i.url)||repeated.has(i.url))i.url=null
   i.note=clean(i.note)
   if(i.label===i.name)i.label=''
 }
 const line=r.answer.split(/\x60{3}(?:json)?\s*\{/i)[0].trim().replaceAll('**','')
 const summary=line.split(/\n|(?<=[.!؟؛])\s+/).filter(x=>!/(متاحة للتوصيل|متوفر للشحن|يوصل قبل|يصل الطلب|قبل الخميس|guaranteed delivery)/i.test(x)).join('\n').trim()
 r.answer=['photo','comparison'].includes(r.kind)?line:summary||(r.items.length?'خيارات للمقارنة':'تعذّر عرض الرد. جرّب إعادة السؤال.')
 return r
}
function group(label){
 const d=el('details','extra'),s=el('summary','',label)
 s.append(ico('chevron-down'));d.append(s);return d
}
function optionPanel(){
 pop('خيارات البحث')
 const draw=()=>{
 panel.replaceChildren(btn('الميزانية · '+(current.budget?fmt(current.budget)+' ر.س':'غير محددة'),()=>{modal.close();edit('budget','ميزانية الطلب')},'wallet'),btn('مدينة التوصيل · '+(current.city||'غير محددة'),()=>{modal.close();edit('city','مدينة التوصيل')},'map-pin'),btn('بحث الويب · '+(web?'مفعّل':'متوقف'),()=>{web=!web;controls();draw()},'globe'))
 }
 draw()
}
function adjust(){
 const options=$('#options')
 options.textContent=[current.budget?fmt(current.budget)+' ر.س':'',current.city,web?'':'بدون ويب'].filter(Boolean).join(' · ')||'خيارات البحث'
 options.prepend(ico('sliders-horizontal'))
 options.onclick=optionPanel
 $('#star').hidden=!current.turns.length
 $('#star').classList.toggle('on',!!current.saved)
 $('#star').title=current.saved?'إزالة من المحفوظات':'حفظ المحادثة'
 $('#star').onclick=()=>{current.saved=!current.saved;store();render()}
 $('#fresh').onclick=()=>pick()
}
