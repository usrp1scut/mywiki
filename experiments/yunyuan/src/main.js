import {external} from './resources.js'
import {views as places,keys,landmarks,slots,toolKey} from './places.mjs'
import {tools} from '../../../src/components/Toolbox/catalog.js'
import {startScene} from './scene.js'
import {countLabel} from './knowledge.mjs'
import {gameTitles} from './play.js'
import {drawSky} from './sky.js'
import {assess,trials} from './logic.mjs'
import {icon} from './icons.js'
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const modelData=JSON.parse($('#landscapes').textContent)
modelData.network={...modelData.network,model:$('#geometry').textContent}
const poster=$('#poster img'),bridgePoster=poster.dataset.src
$('#landscapes').remove();$('#geometry').remove()
const plan=$('#map')
const labels={},counts=new Map()
let locatedTool
function clearLocation(){
  if(locatedTool){scene?.emphasize(null);locatedTool=null}
  for(const pin of $$('.located')){
    pin.classList.remove('located')
    delete pin.dataset.note
    pin.firstChild.textContent=labels[pin.dataset.pin]
    pin.setAttribute('aria-label',pin.firstChild.textContent)
  }
}
export function locate(slot,item){
  clearLocation()
  if(item.tool){
    locatedTool=toolKey(item.tool)
    scene?.emphasize(locatedTool)
    return
  }
  const pin=$('[data-pin="'+(slot||'notes')+'"]')
  pin.dataset.note=item.id
  pin.classList.add('located')
  pin.firstChild.textContent=item.title+'  ›'
  pin.setAttribute('aria-label','阅读'+item.title)
}
let liveActivity
export function effect(state){
  liveActivity=state
  if(state?.letter&&scene&&!reduced.matches)scene.send(()=>{})
  scene?.effect(state,steps)
}
export function populatePins(index){
  for(const item of Object.values(places))for(const [,key] of item.actions)counts.set(key,countLabel(key,index))
  refreshLabels()
  markScene(false)
}
function refreshLabels(){
  for(const [i,name] of slots.entries()){
    const [label,key]=places[place].actions[i]||[]
    labels[name]=[label,counts.get(key)].filter(Boolean).join(' · ')
  }
}
const symbols={
  network:['book','calc','letter'],systems:['page','boxes','person'],cloud:['layers','boxes','star'],
  data:['book','scroll','layers','boxes'],delivery:['book','layers','boxes','page'],platform:['star','boxes','layers'],
  tools:['boxes','tool','external'],life:['book','scroll','shuffle'],weekly:['letter','book','scroll'],about:['person','star','book']
}
function preview(key){
  const src=modelData[key].still||bridgePoster
  return external(src)?src:'data:image/jpeg;base64,'+src
}
let place,swapId=0,steps=5,launch,starting,slow
const title=$('#title h1')
const homeTitle=document.title
export function sceneTitle(key){
  return key==='overview'
    ?homeTitle:places[key].title+' · 咫尺云园 | Jacob’s Wiki'
}
function inscription(key){
  const info=places[key]
  title.textContent=info.title
  $('#title b').textContent=info.seal
  const split=info.poem.split('，')
  $$('.poem span').forEach((node,i)=>node.textContent=split[i])
}
function caption(key){
  const info=places[key]
  clearLocation()
  refreshLabels()
  const full=key==='overview'
  $('#walk').hidden=!full
  $('#actions').hidden=$('#backGarden').hidden=$('#play').hidden=full
  if(!full){
    $('#play span').textContent=gameTitles[key]
    $('#play').setAttribute('aria-label','游艺 · '+gameTitles[key])
  }
  if(!scene||reduced.matches)inscription(key)
  $('#actions').setAttribute('aria-label',info.title)
  document.title=sceneTitle(key)
  document.body.dataset.place=key
  $('#floors').hidden=key!=='cloud'
  $('.hint span').textContent=full?'点选园景 · 拖动环视':key==='tools'?'点活字使用工具 · 朱红需联网':matchMedia('(pointer:coarse)').matches?'滑动旋转 · 双指缩放':'拖动环视 · 滚轮缩放'
  for(const [i,name] of slots.entries()){
    const action=info.actions[i],btn=$('[data-go="'+name+'"]')
    const pin=$('[data-pin="'+name+'"]')

    btn.hidden=!action
    pin.hidden=!action||key==='tools'
    if(action){
      btn.innerHTML=icon(symbols[key][i])
      btn.append(action[0])
    }
    pin.classList.remove('hovered','linked')
  }
  for(const item of $$('[data-destination]'))item.setAttribute('aria-current',item.dataset.destination===key?'true':'false')
  if(!$('#poster').hidden)poster.src=preview(key)
  poster.alt=info.title+'三维园景'
  markScene(false)
}
const badge=$('#landmark')
let highlighted
function highlightLandmark(key){
  if(key===highlighted)return
  highlighted=key
  for(const b of $$('[data-enter]'))b.classList.toggle('lit',key===b.dataset.enter)
  badge.hidden=!key
  if(key){
    badge.querySelector('strong').textContent=places[key].title
    badge.querySelector('small').textContent=places[key].category
  }
}
function tooltip(area,e){
  if(place==='overview'&&!showing&&e&&area&&Object.hasOwn(landmarks,area)){
    highlightLandmark(area)
    return
  }
  highlightLandmark(null)
  const tip=$('#tileTip')
  const item=tools.find(tool=>toolKey(tool.id)===area)
  tip.hidden=!item||!e||showing
  if(!tip.hidden){
    tip.textContent=item.title+(item.online?' · 联网':'')
    tip.style.left=Math.min(innerWidth-112,Math.max(112,e.clientX))+'px'
    tip.style.top=(e.clientY-18)+'px'
  }
}
export function goGarden(key){
  if(place===key)return
  const depart=place==='overview'&&scene&&!reduced.matches&&!showing
  place=key;tooltip()
  const stamp=++swapId
  caption(key)
  if(!scene){
    if(starting||!$('#retryModel').hidden)launch()
    return
  }
  clearTimeout(slow)
  slow=setTimeout(()=>{$('#loading').hidden=false},650)
  document.body.classList.toggle('departing',!!depart)
  document.body.classList.add('crossing')
  scene.switchTo(key,depart).then(()=>{
    if(stamp===swapId&&!reduced.matches)inscription(key)
    if(stamp===swapId&&locatedTool)scene?.emphasize(locatedTool)
    if(stamp===swapId&&liveActivity)scene?.effect(liveActivity,steps)
    requestAnimationFrame(()=>{
      if(stamp!==swapId)return
      clearTimeout(slow)
      $('#loading').hidden=true
      document.body.classList.remove('crossing','departing')
    })
  }).catch(()=>{if(stamp===swapId)fallback(true)})
}
function prepareTour(navigate){
  function next(delta){
    const index=keys.indexOf(place)
    navigate(index<0?keys[delta>0?0:keys.length-1]:keys[(index+delta+keys.length)%keys.length])
  }
  for(const [key,[label]] of Object.entries(landmarks)){
    const b=document.createElement('button')
    b.dataset.enter=key
    b.textContent=label
    b.setAttribute('aria-label',label+' · '+places[key].title)
    b.onclick=()=>navigate(key)
    function point(area){
      if(place!=='overview'||showing||!scene)return
      highlightLandmark(area)
      scene.emphasize(area)
    }
    b.onpointerenter=e=>{if(e.pointerType==='mouse')point(key)}
    b.onfocus=()=>{if(b.matches(':focus-visible'))point(key)}
    b.onblur=b.onpointerleave=()=>point(null)
    $('#walk').append(b)
  }
  $('#nextGarden').onclick=()=>next(1)
  $('#prevGarden').onclick=()=>next(-1)
  for(const key of keys){
    const {title,category}=places[key]
    const btn=document.createElement('button')
    btn.dataset.destination=key
    btn.innerHTML='<i></i><strong></strong><small></small>'
    btn.querySelector('strong').textContent=title
    btn.querySelector('small').textContent=category
    btn.onclick=()=>{plan.close();navigate(key)}
    $('#destinations').append(btn)
  }
  function openMap(site){
    clearLocation()
    const links=$('#siteLinks')
    if(links){
      links.hidden=!site
      $('#destinations').hidden=site
      $('#siteTab').setAttribute('aria-pressed',site)
      $('#scenesTab').setAttribute('aria-pressed',!site)
    }
    if(!site)for(const item of $$('[data-destination]')){
      const thumb=item.querySelector('i')
      const key=item.dataset.destination
      if(!thumb.style.backgroundImage)thumb.style.backgroundImage='url('+(modelData[key].thumb||preview(key))+')'
    }
    if(!plan.open){
      plan.showModal()
      const focus=site?$('#siteTab'):$('[data-destination="'+place+'"]')||$('[data-destination]')
      focus.focus({preventScroll:true})
      rest()
    }
    plan.scrollTop=0
  }
  $('#atlas').onclick=()=>openMap(false)
  if($('#siteMenu')){
    $('#siteMenu').onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      openMap(true)
    }
    $('#siteTab').onclick=()=>openMap(true)
    $('#scenesTab').onclick=()=>openMap(false)
  }
  $('#dismiss').onclick=()=>plan.close()
  plan.onclick=e=>{
    if(e.target===plan&&(e.offsetX<0||e.offsetX>plan.clientWidth||e.offsetY<0||e.offsetY>plan.clientHeight))plan.close()
  }
  plan.onclose=rest
  $('#floors').onclick=()=>{
    steps=steps===7?3:steps+1
    $('#floors').textContent='零一二三四五六七'[steps]+'层'
    $('#floors').setAttribute('aria-label','切换叠阁层数，当前'+steps+'层')
    scene?.levels(steps)
  }
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||showing||plan.open||e.target.matches('input,textarea,select'))return
    if(e.key==='Escape'&&!e.repeat){
      clearLocation()
      if(place!=='overview')navigate('overview')
    }
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      if(!e.repeat)next(e.key==='ArrowLeft'?-1:1)
    }
  })
}
let scene,rotation=false,mood='sun',selected=null,showing=false,activeTrial=null
export function markScene(panel,area=null,label=''){
  if(panel)clearLocation()
  selected=area;showing=panel
  tooltip()
  for(const btn of $$('[data-pin]')){
    const name=btn.dataset.pin
    const active=area==='catalog'?!!label[name]
      :place==='overview'?!!landmarks[area]&&name===(area==='tools'?'calc':'notes'):area===name
    btn.classList.toggle('active',active)
    btn.firstChild.textContent=active&&label?(area==='catalog'?label[name]:label):labels[name]
    btn.setAttribute('aria-label',btn.firstChild.textContent)
  }
  scene?.panel(showing,selected)
}
function paint(){drawSky($('#sky'),mood)}
function rotate(enabled){
  rotation=enabled&&!reduced.matches
  $('#rotate').setAttribute('aria-pressed',rotation)
  scene?.rotate(rotation)
}
function rest(){
  scene?.pause(plan.open||getComputedStyle($('#stage')).visibility==='hidden')
}
function fallback(retry=false){
  clearTimeout(slow)
  document.body.classList.remove('crossing','departing')
  $('#retryModel').hidden=!retry
  scene?.dispose();scene=null
  tooltip();inscription(place);poster.src=preview(place)
  document.body.classList.add('flat')
  $('#pins').hidden=false;$('#poster').hidden=false;$('#loading').hidden=true
  activeTrial?.()
}
export async function initGarden(open,navigate,first){
  prepareTour(navigate)
  goGarden(first)
  paint()
  const viewport=window.visualViewport
  if(viewport){
    const size=()=>{
      document.body.style.setProperty('--available',viewport.height+'px')
      document.body.style.setProperty('--offset',viewport.offsetTop+'px')
      document.body.classList.toggle('keyboard',innerHeight-viewport.height>120&&viewport.scale===1)
    }
    viewport.addEventListener('resize',size)
    viewport.addEventListener('scroll',size)
    size()
  }
  let timer
  window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(paint,120)})
  const motion=()=>{if(reduced.matches)rotate(false);$('#rotate').hidden=reduced.matches}
  motion();reduced.addEventListener('change',motion)
  for(const b of $$('[data-weather]'))b.onclick=()=>{
    mood=b.dataset.weather
    document.body.dataset.mood=mood
    for(const other of $$('[data-weather]'))other.setAttribute('aria-pressed',b===other)
    paint();scene?.theme(mood)
  }
  $('#rotate').onclick=()=>rotate(!rotation)
  $('#reset').onclick=()=>{clearLocation();rotate(false);scene?.reset()}
  $('#minus').onclick=()=>scene?.zoom(1.22)
  $('#plus').onclick=()=>scene?.zoom(.81)
  for(const b of $$('[data-pin]')){
    b.onclick=()=>open(b.dataset.pin,b.dataset.note)
    b.onpointerenter=b.onfocus=()=>{if(!showing)scene?.emphasize(b.dataset.pin)}
    b.onpointerleave=b.onblur=()=>scene?.emphasize(null)
  }
  for(const b of $$('[data-go]')){
    const pin=$('[data-pin="'+b.dataset.go+'"]')
    b.onclick=()=>open(b.dataset.go)
    b.onpointerenter=e=>{if(e.pointerType==='mouse'){pin.classList.add('linked');scene?.emphasize(b.dataset.go)}}
    b.onfocus=()=>{if(b.matches(':focus-visible')){pin.classList.add('linked');scene?.emphasize(b.dataset.go)}}
    b.onpointerleave=b.onblur=()=>{pin.classList.remove('linked');scene?.emphasize(null)}
  }
  const observer=new MutationObserver(rest)
  observer.observe(document.body,{attributes:true,attributeFilter:['class']})
  window.addEventListener('resize',rest)
  window.addEventListener('pagehide',e=>{
    if(!e.persisted){starting?.abort();scene?.dispose();observer.disconnect()}
  })
  launch=async()=>{
    starting?.abort()
    const ticket=starting=new AbortController()
    $('#loading').hidden=false
    $('#retryModel').hidden=true
    try{
      const view=await startScene($('#stage'),key=>modelData[key].model,
        {place:()=>place,open,tooltip,mood:()=>mood,fail:()=>fallback(true)},ticket.signal)
      if(ticket.signal.aborted){view.dispose();return}
      scene=view
      scene.levels(steps)
      if(liveActivity)scene.effect(liveActivity,steps)
      if(locatedTool)scene.emphasize(locatedTool)
      document.body.classList.remove('flat')
      $('#poster').hidden=true
      $('#loading').hidden=true;$('#pins').hidden=false
      scene.panel(showing,selected);scene.rotate(rotation)
      rest()
    }catch(e){
      if(ticket.signal.aborted)return
      console.warn('静态导览',e)
      fallback(!/WebGL context/i.test(e.message))
    }finally{if(ticket===starting)starting=null}
  }
  $('#retryModel').onclick=launch
  await launch()
}
let round=0,won=false
export function cancelTrial(){
  activeTrial=null;scene?.cancel()
}
export function trial(article){
  const task=trials[round],last=round===trials.length-1
  article.innerHTML='<h1>飞桥传信</h1><p>第 '+(round+1)+' 封 / 共 3 封</p>'+
    '<p>寄信地址为 <strong>'+task.from+'</strong>。选出同一子网中可以收信的另一台主机。</p>'+
    '<div class="choices">'+task.choices.map(ip=>'<button class="choice" data-ip="'+ip+'">'+icon('letter')+ip+'</button>').join('')+'</div>'+
    '<div id="message" role="status"></div><div id="next"></div>'+
    '<p><a href="#calc">子网计算</a>　<a href="#subnet">查阅笔记</a></p>'
  const say=text=>$('#message').textContent=text
  const disable=()=>{for(const el of $$('.choice'))el.disabled=true}
  function complete(){
    activeTrial=null;won=true;disable()
    say(last?'三封信都已送达。':'信已送到听澜亭。'+assess(task.from,task.choices.find(ip=>assess(task.from,ip).ok)).explanation)
    const next=document.createElement('button')
    next.textContent=last?'再玩一次':'下一封信'
    next.onclick=()=>{round=(round+1)%trials.length;won=false;trial(article);article.scrollTop=0}
    $('#next').append(next)
  }
  if(won)complete()
  for(const el of $$('.choice'))el.onclick=()=>{
    const result=assess(task.from,el.dataset.ip)
    if(!result.ok){say(result.explanation+'再选一次。');return}
    disable()
    if(!scene||reduced.matches){complete();return}
    say('地址正确，信号正在过桥…')
    activeTrial=complete
    scene.send(complete)
  }
}
