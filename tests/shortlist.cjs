// Run with Node and jsdom. Optional argument: a saved /ask/stream final event.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {JSDOM}=require('jsdom')
const read=file=>fs.readFileSync(path.join(__dirname,'../frontend',file),'utf8')
const page=new JSDOM(read('index.html'),{runScripts:'outside-only',url:'https://test.invalid',pretendToBeVisual:true})
const w=page.window,d=w.document,$=s=>d.querySelector(s)
w.HTMLDialogElement.prototype.close=function(){this.open=false}
w.eval([...d.scripts].map(x=>read(x.getAttribute('src').split('?')[0])).join('\n;')+`
window.showSample=r=>{current.turns=[{q:'سماعة بعزل ضجيج لجدة قبل الخميس',steps:[{agent:'plan',start:0,end:1,detail:'ok'}],r}];render()}
`)

function show(sample){
 w.showSample(structuredClone(sample))
 const more=$('.shortlist>.extra')
 assert(more&&!more.open)
 const visible=s=>[...d.querySelectorAll('.shortlist '+s)].filter(n=>!n.closest('details'))
 assert(visible('.offer').length<=3)
 assert.equal(visible('button').length,1)
 assert.equal(visible('.delivery').length,1)
 assert.equal(visible('.understood').length,1)
 assert.equal(visible('.offer a').length,visible('.offer').length)
 assert.equal(visible('.priceStatus').length,visible('.offer').length)
 assert.equal(visible('.reason').length,visible('.offer').length)
 console.log(visible('.offer').map(n=>n.textContent.replace(/\s+/g,' ')))
}
;(async()=>{
if(process.argv[2])show(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).result)
const sample={kind:'audio',constraints:{cap:1200,city:'جدة',deadline:'قبل الخميس'},answer:'test',sources:['https://store.example/p1'],quick:['a','b']}
const row=(name,price,value,url)=>({name,price,value,note:'عزل نشط',group:'سماعات رأس',label:'',url:url?'https://store.example/'+url:null})
sample.items=[row('Sony WH-1000XM5',849,10,'p1'),row('سوني WH1000XM5',999,9,'p2'),row('Q20i',129,5,'p3'),row('Q30',200,7,'p4'),row('Q45',670,8,'p5'),row('no link',200,20),row('over',1201,30,'p6'),row('unknown',null,40,'p7')]
show(sample)
assert.equal(d.querySelectorAll('.ranked .offer').length,3)
assert($('.shortlist>.extra .steps'))
assert($('.shortlist>.extra .extra'))
assert($('.shortlist>.extra').textContent.includes('unknown'))
assert($('.shortlist>.extra').textContent.includes('over'))
assert($('.ranked .offer').textContent.includes('849–999'))
assert($('.ranked .offer').textContent.includes('201'))
assert($('.shortlist>.extra').textContent.includes('no link'))
let count=0
w.fetch=async()=>({ok:true,json:async()=>({links:[{url:'https://example.com/new'+count,price:++count===1?1099:null}],checked:'14:00'})})
await $('.checkActions button').onclick()
assert.equal(count,3)
assert($('.ranked .offer').textContent.includes('101'))
assert($('.ranked .offer').textContent.includes('849–1,099'))
console.log('PASS: range and rerank')
w.close()
})()

