import {landscapeCue} from './landscape-cues.mjs'

// Coordinates use the same Y-up frame as the cottage, bean rows and fence.
// Each verse has a single focus, a time of day and a small change in the landscape.
const cues=[
  {name:'东篱',light:'haze',focus:[-1.91,1.03,2.6],arc:-.10,detail:'butterfly',sound:'leaves'},
  {name:'归园',light:'dawn',focus:[.51,2.13,-.51],arc:.13,detail:'chimney',sound:'leaves'},
  {name:'荷锄',light:'moon',focus:[-4.26,1.03,1.3],arc:-.14,detail:'glow',sound:'dusk'},
  {name:'对饮',light:'amber',focus:[4.13,1.1,1.66],arc:.17,detail:'wine',sound:'brook'},
  {name:'昼静',light:'noon',focus:[1.04,1.35,.2],arc:-.07,detail:'shade',sound:'leaves'},
  {name:'移居',light:'clear',focus:[1.38,.82,3.66],arc:.11,detail:'water',sound:'brook'},
  {name:'力耕',light:'morning',focus:[-4.45,.81,-.2],arc:-.19,detail:'beans',sound:'leaves'},
  {name:'归鸟',light:'sunset',focus:[.4,3.38,-2.36],arc:.12,detail:'birds',sound:'dusk'}
]
// The last four are shared Tang poems. Their own weather and URLs remain intact.
export function verseScene(key,poem){
  if(key!=='dongli')return landscapeCue(key,poem)
  return cues[poem.index]||cues[[6,1,4,0][poem.index-8]]
}

export function soundscape(files,control,icon){
  let context,source,level,enabled=false,active,serial=0,desired
  const cache=new Map()
  function label(failed=false){
    control.innerHTML=icon(enabled?'sound':'silent')
    control.title=failed?'环境声暂不可用，点按重试':enabled?'关闭环境声':'开启环境声'
    control.setAttribute('aria-label',control.title)
    control.setAttribute('aria-pressed',String(enabled))
  }
  function fade(){
    if(!level)return
    const now=context.currentTime
    level.gain.cancelScheduledValues(now)
    level.gain.setTargetAtTime(0,now,.08)
    source.stop(now+.42)
    source=level=null
  }
  async function play(){
    const token=++serial
    if(!enabled){fade();active=null;return}
    const name=desired
    try{
      context??=new AudioContext()
      if(!document.hidden)await context.resume()
      if(!cache.has(name)){
        cache.set(name,fetch(files[name]).then(res=>{
          if(!res.ok)throw Error('audio')
          return res.arrayBuffer()
        }).then(bytes=>context.decodeAudioData(bytes)))
      }
      const buffer=await cache.get(name)
      if(token!==serial||name===active)return
      fade()
      active=name
      source=context.createBufferSource()
      source.buffer=buffer;source.loop=true
      level=context.createGain()
      level.gain.value=0
      level.gain.setTargetAtTime(.38,context.currentTime,.26)
      source.connect(level).connect(context.destination)
      source.start()
    }catch{
      cache.delete(name)
      if(token!==serial)return
      fade();active=null;enabled=false;label(true)
    }
  }
  control.onclick=()=>{enabled=!enabled;label();play()}
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)context?.suspend()
    else if(enabled)context?.resume()
  })
  return (key,mood,cue)=>{
    const next=mood==='rain'?'rain':mood==='night'?'dusk':mood==='snow'?'leaves':
      cue?.accent||cue?.sound||(['weekly','systems','summer','network','overview'].includes(key)?'brook':'leaves')
    if(next!==desired){desired=next;if(enabled)play()}
  }
}
