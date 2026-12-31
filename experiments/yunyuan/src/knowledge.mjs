import {places,slots} from './places.mjs'

const mapped=new Map()
for(const [place,info] of Object.entries(places)){
  info.actions.forEach(([,name],i)=>mapped.set(name,{place,slot:slots[i]}))
}
const networkSkills=['networking','nginx','dns-vpn']
export function destination(item){
  if(item.tool)return mapped.get(item.online?'online':'local')
  if(item.kind)return mapped.get(item.kind)
  if(networkSkills.includes(item.skill))return mapped.get('network')
  if(mapped.has(item.skill))return mapped.get(item.skill)
  const id=item.id
  if(id==='doc/开发运维速查')return mapped.get('cheats')
  if(/acme|OSS/.test(id))return mapped.get('network')
  return mapped.get('linux')
}

const pairs={
  docker:['kubernetes','istio'],kubernetes:['docker','observability','istio'],istio:['kubernetes','nginx'],
  linux:['security','coding'],windows:['linux'],security:['linux','networking'],
  mysql:['redis','oracle'],oracle:['mysql'],redis:['mysql'],ceph:['openstack','linux'],
  gitlab:['docker','ansible'],ansible:['linux','gitlab'],coding:['linux','gitlab'],
  terraform:['openstack','ansible'],openstack:['ceph','terraform'],observability:['sre','kubernetes'],
  sre:['observability','kubernetes'],networking:['dns-vpn','nginx'],nginx:['networking','dns-vpn'],'dns-vpn':['networking','nginx']
}
const relevantTools={
  linux:['chmod','cron'],windows:['timestamp'],security:['certificate','jwt'],docker:['docker','yaml'],
  kubernetes:['yaml','diff'],istio:['yaml','certificate'],nginx:['certificate','regex'],networking:['subnet','ip'],
  'dns-vpn':['dns','ip'],mysql:['timestamp','json'],oracle:['timestamp'],redis:['json'],ceph:['ip'],
  gitlab:['diff','yaml'],ansible:['yaml','diff'],terraform:['diff','json'],coding:['regex','json'],
  openstack:['subnet','ip'],sre:['timestamp','cron'],observability:['timestamp','json']
}
export function related(item,index){
  const refs=new Set(Array.from(item.html.matchAll(/href="#([^"?]+)/g),m=>m[1]))
  const neighbors=pairs[item.skill]||[]
  const candidates=[]
  for(const d of index){
    if(d.tool||item.id===d.id)continue
    let value=refs.has(d.id)?50:0
    if(d.links?d.links.includes(item.id):d.html.includes('href="#'+item.id+'"'))value+=14
    if(item.skill&&d.skill===item.skill)value+=26
    if(neighbors.includes(d.skill))value+=15-neighbors.indexOf(d.skill)
    if(d.skill==='kubernetes'&&item.skill==='docker'&&d.title.includes('pod基础'))value+=10
    if(item.kind&&d.kind===item.kind){
      value+=10
      if(d.date&&item.date)value+=12/(1+Math.abs(Date.parse(item.date)-Date.parse(d.date))/604800000)
      if(d.kind==='life'&&Number.isFinite(parseInt(d.title)))value+=8/(1+Math.abs(parseInt(item.title)-parseInt(d.title)))
    }
    if(item.kind==='about'&&d.featured)value+=30
    if(item.group===d.group&&!item.kind)value+=4
    if(value)candidates.push({d,value})
  }
  candidates.sort((a,b)=>b.value-a.value)
  const chosen=candidates.slice(0,3).map(c=>c.d)
  const across=candidates.find(({d})=>neighbors.includes(d.skill))
  if(across&&!chosen.some(d=>neighbors.includes(d.skill)))chosen.splice(1,0,across.d)
  const toolIds=[...new Set([...(relevantTools[item.skill]||[]),...Array.from(refs).filter(id=>id==='calc'||id.startsWith('tool/')).map(id=>id==='calc'?'subnet':id.slice(5))])]
  const tools=toolIds.map(id=>index.find(t=>t.tool===id)).filter(Boolean).slice(0,2)
  return [...chosen.slice(0,3),...tools]
}
export function matchesArea(d,key){
  if(['local','online'].includes(key))return d.tool&&(key==='online')===!!d.online
  if(key==='tools')return d.tool
  if(key==='network')return networkSkills.includes(d.skill)
  if(key==='featured')return d.featured
  if(key==='cheats')return d.cheat
  if(key==='weekly')return d.kind==='weekly'
  if(key==='surprise')return ['life','blog'].includes(d.kind)
  return d.kind===key||d.skill===key
}
export function countLabel(key,index){
  const fixed={send:'3 封信',quiz:'4 题'}
  if(fixed[key])return fixed[key]
  if(['about','calc','latest'].includes(key))return ''
  const n=index.filter(i=>matchesArea(i,key)).length
  return n?n+(['local','online','tools'].includes(key)?' 件':key==='weekly'?' 期':' 篇'):''
}
