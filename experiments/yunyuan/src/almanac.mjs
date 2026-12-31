import years from '../assets/almanac.json' with {type:'json'}

// The festive day is a civil date. A visitor's day changes at local midnight,
// regardless of server timezone. The twelve double hours start at 23:00.
export const terms='小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ')
export const hours=[...'子丑寅卯辰巳午未申酉戌亥'].map(ch=>ch+'时')
const festivals=['除夕','春节','元宵','端午','七夕','中秋','重阳']
const hourLight=['midnight','deep','predawn','dawn','morning','clear','noon','afternoon','amber','sunset','twilight','moon']
const climate=['ice','plum','bud','drizzle','swallow','green','mist','petal','lotus','shade','grain','bloom',
  'cicada','firefly','gold','warm','dew','geese','maple','frost','hearth','flurry','snow','solstice']
export const seasonOf=n=>['spring','summer','autumn','winter'][Math.floor(((n+22)%24)/6)]
export function calendar(date=new Date()){
  const year=date.getFullYear(),month=date.getMonth(),day=date.getDate()
  const stamp=Date.UTC(year,month,day)/86400000
  const ordinal=stamp-Date.UTC(year,0,1)/86400000
  const code=years[year-1901]
  const a=month*2
  const first=code?code.charCodeAt(a)-64:6
  const last=code?code.charCodeAt(a+1)-64:21
  const term=(a+(day>=last?1:day>=first?0:23))%24
  const festival=code&&festivals.find((_,i)=>parseInt(code.slice(24+i*3,27+i*3),16)===ordinal)
  const hour=Math.floor((date.getHours()+1)%24/2)
  return {year,month:month+1,day,stamp,term,hour,festival,change:day===first||day===last}
}

export function atmosphere(clock,place,poem,cue,manual,preview=false){
  const {term,hour}=clock
  const season=seasonOf(term),inSeason=place===season||place==='overview'||
    (season==='autumn'&&place==='dongli')||(season==='summer'&&place==='dongli')
  const cycle=hourLight[hour]
  const verse=place!=='overview'&&!preview
  const words=verse?poem.first+poem.second:''
  const special=verse&&(cue?.mood||poem.mood)
  const sunny=/晴|朝阳|日照|日出|白日|朝辞|午|朝霞|日暖|晓日/.test(words)
  const light=verse&&cue?.light||cycle
  const night=hour<3||hour>=10
  let sky='sun'
  if(verse&&(special==='snow'||special==='rain'||special==='night'))sky=special
  else if(verse&&cue?.light==='moon')sky='night'
  else if(verse&&(sunny||cue?.light))sky='sun'
  else if(night)sky='night'
  else if(inSeason&&[3,6,7].includes(term))sky='rain'
  else if(inSeason&&[21,22,23,0,1].includes(term))sky='snow'
  const mood=manual||sky
  let glow=light
  if(mood==='night')glow=night?cycle:'moon'
  else if(mood==='snow')glow=light==='snowDawn'||hour===3?'snowDawn':
    light==='snowDusk'||hour>=9||hour<3?'snowDusk':'frost'
  else if(mood==='sun'&&['deep','predawn','midnight','moon','twilight','snowDawn','snowDusk'].includes(light))glow='clear'
  const effect=climate[term]
  const dim=glow==='sunset'||glow==='snowDusk'||glow==='twilight'
  return {term,hour,season,inSeason,effect,light:glow,mood,dim,detail:cue?.detail,
    mist:mood!=='night'&&(glow==='dawn'||(inSeason&&[6,16,17].includes(term))),
    ice:inSeason&&term<=1&&mood!=='rain',lamps:dim||mood==='night'||(inSeason&&season==='winter'),
    accent:inSeason&&[12,13].includes(term)&&mood==='sun'?'cicada':glow==='dawn'&&mood==='sun'?'birds':''}
}
