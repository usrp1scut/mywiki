import {sheet} from './sheet.js'
import {external as isURL,resource} from './resources.js'
import {views as places,parseRoute,address,slots} from './places.mjs'
import {destination} from './knowledge.mjs'
import {past,travelButton,attachReader} from './reading.js'
import {gameTitles,play} from './play.js'
import {populatePins,effect,locate} from './main.js'
import {quiz} from './quiz.js'
import {goGarden,initGarden,markScene,trial,cancelTrial,sceneTitle} from './main.js'
import {tools} from '../../../src/components/Toolbox/catalog.js'
import {calculateSubnet} from '../../../src/components/Toolbox/logic.mjs'
import {icon} from './icons.js'
import {makeIndex,splitWords,lookup,rank,snippet,bodyHit} from './lookup.mjs'

const $=s=>document.querySelector(s)
const integrated=document.documentElement.dataset.wiki==='true'
const term=$('#term'),items=$('#items'),topic=$('#topic'),quick=$('#quick')
const desk=$('#desk'),reader=$('#reader'),article=$('article')
const buttons=[...document.querySelectorAll('[data-type]')]
const panel=$('#panel'),list=$('#list'),body=document.body
let current=parseRoute(here())[0],scopes={},group=''
const classification=item=>item.tool?'tools':item.kind?'posts':'notes'
const online=new Set(tools.filter(t=>t.online).map(t=>t.id))
function included(item){
  if(!group)return true
  if(group==='local'||group==='online')return item.tool&&online.has(item.tool)===(group==='online')
  if(group==='cheats')return item.cheat
  if(group==='featured')return item.featured
  return item.kind===group||item.skill===group
}
function anchorSlot(item){
  if(current==='overview')return destination(item).place
  if(!group&&item&&destination(item).place===current&&destination(item).slot)return destination(item).slot
  const actions=places[current].actions
  let pos=actions.findIndex(([,key])=>key===(group||item?.skill||item?.kind))
  if(current==='weekly'&&item?.kind==='weekly'&&!group)pos=0
  if(current==='tools'&&item?.tool&&!group)pos=online.has(item.tool)?2:1
  if(current==='about'&&item?.featured)pos=2
  return slots[pos]||(item?.tool?'calc':'notes')
}
const node=(tag,value,cls)=>{
  const el=document.createElement(tag)
  if(value!=null)el.textContent=value
  if(cls)el.className=cls
  return el
}
const external=a=>{a.target='_blank';a.rel='noopener noreferrer'}
function svg(id,cls){
  const tmp=node('div')
  tmp.innerHTML=icon(id)
  if(cls)tmp.firstChild.classList.add(cls)
  return tmp.firstChild
}
for(const el of document.querySelectorAll('[data-icon]'))el.append(svg(el.dataset.icon))
if(!/Mac|iPhone|iPad/.test(navigator.platform))$('#shortcut').textContent='Ctrl K'
let data,index,byId,type='all',wanted=[],matches=[],answer,active=-1,limit=18,lastRow
let draft='192.168.1.42/26',pattern
function highlight(container,text,match=pattern){
  if(!match){container.append(text);return}
  for(const [i,part] of text.split(match).entries()){
    if(part)container.append(i%2?node('mark',part):part)
  }
}
function makePattern(words){
  if(!words.length)return null
  return new RegExp('('+[...words].sort((a,b)=>b.length-a.length).map(t=>t.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')','gi')
}
function row(item){
  const link=node('a',null,'result')
  link.href='#'+item.id
  link.dataset.id=item.id
  const text=node('span',null,'copy'),heading=node('b'),detail=node('small')
  highlight(heading,item.title)
  if(item.date)detail.append(item.date+' · ')
  highlight(detail,snippet(item,wanted))
  text.append(heading,detail)
  const iconName=item.id==='calc'?'calc':item.tool?'tool':'page'
  link.append(svg(iconName),text,node('span',item.tool?'工具':item.group,'kind'),svg('next','tail'))
  const line=node('div',null,'entry')
  line.append(link)
  if(!group&&activeId!=='network')line.append(travelButton(item,jump))
  return line
}
function showMore(){
  const frag=document.createDocumentFragment()
  for(const item of matches.slice(items.childElementCount,limit))frag.append(row(item))
  items.append(frag)
  $('#more').hidden=matches.length<=limit
}
// Titles, excerpts and quick lookups are available on first paint. Only an
// actual text query needs the full corpus. Keep the current query live as it loads.
let searching=false
async function fulltext(){
  if(searching)return
  searching=true
  try{
    const text=await (await resource(data.fulltext)).json()
    for(const entry of index)if(!entry.tool){
      entry.text=text[entry.id]
      entry.body=(entry.text+' '+entry.description).normalize('NFKC').toLowerCase()
    }
    delete data.fulltext
    if(panel.hidden||desk.hidden||!term.value.trim())return
    const focused=document.activeElement.closest('.result')?.dataset.id
    const selected=matches[active]?.id
    const y=list.scrollTop
    find(false)
    if(focused)Array.from(items.querySelectorAll('.result')).find(a=>a.dataset.id===focused)?.focus({preventScroll:true})
    if(selected){
      active=matches.slice(0,limit).findIndex(m=>m.id===selected)
      if(active>=0){items.children[active].querySelector('a').classList.add('active');signal(active)}
    }
    list.scrollTop=y
  }catch{
    if(!panel.hidden&&!desk.hidden&&term.value.trim()){
      const retry=node('button','正文未载入，重试全文检索')
      retry.onclick=()=>find(false)
      $('#count').replaceChildren(retry)
    }
  }finally{searching=false}
}
function find(reset=true){
  const value=term.value.trim()
  wanted=splitWords(value)
  answer=lookup(value,data)
  pattern=makePattern(wanted)
  const all=rank(index,wanted,answer?.id).filter(item=>included(item)&&(!topic.value||item.group===topic.value||(topic.value==='网络'&&item.skill==='networking')))
  for(const btn of buttons){
    const key=btn.dataset.type
    if(key!=='all')btn.querySelector('span').textContent=all.filter(item=>classification(item)===key).length
    btn.setAttribute('aria-pressed',key===type)
  }
  matches=all.filter(item=>type==='all'||type===classification(item))
  $('#scope').hidden=!group
  if(group)$('#scope span').textContent=scopes[group]+' · '+matches.length+' 项'
  $('.controls').hidden=!!group
  const systems=$('#systemBranches')
  systems.hidden=!['linux','misc'].includes(group)
  if(!systems.hidden)for(const b of systems.children)b.setAttribute('aria-pressed',b.dataset.section===group)
  const net=(activeId==='network'&&topic.value==='网络'&&type==='notes')||['dns-vpn','nginx'].includes(group)
  $('#netBranches').hidden=!net
  if(net)for(const b of $('#netBranches').children)b.setAttribute('aria-pressed',b.dataset.network===activeId)
  active=-1
  quick.replaceChildren()
  quick.hidden=!answer||matches[0]?.id!==answer.id
  panel.classList.toggle('instant',!quick.hidden&&matches.length===1)
  if(!quick.hidden){
    const link=node('a',answer.id==='calc'?'打开子网计算器':'查看完整对照表')
    link.href='#'+answer.id
    link.append(svg('next'))
    quick.append(node('h2',answer.title),...answer.lines.map(s=>node('p',s)),link)
  }
  $('#count').textContent=!group&&(value||topic.value)?'找到 '+matches.length+' 项':''
  $('#clear').hidden=!term.value
  $('.examples').hidden=!!group||!!value||!!topic.value||type!=='all'
  if(!value&&!topic.value&&type==='all'&&!group)past(byId)
  else $('#recent').hidden=true
  const loading=value&&data.fulltext
  if(loading){
    $('#count').textContent='正在检索正文…'
    fulltext()
  }
  $('#empty').hidden=!!matches.length||!!loading
  if(reset){limit=18;list.scrollTop=0}
  items.replaceChildren();showMore();signal()
}
function clear(all){
  if(all){type='all';topic.value=''}
  term.value='';find();term.focus()
}
$('#clear').onclick=()=>clear(false)
$('#everywhere').onclick=()=>{
  type='all';topic.value='';visit('lookup',true)
}
$('#again').onclick=()=>{if(group)$('#everywhere').click();else clear(true)}
$('#more').onclick=()=>{
  const next=limit
  limit+=24;showMore()
  items.children[next]?.querySelector("a")?.focus({preventScroll:true})
}
term.oninput=e=>{if(index&&!e.isComposing)find()}
term.oncompositionend=()=>{if(index)find()}
term.onkeydown=e=>{
  if(e.isComposing||!index)return
  if(desk.hidden||panel.hidden)return
  if(!matches.length)return
  if(panel.classList.contains('instant')){
    if(e.key==='Enter'){e.preventDefault();quick.querySelector('a').click()}
    return
  }
  if(e.key==='Enter'){e.preventDefault();items.children[Math.max(0,active)].querySelector('a').click();return}
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  items.children[active]?.querySelector('a').classList.remove('active')
  active=e.key==='ArrowDown'?Math.min(active+1,matches.length-1):Math.max(0,active-1)
  if(active>=limit){limit+=24;showMore()}
  const target=items.children[active].querySelector('a')
  signal(active);target.classList.add('active');target.scrollIntoView({block:'nearest'})
}
for(const b of buttons)b.onclick=()=>{if(index){type=b.dataset.type;find()}}
topic.onchange=()=>find()
function calculator(){
  article.innerHTML='<h1>IPv4 子网计算</h1><label for="addr">IPv4 地址与前缀长度</label><form id="calc-form"><input id="addr" autocomplete="off" spellcheck="false" maxlength="32" required><button>计算</button></form><div role="status" id="answer"></div><a href="#subnet">阅读子网划分</a>'
  const input=$('#addr'),out=$('#answer')
  input.value=draft
  const run=()=>{
    try{
      const result=calculateSubnet(input.value)
      const list=node('dl')
      for(const [field,label] of Object.entries({cidr:'网络地址',mask:'子网掩码',broadcast:'广播地址',first:'首个可用地址',last:'最后可用地址',usable:'可用地址数'})){
        const pair=node('div')
        pair.append(node('dt',label),node('dd',result[field]));list.append(pair)
      }
      out.replaceChildren(list,node('p',result.note));input.removeAttribute('aria-invalid');markScene(true,'calc',result.usable+' 个可用地址')
    }catch(e){out.textContent=e.message;input.setAttribute('aria-invalid','true');markScene(true,'calc')}
  }
  input.oninput=()=>{draft=input.value;out.textContent='';input.removeAttribute('aria-invalid');markScene(true,'calc')}
  $('#calc-form').onsubmit=e=>{e.preventDefault();run()}
  run()
}
function read(item){
  const section=node('div')
  if(item.kind==='about')section.className='biography'
  section.classList.add('prose')
  section.innerHTML=item.html
  article.replaceChildren(node('h1',item.title),section)
  if(item.date)section.before(node('p',item.group+' · '+item.date,'byline'))
  const original=node('a','在主站查看原文','source')
  original.href=integrated?item.permalink:'https://xiebo.fun'+item.path
  if(!integrated)external(original)
  article.append(original)
  for(const code of article.querySelectorAll('pre')){
    const copy=node('button','复制代码')
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(code.textContent);copy.textContent='已复制'}
      catch{getSelection().selectAllChildren(code);copy.textContent='已选中，请手动复制'}
    }
    code.after(copy)
  }
  if(!pattern)return
  const focusWord=answer?.id===item.id&&answer.match?answer.match:bodyHit(item,wanted)
  if(!focusWord)return
  const bodyMatch=makePattern([focusWord])
  let first
  const walker=document.createTreeWalker(section,NodeFilter.SHOW_TEXT)
  const hits=[]
  while(walker.nextNode()&&hits.length<100){
    const text=walker.currentNode
    if(!text.parentElement.closest('button')&&text.data.search(bodyMatch)>=0)hits.push(text)
  }
  for(const text of hits){
    const fragment=document.createDocumentFragment()
    highlight(fragment,text.data,bodyMatch)
    first??=fragment.querySelector('mark')
    text.replaceWith(fragment)
  }
  if(item.id==='http'&&answer?.match)return [...section.querySelectorAll('tr')].find(r=>r.cells[0]?.textContent===answer.match)
  return first
}
function here(){
  try{return decodeURIComponent(location.hash.slice(1))}catch{return ''}
}
let cleanup,kit,activeId,opener,sequence=0
async function loadKit(){
  const src=$('#toolsBundle').textContent
  if(isURL(src))return import(new URL(src,document.baseURI).href)
  const bundle=await (await resource(src)).arrayBuffer()
  const url=URL.createObjectURL(new Blob([bundle],{type:'text/javascript'}))
  try{return await import(url)}finally{URL.revokeObjectURL(url)}
}
async function tool(item){
  const current=sequence
  const mount=node('div','正在加载工具…')
  mount.id='mounted'
  const notice=tools.find(t=>t.id===item.tool)?.online?'点击查询后会请求公开服务。':''
  article.replaceChildren(node('h1',item.title),node('p',item.description+notice),mount)
  try{
    kit??=loadKit()
    const bundle=await kit
    if(current===sequence)cleanup=bundle.mount(mount,item.tool)
  }catch(err){kit=null;mount.textContent='工具载入失败，请刷新后重试。';console.error(err)}
}
function signal(i=0){
  if(panel.hidden||desk.hidden)return
  const item=matches[i]
  if(!item){markScene(true);return}
  if(!wanted.length&&active===-1){
    if(group||type==='posts'||!['network','overview'].includes(current)){
      markScene(true,anchorSlot(item),(scopes[group]||(type==='posts'?'文章':'检索结果'))+' · '+matches.length)
      return
    }
    const notes=Number(buttons[1].querySelector('span').textContent)
    const tools=Number(buttons[3].querySelector('span').textContent)
    markScene(true,'catalog',{
      notes:notes&&(topic.value==='网络'?'网络笔记':current==='overview'&&!topic.value?'全部笔记':'笔记')+' · '+notes,
      calc:tools&&'工具 · '+tools
    })
    return
  }
  const quickHit=i===0&&!quick.hidden
  let label
  if(quickHit)label=answer.pin||answer.title
  else label=item.title.length>13?item.title.slice(0,12)+'…':item.title
  markScene(true,anchorSlot(item),label)
}
function expand(on){
  body.classList.toggle('wide',on)
  const grip=$('#grip')
  grip.setAttribute('aria-expanded',on)
  grip.setAttribute('aria-label',on?'收起面板':'展开面板')
  const b=$('#expand')
  b.title=on?'收起阅读':'展开阅读'
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',on)
  b.firstChild.innerHTML=icon(on?'shrink':'expand')
}
sheet(panel,expand,closeAll)
$('#expand').onclick=()=>expand(!body.classList.contains('wide'))
function show(position){
  // Keep bookmarks to the original homepage's interactive sections working.
  if(integrated&&/^(?:skill-tree(?:-title)?|branch-[a-z]+|skill-detail|selected-skill-title|daily-poetry(?:-content)?|home-note-query)$/.test(here())){
    location.replace('/directory'+location.hash)
    return
  }
  const [key,slug]=parseRoute(here())
  current=key;goGarden(key)
  const [id,at]=slug.split('?at=')
  if(Object.hasOwn(scopes,id))group=id
  else if(['','lookup','network','tools','notes'].includes(id))group=''
  const item=byId.get(id)
  if(integrated){
    const source=$('#openWiki')
    source.hidden=!item
    if(item){
      source.href=item.tool?'/tools#'+item.tool:item.permalink+(at?'#'+encodeURIComponent(at):'')
      source.textContent=item.tool?'工具箱':'原文'
      source.title=item.tool?'在工具箱中打开':'在 Wiki 中阅读原文'
    }
  }
  sequence++;cleanup?.();cleanup=null;cancelTrial()
  const opened=!!item||['play','send','license','guide','quiz'].includes(id)
  const listing=Object.hasOwn(scopes,id)||['lookup','notes','tools','network'].includes(id)
  activeId=id
  body.classList.toggle('playing',id==='play')
  if(panel.hidden&&(opened||listing))opener=document.activeElement
  panel.hidden=!opened&&!listing
  $('#search').setAttribute('aria-expanded',listing)
  body.classList.toggle('showing',!panel.hidden)
  body.classList.toggle('reading',opened)
  panel.classList.remove('instant')
  desk.hidden=!listing;reader.hidden=!opened
  if(!opened){
    expand(false)
    document.title=sceneTitle(current)
    article.replaceChildren()
    if(!listing){
      term.value='';topic.value='';type='all';$('#clear').hidden=true;$('#shortcut').hidden=false
      lastRow=null;answer=null;pattern=null;wanted=[];markScene(false)
      if(opener&&opener!==body)opener.focus({preventScroll:true})
      opener=null
      return
    }
    const saved=snapshots.get(history.state?.snapshot)
    if(saved){
      term.value=saved.value;topic.value=saved.filter;type=saved.type;limit=saved.limit
    }
    if(!saved&&id==='network'&&(position==null||!topic.value&&type==='all'&&!term.value)){topic.value='网络';type='notes'}
    if((id==='tools'||id==='notes')&&position==null)type=id
    if(position==null)limit=18
    const last=saved?.id||lastRow?.dataset.id
    find(false)
    list.scrollTop=position||0
    const previous=last&&position!=null?[...items.querySelectorAll('.result')].find(el=>el.dataset.id===last):null
    if(previous&&!panel.classList.contains('instant'))previous.focus({preventScroll:true})
    else if(id==='lookup'&&position==null)term.focus({preventScroll:true})
    else if(group)$('#everywhere').focus({preventScroll:true})
    else $('#filters [aria-pressed=true]').focus({preventScroll:true})
    return
  }
  document.title=(item?.title||({play:gameTitles[key],quiz:'手谈小测',send:'飞桥传信',guide:'游园指南',license:'来源与许可'})[id])+' · Jacob’s Wiki'
  $('#return span').textContent=history.state?.level>1?'返回上页':'回到全景'
  let hit
  const label=id==='send'?'飞桥传信':item?.tool?item.title:item?.group||'笔记'
  if(id==='guide'||id==='license'||id==='play')markScene(true)
  else if(id==='quiz')markScene(true,'calc','手谈小测')
  else markScene(true,id==='send'?'send':anchorSlot(item),label.length>13?label.slice(0,12)+'…':label)
  if(id==='play'){
    const state=games.get(history.state?.game)||{}
    if(history.state?.game)games.set(history.state.game,state)
    cleanup=play({key,article,state,index,wiring:data.wiring,effect,visit})
  }
  else if(id==='calc')calculator()
  else if(id==='license')article.replaceChildren(node('h1','来源与许可'),node('div',data.license,'license'))
  else if(id==='guide')article.replaceChildren($('#guide').content.cloneNode(true))
  else if(id==='quiz')quiz(article)
  else if(id==='send')trial(article)
  else if(item.tool)tool(item)
  else if(item.page){
    const pending=sequence
    const controller=new AbortController()
    cleanup=()=>controller.abort()
    article.replaceChildren(node('p','正在展开书页…','byline'))
    article.focus({preventScroll:true})
    resource(item.page,controller.signal).then(r=>r.json()).then(({html})=>{
      if(sequence!==pending)return
      const doc={...item,html}
      finish(doc,read(doc),position,at)
    }).catch(err=>{
      if(sequence!==pending||err.name==='AbortError')return
      const retry=node('button','重新加载')
      retry.onclick=()=>show(position)
      article.replaceChildren(node('h1',item.title),node('p','正文未载入。'),retry)
    })
    return
  }
  else hit=read(item)
  finish(item,hit,position,at)
}
function finish(item,hit,position,at){
  article.focus({preventScroll:true})
  const anchor=at?[...article.querySelectorAll('[id]')].find(e=>e.id===at):null
  if(item&&!item.tool)cleanup=attachReader(item,index,jump,position,anchor||hit)
  else if(position!=null)article.scrollTop=position
  else if(anchor||hit)(anchor||hit).scrollIntoView({block:'center'})
  else article.scrollTop=0
}
// Keep transient queries, tool inputs and puzzle state out of URLs and storage.
const snapshots=new Map(),games=new Map()
let serial=0
function remember(){
  const state=history.state||{level:0}
  if(!panel.hidden&&!desk.hidden){
    const ref=++serial
    snapshots.set(ref,{value:term.value,filter:topic.value,type,limit,id:lastRow?.dataset?.id})
    if(snapshots.size>64)snapshots.delete(snapshots.keys().next().value)
    state.snapshot=ref
  }
  history.replaceState({...state,y:reader.hidden?list.scrollTop:article.scrollTop},'')
}
function jump(key,slot,item){
  current=key
  visit('')
  locate(slot,item)
  $('#atlas').focus({preventScroll:true})
}
function visit(id,replace=false){
  const level=history.state?.level||0
  if(!replace)remember()
  const game=id==='play'?++serial:undefined
  if(games.size>20)games.delete(games.keys().next().value)
  const route=address(current,id)
  const url=location.href.split('#')[0]+(route?'#'+route:'')
  history[replace?'replaceState':'pushState']({level:id?(replace?level:level+1):0,game},'',url)
  show()
}
function back(){
  if(history.state?.level)history.back()
  else visit('',true)
}
let closingPanels=false
function closeAll(){
  if(panel.hidden)return
  const level=history.state?.level||0
  if(level>0){
    closingPanels=true
    history.go(-level)
  }else visit('',true)
}
function startSearch(){
  if(!index)return
  if(panel.hidden||desk.hidden||activeId!=='lookup')browse('all')
  else if(type!=='all'||topic.value){type='all';topic.value='';find()}
  term.focus({preventScroll:true})
  term.select()
}
function browse(section){
  if(!index)return
  lastRow=null
  term.value='';topic.value=''
  type=section==='network'?'notes':['notes','tools'].includes(section)?section:'all'
  visit(section==='all'?'lookup':section,!panel.hidden)
}
function navigate(key){
  if(!index||key===current)return
  current=key
  visit('')
}
function pick(area,note){
  if(!index)return
  if(panel.hidden&&note&&byId.has(note))return visit(note)
  if(panel.hidden){
    if(current==='overview')return navigate(area)
    if(area.startsWith('tool/'))return visit(area==='tool/subnet'?'calc':area)
    const id=places[current].actions[slots.indexOf(area)]?.[1]
    if(!id)return
    if(['send','quiz','about','calc'].includes(id))return visit(id)
    if(id==='latest')return visit(index.find(p=>p.kind==='weekly').id)
    if(id==='surprise'){
      const pool=data.posts.filter(p=>['blog','life'].includes(p.kind))
      return visit(pool[Math.floor(Math.random()*pool.length)].id)
    }
    return browse(id)
  }
  if(!reader.hidden){
    if(document.querySelector('[data-pin="'+area+'"].active'))back()
    return
  }
  if(!matches.length)return
  if(!wanted.length&&active===-1&&!group&&['network','overview'].includes(current)&&type!=='posts'&&['notes','calc'].includes(area)){
    const category=area==='calc'?'tools':'notes'
    type=type===category?'all':category
    find()
    return
  }
  if(panel.classList.contains('instant'))quick.querySelector('a').click()
  else items.children[Math.max(0,active)].querySelector('a').click()
}
for(const b of $('#systemBranches').children)b.onclick=()=>{
  if(activeId!==b.dataset.section)browse(b.dataset.section)
}
for(const b of $('#netBranches').children)b.onclick=()=>{
  if(activeId!==b.dataset.network)browse(b.dataset.network)
}
$('#return').onclick=back
$('#close').onclick=closeAll
$('#home').onclick=$('#backGarden').onclick=()=>{
  if(current==='overview'){closeAll();$('#reset').click()}
  else navigate('overview')
}
$('#play').onclick=()=>{if(index)visit('play')}
$('#help').onclick=()=>{if(index)visit('guide')}
$('#search').onclick=$('#searchAgain').onclick=startSearch
for(const b of document.querySelectorAll('[data-example]'))b.onclick=()=>{
  if(!index)return
  term.value=b.dataset.example;find()
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(!index||!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
  e.preventDefault()
  if(!desk.hidden){
    lastRow=a
    if(a.hash==='#calc'&&answer?.address)draft=answer.address
  }
  if(a.hash==='#send')current='network'
  if(!a.hash||a.hash==='#lookup')startSearch()
  else if(['#tools','#notes','#network'].includes(a.hash)||Object.hasOwn(scopes,a.hash.slice(1)))browse(a.hash.slice(1))
  else visit(a.hash.slice(1))
})
document.addEventListener('keydown',e=>{
  if(!index||e.isComposing||$('#map').open)return
  if((e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey))||(e.key==='/'&&!e.target.closest('input,textarea,select'))){
    e.preventDefault()
    startSearch()
  }else if(e.key==='Escape'){
    e.preventDefault()
    if(!reader.hidden)back()
    else closeAll()
  }
})
async function start(){
  const garden=initGarden(pick,navigate,current)
  const records=$('#records').textContent
  $('#records').remove()
  data=records.startsWith('{')?JSON.parse(records):await (await resource(records)).json()
  scopes={...data.topics,life:'生活指南',blog:'博客随笔',weekly:'开源周报',featured:'代表文章',cheats:'开发运维速查',local:'本地工具',online:'联网工具'}
  index=makeIndex([...data.docs,...data.posts],tools)
  populatePins(index)
  byId=new Map(index.map(i=>[i.id,i]))
  const groups=[...new Set(index.map(i=>i.group))].sort((a,b)=>a.localeCompare(b,'zh-CN'))
  for(const g of groups)topic.add(new Option(g,g))
  history.scrollRestoration='manual'
  if(history.state?.game||history.state?.snapshot)serial=Math.max(history.state.game||0,history.state.snapshot||0)
  if(parseRoute(here())[1]==='play'&&!history.state?.game)history.replaceState({level:0,game:++serial},'')
  if(term.value&&!here())visit('lookup')
  else show(history.state?.y)
  window.addEventListener('popstate',e=>{
    // A shared URL can start inside a panel, so level zero is not always
    // the panorama. Close that entry too, without leaving the Wiki page.
    if(closingPanels){
      closingPanels=false
      if(parseRoute(here())[1])return visit('',true)
    }
    show(e.state?.y)
  })
  await garden
}
start().catch(err=>{
  console.error(err)
  $('#loading').hidden=false
  $('#loading').textContent='索引加载失败，请刷新页面'
})
