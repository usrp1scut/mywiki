import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {calendar,terms,hours,atmosphere,seasonOf} from '../src/almanac.mjs'
import {dailyPoem,buildDaily} from '../src/daily.mjs'
import {shareURL,readShare} from '../src/seasons.js'
import {arrange} from '../src/poetry.mjs'
import {landscapeCue} from '../src/landscape-cues.mjs'

const data=name=>JSON.parse(readFileSync(new URL('../assets/anthology/'+name+'.json',import.meta.url)))
const {shelves}=arrange({...data('poems').scenes,dongli:data('dongli'),guanshan:data('guanshan')},true,data('supplement'))
const daily=buildDaily(shelves,Object.keys(data('guides')))
const date=(m,d,h=12)=>new Date(2026,m-1,d,h)
test('the 24 solar terms change on local civil days, including the December carry into January',()=>{
  // Hong Kong Observatory, Gregorian-Lunar Calendar Conversion Table, 2026.
  const days=[5,20,4,18,5,20,5,20,5,21,5,21,7,23,7,23,7,23,8,23,7,22,7,22]
  days.forEach((day,i)=>{
    const month=1+Math.floor(i/2)
    assert.equal(calendar(date(month,day-1,23)).term,(i+23)%24)
    const c=calendar(date(month,day,0))
    assert.equal(c.term,i,terms[i])
    assert(c.change)
    assert.equal(seasonOf(i),['spring','summer','autumn','winter'][Math.floor((i+22)%24/6)])
  })
  assert.equal(calendar(new Date(2024,2,1)).stamp-calendar(new Date(2024,1,28)).stamp,2)
  assert.equal(calendar(new Date(2027,1,6)).festival,'春节')
})
test('twelve double hours, including the two halves of 子时, with a new poem at midnight',()=>{
  for(let i=0;i<24;i++)assert.equal(hours[calendar(date(2,3,i)).hour],'子丑寅卯辰巳午未申酉戌亥子'[Math.floor((i+1)/2)]+'时')
  assert.deepEqual(dailyPoem(daily,date(2,3,0)),dailyPoem(daily,date(2,3,23)))
  assert.equal(dailyPoem(daily,date(2,4,0)).first,'天街小雨润如酥')
})
test('festival selections take precedence, including the closing lines of 水调歌头',()=>{
  for(const [m,d,festival] of [[2,16,'除夕'],[2,17,'春节'],[3,3,'元宵'],[6,19,'端午'],[8,19,'七夕'],[9,25,'中秋'],[10,18,'重阳']]){
    assert.equal(calendar(date(m,d)).festival,festival)
  }
  assert.equal(dailyPoem(daily,date(9,25)).first,'但愿人长久')
  assert.equal(dailyPoem(daily,date(10,18)).first,'采菊东篱下')
  for(let i=0;i<366*4;i++){
    const {id,href,first,second}=dailyPoem(daily,date(1,i+1))
    const [place,n]=id.split('/'),poem=shelves[place][n]
    assert(href.endsWith('#'+id))
    assert(poem.content.includes(first)&&poem.content.includes(second),id)
    assert.equal(Number(n),poem.index)
  }
})
test('manual weather overrides a dedicated verse, followed by the season and time',()=>{
  const noon=calendar(date(4,5,12)),poem=shelves.autumn.find(p=>p.title==='静夜思')
  const cue=landscapeCue('autumn',poem)
  assert.equal(atmosphere(noon,'autumn',poem,cue).mood,'night')
  assert.equal(atmosphere(noon,'autumn',poem,cue,'sun').mood,'sun')
  assert.equal(atmosphere(noon,'autumn',poem,cue,null,true).mood,'sun')
  assert.equal(atmosphere(noon,'overview').mood,'rain')
  assert(atmosphere(calendar(date(1,8)),'overview').ice)
  assert.equal(atmosphere(calendar(date(7,22)),'overview').accent,'cicada')
  assert.equal(atmosphere(calendar(date(5,15,6)),'overview').accent,'birds')
  assert.equal(atmosphere(calendar(date(5,15,23)),'overview').mood,'night')
  assert.equal(new Set(terms.map((_,term)=>atmosphere({term,hour:6},'overview').effect)).size,24)
  assert.equal(new Set(hours.map((_,hour)=>atmosphere({term:10,hour},'overview').light)).size,12)
})
test('shared time, camera and mid-autumn inscription round trip without unrelated parameters',()=>{
  const view=[-.43,.96,1.12,0,1.5,0]
  const url=new URL(shareURL('https://example.test/garden/?private=local&verse=moon#cloud/139','cloud/139',
    {mood:'night',hour:11,term:17},view.join(','),true))
  assert.equal(url.hash,'#cloud/139')
  assert.equal(url.searchParams.get('verse'),'moon')
  assert(!url.searchParams.has('private'))
  assert.deepEqual(readShare(url.search),{mood:'night',hour:11,term:17,view,preview:true})
  for(const invalid of ['?sky=unknown&t=4&h=0','?sky=sun&t=24&h=2','?sky=sun&t=1&h=12','?sky=night'])assert(!readShare(invalid))
  for(const invalid of ['1,1,1,1,1','1,1,1,1,1,NaN','0,0,1,1,0,0','0,1,32,0,0,0'])
    assert(!readShare('?sky=sun&t=4&h=4&view='+invalid).view)
})
