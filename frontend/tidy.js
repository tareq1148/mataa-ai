function tidy(r){
 const raw=r.answer.trim()
 if(!/^\s*(?:\x60{3}json\s*)?\{/.test(raw))return r
 try{
 const obj=JSON.parse(JSONRepair.jsonrepair(raw.slice(raw.indexOf('{'))))
 if(typeof obj.answer==='string'&&obj.answer.trim()){
 r.answer=obj.answer.replace(/\*\*/g,'')
 if(Array.isArray(obj.items))r.items=obj.items.filter(i=>i&&typeof i.name==='string').slice(0,12).map(i=>({label:String(i.label||''),name:i.name,note:String(i.note||''),price:Number.isFinite(i.price)&&i.price>0?i.price:null,url:r.sources.find(u=>keyUrl(u)&&keyUrl(u)===keyUrl(i.url))||null}))
 r.basket=obj.basket===true
 if(Array.isArray(obj.quick))r.quick=obj.quick.filter(x=>typeof x==='string').slice(0,3)
 return r
 }
 }catch{}
 const plain=raw.match(/"answer"\s*:\s*"([\s\S]*?)(?:"\s*,\s*"(?:items|quick|basket)"|$)/)
 r.answer=plain?plain[1].split('",')[0].replace(/\\n/g,'\n').replace(/\*\*/g,'').slice(0,2400):'تعذر تنسيق الاقتراح. اطلب من متاع تلخيصه.'
 return r
}

function keyUrl(u){
 try{
  const x=new URL(u)
  if(x.protocol!=='https:'||x.username||x.password)return null
  return JSON.stringify([x.host,x.pathname.replace(/[/]+$/,''),x.search.slice(1).split('&').filter(k=>k&&!/^utm_/i.test(k))])
 }catch{return null}
}
