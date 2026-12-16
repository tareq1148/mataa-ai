function checkControls(r,source,actions,targets,refresh){
 const entries=[],summary=el('small')

 const batch=btn(targets.length===1?'أتحقّق من العرض؟':targets.length===2?'أتحقّق من العرضين؟':'أتحقّق من أفضل 3 عروض؟',async()=>{
   if(!web){summary.textContent='فعّل بحث الويب من خيارات البحث أولًا.';return}
   if(batch.disabled)return
   batch.disabled=true
   let found=0
   try{
    for(const [idx,name] of targets.entries()){
      summary.textContent='جارٍ فحص '+(idx+1)+' من '+targets.length+' · '+name
      const entry=entries.find(x=>x.name===name)
      if(entry && await entry.run())found++
    }
    summary.textContent='اكتمل الفحص · عُثر على روابط لـ '+found+' من '+targets.length+' عروض. التوصيل غير مؤكد.'
   }finally{batch.disabled=false;refresh()}
 },'search')
 if(targets.length)actions.append(batch,summary)
 else actions.append(btn('أبحث عن خيارات أخرى؟',()=>{draft('ابحث عن بدائل بروابط شراء مباشرة ضمن ميزانيتي السابقة');$('form').requestSubmit()},'search'))
 return (item,row,links)=>{
   const itemRef=source.items.find(x=>x.name===item.name)
   const result=el('div','checked');result.setAttribute('role','status')
   function paint(data){
    result.replaceChildren()
    if(!data.links.length){result.append(el('small','','لم نجد رابطًا مطابقًا للموديل في هذا البحث. السعر غير مؤكد.'));return}
    result.append(el('small','','نتيجة البحث · '+data.checked+' بتوقيت الرياض'))
    for(const x of data.links){
      const line=el('div','row')
      const market=/(^|\.)haraj\.com\.sa$/i.test(new URL(x.url).hostname)
      line.append(link(x.url,market?'إعلان · تأكد من حالة المنتج · ':'رابط محتمل للموديل · '),el('small','',x.price?'ورد في البحث، ولم يُؤكّد في المتجر · '+fmt(x.price)+' ر.س':'لم يُعثر على سعر لهذا الرابط'))
      result.append(line)
    }
    result.append(el('small','','لم يُؤكّد سعر الدفع أو التوفر أو الشحن.'))
   }
   let task
   async function verify(){
    if(!web){result.textContent='فعّل بحث الويب من خيارات البحث أولًا.';return false}
    button.disabled=true
    result.replaceChildren(el('small','','أبحث عن صفحات مطابقة للموديل في المتاجر المحلية والعالمية…'))
    try{
      const res=await fetch('/verify',{method:'POST',headers:{'Content-Type':'application/json','X-Mataa':'chat'},body:JSON.stringify({name:item.name,city:r.constraints?.city||'',deadline:r.constraints?.deadline||''})})
      const data=await res.json()
      if(!res.ok)throw Error(typeof data.detail==='string'?data.detail:'تعذّر التحقق، أعد المحاولة.')
      paint(data)
      if(itemRef){itemRef.checked=data;store();refresh()}
      return data.links.length>0
    }catch(e){result.textContent='لم يكتمل التحقق. '+e.message;return false}
    finally{button.disabled=false}
   }
   function run(){if(!task)task=verify().finally(()=>{task=null});return task}
   const button=btn('تحقّق من العرض',run,'search')
   entries.push({name:item.name,run})
   button.className='verify'
   links.append(button)
   if(item.checked)paint(item.checked)
   return result
 }
}
