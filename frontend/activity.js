const roles={prices:['مدقّق الأسعار','search'],vision:['محلّل الصور','search'],plan:['المخطّط','sliders-horizontal'],research:['الباحث','globe'],advisor:['المستشار','sparkles'],budget:['حساب الميزانية','wallet'],review:['مراجع الروابط','link'],report:['منسّق الرد','message-square']}
function duration(ms){return ms<100?'أقل من ٠٫١ ث':(ms/1000).toFixed(1)+' ث'}
function activity(t){
 const area=el('details','steps'),log=t.steps||[],live=!t.err&&!t.r&&current.pending,head=el('summary'),last=log.at(-1)
 area.open=!!t.err||!!t.expanded
 area.classList.toggle('working',!!live)
 if(log.length)head.append(journey(log,live));head.append(ico(t.err?'circle-alert':live?'sparkles':'circle-check'))
 const title=el('b','',t.err?'توقّف التنفيذ':live?(last?roles[last.agent][0]+' · '+last.detail:'جارٍ الاتصال بمتاع'):'مسار التنفيذ · '+log.length+' خطوات')
 const clock=el('small','',duration(t.elapsed||0))
 if(live)clock.dataset.since=t.started
 head.append(title,clock,ico('chevron-down'));area.append(head)
 const rail=el('section','rail')
 for(const step of log){
  const running=step.end==null&&live
  const row=el('div','phase '+(running?'active':step.end==null?'halted':'complete'))
  const badge=portrait(step.agent),info=el('div','phaseText'),stamp=el('small','',step.end==null?'':duration(step.end-step.start))
  if(running)stamp.dataset.since=step.at
  info.append(el('b','',roles[step.agent][0]),el('small','',(running?'يعمل الآن':step.end==null?'توقّف':'اكتمل')+' · '+step.detail))
  row.append(badge,info,stamp,ico(running?'loader':step.end==null?'circle-alert':'check'));rail.append(row)
 }
 if(t.err)rail.append(el('small','',t.err))
 if(t.r&&t.r.searched&&t.r.kind!=='audio'){
   rail.append(el('small','','بحث الويب · المصادر لا تثبت السعر أو التوصيل'))
   let links=el('div','choice');viewData(t.r).sources.forEach(u=>links.append(link(u)));rail.append(links)
 }
 if(t.traceId)rail.append(el('small','','Langfuse · '+t.traceId))
 area.append(rail)
 area.ontoggle=()=>{if(!live)t.expanded=area.open}
 return area
}
setInterval(()=>document.querySelectorAll('[data-since]').forEach(n=>{n.textContent=duration(Math.max(0,Date.now()-Number(n.dataset.since)))}),200)
async function readActivity(res,t,c){
 if(!res.ok)throw Error('تعذّر بدء الطلب. تأكد من البيانات.')
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
 let buf=''
 while(true){
  const {value,done}=await reader.read()
  if(done)break
  buf+=value
  let parts=buf.split('\n\n');buf=parts.pop()
  for(let str of parts){
   if(!str.startsWith('data: '))continue
   const e=JSON.parse(str.slice(6));t.elapsed=e.ms||0
   if(e.error)throw Error(e.error)
   if(e.result){t.traceId=e.traceId;t.r=tidy(e.result);continue}
   if(e.status==='start')t.steps.push({agent:e.agent,start:e.ms,at:Date.now(),detail:e.detail})
   const step=t.steps.at(-1)
   step.detail=e.detail
   if(e.status==='done')step.end=e.ms
   if(current===c){
    const old=feed.querySelector('.working')
    if(old){let next=activity(t);next.open=old.open;old.replaceWith(next)
     if(next.open&&next.getBoundingClientRect().bottom>feed.getBoundingClientRect().bottom)feed.scrollTop=feed.scrollHeight}
   }
  }
 }
 if(!t.r)throw Error('انقطع الاتصال قبل اكتمال الرد.')
}
