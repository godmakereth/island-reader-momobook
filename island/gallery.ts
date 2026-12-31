export {}
const items = Array.from(document.querySelectorAll<HTMLButtonElement>('.print'))
const dialog = document.querySelector('dialog')!
const caption = dialog.querySelector('b')!
const reader = dialog.querySelector('img')!
const stage = dialog.querySelector<HTMLElement>('.stage')!
const zoom = dialog.querySelector<HTMLButtonElement>('.zoom')!
let current = 0

function magnify(on:boolean) {
  stage.classList.toggle('full',on)
  zoom.setAttribute('aria-pressed',String(on))
  zoom.textContent=on?'適合視窗':'原始尺寸'
  stage.scrollTo(0,0)
}
function choose(index:number) {
  current = (index+items.length)%items.length
  const sample = items[current].querySelector('img')!
  caption.textContent = String(current+1).padStart(2,'0')+'　'+sample.alt
  reader.src = sample.src
  reader.alt = sample.alt
  magnify(false)
}
items.forEach((item,index)=>item.addEventListener('click',()=>{
  choose(index)
  dialog.showModal()
}))
dialog.querySelector('.prev')!.addEventListener('click',()=>choose(current-1))
dialog.querySelector('.next')!.addEventListener('click',()=>choose(current+1))
dialog.querySelector('.close')!.addEventListener('click',()=>dialog.close())
zoom.addEventListener('click',()=>magnify(!stage.classList.contains('full')))
dialog.addEventListener('keydown',event=>{
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
    event.preventDefault()
    choose(current+(event.key==='ArrowRight'?1:-1))
  }
})
dialog.addEventListener('click',event=>{
  if(event.target===stage||event.target===dialog)dialog.close()
})
let origin: {x:number,y:number}|undefined
stage.addEventListener('touchstart',event=>{
  const first=event.touches[0]
  origin=event.touches.length===1?{x:first.clientX,y:first.clientY}:undefined
},{passive:true})
stage.addEventListener('touchend',event=>{
  if(!origin||stage.classList.contains('full'))return
  const dx=event.changedTouches[0].clientX-origin.x
  const dy=event.changedTouches[0].clientY-origin.y
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*2)choose(current+(dx<0?1:-1))
  origin=undefined
},{passive:true})
