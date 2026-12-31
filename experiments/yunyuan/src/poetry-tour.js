import {calendar,terms,hours,atmosphere,seasonOf} from './almanac.mjs'
import {seasonalPicker,readShare,shareURL} from './seasons.js'
import {postcard} from './postcard.js'
import {cabinet as createCabinet} from './cabinet.mjs'
import {games} from './games.js'
import {studio} from './studio.js'
import {hiddenPoems,encounter,skies} from './pastime.mjs'
import {verseScene,soundscape} from './verse-scene.js'
import {trails,poets} from './trails.mjs'
import {findPoems,normalize,readingLog,address} from './reading.mjs'
import {startScene} from './scene.js'
import {drawSky} from './sky.js'
import {icon} from './icons.js'
import {views,slots} from './places.mjs'
import {park,arrange,overview,scenes,seasons,volumes,shuffle,createPoemPicker} from './poetry.mjs'

const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const {models,book,sounds}=JSON.parse($('#assets').textContent)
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
// Supplement the offline prefix without ever treating an array position as a link ID.
for(const [key,extra] of Object.entries(book.more)){
  for(const row of extra){
    const poem={...row,place:key}
    collections[key].push(poem)
    if(!catalog.some(p=>p.content===poem.content))catalog.push(poem)
  }
}
let pending,limit=20,section='all',returnTo=null
let storage
try{storage=window.localStorage}catch{} // Private browsing may disable storage.
const log=readingLog(storage,book.aliases)
const picker=createPoemPicker(storage,Math.random,()=>({
  hour:new Date().getHours(),weather:manualWeather?mood:null
}))
const panoramas=[overview,collections.spring[0],collections.summer[1],collections.autumn[0],
  collections.winter[1],collections.systems[0],collections.weekly[0],collections.cloud[1]]
  .map((p,index)=>({...p,index,mood:'sun'}))
const preview=(key,volume=key==='guanshan'?volumes[0]:undefined)=>
  picker.preview(key,key==='overview'?panoramas:collections[key],volume)
const featured=i=>place==='guanshan'?collections[place][i*2+index%2]:book.picks[place]?.[i]||collections[place]?.[i]
const at=(key,i)=>collections[key]?.find?.(p=>p.index===i)||book.picks[key]?.find?.(p=>p?.index===i)
function inscription(p){
  return place==='cloud'&&p.index===139&&new URLSearchParams(location.search).get('verse')==='moon'
    ?{...p,first:'但愿人长久',second:'千里共婵娟'}:p
}
const current=()=>inscription(at(place,index)||overview)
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
    ;({shelves:collections,catalog,redirects}=arrange(data.scenes,true,data.supplement))
  }).catch(()=>{pending=null})
  return pending
}
function verseTitle(p){
  return p.kind==='宋词'?p.title.split('·')[0]+' · '+p.content.split(/[。？！、，]/)[0]:p.title.replace(/首 (?:其)?([一二三四五六七八九十]+)$/,'首·其$1')
}
const sound=soundscape(sounds,$('#sound'),icon)
let cue,air,clock=calendar(),chosenTime,shared,disposeShare
function paint(){
  drawSky($('#sky'),mood,place,air)
  sound(place,mood,{...cue,accent:air?.accent})
}
let quiet=false,idleTimer
function wake(){
  clearTimeout(idleTimer)
  document.body.classList.remove('atRest')
  if(!reduce.matches||quiet)idleTimer=setTimeout(()=>{
    document.body.classList.add('atRest')
    $('#viewHint').hidden=true
  },quiet?2600:4200)
}
function immerse(on){
  quiet=on
  document.body.classList.toggle('immersed',on)
  const control=$('#quiet')
  control.setAttribute('aria-pressed',String(on))
  control.title=on?'退出观景':'沉浸观景'
  control.setAttribute('aria-label',control.title)
  control.innerHTML=icon(on?'shrink':'expand')
  $('#viewHint').hidden=!on
  $('#viewHint').textContent=matchMedia('(pointer:coarse)').matches?'轻触画面唤回控件':'移动鼠标唤回控件，按 Esc 退出'
  highlight()
  scene?.emphasize(null)
  wake()
}
$('#quiet').onclick=()=>immerse(!quiet)
for(const event of ['pointermove','pointerdown','keydown','focusin'])document.addEventListener(event,wake,{passive:true})

