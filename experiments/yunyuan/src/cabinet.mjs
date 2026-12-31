import {hiddenPoems,skies} from './pastime.mjs'

export const localDay=(date=new Date())=>[date.getFullYear(),date.getMonth()+1,date.getDate()].map(v=>String(v).padStart(2,'0')).join('-')
const key='yunyuan.cabinet.v1'
const blank=()=>({books:[],clips:[],notes:[],finds:[]})
export function cabinet(storage,log,aliases={}){
  let state=blank(),local=!!storage
  const work=id=>aliases[id]||id
  function checked(raw,resolve){
    const out=blank()
    const ensure=ok=>{if(!ok)throw Error('无法识别这份诗册，请检查文件。')}
    const bounded=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n
    const list=rows=>{ensure(Array.isArray(rows));return rows}
    const verify=id=>{
      ensure(typeof id==='string'&&/^[a-z]+\/(?:0|[1-9]\d*)$/.test(id)&&(!resolve||resolve(id)))
      return id
    }
    for(const {name,ids} of list(raw.books)){
      ensure(bounded(name,24))
      out.books.push({name:name.trim(),ids:list(ids).map(verify)})
    }
    for(const {id,n} of list(raw.clips)){
      verify(id)
      ensure(Number.isInteger(n)&&n>=0&&(!resolve||resolve(id).content.split('\n')[n]))
      out.clips.push({id,n})
    }
    for(const {id,text} of list(raw.notes)){
      ensure(bounded(text,1000))
      out.notes.push({id:verify(id),text})
    }
    for(const {id,day,mood} of list(raw.finds)){
      ensure(hiddenPoems.some(r=>r.id===id)&&Object.hasOwn(skies,mood)&&typeof mood==='string')
      ensure(typeof day==='string'&&/^\d{4}-\d\d-\d\d$/.test(day)&&localDay(new Date(day+'T12:00'))===day)
      out.finds.push({id:verify(id),day,mood})
    }
    return out
  }
  try{
    const raw=storage?.getItem(key)
    if(raw)state=checked(JSON.parse(raw))
  }catch{local=false}
  function save(){
    if(!local)return
    try{storage.setItem(key,JSON.stringify(state))}catch{local=false}
  }
  const matches=(a,b)=>work(a)===work(b)
  function toggle(list,test,value){
    const i=list.findIndex(test)
    if(i<0)list.unshift(value)
    else list.splice(i,1)
    save()
  }
  function merge(raw,resolve){
    if(raw?.format!==key)throw Error('版本不符，请选择从云园导出的诗册。')
    // Validate every reference before changing either store.
    const incoming=checked(raw,resolve)
    const history={}
    for(const k of ['saved','recent']){
      if(!Array.isArray(raw[k])||raw[k].some(id=>typeof id!=='string'||!/^([a-z]+)\/(0|[1-9]\d*)$/.test(id)||!resolve(id)))throw Error('诗篇编号有误。')
      history[k]=raw[k]
    }
    for(const {name,ids} of incoming.books){
      let book=state.books.find(b=>b.name===name)
      if(!book){book={name,ids:[]};state.books.push(book)}
      const known=new Set(book.ids.map(work))
      for(const id of ids){
        if(!known.has(work(id)))book.ids.push(id)
        known.add(work(id))
      }
    }
    for(const k of ['clips','notes','finds']){
      const stamp=row=>k==='clips'?work(row.id)+'/'+row.n:k==='notes'?work(row.id):row.id
      const known=new Set(state[k].map(stamp))
      for(const row of incoming[k]){
        if(!known.has(stamp(row)))state[k].push(row)
        known.add(stamp(row))
      }
    }
    log.merge(history)
    save()
  }
  return {
    get data(){return state},
    get persistent(){return local&&log.persistent},
    snapshot:()=>({format:key,...log.snapshot(),...structuredClone(state)}),merge,
    create(name,id){
      name=name.trim()
      if(!name||name.length>24||state.books.some(b=>b.name===name))return false
      state.books.unshift({name,ids:id?[id]:[]});save()
      return true
    },
    drop(book){state.books=state.books.filter(b=>b!==book);save()},
    contains:(book,id)=>book.ids.some(other=>matches(other,id)),
    include:(book,id)=>toggle(book.ids,other=>matches(other,id),id),
    clipped:(id,n)=>state.clips.some(row=>matches(row.id,id)&&row.n===n),
    clip:(id,n)=>toggle(state.clips,row=>matches(row.id,id)&&row.n===n,{id,n}),
    note:id=>state.notes.find(row=>matches(row.id,id))?.text||'',
    annotate(id,text){
      state.notes=state.notes.filter(row=>!matches(row.id,id))
      if(text.trim())state.notes.unshift({id,text:text.trim().slice(0,1000)})
      save()
    },
    find(id,mood,day=localDay()){
      if(state.finds.some(r=>r.id===id))return
      state.finds.unshift({id,day,mood});save()
    }
  }
}
