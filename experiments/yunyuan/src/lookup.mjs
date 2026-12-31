import {calculateSubnet} from '../../../src/components/Toolbox/logic.mjs'
const featured=['http','calc','rj45','subnet','osi','tool/json','doc/Linux/Bash命令与脚本速查','doc/容器/Kubernetes/kubectl速查','doc/容器/Docker命令速查','doc/其他/树莓派实现桌面时钟','tool/timestamp']
const tips={
  http:'输入 404、502 等状态码查看含义',
  calc:'输入 IP 和前缀，如 192.168.1.42/26',
  rj45:'T568A、T568B 线序与接线方法',
  subnet:'把 /24 划分为 /26 的计算示例',
  osi:'各层数据单元及英文名称对照',
  'tool/json':'格式化、压缩和校验 JSON',
  'doc/Linux/Bash命令与脚本速查':'常用命令、快捷键和脚本排查',
  'doc/容器/Kubernetes/kubectl速查':'集群上下文、资源查询和日志',
  'doc/容器/Docker命令速查':'镜像、容器、日志、网络和存储'
}
const aliases={
  http:'http状态码 错误码 响应码 状态码查询',calc:'子网掩码 网段计算 ip计算 子网计算器 网络地址',
  rj45:'网线线序 网线接法 水晶头接法 568a 568b rj-45 网线颜色',
  subnet:'划分子网 主机位 网络位',osi:'七层模型 osi七层'
}
const norm=v=>v.normalize('NFKC').toLowerCase()
const compact=v=>norm(v).replace(/\s+/g,'')
const priority=id=>featured.includes(id)?featured.indexOf(id):featured.length
export function makeIndex(docs,tools){
  const entries=[...docs,...tools.map(t=>({
    id:t.id==='subnet'?'calc':'tool/'+t.id,tool:t.id,online:!!t.online,title:t.title,group:t.group,description:t.description,tags:t.keywords
  }))]
  return entries.map(e=>{
    const title=compact(e.title)
    const group=norm(e.group)
    const tags=norm([e.tags,aliases[e.id],group.includes('kubernetes')?'k8s':''].join(' '))
    const desc=tips[e.id]||e.description.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replaceAll('&#39;',"'").replaceAll(String.fromCharCode(96),'')
    const fallback=e.text?.slice(0,125)||''
    const intro=desc.length>=9&&!desc.includes(' · 配置差异')?desc:fallback
    return {...e,short:title,category:group,keywords:tags,body:norm((e.text||'')+' '+e.description),intro}
  }).sort((a,b)=>priority(a.id)-priority(b.id)||Number(!!a.kind)-Number(!!b.kind)||(b.date||'').localeCompare(a.date||'')||a.group.localeCompare(b.group,'zh-CN')||a.title.localeCompare(b.title,'zh-CN',{numeric:true}))
}
export function splitWords(query){
  return [...new Set(norm(query.trim()).replace(/k8s\b/g,'kubernetes')
    .replace(/(\p{Script=Han})([a-z0-9])/gu,'$1 $2').replace(/([a-z0-9])(\p{Script=Han})/gu,'$1 $2')
    .split(/\s+/).filter(Boolean))]
}
export function lookup(query,{status,wiring}){
  const q=compact(query)
  if(/^(\d{1,3}\.){3}\d{1,3}\/\d+$/.test(q)){
    try{
      const net=calculateSubnet(q)
      return {id:'calc',title:net.cidr,pin:net.usable+' 个可用地址',lines:['可用范围 '+net.first+' – '+net.last,'掩码 '+net.mask+'　可用地址 '+net.usable+' 个'],address:q}
    }catch(e){return {id:'calc',title:'请检查网段',lines:[e.message],address:q,error:true}}
  }
  const code=q.match(/^(?:(?:http)?(?:状态码|错误码|响应码)?)?([1-5]\d\d)$/)?.[1]
  if(code&&status[code]){
    const [label,...rest]=status[code]
    return {id:'http',title:code+'  '+label,lines:[rest.join(' · ')],match:code}
  }
  const type=q.match(/^(?:rj-?45)?t?568([ab])(?:线序)?$/)?.[1]
  if(type||/^(rj-?45|网线线序|水晶头线序)$/.test(q)){
    const cols=type?[type==='a'?0:1]:[0,1]
    return {id:'rj45',title:'RJ45 线序 · 针脚 1 至 8',pin:type?'T568'+type.toUpperCase()+' 线序':'RJ45 线序',lines:cols.map(i=>'T568'+(i?'B':'A')+'　'+Object.values(wiring).map(row=>row[i]).join('、')),match:'T568'}
  }
}
export function rank(index,terms,hint){
  if(!terms.length)return index
  const scored=[]
  for(const item of index){
    let score=0
    if(item.id===hint)score=10000
    else{
      for(const term of terms){
        const points=item.short===term?300:item.category===term?150:item.short.startsWith(term)?130:item.short.includes(term)?100:
          item.category.includes(term)?52:item.keywords.includes(term)?38:item.body.includes(term)?9:0
        if(!points){score=0;break}
        score+=points
      }
    }
    if(score)scored.push({item,score})
  }
  return scored.sort((a,b)=>b.score-a.score).map(s=>s.item)
}
// Prefer the most specific body hit. For "HTTP 502" the useful excerpt is at
// the status code, even if the introduction also talks about HTTP.
export function bodyHit(item,terms){
  const lower=(item.text||'').toLowerCase()
  const candidates=terms.filter(t=>!item.short.includes(t)&&!item.category.includes(t)&&lower.includes(t))
  return candidates.map(term=>({term,count:lower.split(term).length}))
    .sort((a,b)=>a.count-b.count||b.term.length-a.term.length)[0]?.term
}
export function snippet(item,terms){
  const word=bodyHit(item,terms)
  if(!word)return item.intro
  const text=item.text
  const pos=text.toLowerCase().indexOf(word)
  const start=Math.max(0,pos-10)
  return (start?'…':'')+text.slice(start,pos+100)
}
