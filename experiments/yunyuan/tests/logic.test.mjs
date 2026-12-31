import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {calculateSubnet, assess, trials, queryIndex} from '../src/logic.mjs'
test('each letter has exactly one usable destination',()=>{
  assert.deepEqual(trials.map(t=>t.choices.filter(c=>assess(t.from,c).ok)),[['192.168.1.58'],['10.0.0.109'],['172.16.4.214']])
  assert.match(assess(trials[0].from,'192.168.1.63').explanation,/广播/)
  assert.match(assess(trials[1].from,'10.0.0.96').explanation,/网络地址/)
  assert.match(assess(trials[2].from,'172.16.4.211').explanation,/另一个/)
})
test('subnet calculator uses the wiki edge-case rules',()=>{
  const a=calculateSubnet('192.168.1.42/26')
  assert.deepEqual([a.first,a.last,a.usable],['192.168.1.1','192.168.1.62','62'])
  assert.equal(calculateSubnet('10.0.0.1/31').usable,'2')
  assert.equal(calculateSubnet('10.0.0.11/32').usable,'1')
  assert.throws(()=>calculateSubnet('300.0.0.1/32'))
  assert.throws(()=>calculateSubnet('10.0.0.1/33'))
})
test('search matches multiple case insensitive terms',()=>{
  const items=[{index:'网络 rj45 网线'},{index:'子网 网络'}]
  assert.equal(queryIndex(items,' RJ45 网络 ')[0],items[0])
  assert.equal(queryIndex(items,'网络').length,2)
  assert.equal(queryIndex(items,'未知').length,0)
})
test('single page embeds the Blender model and the tools',()=>{
 const s=read('dist/index.html','utf8')
 const model=s.match(/id="geometry">([^<]+)/)[1]
 assert.deepEqual(gunzipSync(Buffer.from(model,'base64')),read('assets/bridge.glb'))
 assert(s.includes('id="toolsBundle"'))
 assert(!s.includes('garden.html'))
 assert(!/<script[^>]* src=/i.test(s))
})
