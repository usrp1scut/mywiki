// Validate the production build without fetching anything from the live site.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {load} from 'cheerio'
import {anthology,park,arrange,seasons,collections,verse} from '../experiments/yunyuan/src/poetry.mjs'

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
// Check the shipped font URLs and Unicode ranges, including supplementary Han.
const fontCSS=read(asset(garden('link[href*="lettering-"]').attr('href')))
const covered=new Set()
for(const [,file,ranges] of fontCSS.matchAll(/src:url\(([^)]+\.woff2)\)[^;]*;unicode-range:([^}]+)/g)){
  assert(existsSync(join(out,'garden/garden-assets',file)),file)
  for(const point of ranges.split(',')){
    const char=String.fromCodePoint(parseInt(point.slice(2),16))
    assert(!covered.has(char),'Duplicate font coverage for '+char)
    covered.add(char)
  }
}
function checkType({title,author,content}){
  for(const c of title+author+content){
    if(c.codePointAt(0)>=128)assert(covered.has(c),title+' 缺少字形 '+c+'，请重新生成诗词字体')
  }
}
anthology.forEach(checkType)
const data=JSON.parse(read(asset(book.src)))
assert.equal(book.revision,data.revision)
assert(read('garden/poetry-license.txt').includes('JackeyGao'))
const poems=new Set(anthology.map(p=>p.content.replace(/[^\p{Script=Han}]/gu,'')))
const {catalog,shelves,redirects}=arrange(data.scenes,true)
assert.equal(catalog.length,book.count)
assert.deepEqual(new Set(Object.keys(models)),new Set(['overview',...Object.keys(park)]))
const glb=readFileSync(join(out,asset(models.overview.model)))
const materials=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).materials
for(const key of ['overview',...Object.keys(park)]){
  const model=models[key]
  for(const url of [model.model,model.still,model.thumb].filter(Boolean)){
    assert(existsSync(join(out,asset(url))),url)
  }
  if(key==='overview')continue
  assert(model.thumb)
  assert(materials.some(m=>m.name===key),'Missing landmark in park model: '+key)
  for(const p of book.picks[key]||[])if(p)assert.deepEqual(shelves[key][p.index],p)

  if(seasons[key])assert.deepEqual(book.opening[key],data.scenes[key].slice(0,3))
  else assert(collections[key].length)
}
for(const key of Object.keys(data.scenes)){
  const source=collections[key]||[]
  for(const [i,poem] of source.concat(data.scenes[key].map(row=>verse(key,row))).entries()){
    const target=shelves[key]?.[i]||redirects.get(key+'/'+i)
    assert.equal(target.content,poem.content,'Old link '+key+'/'+i)
  }
  for(const row of data.scenes[key]){
    const p=verse(key,row)
    checkType(p)
    assert(p.content.replace(/\s/g,'').includes(p.first+p.punctuation+p.second),p.title)
    const normalized=p.content.replace(/[^\p{Script=Han}]/gu,'')
    assert(!poems.has(normalized),p.title)
    poems.add(normalized)
  }
}
assert.equal(poems.size,book.count)
assert.deepEqual(new Set(catalog.map(p=>p.content.replace(/[^\p{Script=Han}]/gu,''))),poems)
assert.equal(new Set(Object.values(models).map(m=>m.model)).size,Object.keys(models).length)
const routes=JSON.parse(read('garden/bookmarks.json'))
for(const page of wiki.pages){
  assert(Object.values(routes).includes(page.permalink),page.title)
  assert(existsSync(join(out,decodeURI(page.permalink),'index.html')),page.title)
}
console.log('PASS Wiki and poetry isolation,',wiki.pages.length,'article links,',Object.keys(models).length-1,'scenes,',poems.size,'unique poems')
