const $=s=>document.querySelector(s),el=(tag,c='',t='')=>{let n=document.createElement(tag);n.className=c;n.textContent=t;return n},ico=(k)=>{let n=el('i');n.innerHTML=icons[k]||'';return n}
document.querySelectorAll('[data-i]').forEach(n=>n.innerHTML=icons[n.dataset.i])
const body=document.body,box=$('textarea'),modal=$('dialog'),panel=$('#panel'),feed=$('#messages'),fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
const btn=(t,f,k)=>{let b=el('button','',t);b.type='button';b.onclick=f;if(k)b.prepend(ico(k));return b}
const store=()=>localStorage.setItem('mataa-chat',JSON.stringify(chats))
let chats=JSON.parse(localStorage.getItem('mataa-chat')||'[]'),current,web=true
const mobile=()=>innerWidth<=760
function closeSide(){body.classList.remove('drawer')}
$('#open').onclick=()=>{body.classList.remove('collapsed');if(mobile())body.classList.add('drawer')}
$('#collapse').onclick=()=>mobile()?closeSide():body.classList.add('collapsed')
$('#shade').onclick=closeSide
function dark(on){body.classList.toggle('dark',on);$('#theme').replaceChildren(ico(on?'sun':'moon'));localStorage.setItem('mataa-dark',on?'1':'0')}
dark(localStorage.getItem('mataa-dark')!=='0')
$('#theme').onclick=()=>dark(!body.classList.contains('dark'))
$('dialog button').onclick=()=>modal.close()
function pop(title){$('dialog strong').textContent=title;panel.replaceChildren();if(!modal.open)modal.showModal()}
function pick(c){resetPhoto();current=c||{id:crypto.randomUUID(),turns:[],city:localStorage.getItem('mataa-city')||'',budget:null};box.value='';resize();closeSide();modal.close();render()}
$('#create').onclick=()=>pick()
function chatTitle(c){return c.title||c.turns[0]?.q||'محادثة جديدة'}
function refreshHistory(){
 $('#count').textContent=chats.filter(c=>c.saved).length
 list($('#threads'),chats)
 $('#heading').textContent=current.turns.length?chatTitle(current).slice(0,80):'مساعد التسوّق'
}
function confirmRemoval(chat){
 const all=!chat
 pop(all?'مسح سجل المحادثات؟':'حذف المحادثة؟')
 const cancel=btn('إلغاء',()=>modal.close())
 const remove=btn(all?'مسح كل المحادثات':'تأكيد الحذف',()=>{
   const reset=all?chats.includes(current):current===chat
   chats=all?[]:chats.filter(c=>c!==chat)
   store()
   if(reset)pick()
   else{modal.close();refreshHistory()}
 })
 remove.className='removeChat'
 panel.append(el('p','historyWarning',all?
   'سيتم حذف جميع المحادثات من هذا المتصفح، بما فيها المحفوظات. لا يمكن التراجع عن الحذف.':
   'سيتم حذف «'+chatTitle(chat)+'» من هذا المتصفح، بما فيها الرسائل والمحفوظات المرتبطة بها. لا يمكن التراجع عن الحذف.'),cancel,remove)
 cancel.focus()
}
function manageChat(c){
 pop('إدارة المحادثة')
 const input=el('input')
 input.id='chatTitle';input.maxLength=80;input.dir='auto'
 input.value=chatTitle(c).slice(0,80)
 const label=el('label','','اسم المحادثة')
 label.htmlFor=input.id
 const save=btn('حفظ الاسم',()=>{
   const title=input.value.trim()
   if(!title){input.setCustomValidity('اكتب اسمًا للمحادثة');input.reportValidity();return}
   c.title=title
   store();modal.close();refreshHistory()
 },'check')
 save.className='primary'
 input.oninput=()=>input.setCustomValidity('')
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save.click()}}
 const remove=btn('حذف المحادثة',()=>confirmRemoval(c))
 remove.className='removeChat'
 panel.append(label,input,save,remove)
 input.focus();input.select()
}
function list(container,data){
 container.replaceChildren()
 if(!data.length)container.append(el('small','',container.id==='threads'?'تظهر محادثاتك هنا بعد أول سؤال.':'ما فيه محادثات مطابقة.'))
 for(const c of data){
  const title=chatTitle(c)
  const row=el('div','historyRow'+(current===c?' on':''))
  const open=btn('',()=>pick(c),'message-square')
  open.append(el('span','',title));open.title=title
  const more=btn('⋯',()=>manageChat(c))
  more.className='historyMore';more.title='تغيير الاسم أو حذف المحادثة'
  more.setAttribute('aria-label',more.title+' · '+title)
  more.setAttribute('aria-haspopup','dialog')
  row.append(open,more);container.append(row)
 }
}
$('#find').onclick=()=>{pop('بحث في المحادثات');let input=el('input'),results=el('div');input.placeholder='ابحث بكلمة من المحادثة';panel.append(input,results);input.oninput=()=>list(results,chats.filter(c=>chatTitle(c).toLowerCase().includes(input.value.toLowerCase())||c.turns.some(t=>(t.q+(t.r?.answer||'')).toLowerCase().includes(input.value.toLowerCase()))));input.oninput();input.focus()}
$('#saved').onclick=()=>{pop('المحفوظات');list(panel,chats.filter(c=>c.saved))}
function edit(k,title){
 pop(title);let inp=el('input');inp.value=current[k]||'';inp.placeholder=k==='city'?'مثلاً جدة':'المبلغ بالريال';inp.maxLength=k==='city'?45:8;if(k==='budget')inp.inputMode='numeric'
 let ok=btn('تطبيق',()=>{let v=inp.value.trim();if(k==='budget'&&v){v=Number(v.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬]/g,''));if(!Number.isInteger(v)||v<1||v>1e7){inp.setCustomValidity('أدخل مبلغًا صحيحًا بالريال');inp.reportValidity();return}}
 current[k]=v||(k==='budget'?null:'');modal.close();store();controls()})
 ok.className='primary';inp.oninput=()=>inp.setCustomValidity('');inp.onkeydown=e=>{if(e.key==='Enter')ok.click()};panel.append(inp,ok,btn('إزالة القيد',()=>{inp.value='';ok.click()}));inp.focus()
}
$('#city').onclick=()=>edit('city','مدينة التوصيل')
$('#budget').onclick=()=>edit('budget','حد الميزانية')
$('#prefs').onclick=()=>{pop('الإعدادات');let inp=el('input');inp.placeholder='المدينة الافتراضية';inp.value=localStorage.getItem('mataa-city')||'';inp.maxLength=45;panel.append(el('p','','مدينة التوصيل للمحادثات الجديدة'),inp,btn('حفظ المدينة',()=>{localStorage.setItem('mataa-city',inp.value.trim());if(!current.turns.length)current.city=inp.value.trim();controls();modal.close()},'check'),btn('تبديل المظهر',()=>$('#theme').click(),'moon'),el('small','','السجل محفوظ في هذا المتصفح. يُرسل سؤالك وآخر خمس جولات إلى OpenAI عند طلب إجابة. لا تدخل بيانات حساسة.'));if(chats.length){const clear=btn('مسح سجل المحادثات',()=>confirmRemoval());clear.className='removeChat';panel.append(clear)}}
function controls(){adjust();
 $('#budget span').textContent=current.budget?fmt(current.budget)+' ر.س':'الميزانية'
 $('#city span').textContent=current.city||'المدينة'
 $('#web').classList.toggle('on',web);$('#web').setAttribute('aria-pressed',web)
 $('#send').disabled=!!current.pending;$('#send').replaceChildren(ico(current.pending?'loader':'arrow-up'));$('#send').classList.toggle('spin',!!current.pending)
}
$('#web').onclick=()=>{web=!web;controls()}
function draft(t){box.value=t;resize();box.focus()}
for(let [icon,title,hint,text] of [
 ['cpu','جهّز لي تجميعة','قطع متوافقة لميزانيتي','عندي ٥ آلاف ريال وأبغى قطع PC'],
 ['headphones','قارن لي منتجين','السعر والمواصفات','قارن بين Sony WH-1000XM5 و Bose QuietComfort من ناحية العزل والسعر في السعودية'],
 ['gift','اقترح لي هدية','أفكار تناسب المناسبة','أبغى هدية تخرج في حدود ٥٠٠ ريال، وش تقترح؟']]){
 let b=btn('',()=>draft(text),icon),n=el('div','',title);n.append(el('small','',hint));b.className='idea';b.append(n,ico('arrow-up-left'));$('#ideas').append(b)}
