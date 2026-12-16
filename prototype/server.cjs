const fs=require('node:fs'),http=require('node:http')
const sony='https://sonyworld.sa', micro='https://saudi.microless.com'
async function get(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(String(r.status))
 return r
}
const norm=s=>s.toLowerCase().replace(/سوني/g,'sony').replace(/[^a-z0-9ء-ي]/g,'')
function match(q,name){
 if(/ear ?pad|replacement|compatible with|case for|cover for|refurbished|used product/i.test(name))return false
 return q.split(/\s+/).map(norm).filter(Boolean).every(x=>norm(name).includes(x))
}
async function sonySearch(q){
 let {products}=await (await get(sony+'/products.json?limit=250')).json()
 return products.flatMap(p=>p.variants.map(v=>({
 name:p.title+' '+(v.title==='Default Title'?'':v.title),price:Number(v.price),available:v.available,url:sony+'/products/'+p.handle+'?variant='+v.id
 }))).filter(o=>match(q,o.name))
}
async function microSearch(q){
 const html=await (await get(micro+'/search/?query='+encodeURIComponent(q.replace(/^(sony|سوني)\s+/i,'')))).text()
 const links=[...new Set([...html.matchAll(/href="(https:\/\/saudi\.microless\.com\/product\/[^"]+)"/g)].map(m=>m[1]))].filter(u=>match(q,decodeURI(u.split('/product/')[1]))).slice(0,5)
 const results=await Promise.allSettled(links.map(async url=>{
 const page=await (await get(url)).text()
 for(const m of page.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)){
 let p;try{p=JSON.parse(m[1])}catch{continue}
 if(p['@type']!=='Product'||!match(q,p.name))continue
 return [p.offers].flat().filter(a=>a?.priceCurrency==='SAR'&&a.itemCondition?.endsWith('/NewCondition')).map(a=>({name:p.name,url:a.url?.startsWith(micro+'/product/')?a.url:url,price:Number(a.price),available:a.availability?.endsWith('/InStock')}))
 }
 return []
 }))
 if(links.length&&results.every(r=>r.status==='rejected'))throw Error('pages')
 return results.flatMap(r=>r.value||[])
}
async function search(q){
 if(!norm(q)||q.length>100)throw Error('query')
 return Promise.all([sonySearch,microSearch].map(async fn=>{
 try{return {items:(await fn(q)).filter(o=>o.available&&Number.isFinite(o.price)&&o.price>0),time:new Date().toISOString()}}
 catch{return {error:true,items:[]}}
 }))
}
module.exports={search,match}
if(require.main===module)http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.url==='/')return res.end(fs.readFileSync(__dirname+'/index.html'))
 if(!req.url.startsWith('/search?'))return res.writeHead(404).end()
 try{const data=await search(new URL(req.url,'http://localhost').searchParams.get('q').trim());res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 catch{res.writeHead(400).end()}
}).listen(38127,'127.0.0.1',()=>console.log('http://127.0.0.1:38127'))
