import {places} from './places.mjs'
import {fleets,validateFleet,books,sqlTasks,queryBooks} from './games.mjs'
import {teahouse,voyage,boardGame,workbench} from './leisure.js'

export const gameTitles={
  network:'网线接线',systems:'权限开门',cloud:'调度副本',data:'藏书寻卷',delivery:'组装流水线',
  platform:'观测排障',tools:'工具组合',life:'沏茶选文',weekly:'泛舟寻刊',about:'五子棋'
}
const gameMap={network:wiringGame,systems:gate,cloud:cloudGame,data:archive,delivery:deliveryGame,
  platform:observatory,tools:workbench,life:teahouse,weekly:voyage,about:boardGame}
const shortcuts={
  network:['rj45','send'],systems:['doc/Linux/chmod权限速查','tool/chmod'],
  cloud:['doc/容器/Kubernetes/pod节点调度','doc/容器/Kubernetes/kubectl速查'],
  data:['doc/数据库/MySQL/单表查询练习'],delivery:['gitlab','ansible'],
  platform:['observability','sre'],tools:['tools'],life:['life','blog'],weekly:['weekly'],about:['quiz']
}
const names={quiz:'手谈小测',send:'飞桥传信',gitlab:'GitLab 笔记',ansible:'Ansible 笔记',observability:'可观测性',sre:'SRE 笔记',tools:'全部工具',life:'生活指南',blog:'博客随笔',weekly:'周报归档'}
export function play(ctx){
  const {article,key,effect,index,state}=ctx
  article.innerHTML='<div class="playHead"><span></span><h1></h1></div><div id="activity"></div><div class="studyLinks"></div>'
  article.querySelector('.playHead span').textContent=places[key].title+' · 游艺'
  article.querySelector('h1').textContent=gameTitles[key]
  const root=article.querySelector('#activity')
  const $=s=>root.querySelector(s)
  const btn=(name,act,cls='')=>{
    const b=document.createElement('button')
    b.textContent=name;b.className=cls;b.type='button';b.onclick=act
    return b
  }
  for(const id of shortcuts[key]){
    const label=names[id]||index.find(i=>i.id===id)?.title
    if(!label)continue
    const a=document.createElement('a')
    a.textContent=label;a.href='#'+id
    article.querySelector('.studyLinks').append(a)
  }
  // Redrawing a board must not strand keyboard focus at the top of the page.
  root.addEventListener('click',event=>{
    const from=event.target.closest('button')
    if(event.detail||!from)return
    const id=from.getAttribute('aria-label')||from.textContent
    queueMicrotask(()=>{
      if(!root.isConnected||from.isConnected)return
      const next=[...root.querySelectorAll('button:enabled')].find(b=>(b.getAttribute('aria-label')||b.textContent)===id)
      ;(next||$('.primary')||$('button:enabled'))?.focus({preventScroll:true})
    })
  },true)
  const timers=new Set()
  function later(run,ms){
    const id=setTimeout(()=>{timers.delete(id);run()},ms)
    timers.add(id)
  }
  function tell(text,correct=false,reveal=true){
    const n=$('.report')
    n.textContent=text;n.classList.toggle('done',correct)
    if(!text||!reveal)return
    requestAnimationFrame(()=>{
      if(!n.isConnected||n.textContent!==text)return
      const extra=n.getBoundingClientRect().bottom-article.getBoundingClientRect().bottom+12
      if(extra>0)article.scrollTop+=extra
    })
  }
  const clean=gameMap[key]({...ctx,root,$,s:state,btn,tell,later})
  return ()=>{for(const id of timers)clearTimeout(id);clean?.();effect(null)}
}

