import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {places,keys,landmarks,slots,address,parseRoute,toolTiles} from '../src/places.mjs'
import {tools} from '../../../src/components/Toolbox/catalog.js'
const page=readFileSync('dist/index.html','utf8')
const catalog=JSON.parse(gunzipSync(Buffer.from(page.match(/id="records">([^<]+)/)[1],'base64')))
const models=JSON.parse(page.match(/id="landscapes">([^<]+)/)[1])

test('ten distinct scenes preserve local document addresses and camera shortcuts',()=>{
  assert.equal(keys.length,10)
  assert.equal(keys.flatMap(k=>places[k].actions).length,32)
  for(const key of keys){
    assert.ok(places[key].actions.length<=slots.length)
    for(const target of ['', 'lookup','http','tool/dns','post/life/01','doc/网络/子网划分?at=地址']){
      assert.deepEqual(parseRoute(address(key,target)),[key,target])
    }
    if(key==='network')continue
    assert.equal(gunzipSync(Buffer.from(models[key].model,'base64')).toString('ascii',0,4),'glTF')
    assert.equal(Buffer.from(models[key].still,'base64').readUInt16BE(),0xffd8)
  }
})
test('each original skill and post collection is readable and has no duplicate routes',()=>{
  const {topics,docs,posts}=catalog
  const content=[...docs,...posts]
  assert.equal(new Set(content.map(i=>i.id)).size,content.length)
  assert.equal(new Set(content.map(i=>i.path)).size,content.length)
  for(const key of Object.keys(topics))assert.ok(docs.some(d=>d.skill===key),key)
  for(const key of ['about','weekly','blog','life'])assert.ok(posts.some(d=>d.kind===key&&d.text),key)
  assert.match(posts.find(i=>i.id==='about').text,/我是 Jacob/)
  assert.ok(posts.some(d=>d.featured))
  assert.equal(docs.filter(d=>d.cheat).length,26)
  assert.ok(docs.find(d=>d.title==='常用正则示例').cheat)
})
test('twenty individual sorts cover the toolbox and both remote tools are marked',()=>{
  assert.equal(toolTiles.length,20)
  assert.deepEqual(toolTiles.map(([id])=>id).sort(),tools.map(t=>t.id).sort())
  for(const [i,[id]] of toolTiles.entries())assert.equal(Boolean(tools.find(t=>t.id===id).online),i>=18)
})

test('the overview is the root and each landmark has a matching miniature and deep link',()=>{
  assert.deepEqual(parseRoute(''),['overview',''])
  assert.equal(address('overview'),'')
  assert.equal(address('network'),'garden/network')
  assert.deepEqual(parseRoute('calc'),['network','calc'])
  for(const id of ['lookup','doc/容器/Kubernetes/kubectl速查','tool/json']){
    assert.deepEqual(parseRoute(address('overview',id)),['overview',id])
  }
  const glb=gunzipSync(Buffer.from(models.overview.model,'base64'))
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
  assert.deepEqual(Object.keys(landmarks).sort(),keys.slice().sort())
  for(const name of keys){
    assert.ok(doc.materials.some(m=>m.name===name),name)
    assert.equal(landmarks[name][1].length,3)
  }
})
