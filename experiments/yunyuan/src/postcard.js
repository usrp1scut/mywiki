import QRCode from 'qrcode/lib/core/qrcode.js'
import {terms,hours} from './almanac.mjs'
import {drawSky} from './sky.js'

const layouts=[[1080,1920],[1080,1080],[1920,1080]]
const face='"Noto Serif SC","Songti SC",SimSun,serif'
const font=(size,weight=550)=>weight+' '+size+'px '+face

function stamp(ctx,text,x,y){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(-.04)
  ctx.fillStyle='#a63722'
  ctx.fillRect(-25,0,50,91)
  ctx.strokeStyle=ctx.fillStyle='#fff5dc'
  ctx.lineWidth=1.8
  ctx.strokeRect(-21,4,42,83)
  ctx.font=font(33,750)
  Array.from(text).forEach((ch,i)=>ctx.fillText(ch,0,28+i*36))
  ctx.restore()
}
function qr(ctx,url,w,h){
  const {size,data}=QRCode.create(url,{errorCorrectionLevel:'M'}).modules
  const cell=Math.max(4,Math.floor((h>1080?264:216)/(size+8)))
  const width=(size+8)*cell,x=w-width-46,y=h-width-46
  ctx.fillStyle='#fffcf0'
  ctx.fillRect(x,y,width,width)
  ctx.fillStyle='#163534'
  data.forEach((bit,i)=>{
    if(bit)ctx.fillRect(x+(4+i%size)*cell,y+(4+Math.floor(i/size))*cell,cell,cell)
  })
  return width
}
function lettering(ctx,options){
  const {poem,air,seal,clock,layout,full,dated,timed,note,code,link,title}=options
  const {width:w,height:h}=ctx.canvas
  const night=!options.flat&&air.mood==='night',ink=night?'#fff4ce':'#173b39'
  const x=[327,238,319][layout],y=[170,91,131][layout]
  const longest=Math.max(Array.from(poem.first).length,Array.from(poem.second).length)
  const size=Math.min([72,49,72][layout],Math.floor([660,425,670][layout]/longest/1.19))
  ctx.save()
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle=ink
  ctx.shadowColor=night?'#10263b':'#fff4d4'
  ctx.shadowBlur=12
  function column(text,left,top,px,weight){
    ctx.font=font(px,weight)
    Array.from(text).forEach((ch,i)=>ctx.fillText(ch,left,top+i*px*1.19))
  }
  column(poem.first,x,y,size,650)
  column(poem.second,x-size*1.35,y+size*.55,size,650)
  const author=poem.author.replace(/\s/g,''),small=Math.min(layout===1?23:32,Math.floor((layout===1?226:400)/author.length))
  const left=x-size*2.6,top=y+size*1.32
  column(author,left,top,small,500)
  ctx.shadowBlur=0
  stamp(ctx,seal,left,top+Array.from(author).length*small*1.19+12)
  if(full){
    const qrWidth=code?qr(ctx,link,w,h):0
    const maxWidth=code?Math.max(240,w-qrWidth-110):w-128
    const {year,month,day,term,hour}=clock
    const date=(clock.simulated&&timed?'题于':'')+year+'年'+month+'月'+day+'日'
    const label=[title,timed&&terms[term]+' '+hours[hour],dated&&date].filter(Boolean).join('   ·   ')
    const line=layout===0?142:106
    ctx.fillStyle=ink
    ctx.textAlign='left'
    ctx.font=font(layout===0?34:29,550)
    ctx.fillText(label,64,h-line-(note?38:0),maxWidth)
    if(note){
      ctx.font=font(layout===0?40:34)
      ctx.fillText(note,64,h-line+28,maxWidth)
    }
  }
  ctx.restore()
}

