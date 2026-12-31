import {formatJson,encodeBase64,decodeBase64,convertUrl} from '../../../src/components/Toolbox/logic.mjs'

export const transforms={
  pretty:['JSON 排版','json',x=>formatJson(x)],
  min:['JSON 压缩','json',x=>formatJson(x,0)],
  escape:['URL 编码','url',x=>convertUrl(x)],
  unescape:['URL 解码','url',x=>convertUrl(x,'component',true)],
  b64:['Base64 编码','base64',x=>encodeBase64(x)],
  un64:['Base64 解码','base64',x=>decodeBase64(x)]
}
export function transform(text,steps){
  for(const [i,id] of steps.entries()){
    try{
      text=transforms[id][2](text)
      if(text.length>200000)throw Error('结果过长，请缩短输入')
    }catch(e){throw Error('第 '+(i+1)+' 步「'+transforms[id][0]+'」'+e.message)}
  }
  return text
}

// A closed, single-table SQL exercise. Only the displayed columns and rows exist.
export const books=[
  {title:'溪山行记',shelf:'东',pages:96},
  {title:'雨窗集',shelf:'西',pages:172},
  {title:'飞桥图志',shelf:'东',pages:208},
  {title:'草木笺',shelf:'西',pages:80},
  {title:'星河录',shelf:'东',pages:136}
]
export const sqlTasks=[
  ['只列出东架的书名，保持原顺序。',"SELECT title FROM books WHERE shelf = '东'"],
  ['列出超过 120 页的书名和页数，按页数从少到多排列。','SELECT title, pages FROM books WHERE pages > 120 ORDER BY pages ASC'],
  ['只取页数最多的一本书的书名。','SELECT title FROM books ORDER BY pages DESC LIMIT 1']
]
export function queryBooks(query){
  const m=/^select\s+(\*|\w+(?:\s*,\s*\w+)*)\s+from\s+books(?:\s+where\s+(\w+)\s*(=|!=|<>|>=|<=|>|<)\s*('[^']*'|"[^"]*"|\d+))?(?:\s+order\s+by\s+(\w+)(?:\s+(asc|desc))?)?(?:\s+limit\s+(\d+))?\s*;?$/i.exec(query.trim())
  if(!m)throw Error('请从 SELECT … FROM books 开始。可选一个 WHERE 条件、ORDER BY 和 LIMIT，文字需加引号。')
  const [,select,filter,op,literal,sort,direction,limit]=m
  const columns=select==='*'?Object.keys(books[0]):select.toLowerCase().split(/\s*,\s*/)
  const field=filter?.toLowerCase(),order=sort?.toLowerCase()
  for(const c of [field,order,...columns])if(c&&!Object.hasOwn(books[0],c))throw Error('找不到列 '+c+'，可用 title、shelf 或 pages。')
  const rhs=literal&&(/^\d+$/.test(literal)?Number(literal):literal.slice(1,-1))
  if(field&&typeof books[0][field]!==typeof rhs)throw Error('pages 用整数，书名和书架用引号。')
  const compare=(a,b)=>a===b?0:a>b?1:-1
  const rows=books.filter(b=>{
    if(!field)return true
    const diff=compare(b[field],rhs)
    return {'=':!diff,'<>':!!diff,'!=':!!diff,'<':diff<0,'>':diff>0,'<=':diff<=0,'>=':diff>=0}[op]
  })
  if(order)rows.sort((a,b)=>(direction?.toLowerCase()==='desc'?-1:1)*compare(a[order],b[order]))
  return {columns,rows:rows.slice(0,limit===undefined?rows.length:Number(limit)).map(b=>columns.map(c=>b[c]))}
}

export const fleets=[
  {load:300,cap:[2,3,2],goal:'每台主机都要运行副本。'},
  {load:480,cap:[2,3,2],goal:'三台主机都要有副本，任意两台的数量差不超过 1。'},
  {load:670,cap:[2,3,2],goal:'流量到达高峰，利用三台主机的全部容量。'},
  {load:350,cap:[2,0,2],goal:'乙机检修。迁走乙机副本，并按新流量缩容。'}
]
export function validateFleet(level,allocation){
  const {load,cap}=fleets[level]
  const n=allocation.reduce((a,b)=>a+b,0),needed=Math.ceil(load/100)
  if(allocation.some((a,i)=>a>cap[i]))return '先迁走检修主机上的副本。'
  if(n<needed)return '还差 '+(needed-n)+' 个副本才够用。'
  if(n>needed)return '可以再减去 '+(n-needed)+' 个副本，节省空闲容量。'
  if(level<3&&allocation.includes(0))return '还有主机没有副本，试着分散一些。'
  if(level===1&&Math.max(...allocation)-Math.min(...allocation)>1)return '总数刚好，再把副本分配均匀。'
  return ''
}

export const size=13
const directions=[[1,0],[0,1],[1,1],[1,-1]]
function step(i,dx,dy,n){
  const x=i%size+dx*n,y=Math.floor(i/size)+dy*n
  return x<0||x>=size||y<0||y>=size?-1:x+size*y
}
export function victory(board,cell){
  if(!board[cell])return null
  for(const [dx,dy] of directions){
    const run=[cell]
    for(const sign of [-1,1])for(let n=1;n<5;n++){
      const c=step(cell,dx,dy,n*sign)
      if(board[c]!==board[cell])break
      run.push(c)
    }
    if(run.length>=5)return run
  }
  return null
}
export function reply(board){
  let best=-Infinity,move=-1
  for(let i=0;i<size*size;i++){
    if(board[i])continue
    let score=-.05*(Math.abs(i%size-6)+Math.abs(Math.floor(i/size)-6))
    for(const [dx,dy] of directions)for(let t=-4;t<=0;t++){
      let us=0,them=0,valid=true
      for(let k=t;k<t+5;k++){
        const slot=step(i,dx,dy,k)
        if(slot<0){valid=false;break}
        if(board[slot]===1)them++
        if(board[slot]===2)us++
      }
      if(valid&&!(us&&them))score+=us?[0,3,25,380,1000000][us]:[0,2,20,220,50000][them]
    }
    if(score>best){best=score;move=i}
  }
  return move
}
