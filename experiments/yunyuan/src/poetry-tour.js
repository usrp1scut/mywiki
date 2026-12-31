import {startScene} from './scene.js'
import {drawSky} from './sky.js'
import {icon} from './icons.js'
import {views,slots,toolTiles} from './places.mjs'
import {anthology,collections,overview,scenes,seasons,shuffle,verse} from './poetry.mjs'

const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const {models,book}=JSON.parse($('#assets').textContent)
const dialog=$('#map'),leaf=$('#leaf'),library=$('#collection'),destinations=$('#destinations')
const marker=$('#landmark'),pins=all('[data-pin]'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
const names={...seasons,...scenes}
const places={...views}
for(const [key,[,title,,points,lights]] of Object.entries(seasons)){
  places[key]={title,height:1.32,actions:points.map(p=>[null,null,p]),lights}
  collections[key]=book.opening[key].map(row=>verse(key,row))
}
const print=collections.tools[0].content.replace(/[，。\s]/g,'')
const heading=k=>names[k]?.[1]||'咫尺云园'
let place='',index=0,mood='sun',manualWeather=false,scene,controller,rotating=false,sequence=0
let catalog=anthology.map(item=>({...item,kind:'原选'}))
let pending,limit=20
const current=()=>collections[place]?.[index]||overview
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
    const extra=[]
    for(const [key,rows] of Object.entries(data.scenes)){
      const start=seasons[key]?0:collections[key].length
      const entries=rows.map((row,i)=>({...verse(key,row),place:key,index:start+i}))
      collections[key]=[...collections[key].slice(0,start),...entries]
      extra.push(...entries)
    }
    catalog=catalog.concat(extra)
  }).catch(()=>{pending=null})
  return pending
}
function verseTitle(p){
  return p.kind==='宋词'?p.title.split('·')[0]+' · '+p.content.split(/[。？！、，]/)[0]:p.title.replace(/首 ([一二三四五六七八九十]+)$/,'首·其$1')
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
let floors=5
$('#floors').onclick=()=>{
  floors=floors===7?3:floors+1
  $('#floors').textContent='零一二三四五六七'[floors]+'层'
  $('#floors').setAttribute('aria-label','切换叠阁层数，当前'+floors+'层')
  scene?.levels(floors)
}

function highlight(area){
  marker.hidden=!(place==='overview'&&scenes[area])
  if(!marker.hidden){
    $('#landmark strong').textContent=heading(area)
    $('#landmark small').textContent=collections[area][0].first
  }
  for(const b of all('[data-enter]'))b.classList.toggle('lit',b.dataset.enter===area)
}
function fly(key,i=0,replace=false){
  if(dialog.open)dialog.close()
  const hash=key==='overview'?'':'#'+key+(i?'/'+i:'')
  if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',location.pathname+hash)
  render(key,i)
}
function choose(slot){
  if(place==='overview'){
    if(scenes[slot])fly(slot)
    return
  }
  let i=slots.indexOf(slot)
  if(place==='tools'){
    // A type block opens the line in which its character appears.
    const tile=toolTiles.findIndex(([id])=>'tool/'+id===slot)
    fly(place,0,true)
    read(tile<0?undefined:Math.floor(tile/10))
    return
  }
  if(i<0||!collections[place][i])return
  fly(place,i,true)
  read()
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
      places,print,title:heading,place:()=>place,open:choose,tooltip:highlight,
      mood:()=>mood,fail:()=>poster()
    },local.signal)
    if(local.signal.aborted){view.dispose();return}
    scene=view
    scene.levels(floors);scene.rotate(rotating);scene.pause(dialog.open)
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
  index=collections[key]?.[i]?i:0
  const p=current()
  document.body.dataset.place=key
  document.body.classList.toggle('seasonal',!!seasons[place])
  document.title=heading(key)+' · '+(full?'游园赏诗':verseTitle(p))+" | Jacob's wiki"
  $('#title h1').textContent=heading(key)
  $('#title b').textContent=names[key]?.[2]||'诗境'
  $('.poem span').textContent=p.first
  $('.poem span+span').textContent=p.second
  $('#walk').hidden=!full
  $('#backGarden').hidden=$('#actions').hidden=full
  $('#floors').hidden=place!=='cloud'
  $('.hint span').textContent=full?'点景寻诗 · 拖动环视':key==='tools'?'点活字 · 读江雪':'点景物 · 读诗词'
  if(!manualWeather||!origin)weather(p.mood)
  else if(key!==origin)paint()
  if(key===origin)return
  const stamp=++sequence
  highlight(null)
  for(const b of all('[data-destination]'))b.setAttribute('aria-current',b.dataset.destination===key)
  pins.forEach((pin,n)=>{
    const poem=collections[key]?.[n]
    const label=!full&&poem?verseTitle(poem):''
    pin.firstChild.textContent=label
    pin.setAttribute('aria-label','读《'+label+'》')
  })
  if(!scene){
    if(document.body.classList.contains('flat'))poster(!$('#retryModel').hidden)
    else launch()
    return
  }
  const depart=origin==='overview'&&!!scenes[key]&&!reduce.matches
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
async function restore(){
  const hash=location.hash
  const [,id,n]=/^#([a-z]+)(?:\/(\d+))?$/.exec(hash)||[]
  const key=Object.hasOwn(names,id)?id:'overview'
  if(n&&!collections[key]?.[+n])await expand()
  if(location.hash!==hash)return
  if(dialog.open)dialog.close()
  render(key,+n||0)
}
window.addEventListener('hashchange',restore)
$('#home').onclick=$('#backGarden').onclick=()=>fly('overview')
for(const [key,[label,title]] of Object.entries(names)){
  const b=button(label,()=>fly(key))
  b.setAttribute('aria-label',title)
  if(scenes[key]){
    b.dataset.enter=key
    const point=k=>{if(place==='overview'){highlight(k);scene?.emphasize(k)}}
    b.onpointerenter=e=>{if(e.pointerType==='mouse')point(key)}
    b.onfocus=()=>{if(b.matches(':focus-visible'))point(key)}
    b.onblur=b.onpointerleave=()=>point(null)
    $('#walk').append(b)
  }else{
    b.dataset.destination=key
    $('#seasons').append(b)
  }
  const link=button('',()=>fly(key))
  link.dataset.destination=key
  link.append(element('i',''),element('strong',title),element('small',collections[key][0].first))
  destinations.append(link)
  $('#filter').append(new Option(title,key))
}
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
  for(const el of destinations.children)el.firstChild.style.backgroundImage='url('+models[el.dataset.destination].thumb+')'
  show(destinations,'四时与十景')
}
function read(line){
  const p=current()
  show(leaf,heading(place))
  leaf.replaceChildren(element('h3',verseTitle(p)),element('small',p.author))
  const poem=element('div','')
  poem.className='lines'
  p.content.split('\n').forEach((s,i)=>{
    const row=element('p',s)
    if(i===line)row.className='marked'
    poem.append(row)
  })
  leaf.append(poem)
  if(p.file){
    const a=element('a','诗词出处')
    a.target='_blank';a.rel='noopener'
    a.href='https://github.com/chinese-poetry/chinese-poetry/blob/'+book.revision+'/'+(p.kind==='宋词'?'宋词':'全唐诗')+'/'+p.file
    leaf.append(a)
  }
  const bar=element('div','')
  bar.className='paperActions'
  bar.append(button('换一首',()=>another(true)),button('接下句',quiz),button('回到园景',()=>dialog.close()))
  leaf.append(bar)
}
$('#read').onclick=()=>read()
function quiz(){
  const p=current()
  const pool=shuffle(catalog.filter(item=>item.second!==p.second&&item.first!==p.first))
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
  const choices=collections[place].map((_,i)=>i).filter(n=>n!==index)
  if(!choices.length){
    show(leaf,'诗集暂未载入')
    leaf.replaceChildren(button('重试',()=>another(true)),button('读全诗',()=>read()))
    return
  }
  const next=choices[Math.floor(Math.random()*choices.length)]
  if(open||game){
    history.replaceState(null,'',location.pathname+'#'+place+'/'+next)
    render(place,next)
    if(dialog.open)game?quiz():read()
  }else fly(place,next,true)
}
$('#another').onclick=()=>another()
function list(reset=true){
  if(reset)limit=20
  const term=$('#query').value.trim().toLowerCase()
  const type=$('#genre').value,filter=$('#filter').value
  const rows=catalog.filter(p=>(!type||p.kind===type)&&(!filter||p.place===filter)&&
    (!term||[p.title,p.content,p.author].some(s=>s.replace(/\s/g,'').toLowerCase().includes(term.replace(/\s/g,'')))))
  $('#count').textContent=rows.length?'共 '+rows.length+' 首':'没有找到，换个诗名或诗句试试。'
  const shelf=$('#shelf')
  shelf.replaceChildren()
  for(const p of rows.slice(0,limit)){
    const link=button('',()=>{
      history.pushState(null,'',location.pathname+'#'+p.place+'/'+p.index)
      render(p.place,p.index)
      read()
    })
    link.append(element('strong',verseTitle(p)),element('small',p.author+' · '+heading(p.place)),element('span',p.first+(p.punctuation||'，')+p.second+'。'))
    shelf.append(link)
  }
  $('#more').hidden=rows.length<=limit
}
$('#query').oninput=$('#filter').onchange=$('#genre').onchange=()=>list()
$('#more').onclick=()=>{limit+=20;list(false)}
$('#help').onclick=async()=>{
  show(library,'诗集')
  list()
  if(!matchMedia('(pointer:coarse)').matches)$('#query').focus()
  await expand()
  if(dialog.open&&!library.hidden)list()
  if(!pending)$('#count').append(button('扩展诗集载入失败，重试',()=>$('#help').click()))
}
restore()
