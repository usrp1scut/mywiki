import {terms,hours} from './almanac.mjs'

export function seasonalPicker({panel,make,button,page},clock,apply,back){
  page('岁时',back)
  let {term,hour}=clock
  function group(title,name,labels,start,select,chosen){
    const list=make('div','',name)
    list.setAttribute('role','group')
    list.setAttribute('aria-label',title)
    for(let j=0;j<labels.length;j++){
      const i=(j+start)%labels.length
      const option=button(labels[i],()=>{
        for(const el of list.children)el.setAttribute('aria-pressed',el===option)
        select(i)
      })
      option.setAttribute('aria-pressed',i===chosen)
      list.append(option)
    }
    panel.append(make('h3',title),list)
  }
  group('二十四节气','terms',terms,2,i=>term=i,term)
  group('十二时辰','hours',hours,0,i=>hour=i,hour)
  const actions=make('div','','inks')
  const submit=button('看园景',()=>apply({term,hour}))
  submit.className='primary'
  actions.append(button('回到此刻',()=>apply(null)),submit)
  panel.append(actions)
}

// Keep the permanent poem ID in the hash. The query only holds bounded
// visual settings. Never put a visitor's inscription or library into a URL.
export function readShare(query){
  const q=new URLSearchParams(query)
  const mood=q.get('sky')
  if(!['sun','rain','snow','night'].includes(mood))return
  if(!/^\d{1,2}$/.test(q.get('t'))||!/^\d{1,2}$/.test(q.get('h')))return
  const term=Number(q.get('t')),hour=Number(q.get('h'))
  if(term>23||hour>11)return
  const values=q.get('view')?.split(',').map(Number)
  const view=values?.length===6&&values.every(Number.isFinite)&&
    Math.abs(values[0])<=3.142&&values[1]>=.42&&values[1]<=1.35&&values[2]>=.36&&values[2]<=1.35&&
    values.slice(3).every(n=>Math.abs(n)<10)?values:null
  return {mood,term,hour,view,preview:q.has('preview')}
}
export function shareURL(page,id,air,view,preview){
  const url=new URL(page)
  const moon=id==='cloud/139'&&url.searchParams.get('verse')==='moon'
  url.hash=id
  url.search=new URLSearchParams({sky:air.mood,t:air.term,h:air.hour})
  if(moon)url.searchParams.set('verse','moon')
  if(preview)url.searchParams.set('preview','1')
  if(view)url.searchParams.set('view',view)
  return url.href
}
