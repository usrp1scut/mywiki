import {size,reply,victory,transforms,transform} from './games.mjs'

export function workbench({root,$,s,btn,tell,effect}){
  s.steps??=['min','escape']
  s.text??='{"园名": "咫尺云园", "景数": 10}'
  root.innerHTML='<div class="round">本机处理 · 选择工具串联使用</div><div class="presets"></div><label for="sourceText">输入</label><textarea id="sourceText" rows="3" spellcheck="false"></textarea><div class="flow transform"></div><div class="parts"></div><div class="actions"></div><label for="resultText">输出</label><textarea id="resultText" rows="3" readonly></textarea><p class="report" role="status"></p>'
  const input=$('#sourceText'),output=$('#resultText')
  const copy=btn('复制结果',async()=>{
    try{await navigator.clipboard.writeText(output.value);tell('结果已复制。',true)}
    catch{output.select();tell('已选中结果，可手动复制。')}
  })
  const reuse=btn('用作输入',()=>{s.text=input.value=output.value;s.steps=[];changed()})
  const run=btn('运行组合',()=>{
    try{
      output.value=transform(input.value,s.steps)
      copy.disabled=reuse.disabled=false
      tell('完成 '+s.steps.length+' 步 · '+output.value.length+' 个字符',true)
    }catch(e){output.value='';copy.disabled=reuse.disabled=true;tell(e.message)}
  },'primary')
  run.title='⌘ Enter / Ctrl Enter'
  function invalidate(){
    s.text=input.value;output.value='';copy.disabled=reuse.disabled=true
    tell('⌘ Enter 或 Ctrl Enter 运行，点步骤可移除。',false,false)
  }
  function changed(){
    invalidate()
    const flow=$('.flow')
    flow.replaceChildren()
    for(const [i,id] of s.steps.entries())flow.append(btn((i+1)+' '+transforms[id][0]+' ×',()=>{s.steps.splice(i,1);changed()}))
    if(!s.steps.length)flow.textContent='从下方选择第一步'
    run.disabled=!s.steps.length
    for(const b of $('.parts').children)b.disabled=s.steps.length>=6
    effect({tiles:s.steps.map(k=>transforms[k][1])})
  }
  input.value=s.text;input.oninput=invalidate
  input.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();run.click()}}
  for(const [label,list] of [['打包网址参数',['min','escape']],['还原网址参数',['unescape','pretty']],['文本转码',['b64']]]){
    $('.presets').append(btn(label,()=>{s.steps=[...list];changed()}))
  }
  for(const [id,[name]] of Object.entries(transforms)){
    $('.parts').append(btn('＋ '+name,()=>{s.steps.push(id);changed()}))
  }
  $('.actions').append(run,copy,reuse,btn('清空组合',()=>{s.steps=[];changed()}))
  changed()
}