const wires=[['白橙','#c35e21'],['橙','#c35e21'],['白绿','#298557'],['绿','#298557'],['白蓝','#3067ac'],['蓝','#3067ac'],['白棕','#794435'],['棕','#794435']]
function wiringGame({root,$,btn,s,tell,wiring,effect}){
  s.order??=[];s.a??=false
  function draw(){
    root.innerHTML='<div class="options"></div><p>从引脚 1 到 8 依次点选线芯。点已排好的线芯可取回。</p><div class="plug"></div><div class="wirePool"></div><div class="actions"></div><p class="report" role="status"></p>'
    for(const a of [false,true]){
      const b=btn(a?'T568A':'T568B',()=>{s.a=a;s.order=[];draw()})
      b.setAttribute('aria-pressed',s.a===a);$('.options').append(b)
    }
    for(let i=0;i<8;i++){
      const m=s.order[i]
      const b=btn(String(i+1),()=>{s.order.splice(i,1);draw()})
      b.disabled=m===undefined
      if(!b.disabled){
        b.style.setProperty('--wire',wires[m][1])
        b.className=m%2?'solid':'striped'
        b.setAttribute('aria-label','取回第 '+(i+1)+' 根'+wires[m][0]+'线')
        b.insertAdjacentHTML('beforeend','<small>'+wires[m][0]+'</small>')
      }
      $('.plug').append(b)
    }
    for(const i of [4,1,6,3,2,7,0,5]){
      const b=btn(wires[i][0],()=>{s.order.push(i);draw()},i%2?'solid':'striped')
      b.style.setProperty('--wire',wires[i][1])
      b.disabled=s.order.includes(i)
      $('.wirePool').append(b)
    }
    const check=btn('测试连通',()=>{
      const at=s.order.findIndex((v,i)=>wires[v][0]!==wiring[i+1][s.a?0:1])
      if(at!==-1){
        $('.plug').children[at].classList.add('wrong')
        tell('引脚 '+(at+1)+' 应为'+wiring[at+1][s.a?0:1]+'。点这个引脚取回线芯，再重新排线。')
        return
      }
      effect({letter:true})
      tell((s.a?'T568A':'T568B')+' 线序正确，信号已接通。两端采用同一标准就是直通线。',true)
    },'primary')
    check.disabled=s.order.length!==8
    $('.actions').append(check,btn('退一根',()=>{s.order.pop();draw()}),btn('重排',()=>{s.order=[];draw()}))
    tell('已接 '+s.order.length+' / 8',false,false)
  }
  draw()
}

function gate({root,$,btn,s,tell,effect}){
  const tasks=[
    [640,'城楼账册','主人可读写，同组只读，其他人无权访问。'],
    [750,'巡城脚本','主人拥有全部权限，同组可读和执行，其他人无权访问。'],
    [604,'告示副本','主人可读写，同组无权限，其他人只能读。']
  ]
  s.level??=0;s.bits??=[0,0,0]
  function draw(){
    const [answer,file,desc]=tasks[s.level]
    root.innerHTML='<div class="round"></div><p></p><div class="rights"></div><div class="modeLine"><code></code><output></output></div><div class="actions"></div><p class="report" role="status"></p>'
    $('.round').textContent='第 '+(s.level+1)+' 关 · '+file
    $('p').textContent=desc
    const names=['主人','同组','其他人']
    function show(){
      $('code').textContent='chmod '+s.bits.join('')
      $('output').textContent=s.bits.map(bits=>[4,2,1].map((n,i)=>bits&n?'rwx'[i]:'–').join('')).join(' ')
    }
    for(const [r,name] of names.entries()){
      const row=document.createElement('div')
      const label=document.createElement('b')
      label.textContent=name;row.append(label)
      for(const [i,n] of [4,2,1].entries()){
        const text=['读','写','执行'][i]
        const b=btn(text+' '+n,()=>{
          s.bits[r]^=n;b.setAttribute('aria-pressed',!!(s.bits[r]&n))
          show();tell('');effect(null)
        })
        b.setAttribute('aria-label',name+text)
        b.setAttribute('aria-pressed',!!(s.bits[r]&n))
        b.disabled=!!s.won
        row.append(b)
      }
      $('.rights').append(row)
    }
    show()
    if(s.won){
      effect({open:true,glow:'calc'})
      tell('城门已开。'+answer+' 对应的权限恰好满足要求。',true)
      $('.actions').append(btn(s.level===2?'再玩一次':'下一关',()=>{s.level=(s.level+1)%3;s.won=false;s.bits=[0,0,0];effect(null);draw()},'primary'))
    }else{
      $('.actions').append(btn('试开城门',()=>{
        const row=s.bits.findIndex((v,i)=>v!==+String(answer)[i])
        if(row<0){s.won=true;draw();return}
        const want=+String(answer)[row]
        const n=[4,2,1].find(n=>(want^s.bits[row])&n)
        tell(names[row]+(want&n?'缺少':'多了')+({4:'读',2:'写',1:'执行'})[n]+'权限。')
      },'primary'),btn('清空',()=>{s.bits=[0,0,0];draw()}))
    }
  }
  draw()
}

