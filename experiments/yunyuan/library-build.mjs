import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {load} from 'cheerio'

const read=path=>readFile(path,'utf8')
const shortIds={'网络/子网划分':'subnet','网络/Http状态码':'http','网络/RJ45网线布线速查':'rj45','网络/OSI模型数据封装':'osi'}
const attr=(path)=>path.replace(/\/$/,'')
const clean=s=>s.replace(/[\u200b\uFEFF]/g,'').replace(/\s+/g,' ').trim()

// Index the current public docs build. The table of contents itself duplicates
// the title of every note and would drown out actual matches.
const groups={life:'生活指南',weekly:'开源周报',blog:'博客随笔',about:'关于我'}
export async function library({pages,branches,origin},wiki,integrated){
  const meta=pages.map(page=>page.kind?{...page,id:'post'+attr(page.permalink)}:page)
  if(!meta.length)throw Error('The Docusaurus build has no public pages.')
  const topics={misc:'其他笔记'},membership=new Map()
  for(const skill of branches.flatMap(b=>b.skills)){
    topics[skill.id]=skill.title
    for(const note of skill.notes)membership.set(attr(note.permalink),skill.id)
  }
  const about=load(await read(wiki+'/about/index.html'))
  const featured=new Set(about('main a[href^="/blog/"]').toArray().map(a=>decodeURI(attr(about(a).attr('href')))))
  meta.push({id:'about',title:'关于我',kind:'about',permalink:'/about'})
  const ids=new Map(meta.map(d=>[attr(d.permalink),d.kind?d.id:shortIds[d.id]||'doc/'+d.id]))
  if(ids.size!==meta.length||new Set(ids.values()).size!==meta.length)throw Error('Duplicate wiki route or article ID')
  const status={},wiring={},docs=[],posts=[]
  for(const m of meta){
    const path=attr(m.permalink)
    const id=ids.get(path)
    const $=load(await read(wiki+path+'/index.html'))
    const body=$(m.kind==='about'?'main':m.date?'article .markdown':'.theme-doc-markdown').first()
    if(m.kind==='about'){
      body.find('h1').first().remove()
      body.find('header').each((_,el)=>$(el).replaceWith($(el).contents()))
    }
    if(!body.length)throw Error('Missing article body at '+path)
    body.find('header,svg,.hash-link,button,script,style,iframe,object,embed,form,[data-search-exclude]').remove()
    body.find('pre').each((_,pre)=>{
      const lines=$(pre).find('.token-line')
      const value=lines.length?lines.toArray().map(line=>$(line).text()).join('\n'):$(pre).text()
      $(pre).empty().append($('<code>').text(value))
    })
    body.find('img').each((_,el)=>{
      const item=$(el),src=item.attr('src')||''
      if(src.startsWith('/assets/images/')||src.startsWith('/img/'))item.attr('src',integrated?src:'./wiki'+src)
      else if(!src.startsWith('data:image/'))item.replaceWith($('<a>').text(item.attr('alt')||'查看原图').attr('href',src))
    })
    body.find('a').each((_,a)=>{
      const item=$(a),href=item.attr('href')||''
      let url
      try{url=new URL(href,origin+m.permalink)}catch{item.removeAttr('href');return}
      if(!['https:','http:','mailto:'].includes(url.protocol)){item.removeAttr('href');return}
      if(url.origin===origin){
        const dest=attr(decodeURI(url.pathname))
        const key=ids.get(dest)
        if(key){item.attr('href','#'+key+(url.hash?'?at='+url.hash.slice(1):''));return}
        if(['/blog','/weekly'].includes(dest)){item.attr('href','#'+dest.slice(1));return}
        if(dest==='/docs'&&(!integrated||!url.hash)){item.attr('href','#notes');return}
        if(dest==='/tools'&&url.hash==='#subnet'){item.attr('href','#calc');return}
        if(dest==='/tools'){item.attr('href',url.hash?'#tool/'+url.hash.slice(1):'#tools');return}
        if(dest==='/licenses/it-tools-notes-GPL-3.0.txt'||dest.startsWith('/assets/files/it-tools-notes-GPL-3.0-')){item.attr('href','#license');return}
      }
      // A few historical downloads are hosted only at their absolute URL.
      const local=integrated&&url.origin===origin&&existsSync(wiki+decodeURI(url.pathname))
      item.attr('href',local?url.pathname+url.search+url.hash:url.href)
    })
    body.find('tr').each((_,tr)=>{
      const cells=$(tr).children('td').toArray().map(cell=>clean($(cell).text()))
      if(id==='http'&&/^\d{3}$/.test(cells[0]))status[cells[0]]??=cells.slice(1)
      if(id==='rj45'&&cells.length===3&&/^[1-8]$/.test(cells[0]))wiring[cells[0]]=cells.slice(1)
    })
    body.find('*').each((_,e)=>{
      for(const key of Object.keys(e.attribs)){
        if(!['id','alt','colspan','rowspan','href','src','title','checked','start'].includes(key))$(e).removeAttr(key)
      }
      if(e.tagName==='input')$(e).attr({disabled:'',type:'checkbox'})
      if(e.tagName==='img')$(e).attr('loading','lazy')
      if(e.tagName==='a'&&/^(?:https?:|mailto:)/.test($(e).attr('href')))$(e).attr({target:'_blank',rel:'noopener noreferrer'})
    })
    const source=body.clone()
    source.find('img[alt]').each((_,img)=>$(img).replaceWith($('<span>').text(' '+$(img).attr('alt')+' ')))
    source.find('td,th,tr,br,p,pre,li,h1,h2,h3,h4,h5,div').after(' ')
    const group=groups[m.kind]||m.id.split('/').slice(0,-1).join(' / ')||'综合'
    const collection=m.kind?posts:docs
    const skill=m.kind?undefined:membership.get(path)||extraTopic(id)
    collection.push({id,group,kind:m.kind,skill,date:m.date?.slice(0,10),featured:featured.has(path)||undefined,title:m.title,description:clean(m.description||''),path,permalink:m.permalink,
      tags:(m.tags||[]).map(t=>t.label).join(' '),text:clean(source.text()),html:body.html().replaceAll('\u200b','')})
  }
  // The original 26 IT-Tools topics link to their source and license, including
  // titles such as 常用正则示例. Other tables in the same directory predate them.
  const directory=docs.find(d=>d.id==='doc/开发运维速查')
  const contents=load(directory.html)
  const linked=new Set(contents('a').toArray().map(el=>contents(el).attr('href')))
  for(const d of docs)if(linked.has('#'+d.id)&&d.html.includes('href="#license"'))d.cheat=true
  if(!status[502]||Object.keys(wiring).length!==8)throw Error('Missing HTTP or wiring lookup data')
  console.log(docs.length+' 篇技术笔记',Object.keys(groups).map(k=>k+' '+posts.filter(p=>p.kind===k).length),'featured',posts.filter(p=>p.featured).length)
  return JSON.stringify({docs,posts,topics,status,wiring,license:await read('../../static/licenses/it-tools-notes-GPL-3.0.txt')})
}

// The original skill tree deliberately omits indexes and assorted notes.
// Keep them discoverable in the garden without changing the tree's counts.
function extraTopic(id){
  if(id.includes('Terraform'))return 'terraform'
  if(/gitlab|Docusaurus/i.test(id))return 'gitlab'
  if(/ESXI|树莓派/.test(id))return 'linux'
  if(id.includes('项目管理'))return 'sre'
  return 'misc'
}