export function teahouse({root,$,s,btn,tell,effect,index,visit,later}){
  const teas=[['龙井','生活指南','life'],['祁红','博客随笔','blog']]
  s.kind??=0;s.step??=0
  function pick(){
    const choices=index.filter(item=>item.kind===teas[s.kind][2]&&item.id!==s.picked&&(item.kind!=='life'||/^\d/.test(item.title)))
    s.picked=choices[Math.floor(Math.random()*choices.length)]?.id
  }
  function draw(){
    root.innerHTML='<div class="round">一盏茶，一篇文章</div><div class="options"></div><div class="leafBowl" aria-hidden="true"><div></div></div><p class="brewLabel"></p><div class="actions"></div><p class="report" role="status"></p>'
    const tea=teas[s.kind]
    for(const [k,[leaf,category]] of teas.entries()){
      const b=btn(leaf+' · '+category,()=>{s.kind=k;s.step=0;draw()})
      b.setAttribute('aria-pressed',k===s.kind)
      $('.options').append(b)
    }
    const bowl=$('.leafBowl')
    bowl.dataset.step=s.step;bowl.classList.toggle('redTea',!!s.kind)
    $('.brewLabel').textContent=['选好茶叶，温盏投茶。','茶叶入盏，注水看叶片舒展。','茶汤已好，可以出汤了。',tea[0]+' · 随机选自'+tea[1]][s.step]
    effect({hot:s.step>0})
    if(s.step<3){
      $('.actions').append(btn(['温盏投茶','注水浸泡','出汤选文'][s.step],()=>{
        if(s.step!==1){
          s.step++
          if(s.step===3)pick()
          draw()
          if(s.step===3)effect({pour:true,hot:true,glow:'send'})
          return
        }
        for(const b of root.querySelectorAll('button'))b.disabled=true
        bowl.dataset.step='2';effect({pour:true,hot:true})
        $('.brewLabel').textContent='茶叶渐展…'
        later(()=>{s.step=2;draw()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:1400)
      },'primary'))
    }else{
      const chosen=index.find(x=>x.id===s.picked)
      tell(chosen.title,true)
      $('.actions').append(btn('开卷阅读',()=>visit(chosen.id),'primary'),btn('换一篇',()=>{pick();draw()}),btn('再沏一盏',()=>{s.step=0;draw()}))
    }
  }
  draw()
}

export function voyage({root,$,s,index,btn,effect,visit}){
  const issues=index.filter(d=>d.kind==='weekly').sort((a,b)=>a.date.localeCompare(b.date))
  const end=issues.length-1
  s.pos??=end
  root.innerHTML='<div class="round"></div><div class="riverDates"><time></time><time></time></div><input type="range" min="0" step="1" aria-label="选择周报日期"><div class="turnPage"></div><h2></h2><p class="excerpt"></p><div class="actions"></div>'
  const slider=$('input')
  slider.max=end
  const prev=btn('上一期',()=>select(s.pos-1)),next=btn('下一期',()=>select(s.pos+1))
  $('.turnPage').append(prev,btn('最新一期',()=>select(end)),next)
  $('.riverDates').firstChild.textContent=issues[0].date
  $('.riverDates').lastChild.textContent=issues[end].date
  const open=btn('阅读本期',()=>visit(issues[s.pos].id),'primary')
  $('.actions').append(open)
  function select(value){
    s.pos=Number(value)
    slider.value=s.pos
    const item=issues[s.pos]
    slider.setAttribute('aria-valuetext',item.date)
    $('.round').textContent=item.date+'　·　第 '+(s.pos+1)+' / '+issues.length+' 期'
    $('h2').textContent=item.title.replace(/^GitHub Trending 周报[：:]/,'').replace(/（\d{4}-\d\d-\d\d）$/,'')
    const summary=item.intro||item.text
    $('.excerpt').textContent=summary.slice(0,150)+(summary.length>150?'…':'')
    prev.disabled=s.pos===0;next.disabled=s.pos===end
    effect({voyage:(s.pos/Math.max(1,end)-.5)*2.05,glow:'notes'})
  }
  slider.oninput=()=>select(slider.value)
  select(s.pos)
}

export function boardGame({root,$,btn,tell,effect,s,later}){
  s.moves??=[]
  root.innerHTML='<div class="round">你执黑先行 · 横、竖或斜向连成五子获胜</div><div class="goban" role="group" aria-label="十三路五子棋盘"></div><p class="report" role="status"></p><div class="actions"></div>'
  const board=$('.goban'),total=size*size,center=Math.floor(total/2)
  let cells=[],ended=false,ticket=0
  const location=i=>String.fromCharCode(65+i%size)+(1+Math.floor(i/size))
  const undo=btn('悔棋',()=>{
    ticket++
    s.moves.splice(s.moves.length-(s.moves.length%2?1:2));draw()
  })
  $('.actions').append(undo,btn('重新开局',()=>{ticket++;s.moves=[];draw()}))
  for(let i=0;i<total;i++){
    const b=btn('',()=>{
      if(ended||cells[i]||s.moves.length%2)return
      s.moves.push(i)
      draw()
    })
    const row=Math.floor(i/size),col=i%size
    if([2,6,10].includes(row)&&[2,6,10].includes(col))b.dataset.star=''
    b.tabIndex=-1
    b.onkeydown=e=>{
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-size,ArrowDown:size}[e.key]
      if(!delta)return
      e.preventDefault()
      if((delta===-1&&!(i%size))||(delta===1&&i%size===size-1))return
      board.children[i+delta]?.focus()
    }
    b.onfocus=()=>{for(const cell of board.children)cell.tabIndex=cell===b?0:-1}
    board.append(b)
  }
  function draw(){
    cells=Array(total).fill(0)
    s.moves.forEach((v,n)=>cells[v]=1+n%2)
    const last=s.moves.at(-1),win=victory(cells,last)
    ended=!!win||s.moves.length===total
    const waiting=!!(s.moves.length%2)
    for(let i=0;i<total;i++){
      const cell=board.children[i],v=cells[i]
      cell.className=['','black','white'][v]
      if(last===i)cell.classList.add('last')
      if(win?.includes(i))cell.classList.add('win')
      cell.setAttribute('aria-label',location(i)+[' 空位',' 黑子',' 白子'][v])
      cell.setAttribute('aria-disabled',!!v||ended||waiting)
      if(!board.contains(document.activeElement))cell.tabIndex=i===(last??center)?0:-1
    }
    effect({moves:s.moves})
    undo.disabled=!s.moves.length
    if(win){tell(waiting?'黑棋连五，你赢了。':'白棋连五。可以悔棋再试。',true);return}
    if(ended){tell('满盘和棋。',true);return}
    if(!waiting){tell(last==null?'点击交点落子。也可用方向键和回车。':'白棋落在 '+location(last)+'，轮到你了。',false,last!=null);return}
    const id=++ticket
    tell('白棋思考中…')
    later(()=>{if(id===ticket){s.moves.push(reply(cells));draw()}},330)
  }
  draw()
}