function resize(){box.style.height='auto';box.style.height=Math.min(140,Math.max(box.scrollHeight,current?.turns.length?46:72))+'px'}
box.oninput=resize
box.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('form').requestSubmit()}}
function link(url,label=""){const a=el('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.title=url;a.textContent=label+new URL(url).hostname.replace(/^www\./,'');a.append(ico('external-link'));return a}
function render(){
 let c=current;body.classList.toggle('chat',!!c.turns.length)
 refreshHistory()
 controls();feed.replaceChildren()
 c.turns.forEach((t,index)=>{
  let bubble=el('div','bubble',t.q);pictureBubble(t,bubble);feed.append(bubble)
  if(t.steps&&(t.err||(!t.r&&c.pending)))feed.append(activity(t))
  if(t.err||(!t.r&&!c.pending)){feed.append(el('small','',t.err||'توقف الطلب قبل وصول الرد.'),btn('تعديل وإعادة المحاولة',()=>{draft(t.q);if(sentImages.has(t)){photoData=sentImages.get(t);preview.querySelector('img').src=photoData;preview.hidden=false}},'refresh-cw'));return}
  if(!t.r&&t.steps)return; if(!t.r){let wait=el('div','row spin','متاع يجهّز الرد…');wait.prepend(ico('loader'));feed.append(wait);return}
  let r=viewData(t.r),h=el('div','row brand','متاع');let mark=portrait('report');h.prepend(mark)

  if(r.kind==='ignored'){
   const notice=el('div','terms',r.answer);notice.setAttribute('role','status');feed.append(notice);return
  }
  if(r.kind==='desk_choice'){
   feed.append(el('div','answer',r.answer))
   if(index===c.turns.length-1){
    const choices=el('div','choice')
    for(const q of r.quick)choices.append(btn(q,()=>{if(c.pending)return;draft(q);$('form').requestSubmit()}))
    feed.append(choices)
   }
   return
  }
  if(['audio','alternatives'].includes(r.kind)){shortlist(r,t);return}
  const prose=el('div','answer')
  r.answer.split(/(_[^_\n]+_)/g).forEach(x=>prose.append(x.startsWith('_')&&x.endsWith('_')?el('em','',x.slice(1,-1)):document.createTextNode(x)))
  feed.append(h,prose)
  showTerms(r)
  if(r.items.length){
   if(r.kind==='workspace'){
    for(const i of r.items){
      const row=el('article','piece')
      row.append(el('b','',i.label+' · '+i.name),el('div','',i.allocated?'المخصص '+fmt(i.allocated/100)+' ر.س':'لم تُحدد ميزانية'),
        el('strong','',i.total_halala?'إجمالي القطعة '+fmt(i.total_halala/100)+' ر.س · سعر غير مؤكد':'سعر القطعة غير مؤكد'))
      if(i.url)row.append(link(i.url,'مرجع غير مؤكد · '))
      else row.append(el('small','','لا يوجد رابط منتج مؤكد'))
      feed.append(row)
    }
    feed.append(el('div','terms',(r.complete?'إجمالي القطع التقديري':'مجموع الأسعار المتاحة فقط')+' · '+(r.subtotal_halala?fmt(r.subtotal_halala/100)+' ر.س':'غير معروف')+' · المخزون والشحن غير مؤكدين'))
    if(t.steps)feed.append(activity(t))
    return
   }
   if(r.basket){let sum=r.items.reduce((a,i)=>a+Math.round((i.price||0)*100),0)/100
    if(sum){let bar=el('div','piece','مجموع الأسعار التقديرية المتاحة · '+fmt(sum)+' ر.س');if(t.budget){let p=el('progress');p.max=t.budget;p.value=sum;bar.append(p,el('small','',(sum>t.budget?'تجاوز الميزانية بـ ':'المتبقي مبدئيًا ')+fmt(Math.abs(t.budget-sum))+' ريال'))}
    bar.append(el('small','','لا يشمل الشحن أو البنود بلا سعر.'));feed.append(bar)}}
   const visible=r.pageCount?Math.min(3,r.pageCount):1
   const rest=group((r.basket?'باقي القطع':'خيارات أخرى')+' ('+(r.items.length-visible)+')')
   for(let item of r.items){
    let row=el('div','piece'),line=el('div','row');line.append(el('b','',item.name),el('strong','',item.price?fmt(item.price)+' ر.س':'سعر غير متوفر'))
    let actions=el('div','row');actions.append(el('small','',item.checkedAt?'قراءة '+item.checkedAt+' بتوقيت الرياض · '+(item.stock===true?'متوفر عند الفحص':item.stock===false?'نفد عند الفحص':'المخزون غير مؤكد'):item.price?'تقديري · الشحن غير مؤكد':'لم يتوفر دليل سعر'))
    if(item.url)actions.append(link(item.url,'المصدر · '))
    else actions.append(el('small','',r.searched?'لا رابط موثّق لهذه القطعة ضمن مصادر البحث':'لم تُبحث هذه القطعة على الويب'),btn('ابحث عن رابط',()=>{web=true;controls();draft('أرسل رابط شراء مباشر للموديل '+item.name+' من متجر محلي أو عالمي مثل AliExpress، مع التحقق من الشحن للسعودية')},'search'))
    actions.append(btn('طلب بديل',()=>draft('اقترح بديلًا لـ '+item.name+' وراجع التوافق والإجمالي مع باقي القطع.'),'refresh-cw'))
    row.append(el('small','',item.label),line,el('div','',item.note),actions);if(r.items.indexOf(item)<visible)feed.append(row);else rest.append(row)
   }
   if(r.items.length>visible)feed.append(rest)
   feed.append(el('small','',r.pageCount?'الأسعار قد تتغير. الشحن وموعد الوصول غير مؤكدين.':'الأسعار تقديرية. التوفر والشحن وموعد الوصول غير مؤكدة.'))
  }
  let links=el('div','choice');r.sources.forEach((u,j)=>links.append(link(u,(j+1)+' · ')))
  if(!r.sources.length&&r.items.length)links.append(btn('اطلب روابط القطع',()=>{web=true;controls();draft('ابحث عن روابط شراء مباشرة للقطع في الرد السابق')},'link'))
  if(links.childElementCount){let more=group('مصادر البحث ('+r.sources.length+')');more.append(links);feed.append(more)}
  if(t.steps)feed.append(activity(t))
  if(index===c.turns.length-1){let qs=el('div','choice');r.quick.slice(0,2).forEach(q=>qs.append(btn(q,()=>draft(q))));feed.append(qs)}
 })
 requestAnimationFrame(()=>{let last=feed.querySelectorAll('.bubble');if(last.length)feed.scrollTop=last[last.length-1].offsetTop-feed.firstElementChild.offsetTop})
}
$('form').onsubmit=async e=>{
 e.preventDefault();let text=box.value.trim(),c=current;if(photoBusy||(!text&&!photoData)||c.pending){box.focus();return}
 let history=c.turns.filter(t=>t.r&&t.r.kind!=='ignored').slice(-5).map(t=>({q:t.q,a:(t.r.answer+' '+JSON.stringify(t.r.items)).slice(0,3900)}))
 const amount=text.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(\d)[٬,](?=\d{3})/g,'$1').match(/(?:ميزانيتي|ميزانية|عندي|بحدود|بميزانية|حدي)\s*(\d+)\s*(آلاف|الاف|ألف|الف|ريال|ر\.س)/)
 let requestedBudget=c.budget
 const direct=text.match(/([0-9٠-٩]+)\s*ريال/);if(!amount&&direct)requestedBudget=Number(direct[1].replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)));if(amount){let n=Number(amount[1])*(amount[2].startsWith('ر')?1:1000);if(n>0&&n<=10000000)requestedBudget=n}let image=takePhoto();let t={q:text||"ابحث عن المنتج في الصورة",photo:!!image,budget:requestedBudget,steps:[],started:Date.now()};if(image)sentImages.set(t,image);c.turns.push(t);chats=[c,...chats.filter(v=>v!==c)];box.value='';store();c.pending=true;render();resize()
 try{let res=await fetch('/ask/stream',{method:'POST',headers:{'Content-Type':'application/json','X-Mataa':'chat'},body:JSON.stringify({text,image,history,city:c.city,budget:requestedBudget,web})})
 await readActivity(res,t,c);if(t.r?.kind!=='ignored')c.budget=requestedBudget}
 catch(err){t.err=err.message}
 finally{delete c.pending;store();if(current===c)render()}
}
chats.forEach(c=>delete c.pending);pick()
