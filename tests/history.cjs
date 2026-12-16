// Run with Node and jsdom. All data is stored in an isolated test window.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {JSDOM}=require('jsdom')
const read=file=>fs.readFileSync(path.join(__dirname,'../frontend',file),'utf8')
const seed=['سماعة','حاسب'].map((q,id)=>({id,saved:id===0,turns:[{q,err:'test'}]}))
function launch(data){
 const page=new JSDOM(read('index.html'),{runScripts:'outside-only',url:'https://test.invalid',pretendToBeVisual:true})
 const w=page.window,d=w.document
 w.HTMLDialogElement.prototype.close=function(){this.open=false}
 w.HTMLDialogElement.prototype.showModal=function(){assert(!this.open);this.open=true}
 w.localStorage.setItem('mataa-city','جدة')
 w.localStorage.setItem('mataa-chat',JSON.stringify(data))
 w.eval([...d.scripts].map(x=>read(x.getAttribute('src').split('?')[0])).join('\n;'))
 return {w,$:s=>d.querySelector(s),history:()=>JSON.parse(w.localStorage.getItem('mataa-chat'))}
}
let {w,$,history}=launch(seed)
$('#threads .historyMore').click()
$('#chatTitle').value='  '
$('#panel .primary').click()
assert($('dialog').open)
$('#chatTitle').value='  مكتب جدة  '
$('#chatTitle').dispatchEvent(new w.Event('input'))
$('#chatTitle').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}))
const saved=history()
assert.equal(saved[0].title,'مكتب جدة')
assert.equal(saved[0].turns[0].q,'سماعة')
w.close()
;({w,$,history}=launch(saved))
assert.equal($('#threads span').textContent,'مكتب جدة')
$('#find').click()
$('#panel input').value='مكتب'
$('#panel input').dispatchEvent(new w.Event('input'))
assert.equal($('#panel span').textContent,'مكتب جدة')
$('#panel .historyMore').click()
$('#panel .removeChat').click()
$('#panel button').click()
assert.equal(history().length,2)
$('#saved').click()
$('#panel .historyRow button').click()
assert.equal($('.bubble').textContent,'سماعة')
$('#threads .historyMore').click()
$('#panel .removeChat').click()
$('#panel .removeChat').click()
assert.equal(history().length,1)
assert.equal($('#count').textContent,'0')
assert(!$('.bubble'))
$('#prefs').click()
$('#panel .removeChat').click()
$('#panel .removeChat').click()
assert.deepEqual(history(),[])
assert(!$('#threads .historyRow'))
assert.equal(w.localStorage.getItem('mataa-city'),'جدة')
w.close()
console.log('PASS: rename, reload, search, cancel, saved deletion, clear, settings')
