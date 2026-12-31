import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {arrange} from '../src/poetry.mjs'
import {address,findPoems} from '../src/reading.mjs'
import {trails,poets} from '../src/trails.mjs'

const data=name=>JSON.parse(readFileSync(new URL('../assets/anthology/'+name+'.json',import.meta.url)))
const scenes={...data('poems').scenes,dongli:data('dongli'),guanshan:data('guanshan')}
const old=arrange(scenes,true), {catalog,shelves,redirects}=arrange(scenes,true,data('supplement'))
const guides=data('guides')
function resolve(id){
  const [key,n]=id.split('/')
  const poem=shelves[key][n]
  assert.equal(address(poem),id)
  return poem
}

test('all old links keep their text, scene, index and volume after expansion',()=>{
  assert.equal(old.catalog.length,1449)
  assert.equal(catalog.length,3000)
  assert.deepEqual(old.redirects,redirects)
  for(const [scene,works] of Object.entries(old.shelves)){
    assert.deepEqual(shelves[scene].slice(0,works.length),works)
  }
  assert.equal(new Set(catalog.map(p=>p.content.replace(/[^\p{Script=Han}]/gu,''))).size,3000)
})
test('curated essays are unique, with valid further reading and matching text at every stop',()=>{
  assert.equal(Object.keys(guides).length,300)
  assert.equal(new Set(Object.keys(guides).map(id=>resolve(id).content)).size,300)
  for(const [id,note] of Object.entries(guides)){
    assert.ok(note[0]?.length>=20,id)
    if(note.length>1){
      assert.equal(note.length,5)
      const [target,title]=note[4]
      assert.notEqual(id,target)
      assert.ok(resolve(target).title.includes(title.split(' · ')[0]),target)
      assert.ok(guides[target],target)
    }
  }
  assert.equal(trails.length,6)
  const visited=new Set()
  for(const {stops} of trails){
    for(const [id,quote] of stops){
      const p=resolve(id)
      assert.ok(p.content.includes(quote),id)
      assert.equal(guides[id].length,5,id)
      visited.add(p.place)
    }
  }
  assert.equal(visited.size,10)
  assert.equal(poets.length,6)
  for(const [name,,,refs] of poets){
    for(const ref of refs){
      assert.ok(resolve(ref).author.endsWith('·'+name),ref)
      assert.equal(guides[ref].length,5,ref)
    }
  }
})
test('different readings point to the same work without altering its display text',()=>{
  for(const term of ['床前明月光','举头望明月','李白 舉頭望明月','床前看月光','举头望山月']){
    assert.deepEqual(findPoems(catalog,term).map(address),['autumn/40'],term)
  }
  assert.equal(resolve('autumn/40').first,'床前看月光')
  for(const [query,id] of [['小池 杨万里','summer/144'],['张若虚 春江花月夜','weekly/187'],['钱塘湖春行','spring/2'],['送元二使安西','spring/84'],['寄书长不达','autumn/3']]){
    assert.equal(address(findPoems(catalog,query)[0]),id,query)
  }
  assert.equal(resolve('weekly/187').content.split('\n').length,18)
})
