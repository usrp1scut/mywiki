// Validate the production build without fetching anything from the live site.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {load} from 'cheerio'
import {trails,poets} from '../experiments/yunyuan/src/trails.mjs'
import {anthology,park,arrange,collections,verse,volumes} from '../experiments/yunyuan/src/poetry.mjs'

const out=resolve(process.argv[2]||'build')
const read=path=>readFileSync(join(out,path),'utf8')
const home=load(read('index.html'))
const wiki=JSON.parse(readFileSync('.docusaurus/yunyuan.json','utf8'))
assert.equal(home('link[rel=canonical]').attr('href'),wiki.origin+'/')
assert.equal(home('#daily-poetry > a').attr('href'),'/garden/')
assert.equal(home('a[href="/garden/"]').length,1)
assert.equal(home('#skill-tree').length,1)
assert.equal(home('#home-note-query').length,1)
assert.equal(home('#stage,canvas,[src*="garden-assets"],[href*="garden-assets"]').length,0)
assert(!existsSync(join(out,'garden-assets')))
const directory=load(read('directory/index.html'))
assert(directory('a[href="/"]').length)
const garden=load(read('garden/index.html'))
// Report the full static deployment footprint, including optional media and
// fallback posters. Transfer compression and browser cache are separate.
const gardenDir=join(out,'garden')
let footprint=0
for(const path of readdirSync(gardenDir,{recursive:true})){
  const stat=statSync(join(gardenDir,path))
  if(stat.isFile())footprint+=stat.size
}
console.log('Garden files:',footprint,'bytes / 12 MB target')
if(footprint>12_000_000)console.warn('Garden exceeds the 12 MB target')
const asset=src=>join('garden',src)
assert.equal(home('#daily-poetry p a').attr('href'),'/garden/#systems/233')
const daily=JSON.parse(read('garden/daily.json'))
assert(Buffer.byteLength(JSON.stringify(daily))<40000)
const {book,models,sounds}=JSON.parse(garden('#assets').text())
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
// Spaces in titles like “渔家傲 · 塞下秋来风景异” must use the embedded font too.
assert(covered.has(' '),'Missing space in the garden font')
function checkType({title,author,content}){
  for(const c of title+author+content){
    if(c.codePointAt(0)>=128)assert(covered.has(c),title+' 缺少字形 '+c+'，请重新生成诗词字体')
  }
}
anthology.forEach(checkType)
const guides=JSON.parse(read(asset(book.guides)))
assert.deepEqual(book.selection,Object.keys(guides))
for(const content of [JSON.stringify(guides),JSON.stringify({trails,poets})]){
  checkType({title:'',author:'',content})
}
const data=JSON.parse(read(asset(book.src)))
assert.equal(book.revision,data.revision)
assert(read('garden/poetry-license.txt').includes('JackeyGao'))
const poems=new Set(anthology.map(p=>p.content.replace(/[^\p{Script=Han}]/gu,'')))
const {catalog,shelves,redirects}=arrange(data.scenes,true,data.supplement)
assert.equal(catalog.length,book.count)
for(const [id,lines] of Object.entries(daily.index)){
  const [key,n]=id.split('/')
  const p=shelves[key][Number(n)]
  assert.deepEqual([p.first,p.second],lines)
}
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

}
for(const key of ['leaves','brook','rain','dusk','birds','cicada']){
  assert(sounds[key].endsWith('.mp3'))
  assert(readFileSync(join(out,asset(sounds[key]))).length>1024)
}
const opening=arrange(book.opening)
for(const key of Object.keys(park)){
  const size=key==='guanshan'?16:8
  assert.deepEqual(opening.shelves[key],shelves[key].slice(0,size),'Opening poems changed on load: '+key)
  const openingIds=new Set(opening.shelves[key].map(p=>p.index))
  for(const p of book.more[key]){
    assert.deepEqual({...p,place:key},shelves[key][p.index],key+'/'+p.index)
    openingIds.add(p.index)
  }
  assert.equal(openingIds.size,key==='dongli'?12:24,'Incorrect number of opening poems: '+key)
}
assert.equal(new Set(shelves.guanshan.map(p=>p.content)).size,24)
assert.equal(catalog.filter(p=>p.place==='guanshan').length,24)
for(const [i,volume] of volumes.entries()){
  const series=shelves.guanshan.filter(p=>p.volume===volume)
  assert.equal(series.length,12)
  for(const [n,p] of series.entries()){
    assert.equal(p.index,n*2+i)
    assert.equal(p.place,'guanshan')
    checkType(p)
  }
}
for(const key of Object.keys(data.scenes)){
  const source=collections[key]||[]
  for(const [i,poem] of source.concat(data.scenes[key].map(row=>verse(key,row))).entries()){
    const target=key==='guanshan'?shelves[key].find(p=>p.first===poem.first):shelves[key]?.[i]||redirects.get(key+'/'+i)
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
for(const [key,rows] of Object.entries(data.supplement)){
  for(const row of rows){
    const p=verse(key,row)
    checkType(p)
    assert(p.content.replace(/\s/g,'').includes(p.first+p.punctuation+p.second),p.title)
    poems.add(p.content.replace(/[^\p{Script=Han}]/gu,''))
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
