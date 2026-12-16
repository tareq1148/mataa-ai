const crew={prices:['مدقّق الأسعار','#78dc9d','أقرأ السعر من صفحة المنتج وأراجع الإصدار.'],vision:['محلّل الصور','#38dcc6','أحدد المنتج من صورته.'],
 plan:['المخطّط','#ff884c','أرتّب طلبك وأسألك عن التفاصيل الناقصة قبل البحث.'],
 research:['الباحث','#38dcc6','أبحث في الويب عن خيارات تناسب طلبك وأجمع مصادرها.'],
 advisor:['المستشار','#ef91ce','أساعدك في الاختيار اعتمادًا على محادثتنا دون بحث خارجي.'],
 review:['المراجع','#b195ff','أطابق روابط المنتجات مع مصادر البحث وأستبعد الروابط المكررة.'],
 budget:['المحاسب','#ffc65b','أجمع الأسعار المتاحة وأقارنها بميزانيتك، قبل الشحن.'],
 report:['المنسّق','#75bfff','أرتّب الخيارات والأسئلة التالية في رد واحد.']
}
function portrait(id){
 const n=document.createElement('img')
 n.src='agents/'+(id==='prices'?'review':id)+'.svg';if(id==='prices')n.style.filter='hue-rotate(-120deg)';n.alt='';n.className='robot'
 return n
}
function lineup(){
 const stage=document.querySelector('#team'),caption=document.querySelector('#caption')
 const choose=(id)=>{
   for(let button of stage.querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.role===id)
   caption.textContent=crew[id][2];caption.style.setProperty('--light',crew[id][1])
 }
 for(let id of ['report','review','plan','research','budget']){
  let [name,c,detail]=crew[id],b=document.createElement('button')
  b.style.setProperty('--light',c);b.dataset.role=id;b.title=detail;b.setAttribute('aria-pressed','false')
  const label=document.createElement('span');label.textContent=name
  b.append(portrait(id),label);b.onclick=()=>choose(id);stage.append(b)
 }
}
function journey(log,live){
 const bar=document.createElement('div');bar.className='journey'
 const visible=log.slice(-5)
 for(const step of visible){
  const [name,c]=crew[step.agent]
  const unit=document.createElement('div')
  unit.style.setProperty('--light',c)
  unit.className=step.end!=null?'passed':live?'now':'halt'
  unit.title=step.detail
  const label=document.createElement('span');label.textContent=name
  unit.append(portrait(step.agent),label);bar.append(unit)
 }
 return bar
}
lineup()
