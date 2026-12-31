import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {arrange,park} from '../src/poetry.mjs'
import {readingLog,address} from '../src/reading.mjs'
import {riddles,hiddenPoems,encounter,hintFor,words,verseIndex,flowerRound} from '../src/pastime.mjs'
import {cabinet} from '../src/cabinet.mjs'

const data=name=>JSON.parse(readFileSync(new URL('../assets/anthology/'+name+'.json',import.meta.url)))
const scenes={...data('poems').scenes,guanshan:data('guanshan'),dongli:data('dongli')}
const {catalog,shelves}=arrange(scenes,true,data('supplement'))
const guides=data('guides')
function ref(id){
  const [place,n]=id.split('/')
  return shelves[place]?.[n]
}
const index=verseIndex([...Object.keys(guides).map(ref),...catalog])
test('all sixty riddles are distinct and thirty discoveries have a real anchor, alternate weather and essay',()=>{
  assert.equal(new Set(riddles.map(r=>r.id)).size,60)
  assert.equal(new Set(riddles.map(r=>ref(r.id).content)).size,60)
  assert.equal(hiddenPoems.length,30)
  for(const place in park){
    const rows=riddles.filter(r=>r.place===place)
    assert.equal(rows.length,6)
    assert.deepEqual(rows.filter(r=>r.clue).map(r=>r.pin).sort(),[0,1,2])
    for(const row of rows){
      assert(row.mood)
      const p=ref(row.id)
      assert.equal(address(p),row.id)
      assert(p.content.includes(p.first)&&p.content.includes(p.second))
      if(row.clue){
        assert(guides[row.id],row.id)
        assert(encounter(row,row.mood,new Date(2026,1,1,11)))
      }
    }
  }
  const red=hiddenPoems.find(r=>r.id==='autumn/0')
  assert(encounter(red,'night',new Date(2026,0,1,18)))
  assert(!encounter(red,'night',new Date(2026,0,1,3)))
  const chrysanthemum=hiddenPoems.find(r=>r.id==='dongli/0')
  assert(encounter(chrysanthemum,'rain',new Date(2026,7,15,12),'autumn'))
  assert(!encounter(chrysanthemum,'rain',new Date(2026,10,15,12),'winter'))
  assert(hintFor(riddles.find(r=>r.id==='guanshan/14'),'spring').includes('塞外飞雪'))
})

function assertUniqueCompletion(book,turn,word){
  const {options,answer,label}=turn
  const matches=options.filter(r=>book.lookup(label(r).replace('□',word)))
  assert.deepEqual(matches.map(r=>r.text),[answer.text])
}

test('a wind clue displays 著 and accepts both 著 and 着 as one answer',()=>{
  // The host opens with 夜来风雨声 and answers from the other poem.
  // This leaves one possible wind line regardless of the shuffle.
  const book=verseIndex([
    {content:'夜来风雨声。春风又绿江南岸。更著风和雨。'},
    {content:'大风起兮云飞扬。白日依山尽。黄河入海流。'}
  ])
  const game=flowerRound(book,'风')
  assert.equal(game.play('春风又绿江南岸'),'')
  const turn=game.next()
  assert.equal(turn.hidden,true)
  assert.equal(turn.label(turn.answer),'更著□和雨')
  assertUniqueCompletion(book,turn,'风')
  assert.equal(game.play('更著风和雨'),'')
  assert.match(game.play('更着風和雨'),/用过/)
})

