let photoData=null,photoBusy=false,photoVersion=0
const sentImages=new WeakMap()
const photoInput=document.querySelector('#photoFile'),photoButton=document.querySelector('#attach'),preview=document.querySelector('#preview'),photoStatus=document.querySelector('#photoStatus')
function resetPhoto(){
 photoVersion++;photoBusy=false;photoData=null;photoInput.value=''
 preview.hidden=true;preview.querySelector('img').removeAttribute('src')
 photoStatus.textContent='';photoButton.classList.remove('on')
}
function takePhoto(){
 const result=photoData;resetPhoto();return result
}
async function preparePhoto(file){
 if(!file)return
 resetPhoto()
 const id=photoVersion
 photoBusy=true;photoStatus.textContent='أجهّز الصورة…'
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('اختر صورة JPG أو PNG أو WebP.')
  if(file.size>12*1024*1024)throw Error('اختر صورة أصغر من ١٢ ميغابايت.')
  const bmp=await createImageBitmap(file,{imageOrientation:'from-image'})
  if(id!==photoVersion){bmp.close();return}
  const scale=Math.min(1,1536/Math.max(bmp.width,bmp.height)),canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale))
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close()
  const data=canvas.toDataURL('image/jpeg',.87)
  if(!data.startsWith('data:image/jpeg;base64,')||data.length>6000000)throw Error('تعذّر ضغط الصورة، جرّب صورة أصغر.')
  photoData=data;preview.querySelector('img').src=data;preview.hidden=false;photoStatus.textContent='';photoButton.classList.add('on')
  document.querySelector('textarea').focus()
 }catch(e){if(id===photoVersion)photoStatus.textContent=e.name==='Error'?e.message:'تعذّر فتح الصورة. جرّب ملفًا آخر.'}
 finally{if(id===photoVersion)photoBusy=false}
}
photoInput.onchange=()=>preparePhoto(photoInput.files[0])
photoButton.onclick=()=>photoInput.click()
document.querySelector('#removePhoto').onclick=resetPhoto
document.addEventListener('paste',e=>{
 if(document.querySelector('dialog').open)return
 const f=Array.from(e.clipboardData?.files||[]).find(x=>x.type.startsWith('image/'))
 if(f){e.preventDefault();preparePhoto(f)}
})
const entry=document.querySelector('form')
entry.ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();entry.classList.add('drop')}}
entry.ondragleave=()=>entry.classList.remove('drop')
entry.ondrop=e=>{e.preventDefault();entry.classList.remove('drop');preparePhoto(e.dataTransfer.files[0])}
function pictureBubble(t,b){
 if(!t.photo)return
 let data=sentImages.get(t)
 if(data){const img=el('img','sentPhoto');img.src=data;img.alt='صورة المنتج المرسلة';b.prepend(img)}
 else b.prepend(el('small','','صورة المنتج لم تُحفظ في السجل'))
}
