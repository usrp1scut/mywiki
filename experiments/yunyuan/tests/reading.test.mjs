import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {arrange} from '../src/poetry.mjs'
import {findPoems,readingLog,normalize} from '../src/reading.mjs'
import {verseScene} from '../src/verse-scene.js'

const rows=name=>JSON.parse(readFileSync(new URL('../assets/anthology/'+name+'.json',import.meta.url)))
const {catalog,shelves}=arrange({...rows('poems').scenes,dongli:rows('dongli'),guanshan:rows('guanshan')},true)
const at=(name,index)=>shelves[name][index]
test('search crosses punctuation and lines and supports aliases, images and combined queries',()=>{
  assert.equal(normalize('採菊東籬下，悠然見南山。'),'采菊东篱下悠然见南山')
  for(const text of ['采菊东篱下悠然见南山','採菊東籬下，悠然見南山','陶潛 采菊','地自偏。采菊']){
    assert.deepEqual(findPoems(catalog,text).map(p=>p.title),['饮酒·其五'])
  }
  assert.equal(findPoems(catalog,'蘇東坡')[0].author,'宋·苏轼')
  assert(findPoems(catalog,'王摩詰 明月').some(p=>p.title==='山居秋暝'))
  assert(findPoems(catalog,'风雪').some(p=>p.title==='白雪歌送武判官归京'))
  assert.equal(findPoems(shelves.dongli,'田园','晋诗').length,8)
  assert.equal(findPoems(shelves.dongli,'山水田园').length,12)
  assert.equal(findPoems(shelves.dongli,'蘇東坡').length,0)
})
test('a shared poem has one saved reference, retaining the selected scene and the recent order',()=>{
  let saved
  const store={getItem:()=>saved,setItem:(k,v)=>{saved=v}}
  const first=shelves.dongli[9],other=shelves.systems[10]
  assert.equal(first.content,other.content)
  const log=()=>readingLog(store,{'dongli/9':'systems/10'})
  log().toggle(first)
  assert(log().has(other))
  assert.deepEqual(log().rows('saved',at),[first])
  log().read(first)
  log().read(shelves.spring[0])
  log().read(other)
  assert.deepEqual(log().rows('recent',at),[other,shelves.spring[0]])
  log().clear()
  assert.equal(log().rows('recent',at).length,0)
  assert(log().has(first))
  log().toggle(other)
  assert(!log().has(first))
  for(const p of shelves.systems.slice(0,60))log().read(p)
  assert.equal(log().rows('recent',at).length,50)
})
test('storage errors do not prevent local reading',()=>{
  const fail=()=>{throw Error('unavailable')}
  for(const storage of [undefined,{getItem:fail,setItem:fail},{getItem:()=>'bad',setItem:fail}]){
    const log=readingLog(storage),p=shelves.dongli[1]
    log.toggle(p);log.read(p)
    assert(log.has(p))
    assert.equal(log.persistent,false)
    assert.deepEqual(log.rows('recent',at),[p])
  }
})
test('all ten scenes focus a real landscape in both the opening and full anthology',()=>{
  assert.equal(verseScene('overview',{}),undefined)
  assert.equal(catalog.length,1449)
  assert.equal(Object.keys(shelves).length,10)
  for(const [key,poems] of Object.entries(shelves)){
    const effects=new Set()
    for(const p of poems){
      const cue=verseScene(key,p)
      assert(cue.detail)
      effects.add(cue.detail)
      assert.equal(cue.focus.length,3)
      assert(cue.focus.every(Number.isFinite))
      assert(Math.abs(cue.arc)<=.2)
      assert(Math.abs(cue.tilt||0)<=.15)
      assert(['leaves','brook','dusk'].includes(cue.sound))
      assert(['sun','rain','snow','night'].includes(cue.mood??p.mood))
      const {first,second,title,index,mood}=p
      assert.deepEqual(verseScene(key,{first,second,title,index,mood}),cue)
    }
    assert(effects.size>=4,key)
  }
})
test('the eight Tao poems retain their individual cues and four shared poems keep their weather',()=>{
  assert.equal(new Set(shelves.dongli.slice(0,8).map(p=>verseScene('dongli',p).detail)).size,8)
  for(const p of shelves.dongli.slice(8))assert.equal(verseScene('dongli',p).mood,undefined)
})
test('explicit landmarks, the frontier pair order and exceptions to weather inference',()=>{
  const cue=(key,i)=>verseScene(key,at(key,i))
  const landmarks={
    spring:[[0,'temple'],[1,'swallows'],[26,'petals']],
    summer:[[0,'dragonfly'],[1,'dew'],[27,'egrets']],
    autumn:[[0,'maple'],[1,'bell'],[2,'fireflies']],
    winter:[[3,'footprints'],[2,'hearth'],[7,'plum']],
    network:[[0,'arch'],[1,'bamboo'],[2,'mooring']],
    systems:[[0,'springWater'],[23,'grove'],[123,'cascade']],
    cloud:[[0,'climb'],[1,'geese'],[2,'pavilion']],
    weekly:[[0,'sail'],[1,'shore'],[2,'gorge']],
    guanshan:[[0,'plume'],[1,'watch'],[3,'beacon'],[4,'banner'],[6,'patrol']]
  }
  for(const [key,rows] of Object.entries(landmarks)){
    for(const [i,detail] of rows)assert.equal(cue(key,i).detail,detail,key+'/'+i)
  }
  assert.equal(cue('spring',7).mood,'snow')
  assert.equal(cue('autumn',2).mood,'night')
  assert.equal(cue('winter',3).light,'snowDusk')
  assert.equal(cue('guanshan',0).light,'sunset')
  assert.equal(cue('guanshan',1).mood,'night')
  const directions=shelves.guanshan.map(p=>JSON.stringify(cue('guanshan',p.index)))
  assert.equal(new Set(directions).size,24)
})
