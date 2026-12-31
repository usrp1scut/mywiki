import {normalize} from './reading.mjs'
import {shuffle} from './poetry.mjs'

// The first three encounters on each path also have a physical anchor.
// The other three are for the two landscape games only.
const paths={
  spring:[
    [5,'雨','桃枝','雨落桃枝，花瓣沾了水。',1],
    [0,'晴','院门','临溪叩门，山寺的花才开。',0],
    [1,'夜','汀步','循溪过石，听一夜风声。',2],
    [9,'晴','溪畔桃花'],[2,'晴','新燕春泥'],[4,'晴','春风新叶']
  ],
  summer:[
    [144,'晴','荷尖','日光正好，蜻蜓会落在哪里？',0],
    [1,'夜','水亭','入夜倚亭，竹露声声。',1],
    [8,'雨','林梢','急雨过池，风先动了岸边的树。',2],
    [0,'晴','荷叶罗裙'],[3,'夜','藕花深处'],[6,'晴','一湖菡萏']
  ],
  autumn:[
    [0,'晴','红枫','暮色染透枫叶，晴日也可寻。',1,'dusk'],
    [9,'雨','山亭','红叶湿了，亭中还有一瓢酒。',0],
    [2,'夜','石阶','夜凉如水，阶前灯火微明。',2],
    [25,'晴','霜红的叶子'],[12,'晴','秋风落叶'],[4,'夜','如雨的叶声']
  ],
  winter:[
    [2,'雪','暖灯','雪欲来，循一盏暖灯去烤火。',2],
    [5,'晴','梅枝','雪后放晴，窗前一枝可开了？',1],
    [0,'夜','屋檐','夜深人静，谁在檐下听雪？',0],
    [7,'雪','寒梅'],[3,'雪','雪中柴门'],[6,'雪','山间积雪']
  ],
  network:[
    [2,'夜','泊舟','月笼寒水，有船在桥前停泊。',2],
    [0,'雨','桥身','雨中驿外，一座桥横过水面。',0],
    [7,'晴','桥头','日光斜照，桥头巷口草木深。',1],
    [5,'晴','小桥流水'],[14,'晴','水上长桥'],[17,'雨','残桥']
  ],
  systems:[
    [0,'夜','松树','松针之间，漏下几分月色。',0],
    [123,'晴','飞瀑','晴空下有一匹悬挂的白练。',1],
    [23,'雨','竹林','雨声穿过幽篁，听谁弹琴。',2],
    [3,'晴','松下寻人'],[22,'夜','松风与山月'],[11,'晴','空山深林']
  ],
  cloud:[
    [139,'夜','重阁','月上重楼，遥问天上宫阙。',0],
    [1,'晴','左云','秋雁乘风，向楼左的云中去。',1],
    [12,'雨','右云','雨雾来时，楼右的远山看不清了。',2],
    [3,'晴','更高一层楼'],[0,'晴','临水高楼'],[4,'晴','黄鹤旧楼']
  ],
  weekly:[
    [124,'夜','孤舟','日暮孤舟泊，入夜仍可访。',0,'dusk'],
    [22,'雨','岸灯','江上微雨，岸灯在左。',1],
    [0,'晴','远岸','晴空万里，朝右岸听猿声。',2],
    [105,'夜','独夜行舟'],[35,'晴','同舟共济'],[30,'晴','孤舟秋涛']
  ],
  guanshan:[
    [0,'晴','烽燧','向西看烽烟，晴空尽处是落日。',1,'dusk'],
    [2,'夜','关楼','秦汉明月，照着关楼。',0],
    [9,'雨','军旗','风雨中，家国卷的旗声如铁骑。',2],
    [14,'雪','塞外飞雪'],[4,'雪','玉门孤城'],[8,'晴','城下甲光']
  ],
  dongli:[
    [0,'晴','菊篱','晴日沿篱看菊，秋来更好。',0,'autumn'],
    [2,'夜','豆田','月色正好，去田间等归人。',2],
    [4,'雨','草庐','雨打茅屋，邻人来谈桑麻。',1],
    [1,'晴','南野田园'],[6,'晴','耕作自足'],[8,'晴','田夫荷锄']
  ]
}
export const skies={sun:'晴',rain:'雨',night:'夜',snow:'雪'}
export const riddles=Object.entries(paths).flatMap(([place,rows])=>rows.map(([index,sky,subject,clue,pin,time])=>({
  id:place+'/'+index,place,index,mood:Object.keys(skies).find(k=>skies[k]===sky),subject,clue,pin,time
})))
export const hiddenPoems=riddles.filter(row=>row.clue)
export function encounter(row,mood,date,season){
  if(row.mood===mood)return true
  if(row.time==='dusk')return date.getHours()>=17&&date.getHours()<19&&['sun','night'].includes(mood)
  const autumn=season?season==='autumn':date.getMonth()>=8&&date.getMonth()<=10
  return row.time==='autumn'&&autumn&&mood==='rain'
}
export function hintFor(row,guess){
  if(row.id==='guanshan/14'&&guess==='spring')return '诗中虽有春风，眼前却是塞外飞雪。'
  return '再找找看，画里有'+row.subject+'。'
}