function cloudGame({root,$,s,btn,tell,effect}){
  s.level??=0;s.allocation??=[2,1,0]
  function draw(){
    const {load,goal,cap}=fleets[s.level],a=s.allocation
    root.innerHTML='<div class="round"></div><p></p><div class="fleet"></div><div class="modeLine"><b></b><output></output></div><div class="actions"></div><p class="report" role="status"></p>'
    $('.round').textContent=['初次部署','扩容分流','流量高峰','缩容与检修'][s.level]+' · '+load+' 请求 / 秒'
    $('p').textContent='每个副本每秒处理 100 个请求，用最少的副本满足流量。'+goal
    for(const [i,name] of ['甲','乙','丙'].entries()){
      const host=document.createElement('div')
      host.innerHTML='<b>'+name+'机</b><div class="pods"></div><small></small>'
      for(let j=0;j<Math.max(a[i],cap[i]);j++)host.querySelector('.pods').insertAdjacentHTML('beforeend','<i class="'+(j>=cap[i]?'excess':j<a[i]?'occupied':'')+'"></i>')
      host.querySelector('small').textContent=cap[i]?a[i]+' / '+cap[i]+' 副本':'检修中 · '+a[i]
      for(const sign of [-1,1]){
        const b=btn(sign>0?'＋':'−',()=>{a[i]+=sign;draw()})
        b.setAttribute('aria-label',name+'机'+(sign>0?'增加':'减少')+'副本')
        b.disabled=!!s.won||(sign>0?a[i]>=cap[i]:!a[i])
        host.append(b)
      }
      $('.fleet').append(host)
    }
    const n=a.reduce((t,v)=>t+v,0)
    $('.modeLine b').textContent='共 '+n+' 个副本'
    $('output').textContent='容量 '+n*100+' / 秒'
    effect({floors:Math.max(3,Math.min(7,n)),glow:s.won?'notes':null})
    if(s.won){
      tell('调度成功，空闲容量为每秒 '+(n*100-load)+' 个请求。',true)
      $('.actions').append(btn(s.level===3?'重新调度':'下一轮',()=>{s.won=false;s.level=(s.level+1)%4;if(!s.level)s.allocation=[2,1,0];draw()},'primary'))
    }else $('.actions').append(btn('提交调度',()=>{
      const why=validateFleet(s.level,a)
      if(why)tell(why)
      else{s.won=true;draw()}
    },'primary'))
  }
  draw()
}

