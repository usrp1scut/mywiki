import fold from '../assets/anthology/search-fold.json' with {type:'json'}

const simple=Array.from(fold[1])
const forms=new Map(Array.from(fold[0],(ch,i)=>[ch,simple[i]]))
export function normalize(text){
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
    .replace(/[\u3400-\u9fff]/g,ch=>forms.get(ch)||ch)
}
const aliases={
  陶潜:'陶渊明',五柳先生:'陶渊明',陶靖节:'陶渊明',陶元亮:'陶渊明',
  王摩诘:'王维',李太白:'李白',青莲居士:'李白',杜子美:'杜甫',杜工部:'杜甫',
  白乐天:'白居易',香山居士:'白居易',苏东坡:'苏轼',东坡居士:'苏轼',苏子瞻:'苏轼',
  易安居士:'李清照',辛稼轩:'辛弃疾',辛幼安:'辛弃疾',陆放翁:'陆游',柳河东:'柳宗元'
}
const imagery={
  明月:/明月|皓月|月光|月色|月明|婵娟|冰轮|玉兔|清辉|带月|残月|孤月/,
  思乡:/故乡|故园|乡心|乡愁|乡书|思归|归心|家书|思乡|望乡/,
  送别:/送别|送友|离别|别君|饯别|送君|长亭|折柳|离愁|离人|送客/,
  归隐:/隐居|归隐|归田|隐者|归耕|归山|东篱|守拙|渔樵|柴扉|南亩/,
  田园:/田园|村庄|农家|田家|农圃|荷锄|农事|柴门|桑麻|田畴/,
  荷花:/莲花|莲叶|采莲|荷花|荷叶|菡萏|芙蕖|藕花/,
  落日:/夕阳|斜阳|余晖|落日|日暮|残阳|日夕|日落|暮色/,
  风雪:/风雪|大雪|飞雪|暮雪|寒雪|白雪|雪夜|千树万树梨花开/
}
// Index familiar readings alongside the actual text, never as separate works.
const variants={
  岭外音书绝:'宋之问 渡汉江 岭外音书断经冬复历春近乡情更怯不敢问来人',
  戍鼓断人行:'寄书长不达况乃未休兵',
  晚来天欲雪:'绿蚁新醅酒 红泥小火炉',
  绿树村边合:'开轩面场圃 把酒话桑麻',
  乱山残雪夜:'除夜有怀',
  停车坐爱枫林晚:'白云深处有人家',
  昔人已乘白云去:'昔人已乘黄鹤去 芳草萋萋鹦鹉洲',
  羌笛何须怨杨柳:'凉州词 黄河远上白云间',
  红豆生南国:'红豆生南国 春来发几枝',
  东篱把酒黄昏后:'莫道不销魂 帘卷西风 人比黄花瘦',
  云母屏风烛影深:'嫦娥',
  暖风薰得游人醉:'暖风熏得游人醉',
  两情若是久长时:'鹊桥仙七夕 两情若是长久时 又岂在朝朝暮暮',
  会当凌绝顶:'荡胸生层云',
  床前看月光:'床前明月光，疑是地上霜。举头望明月，低头思故乡。',
  城阙辅三秦:'送杜少府之任蜀州 海内存知己天涯若比邻',
  几处早莺争暖树:'钱塘湖春行',
  渭城朝雨浥轻尘:'送元二使安西 阳关三叠',
  寒雨连天夜入湖:'寒雨连江夜入吴 平明送客楚山孤',
  少小离家老大回:'乡音无改鬓毛衰 儿童相见不相识',
  桃花尽日随流水:'桃花溪',
  日照香炉生紫烟:'望庐山瀑布',
  山映斜阳天接水:'苏幕遮怀旧',
  东风夜放花千树:'青玉案元夕',
  江山如画:'念奴娇赤壁怀古 人生如梦 一樽还酹江月',
  人生如逆旅:'临江仙送钱穆父',
  明月别枝惊鹊:'西江月夜行黄沙道中',
  春江潮水连海平:'江月年年望相似',
  小荷才露尖尖角:'树荫照水爱晴柔'
}
const indexed=new WeakMap()
function fields(p){
  if(!indexed.has(p))indexed.set(p,{
    author:normalize(p.author.split('·').pop()), title:normalize(p.title),
    other:normalize(variants[p.first]||''),text:normalize(p.content),meta:normalize(p.author+(p.volume||''))
  })
  return indexed.get(p)
}
export function findPoems(source,query,type='',garden=''){
  const terms=query.trim().split(/\s+/).map(normalize).filter(Boolean).map(t=>Object.hasOwn(aliases,t)?aliases[t]:t)
  const pastoral=['山水田园','山水田园诗','田园','归隐','隐逸']
  if(!terms.length)return type?source.filter(p=>p.kind===type):source
  const ranked=[]
  for(const p of source){
    if(type&&p.kind!==type)continue
    let score=0
    const f=fields(p)
    for(const term of terms){
      const match=f.author===term?10:f.title===term?9:
        p.place==='dongli'&&pastoral.includes(term)?8:
        f.title.includes(term)||f.meta.includes(term)?6:f.text.includes(term)||f.other.includes(term)?4:
        Object.hasOwn(imagery,term)&&imagery[term].test(f.title+f.text)?2:0
      if(!match){score=-1;break}
      score+=match
    }
    if(score>=0)ranked.push({p,score})
  }
  // Keep the curated order of the twelve poems when looking up the topic.
  if(!garden&&terms.length===1&&pastoral.includes(terms[0])){
    for(const row of ranked)if(row.p.place==='dongli')row.score=20
  }
  return ranked.sort((a,b)=>b.score-a.score).map(r=>r.p)
}
export const address=p=>p.place+'/'+p.index
// Persist just scene/poem references. Reopened shared works keep their chosen scene.
export function readingLog(storage,aliases={}){
  const key='yunyuan.reading.v1'
  const work=ref=>aliases[ref]||ref
  let local=!!storage, data={}
  try{data=JSON.parse(storage?.getItem(key)||'{}')||{}}catch{local=false}
  const valid=list=>Array.isArray(list)?list.filter(s=>typeof s==='string'&&/^[a-z]+\/\d+$/.test(s)):[]
  const lists={saved:valid(data.saved),recent:valid(data.recent).slice(0,50)}
  function sync(){
    try{storage?.setItem(key,JSON.stringify(lists))}catch{local=false}
  }
  function remove(list,p){
    const id=work(address(p))
    lists[list]=lists[list].filter(ref=>work(ref)!==id)
  }
  function has(p){return lists.saved.some(ref=>work(ref)===work(address(p)))}
  return {
    has,
    snapshot(){return {saved:[...lists.saved],recent:[...lists.recent]}},
    merge(data){
      for(const list of ['saved','recent']){
        const seen=new Set(lists[list].map(work))
        for(const id of valid(data[list])){
          if(!seen.has(work(id)))lists[list].push(id)
          seen.add(work(id))
        }
      }
      lists.recent=lists.recent.slice(0,50)
      sync()
    },
    get persistent(){return local},
    read(p){
      remove('recent',p)
      lists.recent.unshift(address(p))
      lists.recent.length=Math.min(lists.recent.length,50)
      sync()
    },
    toggle(p){
      if(has(p))remove('saved',p)
      else lists.saved.unshift(address(p))
      sync()
    },
    clear(){lists.recent=[];sync()},
    rows(list,resolve){
      return lists[list].map(ref=>{
        const [place,n]=ref.split('/')
        return resolve(place,Number(n))
      }).filter(Boolean)
    }
  }
}