// One frozen garden image per aspect ratio. Changes to the dedication and
// footer use Canvas2D only, even when the reader types through an IME.
export function postcard({panel,make,button,heading},{poem,air,clock,seal,still,getScene,link}){
  const studio=make('div','','cardStudio'),settings=make('div','','printSettings')
  const paper=make('div','','printPreview'),preview=make('canvas'),base=make('canvas')
  const status=make('small'),size=make('small')
  const title=heading(poem.place)
  preview.setAttribute('role','img')
  preview.setAttribute('aria-label',title+'分享图预览')
  status.setAttribute('role','status')
  let layout=0,mode=2,version=0,closed=false,href,flat=false,loadedNote=''
  const download=button('保存图片',save),copy=button('复制链接',copyLink)
  download.className='primary'
  function choice(name,labels,initial,select){
    const row=make('div','','silkTabs')
    row.setAttribute('aria-label',name)
    row.setAttribute('role','group')
    labels.forEach((label,i)=>{
      const b=button(label,()=>{
        if(b.getAttribute('aria-pressed')==='true')return
        for(const el of row.children)el.setAttribute('aria-pressed',el===b)
        select(i)
      })
      b.setAttribute('aria-pressed',i===initial)
      row.append(b)
    })
    settings.append(row)
  }
  choice('版式',['竖幅','方笺','横卷'],layout,i=>{layout=i;render()})
  choice('画面',['纯景','诗画','完整诗笺'],mode,i=>{
    const reframe=(mode===0)!==(i===0)
    mode=i
    options.hidden=mode!==2
    if(reframe)render()
    else compose()
  })
  const options=make('div'),checks=make('div','','printChecks'),note=make('input')
  note.maxLength=18
  note.placeholder='题记（选填，限 18 字）'
  note.setAttribute('aria-label','个人题记')
  note.oninput=()=>compose()
  const [dated,timed,code]=['日期','节气','二维码'].map((text,i)=>{
    const el=make('input'),label=make('label',text)
    el.type='checkbox'
    el.checked=i===1
    el.onchange=()=>compose()
    label.prepend(el)
    checks.append(label)
    return el
  })
  const actions=make('div','','inks')
  const fallback=make('input')
  fallback.hidden=true
  fallback.readOnly=true
  fallback.setAttribute('aria-label','诗景链接')
  actions.append(copy,download)
  options.append(checks,note)
  settings.append(options,actions,status,fallback)
  paper.append(preview,size)
  studio.append(paper,settings)
  panel.append(studio)
  function compose(){
    if(closed||!base.width||!href)return
    const noteText=note.value.trim()
    if(noteText&&noteText!==loadedNote&&document.fonts){
      loadedNote=noteText
      document.fonts.load(font(layout===0?40:34,550),noteText).then(()=>{
        if(!closed&&note.value.trim()===noteText)compose()
      }).catch(()=>{})
    }
    const ctx=preview.getContext('2d')
    ctx.drawImage(base,0,0)
    if(mode)lettering(ctx,{poem,air,seal,clock,layout,title,flat,full:mode===2,
      dated:dated.checked,timed:timed.checked,code:code.checked,note:noteText,link:href})
    status.textContent=flat?'当前使用静态园景':mode===2&&code.checked&&['localhost','127.0.0.1'].includes(location.hostname)?'本地预览，二维码仅本机可用':''
  }
  async function render(){
    const turn=++version
    download.disabled=copy.disabled=true
    fallback.hidden=true
    href=null
    const [w,h]=layouts[layout]
    const box=mode?[[0,650,1080,945],[136,246,955,674],[343,48,1552,885]][layout]:[0,0,w,h]
    size.textContent=w+' × '+h+' px'
    try{
      const chars=poem.first+poem.second+poem.author+seal+title+terms[clock.term]+hours[clock.hour]+'题于·年月日0123456789'
      await document.fonts.load(font(64,650),chars).catch(()=>{})
      for(let j=0;j<120&&!getScene()&&!document.body.classList.contains('flat')&&turn===version;j++)
        await new Promise(resolve=>setTimeout(resolve,50))
      if(closed||turn!==version)return
      preview.width=w;preview.height=h
      const scene=getScene()
      if(scene)drawSky(base,air.mood,poem.place,air,[w,h])
      else {base.width=w;base.height=h}
      const ctx=base.getContext('2d')
      flat=!scene?.capture(ctx,box,poem.place)
      if(flat){
        const img=new Image()
        img.src=still
        await img.decode()
        if(closed||turn!==version)return
        const [x,y,bw,bh]=box,ratio=Math.min(bw/img.width,bh/img.height)
        // Posters already contain a daylight sky. Extend the paper around
        // the original picture instead of compositing a second sun or moon.
        const pw=img.width*ratio,ph=img.height*ratio,left=x+(bw-pw)/2,top=y+(bh-ph)/2
        ctx.fillStyle='#f3ecd9'
        ctx.fillRect(0,0,w,h)
        ctx.drawImage(img,left,top,pw,ph)
        for(const edge of [[left,0,left+pw,0],[0,top,0,top+ph]]){
          const wash=ctx.createLinearGradient(...edge)
          wash.addColorStop(0,'#f3ecd9')
          wash.addColorStop(.1,'#f3ecd900')
          wash.addColorStop(.9,'#f3ecd900')
          wash.addColorStop(1,'#f3ecd9')
          ctx.fillStyle=wash
          ctx.fillRect(0,0,w,h)
        }
      }
      href=link(flat?null:scene.view())
      compose()
      download.disabled=copy.disabled=false
    }catch{
      if(closed||turn!==version)return
      status.textContent='园景暂时无法导出，仍可复制链接'
      href=link()
      copy.disabled=false
    }
  }
  async function copyLink(){
    try{await navigator.clipboard.writeText(href);status.textContent='诗景链接已复制'}
    catch{fallback.value=href;fallback.hidden=false;fallback.select();status.textContent='请复制下方诗景链接'}
  }
  function save(){
    const turn=version
    const filename=title+'-'+preview.width+'x'+preview.height+'.png'
    download.disabled=true
    preview.toBlob(blob=>{
      if(closed||turn!==version)return
      download.disabled=false
      if(!blob){status.textContent='图像生成失败，请重试';return}
      const a=make('a')
      a.href=URL.createObjectURL(blob)
      a.download=filename
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    },'image/png')
  }
  render()
  return ()=>{
    closed=true
    version++
    preview.width=base.width=0
    studio.remove()
  }
}
