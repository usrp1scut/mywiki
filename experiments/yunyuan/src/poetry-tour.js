import {startScene} from './scene.js'
import {drawSky} from './sky.js'
import {icon} from './icons.js'
import {views,slots} from './places.mjs'
import {park,arrange,overview,scenes,seasons,volumes,shuffle,createPoemPicker} from './poetry.mjs'

const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const {models,book}=JSON.parse($('#assets').textContent)
const dialog=$('#map'),leaf=$('#leaf'),library=$('#collection'),destinations=$('#destinations')
const marker=$('#landmark'),pins=all('[data-pin]'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const names={...seasons,...scenes}
const places={
  network:views.network,cloud:views.cloud,
  systems:{height:1.35,actions:[[null,null,[-4.36,3.59,-.41]],[null,null,[.19,2.21,-.43]],[null,null,[5.33,1.54,1.05]]],
    lights:[[5.33,1.67,1.05]]},
  weekly:{...views.weekly,actions:[[null,null,[-.31,2.9,1.16]],[null,null,[-5.38,1.44,1.54]],[null,null,[4.66,3.45,-1.62]]],
    lights:[[1.73,1.38,.65],[-5.35,1.45,1.44]]},
  dongli:{height:1.45,pitch:13.8,actions:[
    [null,null,[-1.88,1.24,2.28]],[null,null,[.61,3.29,-1.31]],
    [null,null,[-4.93,1.12,.34]],[null,null,[4.25,1.24,1.57]]
  ],lights:[[-.65,1.65,-.016],[1.8,1.65,-.22]]},
  guanshan:{height:1.54,pitch:11.6,actions:[
    [null,null,[0,3.65,-.49]],[null,null,[-5.22,3.62,-1.18]],
    [null,null,[5.32,4.67,-1.31]],[null,null,[.85,1.18,2.88]]
  ],lights:[[-5.22,3.49,-1.18],[-1.41,2.91,.41],[1.41,2.91,.41],[0,1.16,.12]]},
  overview:{...views.overview,
  lights:[[-4.26,1.74,-1.74],[4.03,1.5,2.1],[-1.1,.49,3.54],[1.89,.67,.54]],
  halos:[[-3.81,1.85,-1.89],[3.96,1.42,2.12],[5.7,1.42,2.12],[-1.12,.45,3.54],[2.12,.66,.52]]
}}
for(const [key,[,title,,points,lights]] of Object.entries(seasons)){
  places[key]={title,height:1.32,actions:points.map(p=>[null,null,p]),lights}
}
const heading=k=>names[k]?.[1]||'咫尺云园'
let place='',index=0,mood='sun',manualWeather=false,scene,controller,rotating=false,sequence=0
let {shelves:collections,catalog,redirects}=arrange(book.opening)
let pending,limit=20
let storage
try{storage=window.localStorage}catch{} // Private browsing may disable storage.
const picker=createPoemPicker(storage)
const panoramas=[overview,collections.spring[0],collections.summer[1],collections.autumn[0],
  collections.winter[1],collections.systems[0],collections.weekly[0],collections.cloud[1]]
  .map((p,index)=>({...p,index,mood:'sun'}))
const preview=(key,volume=key==='guanshan'?volumes[0]:undefined)=>
  picker.preview(key,key==='overview'?panoramas:collections[key],volume)
const featured=i=>place==='guanshan'?collections[place][i*2+index%2]:book.picks[place]?.[i]||collections[place]?.[i]
const at=(key,i)=>collections[key]?.[i]||book.picks[key]?.find(p=>p?.index===i)
const current=()=>at(place,index)||overview
function element(tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
function button(label,click){
  const node=element('button',label)
  node.onclick=click
  return node
}
for(const el of all('[data-icon]'))el.innerHTML=icon(el.dataset.icon)

async function expand(){
  if(!pending)pending=fetch(book.src).then(res=>{
    if(!res.ok)throw Error('诗集加载失败')
    return res.json()
  }).then(data=>{
    ;({shelves:collections,catalog,redirects}=arrange(data.scenes,true))
  }).catch(()=>{pending=null})
  return pending
}
function verseTitle(p){
  return p.kind==='宋词'?p.title.split('·')[0]+' · '+p.content.split(/[。？！、，]/)[0]:p.title.replace(/首 (?:其)?([一二三四五六七八九十]+)$/,'首·其$1')
}
function paint(){drawSky($('#sky'),mood,place)}
function weather(value){
  mood=value
  document.body.dataset.mood=value
  for(const el of all('[data-weather]'))el.setAttribute('aria-pressed',el.dataset.weather===value)
  paint()
  scene?.theme(value)
}
for(const el of all('[data-weather]'))el.onclick=()=>{manualWeather=true;weather(el.dataset.weather)}
let timer
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(paint,100)})
function rotate(on){
  rotating=on&&!reduce.matches
  $('#rotate').setAttribute('aria-pressed',rotating)
  scene?.rotate(rotating)
}
$('#rotate').onclick=()=>rotate(!rotating)
function motion(){
  $('#rotate').hidden=reduce.matches
  if(reduce.matches)rotate(false)
}
reduce.addEventListener('change',motion)
motion()
$('#plus').onclick=()=>scene?.zoom(.81)
$('#minus').onclick=()=>scene?.zoom(1.22)
$('#reset').onclick=()=>{rotate(false);scene?.reset()}
function highlight(area){
  marker.hidden=!(place==='overview'&&park[area])
  if(!marker.hidden){
    $('#landmark strong').textContent=heading(area)
    $('#landmark small').textContent=preview(area).first
  }
  for(const b of all('[data-enter]'))b.classList.toggle('lit',b.dataset.enter===area)
}
function fly(key,i,replace=false){
  if(dialog.open)dialog.close()
  const hash=key==='overview'?'':'#'+key+(i===undefined?'':'/'+i)
  if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',location.pathname+hash)
  render(key,i)
}
function choose(slot){
  if(place==='overview'){
    if(park[slot])fly(slot)
    return
  }
  const poem=featured(slots.indexOf(slot))
  if(!poem)return
  fly(place,poem.index,true)
  read(place==='dongli'?poem.content.split('\n').findIndex(row=>row.includes(poem.first)):undefined)
}
pins.forEach((p,i)=>{
  p.onclick=()=>choose(slots[i])
  p.onpointerenter=p.onfocus=()=>scene?.emphasize(slots[i])
  p.onpointerleave=p.onblur=()=>scene?.emphasize(null)
})
function poster(retry=true){
  controller?.abort()
  scene?.dispose();scene=null
  document.body.classList.remove('crossing','departing')
  document.body.classList.add('flat')
  $('#poster img').src=models[place].still
  $('#poster img').alt=heading(place)
  $('#poster').hidden=false;$('#pins').hidden=true;$('#loading').hidden=true
  $('#retryModel').hidden=!retry
}
async function launch(){
  controller?.abort()
  const local=controller=new AbortController()
  $('#loading').hidden=false;$('#retryModel').hidden=true
  try{
    const view=await startScene($('#stage'),key=>models[key].model,{
      places,landmarks:park,title:heading,place:()=>place,open:choose,tooltip:highlight,
      mood:()=>mood,fail:()=>poster()
    },local.signal)
    if(local.signal.aborted){view.dispose();return}
    scene=view
    scene.rotate(rotating);scene.pause(dialog.open)
    document.body.classList.remove('flat')
    $('#loading').hidden=true;$('#poster').hidden=true;$('#pins').hidden=false
  }catch(e){
    if(!local.signal.aborted)poster(!/WebGL context/i.test(e.message))
  }
}
$('#retryModel').onclick=launch
window.addEventListener('pagehide',e=>{
  if(!e.persisted){controller?.abort();scene?.dispose()}
})

