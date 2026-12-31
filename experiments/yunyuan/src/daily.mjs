import {calendar,seasonOf} from './almanac.mjs'

// Entries reference the permanent poem URLs, never the order of a search result.
const feasts={除夕:'winter/25',春节:'spring/386',元宵:'spring/162',端午:'summer/15',
  七夕:'network/134',中秋:'cloud/139',重阳:'dongli/0'}
const turning=[
  'winter/7','winter/0','spring/165','spring/5','spring/171','spring/4','spring/170','spring/2',
  'summer/144','summer/171','summer/145','summer/0','summer/1','weekly/129',
  'autumn/156','autumn/6','autumn/3','autumn/9','autumn/176','autumn/0',
  'winter/5','winter/2','winter/115','winter/146'
]
const themes={
  spring:/春|桃|燕|柳|东风|花开|莺|芳草|新雨/,
  summer:/夏|荷|莲|芙蓉|菡萏|稻|蝉|竹|清泉|绿树|瀑布|纳凉|幽篁|清溪|水田/,
  autumn:/秋|枫|菊|落叶|霜叶|鸿雁|清露|明月|梧桐|登高|落日|归舟/,
  winter:/冬|梅|雪|冰|寒|岁暮|霜|北风|腊/
}
export function buildDaily(shelves,selected){
  const special=new Set([...turning,...Object.values(feasts)])
  const index={},paths={spring:[],summer:[],autumn:[],winter:[]}
  for(const id of new Set([...selected,...special])){
    const [place,i]=id.split('/'),p=shelves[place][i]
    if(!p||p.index!==Number(i))throw Error('每日题诗编号失效 '+id)
    if(special.has(id)){index[id]=[p.first,p.second];continue}
    if(![p.first,p.second].every(half=>/^[\p{Script=Han}]{4,7}$/u.test(half)))continue
    const words=p.first+p.second
    const hits=Object.keys(themes).filter(k=>themes[k].test(words))
    // Keep stray winter verses out of the peach garden, even in the old
    // spring anthology where "梨花" may be a simile for a snowstorm.
    const season=hits.includes(place)?place:hits[0]||(!themes[place]?null:place)
    if(!season)continue
    if(hits.length>1&&/雪|寒梅/.test(words)&&season!=='winter')continue
    paths[season].push(id)
    index[id]=[p.first,p.second]
  }
  return {index,paths}
}
export function dailyPoem(book,date=new Date()){
  const c=calendar(date),path=book.paths[seasonOf(c.term)]
  const id=feasts[c.festival]||(c.change&&turning[c.term])||path[(c.stamp%path.length+path.length)%path.length]
  const [first,second]=c.festival==='中秋'?['但愿人长久','千里共婵娟']:book.index[id]
  return {id,first,second,href:'/garden/'+(c.festival==='中秋'?'?verse=moon':'')+'#'+id}
}