export const words='月花酒山水风雪春'
// Equivalent lines share one slot. Search labels and alternate titles are never answers.
const readings=[
  ['床前看月光','床前明月光'],['举头望山月','举头望明月'],
  ['江枫渔父对愁眠','江枫渔火对愁眠'],['绿螘新醅酒','绿蚁新醅酒'],
  ['红泥小火垆','红泥小火炉'],['白云生处有人家','白云深处有人家'],
  ['暖风薰得游人醉','暖风熏得游人醉'],['昔人已乘白云去','昔人已乘黄鹤去'],
  ['开筵面场圃','开轩面场圃'],
  ['秋来发故枝','春来发几枝'],['忽然一夜春风来','忽如一夜春风来'],
  ['乡音难改鬓毛衰','乡音无改鬓毛衰'],['寒雨连天夜入湖','寒雨连江夜入吴'],
  ['黄砂直上白云间','黄河远上白云间'],['树阴照水爱晴柔','树荫照水爱晴柔'],['荡胸生曾云','荡胸生层云']
]
const equivalents=new Map(readings.map(([line,other])=>[normalize(other),normalize(line)]))
function fold(line){
  const key=normalize(line)
  return equivalents.get(key)||key
}
const starts={月:'明月松间照',花:'花间一壶酒',酒:'劝君更尽一杯酒',山:'空山新雨后',水:'行到水穷处',风:'夜来风雨声',雪:'晚来天欲雪',春:'春眠不觉晓'}
export function verseIndex(poems){
  const lines=new Map(),pairs=new Map()
  for(const p of poems){
    for(const row of p.content.split(/[。！？；\n]/u)){
      const parts=row.split(/[，：、]/u).map(s=>s.replace(/[《》!\s]/gu,'')).filter(Boolean)
      let prev
      for(const text of parts){
        const key=fold(text)
        if(!/^(?:\p{Script=Han}{5}|\p{Script=Han}{7})$/u.test(key)){prev=null;continue}
        const item={key,text,p}
        if(!lines.has(key))lines.set(key,item)
        if(prev){
          pairs.set(prev.key+key,[prev,item])
          prev.next=item
        }
        prev=item
      }
    }
  }
  // Display the source text, but look up both typed and reconstructed lines
  // by the same normalized key (including attested alternate readings).
  return {lines,pairs,lookup:text=>lines.get(fold(text))}
}

export function flowerRound(index,word){
  const all=[...index.lines.values()]
  const pool=all.filter(r=>r.key.includes(word))
  const others=all.filter(r=>!r.key.includes(word))
  const used=new Set(),history=[]
  const order=[...shuffle(pool.slice(0,60)),...shuffle(pool.slice(60))]
  const opening=pool.find(r=>r.key===starts[word])||order[0]
  function add(rows,host,text){
    for(const r of rows)used.add(r.key)
    history.push({host,p:rows[0].p,text:text||rows.map(r=>r.text).join('，')})
  }
  function host(){
    let entry=opening
    if(history.length){
      const previous=history.at(-1)
      const echo=previous.text.includes('举杯邀明月')?'海上生明月':''
      entry=pool.find(r=>r.key===echo&&!used.has(r.key))||
        order.find(r=>!used.has(r.key)&&r.p!==previous.p)||order.find(r=>!used.has(r.key))
    }
    if(!entry)return
    const next=entry.next
    add(next&&entry.key!==next.key&&!used.has(next.key)?[entry,next]:[entry],true)
  }
  host()
  function play(text){
    const clean=normalize(text),cleanChars=[...clean]
    if(!clean.includes(word))return '这句还缺一个「'+word+'」字。'
    const line=index.lookup(clean)
    let rows
    if(line)rows=[line]
    else if([10,12,14].includes(cleanChars.length)){
      for(const n of [5,7]){
        rows=index.pairs.get(fold(cleanChars.slice(0,n).join(''))+fold(cleanChars.slice(n).join('')))
        if(rows)break
      }
    }
    if(!rows)return '园中诗集未收这句。试试完整的五言、七言或相连的一联。'
    if(rows.some(r=>used.has(r.key)))return '这句已经用过了，另拈一句吧。'
    const firstLen=[...rows[0].key].length
    add(rows,false,cleanChars.length>7?cleanChars.slice(0,firstLen).join('')+'，'+cleanChars.slice(firstLen).join(''):clean)
    host()
    return ''
  }
  return {
    history,play,
    get done(){return !pool.some(r=>!used.has(r.key))},
    next(){
      const answer=order.find(r=>!used.has(r.key))
      if(!answer)return
      // The first turn teaches the rule. Thereafter the same position is
      // blank in all three choices. Never offer a second possible answer.
      const chars=[...answer.key]
      const n=chars.indexOf(word)
      const mask=s=>{const a=[...s];a[n]='□';return a.join('')}
      const choices=[]
      for(const r of others){
        const otherChars=[...r.text]
        if(otherChars.length!==chars.length||used.has(r.key))continue
        otherChars[n]=word
        if(index.lookup(otherChars.join('')))continue
        choices.push(r)
        if(choices.length===800)break
      }
      const foils=shuffle(choices)
      const a=foils[0],b=foils.find(r=>mask(r.text)!==mask(a.text))
      const hidden=history.length>1&&a&&b
      const label=r=>hidden?mask(r.text):r.text
      return {answer,options:shuffle([answer,a,b].filter(Boolean)),label,hidden:!!hidden}
    }
  }
}