async function render(key,i){
  const origin=place,full=key==='overview'
  place=key
  const p=full||i===undefined?preview(key):at(key,i)||at(key,0)
  index=p.index
  picker.visited(key,p)
  if(!full&&i===undefined){
    // Back/forward restores the visit. A new visit to a bare scene draws again.
    history.replaceState({poem:index},'')
    expand()
  }
  document.body.dataset.place=key
  document.body.classList.toggle('seasonal',!!seasons[place])
  document.title=heading(key)+' · '+(full?'游园赏诗':verseTitle(p))+" | Jacob's wiki"
  $('#title h1').textContent=heading(key)
  $('#title b').textContent=p.volume===volumes[1]?'家国':names[key]?.[2]||'诗境'
  $('#volumes').hidden=!p.volume
  for(const b of $('#volumes').children)b.setAttribute('aria-pressed',b.textContent===p.volume)
  $('.poem span').textContent=p.first
  $('.poem span+span').textContent=p.second
  $('#walk').hidden=!full
  $('#backGarden').hidden=$('#actions').hidden=full
  $('.hint span').textContent=full?'点景入园 · 拖动环视':'点景物 · 读诗词'
  if(!manualWeather||!origin)weather(p.mood)
  else if(key!==origin)paint()
  pins.forEach((pin,n)=>{
    const poem=featured(n)
    const label=!full&&poem?verseTitle(poem):''
    pin.firstChild.textContent=label
    pin.setAttribute('aria-label','读《'+label+'》')
  })
  if(key===origin)return
  const stamp=++sequence
  highlight(null)
  for(const b of all('[data-destination]'))b.setAttribute('aria-current',b.dataset.destination===key)
  if(!scene){
    if(document.body.classList.contains('flat'))poster(!$('#retryModel').hidden)
    else launch()
    return
  }
  const depart=origin==='overview'&&!!park[key]&&!reduce.matches
  document.body.classList.toggle('departing',depart)
  document.body.classList.add('crossing')
  const slow=setTimeout(()=>{if(sequence===stamp)$('#loading').hidden=false},650)
  try{
    await scene.switchTo(key,depart)
    if(stamp===sequence){
      document.body.classList.remove('crossing','departing')
      $('#loading').hidden=true
    }
  }catch{if(stamp===sequence)poster()}
  finally{clearTimeout(slow)}
}
async function restore(historyVisit=false){
  const hash=location.hash
  const [,id,n]=/^#([a-z]+)(?:\/(\d+))?$/.exec(hash)||[]
  const key=Object.hasOwn(names,id)?id:'overview'
  const requested=n!==undefined?+n:historyVisit?history.state?.poem:undefined
  if((id&&key==='overview')||(requested!==undefined&&!at(key,requested)))await expand()
  if(location.hash!==hash)return
  if(dialog.open)dialog.close()
  const moved=redirects.get(id+'/'+(+n||0))
  if(moved)fly(moved.place,moved.index,true)
  else render(key,requested)
}
window.addEventListener('hashchange',()=>restore(true))
$('#home').onclick=$('#backGarden').onclick=()=>fly('overview')
for(const [key,[label,title]] of Object.entries(names)){
  const b=button(label,()=>fly(key))
  b.setAttribute('aria-label',title)
  b.dataset.enter=key
  const point=k=>{if(place==='overview'){highlight(k);scene?.emphasize(k)}}
  b.onpointerenter=e=>{if(e.pointerType==='mouse')point(key)}
  b.onfocus=()=>{if(b.matches(':focus-visible'))point(key)}
  b.onblur=b.onpointerleave=()=>point(null)
  $('#walk').append(b)
  const link=button('',()=>fly(key))
  link.dataset.destination=key
  link.append(element('i',''),element('strong',title),element('small',key==='guanshan'?volumes.join(' · '):''))
  destinations.append(link)
  $('#filter').append(new Option(title,key))
}
volumes.forEach(title=>{
  $('#volumes').append(button(title,()=>{
    if(current().volume===title)return
    fly('guanshan',preview('guanshan',title).index)
    expand()
  }))
  $('#filter').append(new Option('关山 · '+title,title))
})
document.addEventListener('keydown',e=>{
  if(dialog.open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(e.key==='Escape'&&place!=='overview')fly('overview')
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    const keys=Object.keys(names),i=keys.indexOf(place),right=e.key==='ArrowRight'
    fly(keys[(i+(right?1:i<0?0:-1)+keys.length)%keys.length])
  }
})
function show(part,title){
  for(const node of [leaf,library,destinations])node.hidden=node!==part
  $('#poemSource').hidden=true
  $('#mapTitle').textContent=title
  dialog.dataset.page=part.id
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  scene?.pause(true)
  $('#dismiss').focus({preventScroll:true})
}
dialog.onclose=()=>scene?.pause(false)
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
}
$('#dismiss').onclick=()=>dialog.close()
$('#atlas').onclick=()=>{
  for(const el of destinations.children){
    const key=el.dataset.destination
    el.firstChild.style.backgroundImage='url('+models[key].thumb+')'
    if(key!=='guanshan')el.querySelector('small').textContent=preview(key).first
  }
  show(destinations,'四时十景')
}
function pinReading(){
  if(location.hash==='#'+place)history.replaceState(null,'',location.pathname+'#'+place+'/'+index)
}
function read(line){
  pinReading()
  const p=current()
  show(leaf,heading(place)+(p.volume?' · '+p.volume:''))
  leaf.replaceChildren(element('h3',verseTitle(p)),element('small',p.author))
  const poem=element('div','')
  poem.className='lines'
  p.content.split('\n').forEach((s,i)=>{
    // Keep each phrase intact when a couplet no longer fits on one line.
    const row=element('p','')
    for(const phrase of s.split(/(?<=[，。！？；、：])/u)){
      if(phrase)row.append(element('span',phrase))
    }
    if(i===line)row.className='marked'
    poem.append(row)
  })
  leaf.append(poem)
  if(p.file){
    const a=$('#poemSource')
    a.href=p.kind==='晋诗'?'https://zh.wikisource.org/zh-hans/'+p.file:
      'https://github.com/chinese-poetry/chinese-poetry/blob/'+book.revision+'/'+(p.kind==='宋词'?'宋词':'全唐诗')+'/'+p.file
    a.hidden=false
  }
  const bar=element('div','')
  bar.className='paperActions'
  bar.append(button('换一首',()=>another(true)),button('接下句',quiz),button('回到园景',()=>dialog.close()))
  leaf.append(bar)
}
$('#read').onclick=()=>read()
function quiz(){
  pinReading()
  const p=current()
  const pool=shuffle(catalog.filter(item=>(!p.volume||item.volume===p.volume)&&item.second!==p.second&&item.first!==p.first))
  const candidates=[...new Set(pool.map(item=>item.second))]
  const same=candidates.filter(line=>line.length===p.second.length)
  const options=shuffle([p.second,...(same.length>1?same:candidates).slice(0,2)])
  show(leaf,'接下句')
  const status=element('p','')
  status.setAttribute('role','status')
  const choices=element('div','')
  choices.className='choices'
  for(const line of options)choices.append(button(line,()=>{
    const target=Array.from(choices.children).find(el=>el.textContent===line)
    target.disabled=true
    if(line!==p.second){
      target.className='miss'
      status.textContent='再想想，试试另一句。'
      return
    }
    for(const el of choices.children)el.disabled=true
    target.className='matched'
    status.textContent='答对了。'+p.first+(p.punctuation||'，')+p.second+'。'
    const next=button('下一题',()=>another(false,true))
    status.after(next)
    next.focus({preventScroll:true})
  }))
  leaf.replaceChildren(element('small',p.author+'《'+verseTitle(p)+'》'),element('h3',p.first+(p.punctuation||'，')),choices,status,button('读全诗',()=>read()))
}
$('#quiz').onclick=quiz
async function another(open=false,game=false){
  const stamp=sequence,from=index
  await expand()
  if(stamp!==sequence||index!==from||((open||game)&&!dialog.open))return
  const {volume}=current()
  const next=picker.draw(place,collections[place],volume)?.index
  if(next===undefined||next===index){
    show(leaf,'诗集暂未载入')
    leaf.replaceChildren(button('重试',()=>another(true)),button('读全诗',()=>read()))
    return
  }
  if(open||game){
    history.replaceState(null,'',location.pathname+'#'+place+'/'+next)
    render(place,next)
    if(dialog.open)game?quiz():read()
  }else fly(place,next,true)
}
$('#another').onclick=()=>another()
function list(reset=true){
  if(reset)limit=20
  const term=$('#query').value.trim().toLowerCase().replace(/\s/g,'')
  const author=term==='陶潜'?'陶渊明':term
  const type=$('#genre').value,filter=$('#filter').value
  $('#mapTitle').textContent=filter==='dongli'?'山水田园诗':'诗集'
  // A shared work remains discoverable under its old garden, too.
  const source=volumes.includes(filter)?collections.guanshan:collections[filter]||catalog
  let rows=source.filter(p=>(!type||p.kind===type)&&(!filter||p.place===filter||p.volume===filter)&&
    (!term||p.author.includes(author)||[p.title,p.content,p.volume||''].some(s=>s.replace(/\s/g,'').toLowerCase().includes(term))))
  if((!filter||filter==='dongli')&&['山水田园','山水田园诗','田园','归隐','隐逸'].includes(term)){
    const featured=collections.dongli.filter(p=>!type||p.kind===type)
    const included=new Set(featured.map(p=>p.content))
    rows=featured.concat(rows.filter(p=>!included.has(p.content)))
  }
  if(author)rows.sort((a,b)=>Number(b.author.endsWith('·'+author))-Number(a.author.endsWith('·'+author)))
  $('#count').textContent=rows.length?'共 '+rows.length+' 首':'没有找到，换个诗名或诗句试试。'
  const shelf=$('#shelf')
  shelf.replaceChildren()
  for(const p of rows.slice(0,limit)){
    const link=button('',()=>{
      history.pushState(null,'',location.pathname+'#'+p.place+'/'+p.index)
      render(p.place,p.index)
      read()
    })
    link.append(element('strong',verseTitle(p)),element('small',p.author+' · '+(p.volume||heading(p.place))),element('span',p.first+(p.punctuation||'，')+p.second+'。'))
    shelf.append(link)
  }
  $('#more').hidden=rows.length<=limit
}
$('#query').oninput=$('#filter').onchange=$('#genre').onchange=()=>list()
$('#more').onclick=()=>{limit+=20;list(false)}
$('#help').onclick=async()=>{
  if(current().volume||place==='dongli'){
    $('#query').value=$('#genre').value=''
    $('#filter').value=current().volume||place
  }else if(volumes.includes($('#filter').value)||$('#filter').value==='dongli')$('#filter').value=''
  show(library,'诗集')
  list()
  if(!matchMedia('(pointer:coarse)').matches)$('#query').focus()
  await expand()
  if(dialog.open&&!library.hidden)list()
  if(!pending)$('#count').append(button('扩展诗集载入失败，重试',()=>$('#help').click()))
}
restore()
