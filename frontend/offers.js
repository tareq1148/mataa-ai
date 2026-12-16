function showTerms(r){
 const c=r.constraints
 if(!c||!(c.city||c.deadline||c.cap))return
 const box=el('section','terms')
 const goal=[c.city,c.deadline,c.cap?fmt(c.cap)+' ر.س':''].filter(Boolean).join(' · ')
 box.append(el('b','','طلبك · '+goal))
 box.append(el('div','',c.deadline?'الوصول '+(c.city?'إلى '+c.city+' ':'')+c.deadline+' غير مؤكد.':'موعد التوصيل غير مؤكد.'))
 box.append(el('small','','رسوم الشحن والإجمالي النهائي غير معروفين. تأكد من عنوان التوصيل عند الدفع.'))
 feed.append(box)
}
function modelKey(name){
 const clean=name.toLowerCase().replace(/كيو\s*(\d+)/g,'q$1')
 const code=clean.match(/\b((?:wh|wf)[ -]?[a-z]*\d+[a-z0-9]*|q\d{2,3}i?|[rp]\d+i|liberty\s*\d+)(?:[ -]+(nc|plus|pro|max|ultra))?\b/i)
 return code?code[0].replace(/[ -]/g,''):clean.replace(/[\s_-]+/g,'')
}
function rankedModels(r){
 const models=new Map(),cap=r.constraints?.cap
 for(const i of r.items){
  const id=modelKey(i.name)
  if(!models.has(id))models.set(id,{...i,prices:[],links:[],members:[]})
  const m=models.get(id)
  m.members.push(i)
  for(const offer of [i,...(i.checked?.links||[])]){
   if(Number.isFinite(offer.price)&&offer.price>0)m.prices.push(offer.price)
   if(keyUrl(offer.url)&&!m.links.includes(offer.url))m.links.push(offer.url)
  }
  if(i.checked)m.checked=i.checked
  if(!m.note)m.note=i.note
  if(/Q20i|\bQ(?:30|45)\b|سماع(?:ة|ات)\s*(?:ال)?ر[اأ]س|حول الأذن|فوق الأذن|over[ -]?ear/i.test(i.name+' '+i.label))m.group='سماعات رأس'
 }
 const list=[...models.values()]
 for(const m of list){
  m.high=m.prices.length?Math.max(...m.prices):null
  m.lowPrice=m.prices.length?Math.min(...m.prices):null
  m.over=!!(cap&&m.high>cap)
  const fit=m.value??(r.kind==='alternatives'?list.length-list.indexOf(m):Number(!!m.anc)*3+Number(!!m.note)+Number(m.reference==='cited')-2*Number(!!m.low))
  m.score=fit+(cap&&m.high?Math.max(0,1-m.high/cap):0)
 }
 return list.sort((a,b)=>Number(a.over)-Number(b.over)||Number(!a.high)-Number(!b.high)||b.score-a.score)
}
function shortlist(r,t){
 const root=el('section','shortlist')
 feed.append(root)
 function draw(message=''){
  const c=r.constraints||{},models=rankedModels(viewData(t.r))
  const desks=r.desk==='single'||/مكتب(?:\s|$)/.test(t.q)
  const eligible=models.filter(m=>!m.over)
  const top=eligible.filter(m=>m.links.length&&(r.linkRequest||!c.cap||m.high)).slice(0,desks?2:3)
  const missing=eligible.filter(m=>!m.links.length&&m.high)
  if(top.length<2)top.push(...missing.slice(0,2-top.length))
  const rest=models.filter(m=>!top.includes(m))
  const goal=r.kind==='audio'?(/داخل الأذن|earbuds/i.test(t.q)?'سماعات داخل الأذن':'سماعات')+(/عزل|ضجيج|ضوضاء|anc|noise/i.test(t.q)?' بعزل الضجيج':''):t.q.split(/[،؟\n]/)[0].slice(0,60)
  const lower=r.tierFloor&&top.length&&!top.some(m=>m.high>=r.tierFloor)
  const intro=el('div','understood',[goal,c.cap?'حتى '+fmt(c.cap)+' ر.س':'',c.city,c.deadline,lower?'بدائل أقل من '+fmt(r.tierFloor)+' ر.س':'' ].filter(Boolean).join(' · '))
  intro.prepend(portrait('report'))
  const more=group('المزيد'),actions=el('div','checkActions'),cards=el('div','ranked')
  const previous=root.querySelector('.extra')?.open
  more.open=!!previous
  const targets=top.map(m=>m.name)
  const check=checkControls(r,t.r,actions,targets,()=>{
   if(actions.querySelector('button')?.disabled)return
   draw(actions.querySelector('small')?.textContent||'')
  })
  if(message&&actions.querySelector('small'))actions.querySelector('small').textContent=message
  if(!models.length)cards.append(el('small','','لم أجد عروضًا لهذا الطلب.'))
  else if(!top.length)cards.append(el('small','',eligible.length?'العروض تحتاج تأكيد السعر أو الرابط. التفاصيل في المزيد.':'العروض تتجاوز الميزانية. التفاصيل في المزيد.'))
  else if(top.some(m=>!m.links.length))cards.append(el('small','','وجدت عروضًا بلا روابط مؤكدة'))
  for(const [idx,m] of [...top,...rest].entries()){
   const primary=idx<top.length
   const row=el('article','piece offer'),line=el('div','offerTitle')
   if(primary)line.append(el('span','rank',String(idx+1)))
   const name=m.links.length?link(m.links[0]):el('b')
   name.textContent=m.name.replace(/(?:ممتاز[ةه]?|رائع[ةه]?|فاخر[ةه]?|عالي الجودة|excellent|amazing|best ever)/gi,'').trim()||'خيار';name.dir='auto'
   if(m.links.length)name.append(ico('external-link'))
   name.className='modelName'
   const price=m.high?(m.lowPrice===m.high?fmt(m.high):fmt(m.lowPrice)+'–'+fmt(m.high))+' ر.س':'بلا سعر'
   line.append(name,el('strong','offerPrice',price),el('span','priceStatus','سعر غير مؤكد'))
   const info=el('div','offerInfo')
   const reason=m.low?'تحقّق من الإصدار والحالة لانخفاض السعر':m.anc?'عزل الضجيج مذكور في الوصف وغير مؤكد':m.links.length?'مرجع للموديل · المواصفات غير مؤكدة':'رابط المتجر غير مؤكد'
   info.append(el('span','reason',[m.group,reason].filter(Boolean).join(' · ')))
   if(c.cap&&m.high)info.append(el('span',m.over?'caution':'balance',(m.over?'فوق الميزانية ':'المتبقي ')+fmt(Math.abs(c.cap-m.high))+' ر.س'))
   row.append(line,info)
   if(primary)cards.append(row)
   else more.append(row)
   const detail=el('div','modelEvidence'),tools=el('div','row')
   tools.append(el('b','',name.textContent))
   const result=check(m,row,tools)
   detail.append(tools)
   for(const item of m.members)if(item.url)detail.append(link(item.url,(item.price?fmt(item.price)+' ر.س · غير مؤكد · ':'مرجع الموديل · ')))
   
   detail.append(result)
   more.append(detail)
  }
  showSources(r,more)
  if(r.tierFloor)more.append(el('small','','بدأ البحث من '+fmt(r.tierFloor)+' إلى '+fmt(c.cap)+' ر.س ثم شمل بدائل أقل تكلفة. الترتيب مبدئي حسب المواصفات والأسعار غير المؤكدة.'))
  if(t.steps)more.append(activity(t))
  const delivery=el('div','delivery',[c.city?'الوصول إلى '+c.city:'الوصول',c.deadline,'غير مؤكد · المخزون والشحن والإجمالي غير مؤكدة'].filter(Boolean).join(' '))
  root.replaceChildren(intro,cards,delivery,actions)
  if(more.childElementCount>1)root.append(more)
 }
 draw()
}
function showSources(r,parent){
 const groups=new Map()
 for(const u of r.sources){
  const host=new URL(u).hostname.replace(/^www\./,'')
  if(!groups.has(host))groups.set(host,[])
  groups.get(host).push(u)
 }
 if(!groups.size)return
 const all=group('مراجع البحث · '+groups.size+' مواقع')
 for(const [host,urls] of groups){
  const site=group(host+' ('+urls.length+')')
  for(const u of urls){
   let a=link(u),path=new URL(u).pathname
   try{path=decodeURIComponent(path)}catch{}
   a.textContent=r.items.find(i=>i.url===u)?.name||path.replaceAll('-',' ').slice(0,95)
   a.append(ico('external-link'));site.append(a)
  }
  all.append(site)
 }
 parent.append(all)
}