function searchFor(key,i){
  return key==='cloud'&&i===139&&new URLSearchParams(location.search).get('verse')==='moon'?'?verse=moon':''
}
function weather(value,defer=false){
  clock=play?calendar():{...calendar(),...chosenTime}
  air={...atmosphere(clock,place,current(),cue,value,!play&&chosenTime?.preview),place}
  mood=air.mood
  const label=terms[clock.term]+' · '+hours[clock.hour]
  $('#moments').textContent=label
  $('#moments').title='选节气与时辰'
  $('[data-weather=auto]').title='自动 · '+label
  Object.assign(document.body.dataset,{mood,term:terms[clock.term],hour:hours[clock.hour]})
  weatherButtons()
  if(!defer){
    paint()
    scene?.theme(mood)
  }
  if(seek?.mood!==mood)seek=null
  glints()
}
function weatherButtons(){
  const active=manualWeather?mood:'auto'
  for(const el of all('[data-weather]'))el.setAttribute('aria-pressed',el.dataset.weather===active)
}
function resetTime(){
  chosenTime=shared=null
  manualWeather=false
  const url=new URL(location.href)
  for(const name of ['sky','t','h','view','preview'])url.searchParams.delete(name)
  history.replaceState(history.state,'',url)
}
for(const el of all('[data-weather]'))el.onclick=()=>{
  if(el.dataset.weather==='auto'){resetTime();weather(null)}
  else {manualWeather=true;weather(el.dataset.weather)}
}
function tick(){
  if(document.hidden||!place||play||disposeShare||chosenTime)return
  const now=calendar()
  if(now.stamp!==clock.stamp||now.hour!==clock.hour)weather(manualWeather?mood:null)
}
document.addEventListener('visibilitychange',tick)
setInterval(tick,30000)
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
  wake()
}
reduce.addEventListener('change',motion)
motion()
$('#plus').onclick=()=>scene?.zoom(.81)
$('#minus').onclick=()=>scene?.zoom(1.22)
$('#reset').onclick=()=>{rotate(false);scene?.reset()}
function highlight(area){
  marker.hidden=!!play||!(place==='overview'&&park[area])
  if(!marker.hidden){
    $('#landmark strong').textContent=heading(area)
    $('#landmark small').textContent=preview(area).first
  }
  for(const b of all('[data-enter]'))b.classList.toggle('lit',b.dataset.enter===area)
}
function prepareVisit(key,requiredMood){
  // Discard the previous scene's shared settings before applying a clue
  // or a recorded discovery. Leave its history entry intact for Back.
  if(shared){
    shared.view=null
    if(key!==place){chosenTime=shared=null;manualWeather=false}
  }
  if(requiredMood){manualWeather=true;mood=requiredMood}
}
function fly(key,i,{replace=false,state=null,requiredMood}={}){
  if(dialog.open)dialog.close()
  prepareVisit(key,requiredMood)
  const hash=key==='overview'?'':'#'+key+(i===undefined?'':'/'+i)
  const nextURL=location.pathname+searchFor(key,i)+hash
  history[replace||location.pathname+location.search+location.hash===nextURL?'replaceState':'pushState'](state,'',nextURL)
  render(key,i)
}
function choose(slot){
  if(quiet||dialog.open)return
  if(play){if(play.mode==='hunt'&&park[slot])play.check(slot);return}
  if(place==='overview'){
    if(park[slot])fly(slot)
    return
  }
  const row=glints().find(r=>r.pin===slots.indexOf(slot))
  if(row){discover(row);return}
  const poem=featured(slots.indexOf(slot))
  if(!poem)return
  fly(place,poem.index,{replace:true})
  read(poem.content.split('\n').findIndex(row=>row.includes(poem.first)))
}
pins.forEach((p,i)=>{
  p.onclick=()=>choose(slots[i])
  p.onpointerenter=p.onfocus=()=>scene?.emphasize(slots[i])
  p.onpointerleave=p.onblur=()=>scene?.emphasize(null)
})
function poster(retry=true){
  if(quiet)immerse(false)
  controller?.abort()
  scene?.dispose();scene=null
  document.body.classList.remove('crossing','departing')
  document.body.classList.add('flat')
  glints()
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
      mood:()=>mood,air:()=>air,quiet:()=>quiet,onSwap:paint,fail:()=>poster()
    },local.signal)
    if(local.signal.aborted){view.dispose();return}
    scene=view
    scene.rotate(rotating);scene.pause(dialog.open);recite()
    document.body.classList.remove('flat')
    glints()
    $('#loading').hidden=true;$('#poster').hidden=true;$('#pins').hidden=false
  }catch(e){
    if(!local.signal.aborted)poster(!/WebGL context/i.test(e.message))
  }
}
$('#retryModel').onclick=launch
window.addEventListener('pagehide',e=>{
  if(!e.persisted){controller?.abort();scene?.dispose()}
})

