import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {size,reply,victory,queryBooks,sqlTasks,transform,validateFleet} from '../src/games.mjs'
import {places} from '../src/places.mjs'
import {destination,related,countLabel} from '../src/knowledge.mjs'
import {makeIndex} from '../src/lookup.mjs'
import {tools} from '../../../src/components/Toolbox/catalog.js'
const page=readFileSync('dist/index.html','utf8')
const data=JSON.parse(gunzipSync(Buffer.from(page.match(/id="records">([^<]+)/)[1],'base64')))
const index=makeIndex([...data.docs,...data.posts],tools)
test('search covers the garden and joins notes to other topics and working tools',()=>{
  for(const item of index)assert.ok(places[destination(item).place],item.id)
  assert.equal(destination(index.find(i=>i.id==='tool/dns')).place,'tools')
  assert.equal(destination(index.find(i=>i.id==='http')).place,'network')
  assert.equal(countLabel('kubernetes',index),data.docs.filter(i=>i.skill==='kubernetes').length+' 篇')
  assert.equal(countLabel('online',index),'2 件')
  const doc=index.find(d=>d.id==='doc/容器/Docker命令速查')
  const rec=related(doc,index)
  assert.ok(rec.some(d=>d.skill==='kubernetes'))
  assert.ok(rec.some(d=>d.id==='tool/docker'))
  for(const i of index.filter(d=>!d.tool)){
    assert.ok(!related(i,index).some(d=>d.id===i.id))
  }
})
test('SELECT puzzles check the actual row order, projection and limits',()=>{
  assert.deepEqual(queryBooks(sqlTasks[0][1]).rows,[['溪山行记'],['飞桥图志'],['星河录']])
  assert.deepEqual(queryBooks(sqlTasks[1][1]).rows,[['星河录',136],['雨窗集',172],['飞桥图志',208]])
  assert.deepEqual(queryBooks(sqlTasks[2][1]).rows,[['飞桥图志']])
  assert.equal(queryBooks('  select * FROM books WHERE pages >= 80 LIMIT 0;').rows.length,0)
  assert.throws(()=>queryBooks('select price from books'))
  assert.throws(()=>queryBooks('select * from books; select * from books'))
  assert.throws(()=>queryBooks('select * from items'))
})
test('allocate on three nodes, including a drain and uneven allocation',()=>{
  for(const [level,counts] of [[1,1,1],[2,2,1],[2,3,2],[2,0,2]].entries())assert.equal(validateFleet(level,counts),'')
  for(const [level,counts] of [[2,1,0],[1,3,1],[2,2,2],[1,1,2]].entries())assert.ok(validateFleet(level,counts))
})
test('local composite operations preserve UTF-8 and expose the failing step',()=>{
  const sample='{"词":"水月 & 飞桥", "数": 100000000000000000123}'
  const packed=transform(sample,['min','escape','b64'])
  assert.equal(transform(packed,['un64','unescape']),'{"词":"水月 & 飞桥","数":100000000000000000123}')
  assert.throws(()=>transform('abc',['escape','pretty']),/第 2 步/)
})
test('five in a row in four directions, no wrapping, win before blocking',()=>{
  const board=()=>Array(size*size).fill(0)
  for(const step of [1,size,size-1,size+1]){
    const b=board()
    for(let n=-2;n<=2;n++)b[84+step*n]=1
    assert.equal(victory(b,84).length,5)
  }
  const b=board()
  for(const i of [11,12,13,14,15])b[i]=1
  assert.equal(victory(b,13),null)
  b.fill(0);b.fill(1,0,4)
  assert.equal(reply(b),4)
  b.fill(2,size,size+4)
  assert.equal(reply(b),size+4)
})
