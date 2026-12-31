"""Offline selection, never part of the page load. See README for the source revision."""
from pathlib import Path
import json, re, sys, subprocess, shutil, collections
src=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]/'assets'/'anthology'
out.mkdir(exist_ok=True)
revision=subprocess.check_output(['git','-C',src,'rev-parse','HEAD'],text=True).strip()
shutil.copyfile(src/'LICENSE',out/'LICENSE.txt')
themes={
 'spring':'桃花 春风 春晓 芳菲 早春 春雨 春色 春日 桃李 花开 花落 春 柳 莺',
 'summer':'荷花 芙蓉 荷叶 采莲 莲花 绿荷 清暑 荷 夏 暑 藕 莲',
 'autumn':'枫叶 枫林 红叶 霜叶 秋风 落木 秋色 秋月 秋夜 秋 霜 枫',
 'winter':'梅花 寒梅 白雪 冬日 积雪 霜雪 夜雪 雪 梅 冬',
 'network':'断桥 石桥 小桥 长桥 画桥 古桥 桥 津 渡',
 'systems':'山林 松间 松下 青山 山居 深山 空山 幽谷 松 岩 竹 峰',
 'cloud':'高楼 登临 登高 楼阁 登楼 登山 楼 塔 阁 登',
 'data':'读书 书卷 诗书 古人 书斋 诗人 诗篇 书 卷 怀古 诗',
 'delivery':'流水 清溪 清泉 江水 溪水 瀑布 溪 泉 涧 潭',
 'platform':'明月 星河 银河 星辰 星空 天上 中秋 星 月 天',
 'tools':'文章 丹青 翰墨 作诗 毛笔 诗句 题诗 诗成 词 字 笔 墨 题',
 'life':'煮茶 饮酒 美酒 山房 茅舍 茶 酒 杯 醉 樽',
 'weekly':'轻舟 扁舟 归舟 渔舟 孤舟 江南 舟 帆 船 江',
 'about':'亭台 水亭 池上 池塘 亭中 水榭 池 亭 棋 庭 闲'
}
leads={
 'spring':['人间四月芳菲尽','春眠不觉晓','几处早莺争暖树'],
 'summer':['荷叶罗裙一色裁','荷风送香气'],
 'autumn':['停车坐爱枫林晚','姑苏城外寒山寺'],
 'winter':['夜深知雪重','窗含西岭千秋雪']
}
# Keep familiar works discoverable even when the title has no scene keyword.
featured={
 'spring':'春夜喜雨 咏柳 钱唐湖春行 江南春 黄鹤楼送孟浩然之广陵 早春呈水部张十八员外',
 'summer':'夏日南亭怀辛大 采莲曲二首 山亭夏日',
 'autumn':'秋夕 秋夜寄邱员外 月夜忆舍弟',
 'winter':'问刘十九 逢雪宿芙蓉山主人 白雪歌送武判官归京',
 'cloud':'登鹳雀楼 黄鹤楼 望岳 登幽州台歌 登金陵凤凰台',
 'data':'游子吟 凉州词二首 出塞二首 九月九日忆山东兄弟',
 'platform':'静夜思 望月怀远 月夜 竹里馆',
 'systems':'鹿柴 寻隐者不遇 终南山 鸟鸣涧 独坐敬亭山',
 'delivery':'望庐山瀑布水二首 望天门山 滁州西涧 绝句四首',
 'tools':'悯农二首 赋得古原草送别 相思 杂诗三首',
 'life':'过故人庄 山中问荅 饮中八仙歌',
 'network':'赠汪伦 送元二使安西 夜雨寄北 渭城曲',
 'weekly':'黄鹤楼送孟浩然之广陵 旅夜书怀 宿建德江',
 'about':'题都城南庄 江南逢李龟年 乌衣巷'
}
ci={'常记溪亭':'summer','大江东去':'weekly','昨夜雨疏':'spring','寻寻觅觅':'autumn','一曲新词':'life','东风夜放':'platform','山下兰芽':'delivery','庭院深深':'about','纤云弄巧':'network'}
prominent=set('孟郊 李白 杜甫 白居易 李商隐 杜牧 王维 孟浩然 韦应物 柳宗元 王昌龄 岑参 许浑 李贺 李煜 王勃 王之涣 高适 罗隐 刘禹锡 温庭筠 张继 元稹 贾岛 杨万里 范成大 陆游 范仲淹 苏轼 苏辙 苏洵 辛弃疾 欧阳修 王安石 黄庭坚 岳飞 朱熹 林逋 秦观 柳永 李清照 晏殊 周邦彦 姜夔 晏几道 李白 贺知章 张若虚 崔颢 陈子昂 骆宾王 王建 刘长卿 韦庄 张祜 韩愈 张九龄 贺铸 范仲淹 陶渊明'.split())
paths=['全唐诗/唐诗三百首.json','全唐诗/poet.tang.*.json','全唐诗/poet.song.*0000.json','宋词/ci.song.*.json']
lines=[]
for pattern in paths:
 for p in sorted(src.glob(pattern)):
  kind='宋词' if p.parent.name=='宋词' else '宋诗' if 'song' in p.name else '唐诗'
  for i,d in enumerate(json.loads(p.read_text())):
   title=d.get('title') or d.get('rhythmic')
   if not title or not d.get('author') or len(title)>26:continue
   content='\n'.join(d['paragraphs']).strip()
   if not 20<=len(content)<=300 or re.search(r'[^\u4e00-\u9fff，。？！；、：·《》“”\n]',content):continue
   if re.search(r'[^\u4e00-\u9fff ·•、]',title+d['author']):continue
   lines.append(json.dumps([p.name,i,kind,title,d['author'],content],ensure_ascii=False))