function recite(){
  if(!scene)return
  scene.recite(cue)
  if(shared?.view){
    scene.recall(shared.view)
    shared.view=null
  }
}
async function render(key,i,forcedMood){
  clearTimeout(discoveryTimer)
  seek=null
  const origin=place,full=key==='overview'
  place=key
  const p=inscription(full||i===undefined?preview(key):at(key,i)||at(key,0))
  index=p.index
  cue=verseScene(key,p)
  if(foundFocus){
    // Keep the poem's atmosphere but look toward the object that was touched.
    const focus=places[key].actions[foundFocus.pin][2]
    cue={...cue,focus,arc:focus[0]<0?-.15:.15}
    foundFocus=null
  }
  if(!play)picker.visited(key,p)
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
  trip=tripAt(place,index)
  tripControls()
  const switching=key!==origin&&!!scene&&!reduce.matches
  weather(forcedMood!==undefined?forcedMood:manualWeather?mood:null,switching)
  wake()
  glints()
  if(key===origin){recite();return}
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
      recite()
      document.body.classList.remove('crossing','departing')
      $('#loading').hidden=true
    }
  }catch{if(stamp===sequence){paint();poster()}}
  finally{clearTimeout(slow)}
}
async function restore(historyVisit=false){
  endStage(false)
  const {hash,href}=location
  if(shared){chosenTime=null;manualWeather=false}
  shared=readShare(location.search)
  if(shared){
    const {term,hour,preview}=shared
    chosenTime={term,hour,preview}
    mood=shared.mood
    manualWeather=true
  }
  const [,id,n]=/^#([a-z]+)(?:\/(\d+))?$/.exec(hash)||[]
  const key=Object.hasOwn(names,id)?id:'overview'
  const requested=n!==undefined?+n:historyVisit?history.state?.poem:undefined
  if((id&&key==='overview')||(requested!==undefined&&!at(key,requested)))await expand()
  if(location.href!==href)return
  if(dialog.open)dialog.close()
  const moved=redirects.get(id+'/'+(+n||0))
  if(moved)fly(moved.place,moved.index,{replace:true})
  else render(key,requested)
}
window.addEventListener('popstate',()=>restore(true))
$('#home').onclick=$('#backGarden').onclick=()=>fly('overview')
for(const [key,[label,title]] of Object.entries(names)){
  const b=button(label,()=>choose(key))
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
  if(play){
    // Do not let this same key dismiss the dialog we are returning to.
    if(e.key==='Escape'){e.preventDefault();play.exit()}
    return
  }
  if(quiet&&e.key==='Escape'){immerse(false);return}
  if(e.key==='Escape'&&place!=='overview')fly('overview')
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    if(trip){move(e.key==='ArrowRight'?1:-1);return}
    const keys=Object.keys(names),i=keys.indexOf(place),right=e.key==='ArrowRight'
    fly(keys[(i+(right?1:i<0?0:-1)+keys.length)%keys.length])
  }
})
function closeShare(){
  disposeShare?.()
  disposeShare=null
}
function show(part,title){
  closeShare()
  $('#moments').hidden=part!==destinations
  $('#share').hidden=true
  clearTimeout(discoveryTimer)
  endStage()
  previous(null)
  $('#browseRoutes').hidden=part!==destinations&&part!==journeys
  for(const node of [leaf,library,destinations,journeys,parlor])node.hidden=node!==part
  if(part!==leaf)leaf.replaceChildren()
  if(part!==parlor)parlor.replaceChildren()
  if(!dialog.open)returnTo=null
  $('#toList').hidden=part!==leaf||!returnTo
  $('#savePoem').hidden=true
  $('#poemSource').hidden=true
  $('#mapTitle').textContent=title
  dialog.dataset.page=part.id
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  scene?.pause(true)
  $('#dismiss').focus({preventScroll:true})
}
dialog.onclose=()=>{if(!dialog.open){closeShare();scene?.pause(false);tick();wake()}}
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
}
$('#dismiss').onclick=()=>dialog.close()
const journeys=$('#journeys')
const ref=id=>{const [key,i]=id.split('/');return at(key,Number(i))}
const identity=p=>book.aliases[address(p)]||address(p)
const selection=new Map(book.selection.map(id=>[book.aliases[id]||id,id]))
let trip,author,guideRequest
function tripAt(key,i){
  const id=history.state?.trail
  const trail=trails[id]
  if(!Number.isInteger(id)||!trail)return
  const offset=trail.stops.findIndex(([target])=>target===key+'/'+i)
  if(offset<0)return
  return {...trail,id,offset,progress:(offset+1)+' / '+trail.stops.length,last:offset===trail.stops.length-1}
}
function tripControls(){
  $('#atlas span').textContent=trip?trip.progress:'选景'
  $('#atlas').setAttribute('aria-label',trip?trip.title+'，行程 '+trip.progress:'四时十景')
  $('#another span').textContent=trip?trip.last?'收卷':'下一站':'换一首'
  $('#another i').innerHTML=icon(trip?'fold':'shuffle')
  document.body.classList.toggle('onTrail',!!trip)
  if(trip)$('.hint span').textContent=trip.title+' · '+trip.progress
}
function stop(id,n){
  const p=ref(trails[id].stops[n][0])
  fly(p.place,p.index,{state:{trail:id}})
}
function move(delta){
  const n=trip.offset+delta
  if(n===trip.stops.length){finish();return}
  if(n<0){itinerary(trip.id);return}
  stop(trip.id,n)
}
function finish(){
  history.replaceState(null,'')
  trip=null
  tripControls()
  $('.hint span').textContent='点景物 · 读诗词'
  if(dialog.open)dialog.close()
}
function routeRow(label,title,description,go){
  const row=button('',go)
  row.append(element('b',label),element('strong',title),element('span',description))
  return row
}
function allTrails(){
  show(journeys,'主题游园')
  $('#browseRoutes').textContent='四时十景'
  $('#browseRoutes').onclick=atlas
  journeys.replaceChildren()
  for(const [id,trail] of trails.entries()){
    const row=routeRow('一二三四五六'[id],trail.title,trail.lead,()=>itinerary(id))
    row.dataset.trail=id
    row.append(element('small',trail.stops.length+' 站'))
    journeys.append(row)
  }
}
async function itinerary(id){
  const trail=trails[id]
  show(journeys,trail.title)
  $('#browseRoutes').textContent='全部路线'
  $('#browseRoutes').onclick=allTrails
  journeys.replaceChildren(element('p',trail.lead))
  const loading=element('p','正在展卷…')
  loading.setAttribute('role','status')
  journeys.append(loading)
  await expand()
  if(!dialog.open||journeys.hidden||!loading.isConnected)return
  if(!pending){loading.replaceWith(button('诗集载入失败，点此重试',()=>itinerary(id)));return}
  loading.remove()
  for(const [n,[target,line]] of trail.stops.entries()){
    const p=ref(target)
    const row=routeRow(heading(p.place),line,p.author+' · '+verseTitle(p),()=>stop(id,n))
    row.dataset.stop=n
    const thumb=element('img','')
    thumb.alt=''
    thumb.src=models[p.place].thumb
    row.prepend(thumb)
    if(trip?.id===id&&trip.offset===n)row.setAttribute('aria-current','step')
    journeys.append(row)
  }
  const bar=element('div','')
  bar.className='trailActions'
  if(trip?.id===id){
    if(trip.offset)bar.append(button('上一站',()=>move(-1)))
    bar.append(button('退出路线',finish))
    if(!trip.last)bar.append(button('下一站',()=>move(1)))
  }else bar.append(button('从第一站出发',()=>stop(id,0)))
  journeys.append(bar)
}
function guidePanel(p){
  const id=selection.get(identity(p))
  if(!id)return
  const details=element('details',''),summary=element('summary','赏析')
  const body=element('div','')
  details.className='appreciation'
  details.append(summary,body)
  details.ontoggle=async()=>{
    if(!details.open||body.hasChildNodes())return
    body.textContent='正在展卷…'
    if(!guideRequest)guideRequest=fetch(book.guides).then(r=>{
      if(!r.ok)throw Error()
      return r.json()
    }).catch(()=>{guideRequest=null})
    const data=await guideRequest
    if(!details.isConnected)return
    if(!data){
      body.replaceChildren(button('赏析载入失败，点此重试',()=>{body.replaceChildren();details.ontoggle()}))
      return
    }
    const [text,gloss,translation,context,link]=data[id]
    body.replaceChildren()
    for(const [title,copy] of [['词句',gloss],['今译',translation],['背景',context],['赏读',text]]){
      if(copy)body.append(element('h4',title),element('p',copy))
    }
    if(link){
      const more=button('延伸阅读',async()=>{
        await expand()
        if(!more.isConnected)return
        const other=ref(link[0])
        if(!other){more.textContent='诗集载入失败，点此重试';return}
        history.pushState(null,'',location.pathname+'#'+link[0])
        render(other.place,other.index)
        read()
      })
      more.textContent+=' · '+link[1]
      body.append(more)
    }
    if(details.open&&details.isConnected)summary.scrollIntoView({block:'start'})
  }
  leaf.append(details)
}
function poetDirectory(){
  const panel=$('#authors')
  panel.hidden=section!=='poets'
  const directory=!panel.hidden&&!author
  library.classList.toggle('directory',directory)
  panel.replaceChildren()
  if(panel.hidden)return
  if(author){
    const back=button('全部诗人',()=>selectList('poets'))
    const bio=element('p',author[2])
    panel.append(back,element('strong',author[0]),bio)
  }else{
    for(const poet of poets){
      const [name,tagline]=poet
      const row=routeRow(name,tagline,'',()=>selectList('poets',poet))
      row.dataset.author=name
      row.lastChild.textContent=catalog.filter(p=>p.author.endsWith('·'+name)).length+' 首'
      panel.append(row)
    }
  }
}
function poetWorks(){
  const selected=author[3].map(ref).filter(Boolean)
  const included=new Set(selected.map(p=>p.content))
  return selected.concat(catalog.filter(p=>p.author.endsWith('·'+author[0])&&!included.has(p.content)))
}
function selectList(id,person){
  author=person
  section=id
  $('#filter').value=$('#genre').value=$('#query').value=''
  dialog.scrollTop=0
  list()
  if(id==='poets')$('#books [data-list=poets]').focus({preventScroll:true})
}

