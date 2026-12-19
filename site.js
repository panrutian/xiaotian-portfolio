'use strict'
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const icon = (name, extra = '') => '<svg aria-hidden="true" class="'+extra+'"><use href="#'+name+'"/></svg>'
const pad = i => String(i).padStart(2, '0')
const time = seconds => pad(Math.floor(seconds/60)) + ':' + pad(seconds%60)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const motion = () => reduce.matches ? 'instant' : 'smooth'
const mod = (i,n) => (i+n)%n
const featureList = films.slice(0,3)
const movie = $('#movie'), player = $('#player'), art = $('#art'), contact = $('#contact')
const cover = film => film.id === 'mind' ? 'media/art/mind.webp' : 'media/covers/'+(film.cover || film.id)+'.webp'
let shot = 0, photo = 0, playing = 0, queue = films

// One set of controls serves mouse, keyboard and swipe users.
function swipe(el, move){
  let start
  el.addEventListener('touchstart',e=>{
    start = e.touches.length===1 ? e.touches[0] : null
  },{passive:true})
  el.addEventListener('touchend',e=>{
    if (!start || e.touches.length) return
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
    start=null
    if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx<0?1:-1)
  },{passive:true})
}
const header = $('#topbar')
function menu(open) {
  header.classList.toggle('open',open)
  $('#menu').setAttribute('aria-expanded',open)
  $('#menu').setAttribute('aria-label',open?'收起菜单':'打开菜单')
}
$('#menu').onclick=()=>menu(!header.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu')) menu(false)})
const links=$$('#nav a')
function syncNav(){
  header.classList.toggle('scrolled',scrollY>32)
  const active=links.findLast(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.32)||links[0]
  links.forEach(a=>{if(active===a)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
window.addEventListener('scroll',syncNav,{passive:true})
window.addEventListener('resize',()=>{if(innerWidth>700)menu(false);syncNav();updateTrack()})
syncNav()

function changeShot(index){
  shot=mod(index,featureList.length)
  const item=featureList[shot]
  $('#scene').dataset.active=shot
  $$('.shot').forEach((el,i)=>el.classList.toggle('is-active',i===shot))
  $$('.thumbs button').forEach((el,i)=>el.setAttribute('aria-pressed',i===shot))
  $('#shot-number').textContent=pad(shot+1)
  $('#film-label span').textContent=item.title
  $('#film-label b').textContent=item.time
  $('#show-film').setAttribute('aria-label','播放代表作《'+item.title+'》')
}
$$('.thumbs button').forEach((btn,i)=>btn.onclick=()=>changeShot(i))
$('#hero-prev').onclick=()=>changeShot(shot-1)
$('#hero-next').onclick=()=>changeShot(shot+1)
$('#show-film').onclick=$('#film-label').onclick=()=>showMovie(featureList[shot],films)
swipe($('#home'),step=>changeShot(shot+step))
changeShot(0)
if (!reduce.matches) {
  let seed=810
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<45;i++){
    const speck=document.createElement('i'), size=.6+random()*1.9
    speck.style.cssText='width:'+size+'px;height:'+size*(random()*2.5+1)+'px;top:'+(random()*88+5)+'%;left:'+(random()*100)+'%;animation-duration:'+(4+random()*7)+'s;animation-delay:-'+random()*12+'s;filter:blur('+random()*1.3+'px)'
    $('#motes').append(speck)
  }
}

let selected='featured'
const shelf=$('#shelf'), all=$('#all-films')
function listFilms(type){
  selected=type
  $$('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===type))
  const items=type==='all'?films:type==='featured'?films.slice(0,5):films.filter(f=>f.type===type)
  shelf.replaceChildren()
  items.forEach((item,i)=>{
    const el=document.createElement('button')
    el.className='piece'+(item.type==='vertical'?' tall':i<2 || (type==='all' && (i===5 || i===6))?' big':'')
    el.style.animationDelay=i*.045+'s'
    el.setAttribute('aria-label','播放《'+item.title+'》，'+item.label+'，'+item.time)
    el.innerHTML='<span class="frame"><img loading="lazy" src="'+cover(item)+'" alt=""><span class="hover-icon">'+icon('play')+'</span><span class="timecode">'+item.time+'</span></span><span class="caption">'+item.title+'<small>'+item.label+'</small></span>'
    el.onclick=()=>showMovie(item,type==='featured'?films:items)
    shelf.append(el)
  })
  all.setAttribute('aria-expanded',type==='all')
  all.innerHTML=type==='all'?'收起作品'+icon('next','up'):'全部影像作品 <span>'+films.length+'</span>'+icon('next','down')
}
$$('.tabs button').forEach(b=>b.onclick=()=>listFilms(b.dataset.filter))
all.onclick=()=>{
  const was=selected
  listFilms(was==='all'?'featured':'all')
  if(was!=='featured')$('#films').scrollIntoView({behavior:motion()})
  else shelf.children[5]?.focus({preventScroll:true})
}
listFilms('featured')

function showMovie(item,group){
  queue=group
  playing=group.indexOf(item)
  movie.classList.toggle('portrait',item.type==='vertical')
  $('#movie-title').textContent=item.title
  $('#movie-type').textContent=item.label+'  /  '+item.time+(item.id==='express'?'  ·  抖音播放 2.4 万':'')
  $('#movie-count').textContent=pad(playing+1)+' / '+pad(group.length)
  $('#movie-note').textContent=item.note
  $('#chapters').replaceChildren()
  item.chapters.forEach(([second,name])=>{
    const btn=document.createElement('button')
    btn.innerHTML='<span>'+time(second)+'</span>'+name
    btn.onclick=()=>{
      player.currentTime=second
      player.play().catch(()=>{})
    }
    $('#chapters').append(btn)
  })
  player.poster=cover(item)
  player.src='media/films/'+item.id+'.mp4'
  if(!movie.open)movie.showModal()
  movie.scrollTop=0
  markChapter()
  player.play().catch(()=>{})
}
function markChapter(){
  const index=queue[playing].chapters.findLastIndex(([s])=>s<=player.currentTime)
  $$('#chapters button').forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})
}
player.addEventListener('timeupdate',markChapter)
function moveMovie(step){showMovie(queue[mod(playing+step,queue.length)],queue)}
$('#movie-back').onclick=()=>moveMovie(-1)
$('#movie-next').onclick=()=>moveMovie(1)
movie.addEventListener('close',()=>{player.pause();player.removeAttribute('src');player.load()})

const track=$('#art-track')
pictures.forEach(([id,name,kind,alt],i)=>{
  const el=document.createElement('button')
  el.className='picture'
  el.innerHTML='<span class="frame"><img alt="'+alt+'" loading="lazy" src="media/art/'+id+'.webp"><span class="hover-icon">'+icon('expand')+'</span></span><span class="caption">'+name+'<small>'+kind+'</small></span>'
  el.onclick=()=>showPhoto(i)
  track.append(el)
})
function turnPage(step){
  const stride=track.children[1].offsetLeft-track.children[0].offsetLeft
  const count=Math.max(1,Math.floor((track.clientWidth-2*parseFloat(getComputedStyle(track).paddingLeft)+2*parseFloat(getComputedStyle(track).columnGap))/stride))
  track.scrollBy({left:step*count*stride,behavior:motion()})
}
function updateTrack(){
  const total=track.scrollWidth-track.clientWidth
  const line=$('.scroll-line i'), width=track.clientWidth/track.scrollWidth
  line.style.width=100*width+'%'
  line.style.transform='translateX('+100*track.scrollLeft/track.clientWidth+'%)'
  $('#art-prev').disabled=track.scrollLeft<3
  $('#art-next').disabled=total-track.scrollLeft<3
}
$('#art-prev').onclick=()=>turnPage(-1)
$('#art-next').onclick=()=>turnPage(1)
track.addEventListener('scroll',updateTrack,{passive:true})
updateTrack()
const frame=$('#art-frame')
function showPhoto(i){
  photo=mod(i,pictures.length)
  frame.classList.remove('zoomed')
  frame.scrollTo(0,0)
  const [id,name,kind,alt,note]=pictures[photo]
  $('#art-note').textContent=note
  $('#art-image').src='media/art/'+id+'.webp'
  $('#art-image').alt=alt
  $('#art-title').textContent=name
  $('#art-kind').textContent=kind
  $('#photo-count').textContent=pad(photo+1)+' / '+pad(pictures.length)
  if(!art.open)art.showModal()
}
$('#picture-back').onclick=()=>showPhoto(photo-1)
$('#picture-next').onclick=()=>showPhoto(photo+1)
swipe(frame,step=>{if(!frame.classList.contains('zoomed'))showPhoto(photo+step)})
$('#art-image').onclick=e=>{
  const box=e.target.getBoundingClientRect()
  const x=e.detail?(e.clientX-box.left)/box.width:.5,y=e.detail?(e.clientY-box.top)/box.height:.5
  if(frame.classList.toggle('zoomed'))frame.scrollTo(x*frame.scrollWidth-frame.clientWidth/2,y*frame.scrollHeight-frame.clientHeight/2)
  else frame.scrollTo(0,0)
}

$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$$('dialog').forEach(d=>d.addEventListener('click',e=>{
  if(e.target===d||e.target===frame)d.close()
}))
document.addEventListener('keydown',e=>{
  if(art.open && e.target===$('#art-image') && (e.key==='Enter' || e.key===' ')){
    e.preventDefault()
    $('#art-image').click()
    return
  }
  if(e.key==='Escape')menu(false)
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return
  const step=e.key==='ArrowRight'?1:-1
  if(art.open)showPhoto(photo+step)
  else if(movie.open && e.target!==player)moveMovie(step)
  else if(!document.querySelector('dialog[open]') && $('#home').getBoundingClientRect().bottom>innerHeight*.6)changeShot(shot+step)
  else return
  e.preventDefault()
})

let dismiss
function notifyCopy(text,ok){
  const node=contact.open?$('.feedback'):$('#toast')
  node.textContent=text
  node.classList.add('show')
  clearTimeout(dismiss)
  dismiss=setTimeout(()=>{node.classList.remove('show');node.textContent=''},ok?2600:9500)
}
async function copyText(value){
  try{await navigator.clipboard.writeText(value);return true}catch{
    const input=document.createElement('textarea'),before=document.activeElement
    input.value=value
    input.style.cssText='position:fixed;top:0;left:0;opacity:0;pointer-events:none'
    ;(contact.open?contact:document.body).append(input)
    input.select()
    let result=false
    try{result=document.execCommand('copy')}catch{}
    input.remove()
    before.focus({preventScroll:true})
    return result
  }
}
$$('[data-contact]').forEach(b=>b.onclick=()=>{
  $('.feedback').textContent=''
  $('#toast').classList.remove('show')
  contact.showModal()
})
$$('[data-copy]').forEach(b=>b.onclick=async()=>{
  const value=b.dataset.copy
  const copied=await copyText(value)
  notifyCopy(copied?(contact.open?'微信号已复制，去微信添加朋友即可':'已复制抖音号 '+value):'请长按或选中复制 '+value,copied)
})