function archive({root,$,s,btn,tell,effect}){
  s.level??=0
  function table(columns,rows){
    const t=document.createElement('table')
    for(const [i,row] of [columns,...rows].entries()){
      const tr=t.insertRow()
      for(const value of row){
        const cell=document.createElement(i?'td':'th')
        cell.textContent=value;tr.append(cell)
      }
    }
    return t
  }
  function draw(){
    const [question,solution]=sqlTasks[s.level]
    root.innerHTML='<div class="round">书目表 · books</div><p></p><label for="sql">SQL 查询</label><textarea id="sql" maxlength="1000" rows="3" spellcheck="false"></textarea><div class="actions"></div><div id="rows"></div><p class="report" role="status"></p>'
    $('.round').after(table(Object.keys(books[0]),books.map(b=>Object.values(b))))
    $('p').textContent='第 '+(s.level+1)+' 题 · '+question
    const input=$('#sql')
    input.value=s.query??'SELECT * FROM books'
    const next=btn(s.level===2?'再来一次':'下一题',()=>{s.level=(s.level+1)%3;s.query=null;effect(null);draw()},'primary')
    function changed(){
      s.query=input.value;next.hidden=true;tell('')
      $('#rows').replaceChildren();effect(null)
    }
    input.oninput=changed
    function run(){
      changed()
      try{
        const result=queryBooks(input.value)
        $('#rows').append(table(result.columns,result.rows))
        const won=JSON.stringify(result)===JSON.stringify(queryBooks(solution))
        tell(won?'找到了，书目和顺序都正确。':'查到 '+result.rows.length+' 行。再核对列名、条件和排序。',won)
        next.hidden=!won
        if(won)effect({glow:'notes'})
      }catch(e){tell(e.message)}
    }
    input.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();run()}}
    next.hidden=true
    $('.actions').append(btn('运行查询',run,'primary'),btn('提示',()=>tell(['用 WHERE 按 shelf 筛选，书架名加单引号。','先用 WHERE，再用 ORDER BY 指定 pages。','用 DESC 从大到小排列，再用 LIMIT 1 取第一行。'][s.level])),
      btn('填入示例',()=>{input.value=solution;changed();input.focus()}),next)
  }
  draw()
}

const routes=[
  {label:'自动发布',text:'从取回代码开始。先检查格式，再构建制品，测试通过才能发布。',steps:['检出代码','格式检查','构建制品','集成测试','发布上线'],order:[2,4,0,3,1]},
  {label:'灰度验证',text:'先部署到预发环境，冒烟测试通过后分流 5%。观察指标稳定再全量。',steps:['部署预发','冒烟测试','灰度 5%','观察指标','全量发布'],order:[4,3,1,0,2]}
]
function deliveryGame({root,$,btn,s,tell,effect,later}){
  s.level??=0;s.flow??=[]
  let running=false
  function draw(){
    const plan=routes[s.level],steps=plan.steps
    root.innerHTML='<div class="round"></div><p></p><ol class="flow"></ol><div class="parts"></div><div class="actions"></div><p class="report" role="status"></p>'
    $('.round').textContent=plan.label+' · '+s.flow.length+' / '+steps.length
    $('p').textContent=plan.text
    for(const [i,id] of s.flow.entries()){
      const li=document.createElement('li')
      const b=btn(steps[id]+'　×',()=>{s.flow.splice(i,1);draw()})
      b.setAttribute('aria-label','取下'+steps[id])
      li.append(b);$('.flow').append(li)
    }
    if(!s.flow.length)$('.flow').innerHTML='<li>按顺序选取下方工序</li>'
    const add=()=>{for(const id of plan.order)if(!s.flow.includes(id)){
      $('.parts').append(btn(steps[id],()=>{s.flow.push(id);draw()}))
    }}
    if(!s.won)add()
    const run=btn('运行流水线',()=>{
      running=true
      const nodes=[...$('.flow').children]
      for(const b of root.querySelectorAll('button'))b.disabled=true
      const advance=i=>{
        const id=s.flow[i]
        if(id===undefined){
          running=false;s.won=true;draw();return
        }
        if(id!==i){
          effect({speed:.04,alert:true,glow:'calc'})
          nodes[i].className='failed'
          for(const b of root.querySelectorAll('button'))b.disabled=false
          tell('第 '+(i+1)+' 步未通过。先做「'+steps[i]+'」。点错位的工序可取下重组。')
          running=false;return
        }
        nodes[i].className='passed'
        effect({speed:1.6,glow:'calc'})
        tell('正在执行「'+steps[id]+'」…')
        later(()=>advance(i+1),340)
      }
      advance(0)
    },'primary')
    run.disabled=s.flow.length!==steps.length
    if(s.won){
      for(const el of $('.flow').children){el.className='passed';el.firstChild.disabled=true;el.firstChild.textContent=el.firstChild.textContent.replace('　×','')}
      effect({speed:.54,glow:'notes'})
      tell('五道工序全部通过，模拟发布完成。',true)
      $('.actions').append(btn(s.level?'再玩一次':'下一条流水线',()=>{s.level=1-s.level;s.won=false;s.flow=[];draw()},'primary'))
    }else{
      effect({speed:.06+s.flow.length*.085})
      $('.actions').append(run,btn('重组',()=>{if(!running){s.flow=[];draw()}}))
    }
  }
  draw()
}

