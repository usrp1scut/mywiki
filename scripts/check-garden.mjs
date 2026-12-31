// Validate the production build without fetching anything from the live site.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {load} from 'cheerio'
import {anthology,scenes,seasons,collections,verse} from '../experiments/yunyuan/src/poetry.mjs'

const out=resolve(process.argv[2]||'build')
const read=path=>readFileSync(join(out,path),'utf8')
const home=load(read('index.html'))
const wiki=JSON.parse(readFileSync('.docusaurus/yunyuan.json','utf8'))
assert.equal(home('link[rel=canonical]').attr('href'),wiki.origin+'/')
assert.equal(home('#daily-poetry').attr('href'),'/garden/')
assert.equal(home('a[href="/garden/"]').length,1)
assert.equal(home('#skill-tree').length,1)
assert.equal(home('#home-note-query').length,1)
assert.equal(home('#stage,canvas,[src*="garden-assets"],[href*="garden-assets"]').length,0)
assert(!existsSync(join(out,'garden-assets')))
const directory=load(read('directory/index.html'))
assert(directory('a[href="/"]').length)
const garden=load(read('garden/index.html'))
const asset=src=>join('garden',src)
const {book,models}=JSON.parse(garden('#assets').text())
assert.equal(garden('link[rel=canonical]').attr('href'),wiki.origin+'/garden/')
assert.equal(garden('a#wiki').attr('href'),'/')
assert.equal(garden('#records,#toolsBundle,#term,iframe').length,0)
for(const item of garden('script[src],link[rel=stylesheet]').toArray()){
  assert(existsSync(join(out,asset(item.attribs.src||item.attribs.href))))
}
const data=JSON.parse(read(asset(book.src)))
assert.equal(book.revision,data.revision)
assert(read('garden/poetry-license.txt').includes('JackeyGao'))
const poems=new Set(anthology.map(p=>p.content.replace(/[^\p{Script=Han}]/gu,'')))
for(const key of ['overview',...Object.keys(scenes),...Object.keys(seasons)]){
  const model=models[key]
  for(const url of [model.model,model.still,model.thumb].filter(Boolean)){
    assert(existsSync(join(out,asset(url))),url)
  }
  if(key==='overview')continue
  assert(model.thumb)
  if(seasons[key])assert.deepEqual(book.opening[key],data.scenes[key].slice(0,3))
  else assert(collections[key].length)
  for(const row of data.scenes[key]){
    const p=verse(key,row)
    assert(p.content.replace(/\s/g,'').includes(p.first+p.punctuation+p.second),p.title)
    const normalized=p.content.replace(/[^\p{Script=Han}]/gu,'')
    assert(!poems.has(normalized),p.title)
    poems.add(normalized)
  }
}
assert.equal(poems.size,book.count)
assert.equal(new Set(Object.values(models).map(m=>m.model)).size,Object.keys(models).length)
const routes=JSON.parse(read('garden/bookmarks.json'))
for(const page of wiki.pages){
  assert(Object.values(routes).includes(page.permalink),page.title)
  assert(existsSync(join(out,decodeURI(page.permalink),'index.html')),page.title)
}
console.log('PASS Wiki and poetry isolation,',wiki.pages.length,'article links,',Object.keys(models).length-1,'scenes,',poems.size,'unique poems')
