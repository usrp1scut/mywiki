import {riddles,hintFor,verseIndex,flowerRound,words} from './pastime.mjs'
import {normalize} from './reading.mjs'
import {shuffle} from './poetry.mjs'

export function games({panel,page,make,button,ready,quiz,shelf,title,ref,selected,catalog,openPoem,stage,heading}){
  function menu(){
    page('游艺')
    const options=[
      ['flower','飞花令','拈一字，与园主轮流吟诗',()=>flowers()],
      ['next','接下句','续上眼前这一联',quiz],
      ['fill','残笺补字','补回笺上缺失的字',()=>smallGame('fill')],
      ['guess','看景猜诗','为眼前山水选一联',()=>landscape('guess')],
      ['hunt','循诗寻景','在十景中寻一句诗',()=>landscape('hunt')],
      ['poet','诗人相逢','认诗人、朝代与篇名',()=>smallGame('poet')]
    ]
    const list=make('div','','games')
    for(const [key,name,desc,start] of options){
      const b=button('',start)
      b.dataset.game=key
      b.append(make('strong',name),make('span',desc))
      list.append(b)
    }
    const album=button('园中藏诗　·　翻阅拾遗',()=>shelf(3,menu))
    album.className='albumLink'
    panel.append(list,album)
  }
  function pick(options,correct,onWin,host=panel){
    const choices=make('div','','choices'),status=make('p','','fine')
    status.setAttribute('role','status')
    for(const text of options){
      const b=button(text,()=>{
        b.disabled=true
        if(text!==correct){
          b.className='miss'
          status.textContent='再想一想。'
          return
        }
        for(const option of choices.children)option.disabled=true
        b.className='matched'
        status.textContent=''
        onWin()
      })
      choices.append(b)
    }
    host.append(choices,status)
  }
  let deck=[],gaps=0,questions=0
  const prompts=[
    ['这一联出自谁的笔下？',p=>p.author.split('·').at(-1)],
    ['诗人生活在哪个朝代？',p=>p.author.split('·')[0]],
    ['这一联出自哪一篇？',p=>'《'+title(p)+'》']
  ]
  async function smallGame(kind){
    const fill=kind==='fill',again=()=>smallGame(kind)
    page(fill?'残笺补字':'诗人相逢',menu)
    if(!await ready(again))return
    if(!deck.length)deck=shuffle(selected().filter(p=>/^[\u3400-\u9fff]{5,7}$/.test(p.first)))
    const p=deck.pop()
    let line=p.first,answer,description,others
    if(fill){
      const width=1+gaps++%2,offset=Math.floor(Math.random()*(line.length+1-width))
      answer=line.slice(offset,offset+width)
      line=line.slice(0,offset)+'□'.repeat(width)+line.slice(offset+width)
      description=title(p)
      others=selected().map(q=>q.first.slice(offset,offset+width)).filter(x=>x.length===width&&/^[\u3400-\u9fff]+$/.test(x))
    }else{
      const [prompt,value]=prompts[questions++%prompts.length]
      description=prompt
      answer=value(p)
      others=selected().map(value)
    }
    const candidates=shuffle([...new Set(others)].filter(x=>normalize(x)!==normalize(answer)))
    panel.append(make('p',description,'fine'),make('h3',line+(p.punctuation||'，')+p.second+'。','couplet'))
    pick(shuffle([answer,...candidates.slice(0,2)]),answer,()=>{
      panel.append(make('p',fill?p.first+(p.punctuation||'，')+p.second+'。':p.author+'《'+title(p)+'》','copy'))
      const bar=make('div','','inks')
      bar.append(button('读全诗',()=>openPoem(p,again)),button('下一题',again))
      panel.append(bar)
    })
  }
  const packs={hunt:[],guess:[]}
  async function landscape(mode){
    const hunt=mode==='hunt',again=()=>landscape(mode)
    if(!riddles.every(r=>ref(r.id))){
      page(hunt?'循诗寻景':'看景猜诗',menu)
      if(!await ready(again))return
    }
    if(!packs[mode].length)packs[mode]=shuffle(riddles)
    const row=packs[mode].pop()
    const p=ref(row.id)
    const quote=r=>{
      const q=ref(r.id)
      return q.first+(q.punctuation||'，')+q.second
    }
    const stagePanel=stage(row,mode,check,menu)
    const prompt=make('h2',hunt?quote(row):'哪一联最合此景？')
    const cancel=button('退出',menu)
    cancel.className='leaveGame'
    const status=make('p',hunt?'点景物，或在下方选景。':'','fine')
    status.setAttribute('role','status')
    stagePanel.append(cancel,prompt,status)
    let solved=false
    function check(place){
      if(solved)return
      if(row.place!==place){status.textContent=hintFor(row,place);return}
      solved=true
      stagePanel.replaceChildren(cancel,make('h2',heading(row.place)+' · '+title(p)),
        make('p',quote(row)+'。','fine'))
      const bar=make('div','','inks')
      bar.append(button('入景读诗',()=>openPoem(p,again,p.content.split('\n').findIndex(s=>s.includes(p.first)),row)),button('下一题',again))
      stagePanel.append(bar)
      bar.lastChild.focus({preventScroll:true})
    }
    if(!hunt){
      const distractors=shuffle(riddles.filter(r=>r.place!==row.place&&r.id!=='guanshan/14'&&
        !(['network','weekly'].includes(row.place)&&['network','weekly'].includes(r.place))))
      const other=distractors.find(r=>r.place!==distractors[0].place)
      const choices=make('div','','riddleLines')
      for(const r of shuffle([row,distractors[0],other])){
        const b=button(quote(r),()=>{b.disabled=true;check(r.place)})
        choices.append(b)
      }
      stagePanel.append(choices)
    }
    cancel.focus({preventScroll:true})
  }

  let dictionary
  async function flowers(word='月',free=false){
    page('飞花令',menu)
    if(!await ready(()=>flowers(word,free)))return
    dictionary??=verseIndex([...selected(),...catalog()])
    const round=flowerRound(dictionary,word)
    let turn=round.next(),help=0
    function transcript(){
      page('飞花令 · 诗录',draw)
      const line=make('div','','transcript')
      for(const item of round.history){
        const b=button('',()=>openPoem(item.p,transcript))
        b.append(make('b',item.host?'园主':'我'),make('span',item.text),make('small',item.p.author+' · '+title(item.p)))
        line.append(b)
      }
      const bar=make('div','','inks')
      bar.append(button('继续此令',draw),button('另起一令',()=>flowers(word,free)))
      panel.append(line,bar)
    }
    function draw(){
      page('飞花令',menu)
      const letters=make('div','','letters')
      for(const ch of words){
        const b=button(ch,()=>{if(ch!==word)flowers(ch,free)})
        b.dataset.word=ch
        b.setAttribute('aria-pressed',String(ch===word))
        letters.append(b)
      }
      const modes=make('div','','inks modes')
      for(const label of ['雅趣','自由']){
        const b=button(label,()=>{free=label==='自由';draw()})
        b.setAttribute('aria-pressed',String(free===(label==='自由')))
        modes.append(b)
      }
      panel.append(letters,modes)
      if(!turn){panel.append(make('h3','一令吟尽，尽兴而归。'),button('看诗录',transcript));return}
      const last=round.history.at(-1)
      const sheet=make('div','','recital')
      sheet.setAttribute('aria-live','polite')
      if(round.history.length>1){
        const mine=round.history.at(-2)
        sheet.append(make('p','你　'+mine.text+'　·　'+mine.p.author.split('·').at(-1),'lastLine'))
      }
      const verse=make('h3')
      for(const half of last.text.split('，')){
        const line=make('span')
        for(const ch of half)line.append(normalize(ch)===word?make('em',ch):ch)
        verse.append(line)
      }
      sheet.append(verse,make('div','园主引　'+last.p.author+'《'+title(last.p)+'》','fine'))
      const status=make('p','','turnNote')
      status.setAttribute('role','status')
      const say=text=>{
        const message=round.play(text)
        if(message){status.textContent=message;return false}
        turn=round.next();help=0
        draw()
        return true
      }
      panel.append(sheet,make('p',free?'请接含「'+word+'」的五言、七言或一联。':turn.hidden?'哪一处空白应填「'+word+'」？':'选出含「'+word+'」的一句。','instruction'))
      if(free){
        const form=make('form','','writing'),input=make('input')
        input.placeholder='吟一句…'
        input.setAttribute('aria-label','你的诗句')
        input.maxLength=80;input.autocomplete='off'
        form.onsubmit=e=>{e.preventDefault();say(input.value)}
        form.append(input,make('button','应令'))
        panel.append(form)
        input.focus({preventScroll:true})
      }else{
        const options=make('div','','answers')
        for(const item of turn.options){
          const b=button(turn.label(item),()=>{
            if(!say(item.text)){
              b.textContent=item.text
              b.disabled=true
              status.textContent='这一句出自'+item.p.author+'，再试一试。'
            }
          })
          options.append(b)
        }
        panel.append(options)
      }
      const bar=make('div','','inks')
      const hint=button('一点提示',()=>{
        const {p,text}=turn.answer
        help++
        const fragment=[...text].map((ch,i)=>i<help||normalize(ch)===word?ch:'○').join('')
        status.textContent=p.author+'《'+title(p)+'》　'+fragment
        if(help>=text.length-1)hint.disabled=true
      })
      bar.append(hint,button('收令 · 看诗录',transcript))
      panel.append(status,bar)
    }
    draw()
  }
  return menu
}
