import {places} from './places.mjs'
import {destination,related} from './knowledge.mjs'
import {icon} from './icons.js'

const $=selector=>document.querySelector(selector)
const article=$('article'),utilities=$('#readingTools')
const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
}
const key='yunyuan.books.1'
let recent=[]
try{
  const saved=JSON.parse(localStorage.getItem(key)||'[]')
  if(Array.isArray(saved))recent=saved.filter(x=>typeof x?.id==='string'&&Number.isFinite(x.y)&&Number.isFinite(x.pct)).slice(0,12)
}catch{}
function save(){
  try{
    if(recent.length)localStorage.setItem(key,JSON.stringify(recent))
    else localStorage.removeItem(key)
  }catch{}
}
export function past(byId){
  const area=$('#recent')
  const rows=recent.filter(entry=>byId.has(entry.id))
  area.hidden=!rows.length
  area.replaceChildren()
  if(!rows.length)return
  const top=el('summary')
  top.append(el('span','最近阅读'),el('b',byId.get(rows[0].id).title))
  const down=el('i');down.innerHTML=icon('fold');top.append(down)
  area.append(top)
  for(const r of rows){
    const link=el('a')
    link.href='#'+r.id
    link.append(el('span',byId.get(r.id).title),el('small',r.pct===100?'已读':r.pct+'%'))
    area.append(link)
  }
  const clear=el('button','清除本机阅读记录')
  clear.onclick=()=>{recent=[];save();area.open=false;past(byId)}
  area.append(clear)
}
export function travelButton(item,jump){
  const {place,slot}=destination(item)
  const b=el('button',places[place].title,'toPlace')
  b.insertAdjacentHTML('beforeend',icon('next'))
  b.title='前往'+places[place].title
  b.setAttribute('aria-label',b.title+' · '+item.title)
  b.onclick=()=>jump(place,slot,item)
  return b
}
function linked(group){
  const block=el('section',null,'recommend')
  for(const item of group){
    const a=el('a')
    a.href='#'+item.id
    const glyph=el('i')
    glyph.innerHTML=icon(item.tool?'tool':'page')
    const title=item.skill==='kubernetes'&&!/kubernetes|k8s/i.test(item.title)?'Kubernetes · '+item.title:item.title
    a.append(glyph,el('span',title),el('small',item.tool?'工具':places[destination(item).place].title))
    block.append(a)
  }
  return block
}
function dropMarks(section){
  for(const mark of section.querySelectorAll('mark.inText')){
    const p=mark.parentNode
    mark.replaceWith(...mark.childNodes)
    p.normalize()
  }
}
function markAll(section,q){
  dropMarks(section)
  const marks=[]
  if(!q)return marks
  const walk=document.createTreeWalker(section,NodeFilter.SHOW_TEXT)
  const hits=[]
  while(walk.nextNode()){
    const t=walk.currentNode
    if(!t.parentElement.closest('button')&&t.data.toLowerCase().includes(q))hits.push(t)
  }
  for(const t of hits){
    const lower=t.data.toLowerCase()
    let a=0,b
    const content=document.createDocumentFragment()
    while((b=lower.indexOf(q,a))!==-1){
      const mark=el('mark',t.data.slice(b,b+q.length),'inText')
      content.append(t.data.slice(a,b),mark)
      marks.push(mark)
      a=b+q.length
    }
    content.append(t.data.slice(a))
    t.replaceWith(content)
  }
  return marks
}
export function attachReader(item,index,jump,position,hit){
  const section=article.querySelector('.prose')
  const previous=recent.find(r=>r.id===item.id)
  const links=related(item,index)
  const headings=[...section.querySelectorAll('h1,h2,h3,h4')]
  if(links.length)article.append(el('h2','延伸阅读'),linked(links))
  const tools=el('div',null,'bookActions')
  const tray=el('div',null,'bookTray')
  const meter=el('progress')
  meter.max=100;meter.setAttribute('aria-label','阅读进度')
  const pct=el('button',null,'percent')
  pct.title='回到开头';pct.setAttribute('aria-label','回到文章开头')
  pct.onclick=()=>{hide();article.scrollTop=0}
  let mode='',trigger
  const hide=(focus=false)=>{
    for(const b of tools.querySelectorAll('[aria-expanded]'))b.setAttribute('aria-expanded','false')
    if(focus)trigger?.focus({preventScroll:true})
    tray.hidden=true;tray.replaceChildren();mode=''
    dropMarks(section)
  }
  function menu(title,render){
    const b=el('button',title)
    b.setAttribute('aria-expanded','false')
    b.onclick=()=>{
      if(mode===title){hide(true);return}
      hide();trigger=b;mode=title
      b.setAttribute('aria-expanded','true')
      tray.hidden=false;tray.classList.toggle('inFind',mode==='查找')
      render()
      tray.scrollTop=0
    }
    tools.append(b)
    return b
  }
  menu('目录',()=>{
    const start=el('button',item.title)
    start.onclick=pct.onclick;tray.append(start)
    for(const h of headings){
      const b=el('button',h.textContent)
      if(h.matches('h3,h4'))b.className='subheading'
      b.onclick=()=>{hide();article.focus({preventScroll:true});article.scrollTop+=h.getBoundingClientRect().top-article.getBoundingClientRect().top-12}
      tray.append(b)
    }
  })
  const search=menu('查找',()=>{
    tray.innerHTML='<input type="search" aria-label="在文中查找" placeholder="在文中查找" maxlength="100"><output aria-live="polite"></output><button aria-label="上一处">↑</button><button aria-label="下一处">↓</button><button aria-label="关闭查找">×</button>'
    const input=tray.querySelector('input'),out=tray.querySelector('output')
    const [prev,next,close]=tray.querySelectorAll('button')
    let marks=[],i=-1
    const step=dir=>{
      if(!marks.length)return
      marks[i]?.classList.remove('here')
      i=(i+dir+marks.length)%marks.length
      marks[i].classList.add('here')
      marks[i].scrollIntoView({block:'center',inline:'nearest'})
      out.textContent=(i+1)+' / '+marks.length
    }
    input.oninput=()=>{
      const q=input.value.trim().toLowerCase()
      marks=markAll(section,q)
      out.textContent=q?'无匹配':''
      prev.disabled=next.disabled=!marks.length
      i=-1;step(1)
    }
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();step(e.shiftKey?-1:1)}
    }
    prev.onclick=()=>step(-1);next.onclick=()=>step(1);close.onclick=()=>hide(true)
    input.focus({preventScroll:true});input.oninput()
  })
  if(links.length)menu('关联',()=>tray.append(linked(links)))
  tools.append(travelButton(item,jump),pct)
  utilities.replaceChildren(tools,tray,meter)
  utilities.hidden=false
  hide()
  const controller=new AbortController(),opts={signal:controller.signal}
  document.addEventListener('keydown',e=>{
    if(e.isComposing)return
    if(e.key==='Escape'&&mode){
      e.stopPropagation();e.preventDefault();hide(true)
    }
    if(e.key.toLowerCase()==='f'&&(e.ctrlKey||e.metaKey)){
      e.preventDefault()
      if(mode!=='查找')search.click()
      tray.querySelector('input').select()
    }
  },{...opts,capture:true})
  article.addEventListener('pointerdown',()=>{if(mode&&mode!=='查找')hide()},opts)
  const record={id:item.id,y:0,pct:0}
  recent=[record,...recent.filter(x=>x.id!==item.id)].slice(0,12)
  let timer
  const update=()=>{
    const max=article.scrollHeight-article.clientHeight
    record.y=article.scrollTop
    record.pct=max>1?Math.min(100,Math.max(0,Math.round(record.y*100/max))):100
    pct.textContent=record.pct+'%';meter.value=record.pct
    clearTimeout(timer);timer=setTimeout(save,200)
  }
  if(position!=null)article.scrollTop=position
  else if(hit)hit.scrollIntoView({block:'center'})
  else if(previous&&previous.pct<100)article.scrollTop=previous.y
  else article.scrollTop=0
  update()
  article.addEventListener('scroll',update,opts)
  window.addEventListener('pagehide',save,opts)
  const resize=new ResizeObserver(update)
  resize.observe(article);resize.observe(section)
  return ()=>{
    controller.abort();resize.disconnect();clearTimeout(timer)
    save();utilities.hidden=true;utilities.replaceChildren()
  }
}
