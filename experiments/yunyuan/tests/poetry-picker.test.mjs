import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arrange,createPoemPicker,volumes} from '../src/poetry.mjs'

const load=file=>JSON.parse(readFileSync(new URL('../assets/anthology/'+file+'.json',import.meta.url)))
const {scenes}=load('poems')
scenes.guanshan=load('guanshan')
scenes.dongli=load('dongli')
const {shelves}=arrange(scenes,true)
function memory(){
  const values=new Map()
  return {getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)}
}

test('each garden and volume skips the last five, including across reloads',()=>{
  const storage=memory()
  for(const [key,items] of Object.entries(shelves)){
    for(const volume of key==='guanshan'?volumes:[undefined]){
      const history=[]
      for(let round=0;round<18;round++){
        // Even identical random draws must not select any of the previous five.
        const picker=createPoemPicker(storage,()=>0)
        const poem=picker.preview(key,items,volume)
        assert.equal(poem.volume,volume)
        assert.equal(poem.place,key)
        assert(!history.slice(-5).includes(poem.content))
        history.push(poem.content)
        picker.visited(key,poem)
      }
    }
  }
})

test('preview follows the visitor into the scene when the full book arrives',()=>{
  const picker=createPoemPicker(memory(),()=>.99999)
  const poems=shelves.spring
  const first=picker.preview('spring',poems.slice(0,8))
  // Spring wind in the snow song is a simile, not a spring opening.
  assert.equal(poems[7].title,'白雪歌送武判官归京')
  assert.equal(poems[7].mood,'snow')
  assert.equal(first,poems[6])
  assert.equal(picker.preview('spring',poems),first)
  picker.visited('spring',first)
  assert.equal(picker.draw('spring',poems),poems.at(-1))
  picker.visited('spring',poems.at(-1))
  assert.equal(picker.draw('spring',poems),poems.at(-2))
})

test('entrance matches the visible couplet while shuffle uses the whole shelf',()=>{
  const picker=createPoemPicker(memory(),()=>0)
  const rows=[{index:0,first:'客路',second:'秋风'},{index:1,first:'归舟',second:'藕花深处'}]
  assert.equal(picker.preview('summer',rows),rows[1])
  assert.equal(picker.draw('summer',rows),rows[0])
  picker.visited('summer',rows[1])
  assert.equal(picker.preview('summer',rows),rows[0])
})

test('the two volumes have independent previews and reading histories',()=>{
  const picker=createPoemPicker(memory(),()=>0)
  const draw=i=>picker.preview('guanshan',shelves.guanshan,volumes[i])
  const first=draw(0),other=draw(1)
  assert.equal(first.index,0)
  assert.equal(other.index,1)
  picker.visited('guanshan',first)
  assert.equal(draw(1),other)
  assert.equal(draw(0).index,2)
  picker.visited('guanshan',other)
  assert.equal(draw(1).index,3)
})

test('two inscriptions of 渔翁 keep their links but count as one recent poem',()=>{
  const {shelves,redirects}=arrange(scenes,true)
  const first=shelves.weekly[1],legacy=redirects.get('delivery/1')
  assert.equal(first.content,legacy.content)
  assert.notEqual(first.first,legacy.first)
  assert.notEqual(first.index,legacy.index)
  assert.equal(shelves.weekly[legacy.index],legacy)
  const other=shelves.weekly[0]
  for(const poem of [first,legacy]){
    const storage=memory()
    createPoemPicker(storage).visited('weekly',poem)
    const picker=createPoemPicker(storage,()=>0)
    assert.equal(picker.draw('weekly',[first,legacy,other]),other)
    assert.equal(picker.preview('weekly',[first,other]),other)
  }
})

test('blocked or malformed storage falls back to in-memory history',()=>{
  const blocked=()=>{throw Error('Unavailable')}
  for(const storage of [undefined,{getItem:blocked,setItem:blocked},{getItem:()=>'{',setItem:blocked}]){
    const picker=createPoemPicker(storage,()=>0)
    const items=shelves.cloud.slice(0,2)
    picker.visited('cloud',items[0])
    assert.equal(picker.preview('cloud',items),items[1])
    picker.visited('cloud',items[1])
    assert.equal(picker.preview('cloud',items),items[0])
  }
})

test('Dongli adds eight Jin poems without duplicating shared works or moving old links',()=>{
  const {catalog,shelves}=arrange(scenes,true)
  const {dongli,...oldRows}=scenes
  const original=arrange(oldRows,true)
  assert.equal(catalog.length,original.catalog.length+8)
  assert.equal(shelves.dongli.length,12)
  assert.equal(new Set(shelves.dongli.map(p=>p.content)).size,12)
  assert.deepEqual(shelves.dongli.slice(0,8),arrange({dongli}).shelves.dongli)
  for(const [i,p] of shelves.dongli.entries()){
    assert.equal(p.index,i)
    assert.equal(p.place,'dongli')
    assert.equal(catalog.filter(other=>other.content===p.content).length,1)
    if(i<8){
      assert.equal(p.kind,'晋诗')
      assert.equal(p.author,'东晋·陶渊明')
      assert(p.content.includes(p.first+'，'+p.second))
    }
  }
  for(const [key,rows] of Object.entries(original.shelves)){
    if(key!=='dongli')assert.deepEqual(shelves[key],rows)
  }
})

test('one full Dongli cycle before repeats, then keep five recent poems out',()=>{
  const storage=memory(),items=shelves.dongli
  const history=[]
  for(let i=0;i<19;i++){
    const picker=createPoemPicker(storage,()=>0)
    const p=picker.preview('dongli',items)
    assert(!history.slice(-5).includes(p.index))
    history.push(p.index)
    picker.visited('dongli',p)
  }
  assert.equal(new Set(history.slice(0,12)).size,12)
})

test('weather and local hour weight but do not force random openings',()=>{
  const items=[{index:0,mood:'sun',first:'晨起',second:'山水'},{index:1,mood:'rain',first:'夜雨',second:'清溪'}]
  const choose=(ctx,roll)=>createPoemPicker(memory(),()=>roll,()=>ctx).draw('systems',items)
  assert.equal(choose({weather:'rain'},.34),items[1])
  assert.equal(choose({weather:'rain'},.02),items[0])
  assert.equal(choose({hour:8},.62),items[0])
  assert.equal(choose({hour:22},.62),items[1])
})
