import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {keys} from '../src/places.mjs'

const web=readFileSync('dist/preview.html','utf8')
const file=readFileSync('dist/index.html','utf8')
const embedded=(page,id)=>page.split('id="'+id+'">')[1].split('</script>')[0]
const get=path=>gunzipSync(readFileSync('dist/'+path+'.gz'))
const unpack=payload=>gunzipSync(Buffer.from(payload,'base64'))

test('web and file editions contain the same complete text, articles and source links',()=>{
  const summary=JSON.parse(embedded(web,'records'))
  const original=JSON.parse(unpack(embedded(file,'records')))
  const full=JSON.parse(get(summary.fulltext))
  for(const list of ['docs','posts']){
    assert.equal(summary[list].length,original[list].length)
    for(const [i,record] of summary[list].entries()){
      const {page,links,...meta}=record
      const {html}=JSON.parse(get(page))
      assert.deepEqual({...meta,text:full[meta.id],html},original[list][i])
      assert.deepEqual(links,[...new Set(Array.from(html.matchAll(/href="#([^"]+)"/g),m=>m[1]))])
    }
  }
  for(const name of ['status','wiring','topics','license'])assert.deepEqual(summary[name],original[name])
})
test('web build serves a small shell, ten independent models and lightweight map thumbnails',()=>{
  const assets=JSON.parse(embedded(web,'landscapes'))
  const originals=JSON.parse(embedded(file,'landscapes'))
  assert.deepEqual(get(assets.overview.model),unpack(originals.overview.model))
  assert.deepEqual(readFileSync("dist/"+assets.overview.still),Buffer.from(originals.overview.still,"base64"))
  let total=0
  for(const key of keys){
    const glb=key==='network'?embedded(web,'geometry'):assets[key].model
    const bytes=key==='network'?embedded(file,'geometry'):originals[key].model
    assert.deepEqual(get(glb),unpack(bytes))
    const thumb=readFileSync('dist/'+assets[key].thumb)
    assert.equal(thumb.readUInt16BE(),0xffd8)
    total+=thumb.length
  }
  assert(total<100000)
  assert.deepEqual(get(embedded(web,'toolsBundle')),unpack(embedded(file,'toolsBundle')))
  assert(readFileSync('dist/preview.html.gz').length<125000)
  assert.equal(get('preview.html').toString(),web)
})