# Normalize Chinese script only, without editing the originals.
swift='import Foundation;while let line=readLine(){print(line.applyingTransform(StringTransform("Traditional-Simplified"),reverse:false)!)}'
data=subprocess.run(['swift','-module-cache-path','/private/tmp/wiki-verse-swift','-e',swift],input='\n'.join(lines),text=True,stdout=subprocess.PIPE,check=True).stdout
library=collections.defaultdict(list)
def pairs(content):
 return re.findall(r'(?:^|[。！？；])([\u4e00-\u9fff]{4,7})，([\u4e00-\u9fff]{4,7})(?=[。！？；])',content.replace('\n',''))
def fingerprint(content):
 return re.sub('[^\u4e00-\u9fff]','',content)[:17]
original=(out.parents[3]/'src/data/精选诗词表.js').read_text()
previous=json.loads(original[original.index('['):original.rindex(']')+1])
seen={fingerprint(q['content']) for q in previous}
def phrases(text):
 return {s for s in re.split('[，。？！；、：]',text.replace('\\n','')) if len(s)>=4}
taken=set().union(*(phrases(p['content']) for p in previous))
for line in data.splitlines():
 file,index,kind,title,author,content=json.loads(line)
 if '无名' in author or len(author)>6 or len(author)<2:continue
 matches=pairs(content)
 if not matches and kind=='宋词':
  matches=re.findall(r'(?:^|[。！？；])([\u4e00-\u9fff]{4,7})。([\u4e00-\u9fff]{4,7})(?=[。！？；])',content.replace('\\n',''))
 if not matches or fingerprint(content) in seen:continue
 for place,words in themes.items():
  lead=next((s for s in leads.get(place,[]) if s in content),None)
  terms=[t for t in words.split() if t in title+content]
  highlight=(title.split(' ')[0] in featured.get(place,'').split() or ci.get(content[:4])==place) and author in prominent
  if not terms and not lead and not highlight:continue
  def score(s):return sum(len(w)**2 for w in terms if w in s)
  a,b=max(matches,key=lambda m:score(''.join(m))+100*(m[0]==lead))
  priority=1500-250*leads[place].index(lead) if lead and a==lead else 0
  rank=priority+100*highlight+score(title)*2+score(a+b)+min(score(content),10)+6*(author in prominent)+15*(file.startswith('唐诗'))+int(len(content)<=68)
  library[place].append((rank,kind,title,author,content,a,b,file,index))
records={}
counts=collections.Counter()
for place in themes:
 candidates=library[place]
 rows=[]
 authors=collections.Counter()
 kinds=collections.Counter()
 for rank,kind,title,author,content,a,b,file,index in sorted(candidates,reverse=True):
  if fingerprint(content) in seen or authors[author]>=8 or kinds[kind]>=72:continue
  parts=phrases(content)
  if len(parts & taken)>=2 or a in taken or b in taken:continue
  taken.update([a,b])
  taken.update(parts)
  rows.append([kind,title,author,content,a,b,file,index])
  seen.add(fingerprint(content))
  authors[author]+=1
  kinds[kind]+=1
  counts[kind]+=1
  if len(rows)==100:break
 records[place]=rows
 print(place,len(rows),[r[4] for r in rows[:3]])
(out/'poems.json').write_text(json.dumps({'revision':revision,'scenes':records},ensure_ascii=False,separators=(',',':'))+'\n')
print(counts)
