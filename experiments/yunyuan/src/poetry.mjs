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
export const scenes={
  systems:['松石','松间听泉','山居'],
  network:['飞桥','飞桥水脉','听澜'],
  cloud:['叠阁','云中叠阁','登高'],
  data:['藏楼','玉简藏楼','怀古'],
  delivery:['溪涧','水转清溪','清流'],
  platform:['观星','司天观星','望月'],
  tools:['活字','活字诗坊','拾字'],
  life:['茶寮','晨露茶寮','清欢'],
  weekly:['扁舟','寄书扁舟','行舟'],
  about:['水榭','弈棋水榭','闲吟']
}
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

export const seasons={
  spring:['春桃','桃溪春晓','芳菲',[[1.6,3.28,-1.72],[-4.4,3.5,-.42],[.26,.49,2.32]],[[.08,2.27,-.26],[3.15,2.27,-.26],[4.39,1.64,1.67]]],
  summer:['夏荷','荷风水亭','听荷',[[-2.4,1.96,1.96],[3.1,2.81,-1.89],[-4.66,3.51,-2]],[[1.81,1.74,-.47],[4.36,1.74,-.47]]],
  autumn:['秋枫','枫径晚亭','霜叶',[[-.39,4.64,-1.67],[-4.38,3.68,-.36],[.52,1.42,1.88]],[[-1.45,3.56,-.45],[.68,3.56,-.45],[-1.59,1.1,2.95],[.93,1.1,2.95]]],
  winter:['冬雪','踏雪寻梅','暗香',[[.8,3.98,-1.07],[-3.98,3.35,.18],[4.1,1.8,2.18]],[[4.1,1.8,2.18]]]
}
export function verse(place,row){
  const [kind,title,author,content,first,second,file,offset]=row
  const mood=place==='winter'||/雪/.test(first+second)?'snow':/夜|星|(?<![一二三四五六七八九十正腊])月/.test(first+second)?'night':/雨/.test(first+second)?'rain':'sun'
  const punctuation=content.replace(/\s/g,'').includes(first+'。'+second)?'。':'，'
  return {kind,title,punctuation,author:(kind==='唐诗'?'唐':'宋')+'·'+author,content,first,second,mood,file,offset}
}
