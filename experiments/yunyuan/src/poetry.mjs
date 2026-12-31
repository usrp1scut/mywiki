import {Poetry} from '../../../src/data/精选诗词表.js'

// Link each clickable landmark to a poem in the site's original anthology.
// The same selected couplet supplies the inscription and the matching game.
const poem=(title,line,mood='sun')=>{
  const original=Poetry.find(item=>item.title===title)
  const couplet=original?.content.replace(/\s/g,'').split(/[。！？；]/).find(s=>s.startsWith(line+'，'))
  const [first,second]=couplet?.split('，')||[]
  if(!first||!second)throw new Error('未找到诗句 '+title+' '+line)
  return {...original,first,second,mood}
}
export const overview=poem('终南别业','行到水穷处')
// Centres and crown heights of the mesh groups in model/park.py.
export const park={
  spring:['春桃',[-5.42,1.72,1.08],3.17],
  summer:['夏荷',[3.06,.75,3.15],1.51],
  autumn:['秋枫',[-5.09,1.87,-2.01],2.78],
  winter:['冬雪',[3.74,1.31,-1.96],2.55],
  network:['飞桥',[0,1,.136],1.58],
  systems:['松泉',[-2.48,1.24,-1.82],2.89],
  cloud:['叠阁',[.21,1.99,-3.51],4.13],
  weekly:['归帆',[-.33,.74,3.54],1.88],
  guanshan:['关山',[2.53,2.05,-4.14],3.23],
  dongli:['东篱',[-3.96,.88,2.52],1.56]
}
export const scenes={
  network:['飞桥','飞桥水脉','听澜'],
  systems:['松泉','松间听泉','山居'],
  cloud:['叠阁','云中叠阁','登高'],
  weekly:['归帆','两岸归帆','行舟'],
  guanshan:['关山','关山落照','边塞'],
  dongli:['东篱','东篱南山','守拙']
}
// The source books retain their original keys and order for shared URLs.
export const collections={
  systems:[poem('山居秋暝','明月松间照','night'),poem('感遇·江南有丹橘','江南有丹橘'),poem('蝉','本以高难饱')],
  network:[poem('卜算子·咏梅','驿外断桥边','rain'),poem('定风波·莫听穿林打叶声','莫听穿林打叶声','rain'),poem('泊秦淮','烟笼寒水月笼沙','night')],
  cloud:[poem('登岳阳楼','昔闻洞庭水'),poem('宣州谢朓楼饯别校书叔云','长风万里送秋雁'),poem('登高','风急天高猿啸哀')],
  data:[poem('破阵子·为陈同甫赋壮词以寄之','醉里挑灯看剑','night'),poem('春望','烽火连三月'),poem('诉衷情·当年万里觅封侯','当年万里觅封侯'),poem('永遇乐·京口北固亭怀古','千古江山')],
  delivery:[poem('过青溪水作','声喧乱石中'),poem('渔翁','烟销日出不见人'),poem('丽人行','三月三日天气新'),poem('庐山谣寄卢侍御虚舟','五岳寻仙不辞远')],
  platform:[poem('月下独酌四首·其一','举杯邀明月','night'),poem('水调歌头·明月几时有','不知天上宫阙','night'),poem('卜算子·黄州定慧院寓居作','缺月挂疏桐','night')],
  tools:[poem('江雪','孤舟蓑笠翁','snow')],
  life:[overview,poem('将进酒','人生得意须尽欢','night'),poem('闻官军收河南河北','白日放歌须纵酒')],
  weekly:[poem('早发白帝城','两岸猿声啼不住'),poem('渔翁','渔翁夜傍西岩宿'),poem('梦游天姥吟留别','海客谈瀛洲')],
  about:[poem('秋词','晴空一鹤排云上'),poem('秋波媚·七月十六日晚登高兴亭望长安南山','秋到边城角声哀','night'),poem('满江红·写怀','三十功名尘与土')]
}

export const anthology=Poetry.map(({title})=>{
  const place=Object.keys(collections).find(key=>collections[key].some(p=>p.title===title))
  if(!place)throw new Error('尚未入园的诗篇 '+title)
  const index=collections[place].findIndex(p=>p.title===title)
  return {...collections[place][index],place,index}
})

