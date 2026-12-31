import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {makeIndex,splitWords,lookup,rank,snippet} from '../src/lookup.mjs'
const page=readFileSync('dist/index.html','utf8')
const data=JSON.parse(gunzipSync(Buffer.from(page.match(/id="records">([^<]+)/)[1],'base64')))
const index=makeIndex(data.docs,[{id:'subnet',title:'IPv4 子网计算',group:'网络',description:'子网',keywords:'ip cidr'}])
const search=q=>rank(index,splitWords(q),lookup(q,data)?.id)
test('index contains distinct public documents in the garden',()=>{
  assert.equal(new Set(data.docs.map(d=>d.id)).size,data.docs.length)
  assert(!data.docs.some(d=>d.path==='/docs/写作模板'||d.path==='/docs/'||d.html.includes('/study/')))
  assert(page.includes('id="stage"')&&page.includes('id="term"'))
  assert(data.docs.find(m=>m.id==='rj45').html.includes('href="#license"'))
})
test('title, category, aliases, and full text lead to the intended note',()=>{
  for(const [q,match] of [['EKS',/EKS/],['树莓派',/树莓派实现桌面时钟/],['k8s Pod',/pod基础/i],['网线线序',/RJ45/],['子网掩码',/子网计算/]]){
    assert.match(search(q)[0].title,match)
  }
  const found=search('HTTP 502')
  assert.equal(found[0].id,'http')
  assert(found.filter(i=>i.text?.includes('502')).every(i=>snippet(i,splitWords('HTTP 502')).includes('502')))
  assert.equal(search('zzzz-no-hit-xyz').length,0)
})
test('inline answers use the original tables and subnet calculator',()=>{
  assert.equal(lookup('HTTP 502',data).title,'502  Bad Gateway')
  assert.match(lookup('T568B',data).lines[0],/白橙、橙、白绿、蓝、白蓝、绿、白棕、棕/)
  assert.match(lookup('192.168.1.42/26',data).lines[0],/192\.168\.1\.62/)
  assert(lookup('192.168.1.42/33',data).error)
  assert.equal(lookup('999',data),undefined)
})