$('#atlas').onclick=()=>trip?itinerary(trip.id):atlas()
function atlas(){
  $('#browseRoutes').textContent='主题游园'
  $('#browseRoutes').onclick=allTrails
  for(const el of destinations.children){
    const key=el.dataset.destination
    el.firstChild.style.backgroundImage='url('+models[key].thumb+')'
    if(key!=='guanshan')el.querySelector('small').textContent=preview(key).first
  }
  show(destinations,'四时十景')
}
function pinReading(){
  if(location.hash==='#'+place)history.replaceState(null,'',location.pathname+searchFor(place,index)+'#'+place+'/'+index)
}
function saveState(){
  const saved=log.has(current()),el=$('#savePoem')
  el.hidden=false
  el.setAttribute('aria-pressed',String(saved))
  el.title=saved?'取消收藏':'收藏这首诗'
  el.setAttribute('aria-label',el.title)
  el.querySelector('span').textContent=saved?'已收藏':'收藏'
}
$('#savePoem').onclick=()=>{log.toggle(current());saveState()}
function read(line,back=null){
  pinReading()
  const p=current()
  const quote=trip?.stops[trip.offset][1]
  show(leaf,heading(place)+(p.volume?' · '+p.volume:''))
  previous(back)
  log.read(p)
  saveState()
  $('#share').hidden=false
  $('#share').onclick=()=>{
    page('分享诗笺',()=>read(line,back))
    const today=calendar()
    disposeShare=postcard(tools,{
      poem:p,air,clock:{...today,term:clock.term,hour:clock.hour,simulated:clock.term!==today.term},
      seal:$('#title b').textContent,still:models[place].still,
      getScene:()=>document.body.classList.contains('crossing')?null:scene,
      link:view=>shareURL(location.href,address(p),air,view,chosenTime?.preview)
    })
  }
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
    if(quote&&s.includes(quote)){
      for(const span of row.children)if(span.textContent.includes(quote))span.className='marked'
    }
    poem.append(row)
  })
  if(trip){
    const link=button(trip.title+' · '+trip.progress,()=>itinerary(trip.id))
    link.className='trailLink'
    leaf.prepend(link)
  }
  leaf.append(poem)
  const id=address(p)
  const find=cabinet.data.finds.find(f=>f.id===id)
  if(find){
    const seal=button('',()=>shelf(3))
    seal.className='finding'
    seal.append(make('span',find.day+' · '+skies[find.mood]),make('b','偶得','vermillion'))
    leaf.append(seal)
  }
  const annotation=cabinet.note(id)
  if(annotation)leaf.append(make('p',annotation,'annotation'))
  const collect=button('入册 · 摘句 · 批注',()=>edit(p,()=>read(line,back)))
  collect.className='collect'
  leaf.append(collect)
  guidePanel(p)
  if(p.file){
    const a=$('#poemSource')
    a.href=p.kind==='晋诗'||p.file==='小池'?'https://zh.wikisource.org/zh-hans/'+p.file:
      'https://github.com/chinese-poetry/chinese-poetry/blob/'+book.revision+'/'+(p.kind==='宋词'?'宋词':'全唐诗')+'/'+p.file
    a.hidden=false
  }
  const bar=element('div','')
  bar.className='paperActions'
  bar.append(trip?button(trip.last?'收卷':'下一站',()=>move(1)):button('换一首',()=>another(true)),button('接下句',quiz),button('回到园景',()=>dialog.close()))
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
  previous(menu)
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
    const next=trip?button(trip.last?'收卷':'下一站',()=>move(1)):button('下一题',()=>another(false,true))
    status.after(next)
    next.focus({preventScroll:true})
  }))
  leaf.replaceChildren(element('small',p.author+'《'+verseTitle(p)+'》'),element('h3',p.first+(p.punctuation||'，')),choices,status,button('读全诗',()=>read()))
}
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
  }else fly(place,next,{replace:true})
}
$('#another').onclick=()=>trip?move(1):another()
function list(reset=true){
  if(reset)limit=20
  const query=$('#query').value
  const type=$('#genre').value,filter=$('#filter').value
  const personal=section==='saved'||section==='recent'
  $('#mapTitle').textContent=!personal&&filter==='dongli'?'山水田园诗':'诗集'
  for(const tab of all('[data-list]'))tab.setAttribute('aria-pressed',tab.dataset.list===section)
  $('#mine').hidden=section!=='saved'
  poetDirectory()
  if(section==='poets'&&!author)return
  let source=section==='poets'?poetWorks():
    section==='choice'?book.selection.map(ref).filter(Boolean):
    personal?log.rows(section,at):
    volumes.includes(filter)?collections.guanshan:collections[filter]||catalog
  if(section==='all'&&!filter&&/^(山水田园诗?|田园|归隐|隐逸)$/.test(normalize(query))){
    const included=new Set(collections.dongli.map(p=>p.content))
    source=collections.dongli.concat(source.filter(p=>!included.has(p.content)))
  }
  const total=source.length
  if(filter)source=source.filter(p=>p.place===filter||p.volume===filter)
  const rows=findPoems(source,query,type,filter)
  const message=section==='saved'?'打开诗笺，点「收藏」留下喜欢的诗。':'读过的诗会留在这里。'
  $('#count').textContent=rows.length?'共 '+rows.length+' 首':
    personal&&!total?message:'没有找到，换个诗名或诗句试试。'
  $('#topics').hidden=section!=='all'||!!filter||!!type||!!query
  $('#sources').hidden=personal
  $('#localNote').hidden=!personal
  $('#localNote').textContent=(section==='recent'?'只记录最近读过的 50 首。':'')+
    (log.persistent?'仅保存在此浏览器。':'浏览器存储不可用，记录只保留到本页关闭。')
  $('#clearRecent').hidden=section!=='recent'||!total
  $('#clearRecent').textContent='清空足迹'
  const shelf=$('#shelf')
  shelf.replaceChildren()
  for(const p of rows.slice(0,limit)){
    const link=button('',()=>{
      returnTo={top:dialog.scrollTop,id:p.place+'/'+p.index}
      history.pushState(null,'',location.pathname+'#'+p.place+'/'+p.index)
      render(p.place,p.index)
      read()
    })
    link.dataset.poem=p.place+'/'+p.index
    link.append(element('strong',verseTitle(p)),element('small',p.author+' · '+(p.volume||heading(p.place))),element('span',p.first+(p.punctuation||'，')+p.second+'。'))
    shelf.append(link)
  }
  $('#more').hidden=rows.length<=limit
}
$('#toList').onclick=()=>{
  const {top,id}=returnTo
  show(library,'诗集')
  list(false)
  dialog.scrollTop=top
  const focus=all('[data-poem]').find(el=>el.dataset.poem===id)
  ;(focus||$('#query')).focus({preventScroll:true})
}
for(const term of ['明月','思乡','送别','归隐','田园','风雪']){
  $('#topics').append(button(term,()=>{$('#query').value=term;list();$('#query').focus()}))
}
for(const tab of all('[data-list]'))tab.onclick=()=>selectList(tab.dataset.list)
$('#clearRecent').onclick=e=>{
  if(e.currentTarget.textContent==='确认清空'){log.clear();list()}
  else e.currentTarget.textContent='确认清空'
}
$('#clearRecent').onblur=e=>e.currentTarget.textContent='清空足迹'
$('#query').oninput=$('#filter').onchange=$('#genre').onchange=()=>list()
$('#more').onclick=()=>{limit+=20;list(false)}
$('#help').onclick=async()=>{
  if(section!=='all')$('#query').value=$('#genre').value=$('#filter').value=''
  section='all'
  author=null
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
// The same dialog holds reading, games and the personal collection.
const parlor=$('#parlor')
const cabinet=createCabinet(storage,log,book.aliases)
let play=null,seek=null,discoveryTimer,foundFocus
function make(tag,text='',style=''){
  const el=element(tag,text)
  if(style)el.className=style
  return el
}
function previous(fn){
  $('#up').hidden=!fn
  $('#up').onclick=fn||null
  if(fn)$('#toList').hidden=true
}
function page(title,back){
  show(parlor,title)
  previous(back)
  parlor.replaceChildren()
}
async function ready(retry){
  const wait=element('p','正在展卷…')
  parlor.append(wait)
  await expand()
  if(!wait.isConnected||parlor.hidden||!dialog.open)return false
  if(!pending){wait.replaceWith(button('诗集载入失败，点此重试',retry));return false}
  wait.remove()
  return true
}
function openPoem(p,back,line,row){
  endStage(false)
  prepareVisit(p.place,row?.mood)
  history.pushState(null,'',location.pathname+searchFor(p.place,p.index)+'#'+address(p))
  render(p.place,p.index)
  read(line,back)
}
function stage(row,mode,check,exit){
  const area=$('#riddle')
  const base=play?{place:play.place,index:play.index,mood:play.mood,manualWeather:play.manualWeather}:{place,index,mood,manualWeather}
  play={mode,check,exit,...base}
  document.body.dataset.play=mode
  area.replaceChildren()
  area.hidden=false
  if(dialog.open)dialog.close()
  render(mode==='hunt'?'overview':row.place,mode==='hunt'?0:row.index,mode==='hunt'?'sun':row.mood)
  return area
}
function endStage(restore=true){
  if(!play)return
  const previous=play
  play=null
  $('#riddle').hidden=true
  $('#riddle').replaceChildren()
  delete document.body.dataset.play
  manualWeather=previous.manualWeather
  if(restore)render(previous.place,previous.index,previous.manualWeather?previous.mood:null)
}
function visit(row,found,back){
  if(found){openPoem(ref(row.id),back,undefined,{mood:found.mood});return}
  const target=collections[row.place].find(p=>p.index!==row.index&&p.volume===ref(row.id).volume)
  fly(row.place,target.index,{requiredMood:row.mood})
  seek=row
  glints()
}
function glints(){
  const now=new Date()
  if(chosenTime){
    now.setHours(clock.hour*2)
    now.setMonth(Math.floor(clock.term/2),15)
  }
  const active=hiddenPoems.filter(r=>!trip&&!play&&r.place===place&&encounter(r,mood,now,seasonOf(clock.term))
    &&!cabinet.data.finds.some(f=>f.id===r.id)
    &&(!current().volume||r.index%2===index%2)
    &&(!seek||seek===r)
    &&(manualWeather||r.index===featured(r.pin)?.index||!['guanshan','dongli'].includes(r.place)
      ||(r.time==='dusk'&&now.getHours()>=17&&now.getHours()<19)))
  for(const [n,pin] of pins.entries()){
    const row=active.find(r=>r.pin===n)
    const poem=featured(n)
    pin.classList.toggle('gleam',!!row)
    const label=row?row.subject+' · 寻诗':place!=='overview'&&poem?verseTitle(poem):''
    pin.firstChild.textContent=label
    pin.setAttribute('aria-label',row?label:'读《'+label+'》')
  }
  const hint=$('#seekHint')
  const clue=active[0]
  hint.hidden=!clue||(!seek&&!document.body.classList.contains('flat'))
  hint.textContent=clue?clue.clue:''
  const flat=document.body.classList.contains('flat')
  hint.disabled=!flat
  hint.onclick=()=>flat&&clue&&choose(slots[clue.pin])
  return active
}
async function discover(row){
  const stamp=sequence,old=index
  if(!ref(row.id))await expand()
  if(stamp!==sequence||old!==index||dialog.open||!glints().includes(row))return
  const p=ref(row.id)
  if(!p){
    const hint=$('#seekHint')
    hint.hidden=hint.disabled=false
    hint.textContent='诗集载入失败，点此重试'
    hint.onclick=()=>discover(row)
    return
  }
  cabinet.find(row.id,mood)
  const guided=!!seek
  const original=manualWeather
  manualWeather=true
  foundFocus=row
  fly(place,row.index,{replace:true})
  manualWeather=original
  weatherButtons()
  $('.hint span').textContent='偶得一诗 · 已收入拾遗'
  const reveal=()=>{
    if(dialog.open||sequence!==stamp||index!==row.index)return
    $('.hint span').textContent='点景物 · 读诗词'
    read(p.content.split('\n').findIndex(s=>s.includes(p.first)),guided?()=>shelf(3):null)
  }
  if(reduce.matches)reveal()
  else discoveryTimer=setTimeout(reveal,1050)
}
const tools={panel:parlor,page,make,button,ready,ref,heading,title:verseTitle,openPoem}
$('#moments').onclick=()=>seasonalPicker(tools,clock,selection=>{
  resetTime()
  if(selection)chosenTime={...selection,preview:true}
  weather(null)
  dialog.close()
},atlas)
const {shelf,edit}=studio({...tools,cabinet,models,visit,library:()=>{
  show(library,'诗集')
  selectList('saved')
}})
const menu=games({...tools,quiz,shelf,selected:()=>book.selection.map(ref).filter(Boolean),catalog:()=>catalog,stage})
$('#quiz').onclick=menu
$('#studio').onclick=()=>shelf()
$('#album').onclick=()=>shelf(3)


restore()