test('each word offers a unique choice and each turn alternates without reusing a line',()=>{
  assert(index.lines.size>23000)
  for(const word of words){
    const game=flowerRound(index,word)
    const used=new Set()
    for(let n=0;n<6;n++){
      const turn=game.next()
      const {options,answer,label,hidden}=turn
      assert.equal(options.length,3)
      assert.equal(hidden,n>0)
      assert.equal(new Set(options.map(label)).size,3)
      assert.equal(options.filter(r=>r.text.includes(word)).length,1)
      if(hidden)assertUniqueCompletion(index,turn,word)
      assert.equal(game.play(answer.text),'')
      assert.match(game.play(answer.text),/用过/)
    }
    for(const [i,row] of game.history.entries()){
      assert.equal(row.host,i%2===0)
      assert(row.text.includes(word))
      for(const part of row.text.split('，')){
        assert(!used.has(part))
        used.add(part)
      }
    }
  }
})
test('free play accepts script and attested variants, rejects aliases, mismatched couplets and repeats',()=>{
  const game=flowerRound(index,'月')
  assert.equal(game.history[0].text,'明月松间照，清泉石上流')
  assert.match(game.play('明月松间照'),/用过/)
  assert.match(game.play('春眠不觉晓'),/还缺/)
  assert.match(game.play('举杯邀明月，疑是地上霜。'),/未收/)
  assert.match(game.play('水调歌头明月几时有'),/未收/)
  assert.equal(game.history.length,1)
  assert.equal(game.play(' 舉杯邀明月，對影成三人。'),'')
  assert.equal(game.history[2].text,'海上生明月，天涯共此时')
  assert.equal(game.play('月落乌啼霜满天'),'')
  const original=flowerRound(index,'月')
  assert.equal(original.play('床前明月光 疑是地上霜'),'')
  assert.match(original.play('床前看月光'),/用过/)
  for(const [word,text] of [['月','举头望明月'],['风','忽如一夜春风来'],['酒','绿蚁新醅酒'],['春','春来发几枝']]){
    assert.equal(flowerRound(index,word).play(text),'',text)
  }
})
test('a small anthology can reach a natural ending and handles supplementary Han characters',()=>{
  const game=flowerRound(verseIndex([ref('systems/0')]),'月')
  assert(game.done)
  assert.equal(game.next(),undefined)
  const supp=flowerRound(verseIndex([
    {place:'spring',index:0,title:'甲',author:'唐·甲',content:'明月松间照，清泉石上流。'},
    {place:'spring',index:1,title:'乙',author:'唐·乙',content:'𣸣月清风起，𬘡山云雾开。'},
    {place:'spring',index:2,title:'丙',author:'唐·丙',content:'𬬻火寒江夜，孤舟独钓雪。'},
    {place:'spring',index:3,title:'丁',author:'唐·丁',content:'白日依山尽，黄河入海流。'}
  ]),'月')
  const turn=supp.next()
  assert(turn)
  assert.equal([...turn.label(turn.answer)].length,5)
  assert.equal(supp.play('𣸣月清风起'),'')
})

test('existing reading log survives export and non-destructive import including shared works',()=>{
  const data=new Map()
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  const aliases={'dongli/9':'systems/10'}
  const log=readingLog(storage,aliases)
  for(const p of catalog.slice(0,80))log.read(p)
  log.toggle(ref('systems/10'))
  const book=cabinet(storage,log,aliases)
  assert(book.create('田园','systems/10'))
  assert(!book.create(' 田园 '))
  book.clip('dongli/9',1)
  book.annotate('dongli/9','故人')
  book.find('summer/144','sun','2026-05-07')
  book.find('summer/144','rain','2026-05-08')
  const payload=JSON.parse(JSON.stringify(book.snapshot()))
  assert.equal(payload.recent.length,50)
  assert.equal(payload.finds[0].day,'2026-05-07')
  const other=cabinet(undefined,readingLog(null,aliases),aliases)
  other.create('田园','dongli/9')
  other.annotate('systems/10','保留这条批注')
  other.merge(payload,ref)
  other.merge(payload,ref)
  assert.equal(other.data.books[0].ids.length,1)
  assert.equal(other.data.books.length,1)
  assert.equal(other.snapshot().saved.length,1)
  assert.equal(other.note('dongli/9'),'保留这条批注')
  assert.equal(other.data.notes.length,1)
  assert(other.clipped('systems/10',1))
  assert.equal(other.data.clips.length,1)
  assert.equal(other.data.finds.length,1)
  assert.equal(other.persistent,false)
  assert.deepEqual(cabinet(storage,readingLog(storage,aliases),aliases).snapshot(),payload)
  book.include(book.data.books[0],'dongli/9')
  assert.equal(book.data.books[0].ids.length,0)
  book.drop(book.data.books[0])
  assert.equal(book.data.books.length,0)
  assert(log.has(ref('dongli/9')))
})

test('invalid backup leaves both collections untouched, unavailable storage keeps working in memory',()=>{
  const broken={getItem(){throw Error()},setItem(){throw Error()}}
  const log=readingLog(broken),book=cabinet(broken,log)
  assert(!book.persistent)
  log.read(ref('spring/1'))
  book.create('私笺')
  const payload=book.snapshot()
  for(const extra of [{format:'other'},{saved:['spring/99999']},{recent:['__proto__/0']},
    {notes:[{id:'spring/0',text:{}}]},{clips:[{id:'spring/0',n:999}]},
    {finds:[{id:'spring/5',day:'2026-02-31',mood:'rain'}]},{books:[{name:'bad',ids:['spring/-1']}]}]){
    assert.throws(()=>book.merge({...payload,saved:['spring/3'],...extra},ref))
    assert.deepEqual(payload,book.snapshot())
  }
})