export function shuffle(items){
  const copy=[...items]
  for(let i=copy.length-1;i>0;--i){
    const j=Math.floor(Math.random()*(i+1))
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}

// An anthology can mention lotus flowers several stanzas away from the
// inscription. Prefer pairs that evoke the landscape on their own.
const motifs={
  spring:/春|桃花|烟花三月|海棠|早莺|杏花|新燕|杨柳|芳菲/,
  summer:/荷(?!锄|笠|担|薪|戈|衣|恩|重|蓑)|莲(?!花峰)|芙蓉|夏|暑|纳凉|菡萏|藕花|芰|绿阴/,
  autumn:/秋|霜叶|枫|红叶|重阳|落木|叶声落|菊|寒蝉/,
  winter:/冬|雪|寒梅|腊梅|冰|冻|腊月/,
  network:/桥|渡|津渡|岸|水|溪|江|波/,
  systems:/松|泉|竹|瀑|涧|山|溪|峰|壑|林|古木/,
  cloud:/楼|阁|登|塔|高处|望远|云|台上|诸峰/,
  weekly:/舟|帆|船|渔|两岸|烟涛|江上|江岸|江水|浦口|兰桡|扁舟|归棹/
}

const blizzard=p=>p.title==='白雪歌送武判官归京'
export function fitsScene(key,p){
  const image=p.first+p.second
  if(key==='spring'&&(blizzard(p)||/冬日|冬夜|寒冬|暮雪|塞上雪/.test(p.title+image)))return false
  if(key==='summer'&&/秋|冬|霜|莲花峰/.test(image))return false
  if(key==='cloud'&&/青楼|云鬟/.test(image))return false
  return !motifs[key]||motifs[key].test(p.first+p.second)
}
// Weights favour the chosen weather and the time of day without locking out variety.
function affinity(p,{weather,hour}={}){
  const line=p.first+p.second
  let weight=weather&&weather===p.mood?4:1
  if(!weather){
    if(hour<6||hour>=20)weight+=(p.mood==='night'||/思乡|不寐|夜静/.test(line))?2:0
    else if(hour<10)weight+=/晓|晨|早|朝阳|初日|新晴/.test(line)?2:0
    else if(hour>=17)weight+=/晚|暮|斜阳|落日|日夕|归鸟|思归|乡愁/.test(line)?2:0
    else if(p.mood==='sun')weight++
  }
  return weight
}

export function createPoemPicker(storage,random=Math.random,context=()=>({})){
  const previews=new Map(),recent=new Map()
  const scope=(key,volume)=>'yunyuan.poems.'+key+(volume?'.'+volume:'')
  function historyFor(id,limit=5){
    if(!recent.has(id)){
      let saved
      try{saved=JSON.parse(storage?.getItem(id)??'[]')}catch{}
      recent.set(id,Array.isArray(saved)?saved.filter(Number.isInteger).slice(0,limit):[])
    }
    return recent.get(id)
  }
  function draw(key,items,volume,match=false){
    const id=scope(key,volume)
    const pool=items.filter(p=>p.volume===volume&&p.aliasOf===undefined&&!(key==='spring'&&blizzard(p)))
    const skip=historyFor(id).slice(0,Math.max(0,pool.length-1))
    const choices=pool.filter(p=>!skip.includes(p.index))
    const matched=match?choices.filter(p=>fitsScene(key,p)):[]
    const eligible=matched.length?matched:choices
    const seen=historyFor(id+'.seen',120)
    const fresh=eligible.filter(p=>!seen.includes(p.index))
    const options=fresh.length?fresh:eligible
    const timing=context()
    const weights=options.map(p=>affinity(p,timing))
    let roll=random()*weights.reduce((a,b)=>a+b,0)
    return options.find((p,i)=>(roll-=weights[i])<0)||options.at(-1)
  }
  return {
    // “换一首” and quizzes draw from the whole shelf or the active volume.
    draw,
    // Keep a preview stable until the visitor actually opens that scene.
    preview(key,items,volume){
      const id=scope(key,volume)
      if(!previews.has(id))previews.set(id,draw(key,items,volume,true))
      return previews.get(id)
    },
    visited(key,poem){
      const id=scope(key,poem.volume)
      previews.delete(id)
      const index=poem.aliasOf??poem.index
      const list=[index,...historyFor(id).filter(i=>i!==index)].slice(0,5)
      const seen=[index,...historyFor(id+'.seen',120).filter(i=>i!==index)].slice(0,120)
      recent.set(id,list)
      recent.set(id+'.seen',seen)
      try{
        storage?.setItem(id,JSON.stringify(list))
        storage?.setItem(id+'.seen',JSON.stringify(seen))
      }catch{}
    }
  }
}

export const seasons={
  spring:['春桃','桃溪春晓','芳菲',[[1.6,3.28,-1.72],[-4.4,3.5,-.42],[.26,.49,2.32]],[[.08,2.27,-.26],[3.15,2.27,-.26],[4.39,1.64,1.67]]],
  summer:['夏荷','荷风水亭','听荷',[[-2.4,1.96,1.96],[3.1,2.81,-1.89],[-4.66,3.51,-2]],[[1.81,1.74,-.47],[4.36,1.74,-.47]]],
  autumn:['秋枫','枫径晚亭','霜叶',[[-.39,4.64,-1.67],[-4.38,3.68,-.36],[.52,1.42,1.88]],[[-1.45,3.56,-.45],[.68,3.56,-.45],[-1.59,1.1,2.95],[.93,1.1,2.95]]],
  winter:['冬雪','踏雪寻梅','暗香',[[.8,3.98,-1.07],[-3.98,3.35,.18],[4.1,1.8,2.18]],[[4.1,1.8,2.18]]]
}
export function verse(place,row){
  const [kind,title,author,content,first,second,file,offset=null]=row
  const mood=place==='winter'||blizzard({title})||/雪/.test(first+second)?'snow':/夜|星|(?<![一二三四五六七八九十正腊])月/.test(first+second)?'night':/雨/.test(first+second)?'rain':'sun'
  const punctuation=content.replace(/\s/g,'').includes(first+'。'+second)?'。':'，'
  const dynasty=kind==='晋诗'?'东晋':kind==='唐诗'?'唐':'宋'
  return {kind,title,punctuation,author:dynasty+'·'+author,content,first,second,mood,file,offset}
}

// Extra inscriptions for particular objects. Null uses the scene's usual poem.
export const subjects={
  dongli:['采菊东篱下','开荒南野际','晨兴理荒秽','且共欢此饮'],
  systems:[null,'日照香炉生紫烟','独坐幽篁里'],
  winter:[null,'忽惊林下发寒梅',null],
  autumn:[null,'醉貌如霜叶',null],
  spring:[null,'桃花尽日随流水',null],
  summer:[null,null,'漠漠水田飞白鹭']
}

// Rehouse former exhibition rooms by imagery. Preserve every original poem URL,
// including those whose numeric index came after the hand-selected pieces.
const former={
  data:['cloud','spring','cloud','cloud'],
  delivery:['systems','weekly','spring','systems'],
  platform:['weekly','cloud','autumn'],
  tools:['winter'],
  life:['systems','weekly','spring'],
  about:['autumn','autumn','cloud']
}
const themes=[
  ['winter',/雪|寒梅|腊梅|冬|冰霜/],
  ['summer',/荷花|莲|芙蓉|夏|暑|纳凉/],
  ['autumn',/秋|红叶|枫|重阳/],
  ['spring',/桃花|春|杨柳|梨花|杏花|芳菲/],
  ['network',/桥|渡口|津渡|送别/],
  ['weekly',/舟|江|帆|船|海上|渔/],
  ['systems',/松|竹|瀑|泉|岩|涧|山|溪/],
  ['cloud',/阁|楼|登|月|星|望远/]
]
function destination(source,p,i){
  if(former[source]?.[i])return former[source][i]
  for(const text of [p.title,p.first+p.second,p.content]){
    const match=themes.find(([,pattern])=>pattern.test(text))
    if(match)return match[0]
  }
  return {data:'cloud',delivery:'systems',platform:'cloud',tools:'network',life:'weekly',about:'summer'}[source]
}
// Even URLs open the frontier volume, odd ones its companion. Append pairs to
// keep links stable. The first four pairs correspond to the gate, beacon, flags
// and caravan. Twelve selections already belong to other gardens.
export const volumes=['边塞诗','爱国诗']
const pairs=[
  ['大漠孤烟直','醉里挑灯看剑'],
  ['秦时明月汉时关','烽火连三月'],
  ['青海长云暗雪山','三十功名尘与土'],
  ['马上相逢无纸笔','当年万里觅封侯'],
  ['黑云压城城欲摧','夜阑卧听风吹雨'],
  ['塞下秋来风景异','暖风薰得游人醉'],
  ['高楼当此夜','何处望神州'],
  ['忽然一夜春风来','青山遮不住'],
  ['葡萄美酒夜光杯','壮岁旌旗拥万夫'],
  ['大漠穷秋塞草衰','持节云中'],
  ['万里寒光生积雪','白日放歌须纵酒'],
  ['孰知不向边庭苦','千古江山']
]
function bindVolumes(catalog){
  const entries=new Map(catalog.map((p,i)=>[p.first,i]))
  return pairs.flat().map((line,index)=>{
    const i=entries.get(line)
    if(i===undefined)throw Error('关山选诗缺失 '+line)
    const item={...catalog[i],place:'guanshan',index,volume:volumes[index%2]}
    // Keep the poem in the original shelf for old links, but list it only once.
    catalog[i]=item
    return item
  })
}
export function arrange(rows,full=false,supplement={}){
  const shelves=Object.fromEntries(Object.keys(park).map(k=>[k,[]]))
  const redirects=new Map()
  const catalog=[]
  const sources=full?[...Object.keys(park),...Object.keys(former)]:Object.keys(park)
  for(const source of sources){
    if(source==='guanshan'&&!full)continue
    const selected=(collections[source]||[]).map(p=>({...p,kind:'原选'}))
    const poems=selected.concat((rows[source]||[]).map(row=>verse(source,row)))
    poems.forEach((p,i)=>{
      const place=shelves[source]?source:destination(source,p,i)
      const item={...p,place,index:shelves[place].length}
      // Original selections can quote different couplets of the same work.
      // Keep each URL and inscription, but draw and remember the work once.
      if(p.kind==='原选'){
        const original=shelves[place].find(other=>other.content===p.content)
        if(original)item.aliasOf=original.index
      }
      shelves[place].push(item)
      if(!shelves[source])redirects.set(source+'/'+i,item)
      if(p.kind!=='原选'||anthology.some(a=>a.place===source&&a.index===i))catalog.push(item)
    })
  }
  if(full&&rows.guanshan)shelves.guanshan=bindVolumes(catalog)
  // Shared Tang poems keep their original addresses and single catalog entries.
  if(full&&rows.dongli){
    const shelf=shelves.dongli
    for(const line of ['田夫荷锄至','绿树村边合','闲依农圃邻','不爱人间紫与绯']){
      const poem=catalog.find(p=>p.first===line)
      if(!poem)throw Error('东篱选诗缺失 '+line)
      shelf.push({...poem,place:'dongli',index:shelf.length})
    }
  }
  if(!full&&rows.guanshan){
    shelves.guanshan=rows.guanshan
    const content=new Set(rows.guanshan.map(p=>p.content))
    for(let i=catalog.length-1;i>=0;i--)if(content.has(catalog[i].content))catalog.splice(i,1)
    catalog.push(...rows.guanshan)
  }
  // Append only after legacy redirects and shared volumes have claimed their IDs.
  for(const [place,additions] of Object.entries(supplement)){
    const shelf=shelves[place]
    for(const row of additions){
      const p={...verse(place,row),place,index:shelf.length}
      shelf.push(p)
      catalog.push(p)
    }
  }
  catalog.sort((a,b)=>Number(b.kind==='原选')-Number(a.kind==='原选'))
  return {shelves,catalog,redirects}
}