const incidents=[
  {hint:'访问量平稳，页面突然变慢。找出等待时间最长的环节。',labels:['入口请求','连接等待','主机负载'],
    metrics:[[65,67,65,68,64,65,67,65],[5,7,6,12,30,68,81,94],[31,29,34,30,29,34,30,35]],
    details:['入口从每秒 65 次请求变为 65 次，流量未明显变化。','连接等待从 5 ms 增至 940 ms。追踪中大部分时间在等待连接。','CPU 约 35%，磁盘队列没有堆积。'],
    actions:['增加入口带宽','修复连接未释放','扩充静态缓存'],correct:1,reason:'模拟修复后，连接及时归还，等待时间回落。'},
  {hint:'一批新版本上线后，订单服务报错。对照各版本的指标。',labels:['旧版错误','入口请求','新版错误'],
    metrics:[[7,9,4,5,7,6,8,7],[51,52,48,50,55,47,52,51],[2,3,5,12,75,89,82,92]],
    details:['旧版本请求正常，错误率一直低于 0.1%。','入口请求保持在每秒约 50 次，排队时间很短。','新版本发布后错误率升至 9.2%，异常集中在新版本。'],
    actions:['暂停放量并回退新版','调整日志采样','增加旧版超时'],correct:0,reason:'流量已回到稳定版本，监控恢复正常。'}
]
function observatory({root,$,btn,s,tell,effect}){
  s.level??=0;s.metric??=0;s.seen??=[]
  function draw(){
    const event=incidents[s.level]
    root.innerHTML='<div class="round"></div><p></p><div class="options"></div><div class="plot"></div><p class="clue"></p><div class="diagnose"></div><p class="report" role="status"></p>'
    $('.round').textContent='模拟告警 '+(s.level+1)+' / 2 · '+(s.won?'已恢复':'待定位')
    $('p').textContent=event.hint
    effect({glow:'notes',alert:!s.won})
    for(const [i,label] of event.labels.entries()){
      const b=btn(label,()=>{s.metric=i;draw()})
      b.setAttribute('aria-pressed',i===s.metric);$('.options').append(b)
    }
    s.seen[s.metric]=true
    const values=event.metrics[s.metric].slice()
    const abnormal=s.metric===(s.level?2:1)
    if(s.won)values.push(...(abnormal?[23,9,6]:[values.at(-1),values.at(-1),values.at(-1)]))
    const points=values.map((v,i)=>[6+i*368/(values.length-1),98-v*.9])
    const color=abnormal&&!s.won?'#ac4226':'#216057'
    $('.plot').innerHTML='<svg viewBox="0 0 380 110" aria-hidden="true"><path d="M6 10H374M6 54H374M6 98H374" stroke="#d8d4c3"/><polygon points="6,98 '+points.join(' ')+' 374,98" fill="'+color+'" opacity=".09"/><polyline fill="none" stroke="'+color+'" stroke-width="2.6" points="'+points.join(' ')+'"/>'+points.map(([x,y])=>'<circle r="3" fill="'+color+'" cx="'+x+'" cy="'+y+'"/>').join('')+'</svg><small>十分钟前</small><small>相对趋势</small><small>现在</small>'
    $('.clue').textContent=event.details[s.metric]
    if(!s.won){
      for(const [i,label] of event.actions.entries())$('.diagnose').append(btn(label,()=>{
        if(s.seen.filter(Boolean).length<2){tell('先对照至少两组指标，再选择处理方式。');return}
        if(i!==event.correct){tell('告警仍在。比较哪项指标与故障同时升高。');return}
        s.won=true;s.metric=s.level?2:1;draw()
      }))
    }else{
      tell(event.reason,true)
      $('.diagnose').append(btn(s.level?'重新排障':'下一个告警',()=>{s.level=1-s.level;s.seen=[];s.metric=0;s.won=false;draw()},'primary'))
    }
  }
  draw()
}
