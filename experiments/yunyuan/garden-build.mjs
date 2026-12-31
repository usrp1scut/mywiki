import {build,transform} from 'esbuild'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {buildDaily} from './src/daily.mjs'
import {collections,park,arrange,subjects,fitsScene} from './src/poetry.mjs'

const [out,source]=process.argv.slice(2)
const root=fileURLToPath(new URL('.',import.meta.url))
const read=name=>readFile(join(root,name),'utf8')
await mkdir(join(out,'garden-assets'),{recursive:true})
async function asset(name,ext,bytes){
  const id=createHash('sha256').update(bytes).digest('hex').slice(0,16)
  const file='garden-assets/'+name+'-'+id+'.'+ext
  await writeFile(join(out,file),bytes)
  return './'+file
}
const models={}
for(const key of ['overview',...Object.keys(park)]){
  const file=ext=>readFile(join(root,'assets',ext))
  const art={overview:'park',systems:'ravine',weekly:'sail'}[key]||key
  models[key]={
    model:await asset(key,'glb',await file((key==='network'?'bridge':art)+'.glb')),
    still:await asset(key,'jpg',await file((key==='network'?'preview':art)+'.jpg')),
    thumb:key==='overview'?undefined:await asset('thumb','jpg',await file(art+'-thumb.jpg'))
  }
}
const bundle=await build({absWorkingDir:root,entryPoints:['src/poetry-tour.js'],bundle:true,
  write:false,minify:true,format:'iife',target:'es2022',legalComments:'inline'})
const js=await asset('tour','js',bundle.outputFiles[0].contents)
const rawCss=(await Promise.all(['main','gardens','finish','overview','poetry','pastime','seasons'].map(name=>read('src/'+name+'.css')))).join('\n')
const css=await asset('garden','css',(await transform(rawCss,{loader:'css',minify:true})).code)
// Split by vocabulary so the overview doesn't fetch the entire anthology font.
const faces=[]
const ranges=JSON.parse(await read('assets/poetry-fonts/characters.json'))
for(const [name,chars] of Object.entries(ranges)){
  const url=await asset('serif','woff2',await readFile(join(root,'assets/poetry-fonts',name+'.woff2')))
  const points=Array.from(chars,c=>'U+'+c.codePointAt(0).toString(16)).join(',')
  faces.push(`@font-face{font-family:'Noto Serif SC';font-weight:200 900;font-display:swap;src:url(${url.split('/').pop()}) format('woff2');unicode-range:${points}}`)
}
const font=await asset('lettering','css',faces.join('\n'))
const qrLicense=await readFile(join(createRequire(import.meta.url).resolve('qrcode'),'../../license'),'utf8')
const notices=qrLicense+'\n'+await readFile(join(createRequire(import.meta.url).resolve('three'),'../../LICENSE'),'utf8')+'\n'+await read('assets/poetry-fonts/LICENSE')
const manifest=source?JSON.parse(await readFile(source,'utf8')):null
const sourceBook=JSON.parse(await read('assets/anthology/poems.json'))
const {scenes,revision}=sourceBook
scenes.guanshan=JSON.parse(await read('assets/anthology/guanshan.json'))
scenes.dongli=JSON.parse(await read('assets/anthology/dongli.json'))
const supplement=sourceBook.supplement=JSON.parse(await read('assets/anthology/supplement.json'))
const raw=JSON.stringify(sourceBook)
// The object and its poem should share an image, even before the full book loads.
const {shelves,catalog}=arrange(scenes,true,supplement)
const picks=Object.fromEntries(Object.entries(subjects).map(([key,lines])=>[key,lines.map(line=>{
  if(!line)return null
  const poem=shelves[key].find(item=>item.first===line)
  if(!poem)throw Error('Missing landscape poem: '+line)
  return poem
})]))
// The first visit must also have a choice before the full anthology arrives.
// Keep each shelf's prefix in its original order so every poem URL stays valid.
const sampleSize=8
const opening=Object.fromEntries(Object.keys(park).map(key=>[
  key,key==='guanshan'?shelves[key].slice(0,2*sampleSize):
    scenes[key].slice(0,sampleSize-(collections[key]?.length||0))
]))
// Pick compact, complete poems across the shelf. Keep the original numbers
// explicit so a cold preview can turn into a share link without renumbering.
const more={},aliases={},works=new Map()
for(const [key,rows] of Object.entries(shelves)){
  for(const p of rows){
    const ref=key+'/'+p.index
    if(works.has(p.content))aliases[ref]=works.get(p.content)
    else works.set(p.content,ref)
  }
  const rest=rows.slice(key==='guanshan'?2*sampleSize:sampleSize)
  const topic=key==='dongli'||key==='guanshan'
  let candidates=topic?rest:rest.filter(p=>fitsScene(key,p)&&p.content.length<=112)
  if(!topic&&candidates.length<16)candidates=rest.filter(p=>fitsScene(key,p))
  const count=Math.min(16,candidates.length)
  const sample=Array.from({length:count},(_,i)=>candidates[Math.floor(i*candidates.length/count)])
  more[key]=sample.map(({place,...p})=>p)
}
const sounds={}
for(const name of ['leaves','rain','brook','dusk','birds','cicada']){
  sounds[name]=await asset(name,'mp3',await readFile(join(root,'assets/ambience',name+'.mp3')))
}
const guides=JSON.parse(await read('assets/anthology/guides.json'))
await writeFile(join(out,'daily.json'),JSON.stringify(buildDaily(shelves,Object.keys(guides))))
const book={
  selection:Object.keys(guides),guides:await asset('guides','json',JSON.stringify(guides)),
  picks,more,aliases,
  revision, src:await asset('poems','json',raw),
  count:catalog.length,
  opening
}
await writeFile(join(out,'poetry-license.txt'),await read('assets/anthology/LICENSE.txt'))
const html=(await read('src/poetry.html'))
  .replace('/*CSS*/',css).replace('/*FONT*/',font).replace('/*JS*/',js)
  .replace('/*ORIGIN*/',manifest?.origin||'')
  .replace('/*MODELS*/',()=>JSON.stringify({models,book,sounds}).replaceAll('<','\\u003c'))
  .replace('/*NOTICES*/',()=>notices.replaceAll('--','—'))
await writeFile(join(out,'index.html'),html)

// Only legacy hash URLs need this small route map. No article text enters the garden.
const bookmarks={about:'/about',lookup:'/search',notes:'/docs',tools:'/tools',calc:'/tools#subnet',blog:'/blog',weekly:'/weekly'}
const short={'网络/子网划分':'subnet','网络/Http状态码':'http','网络/RJ45网线布线速查':'rj45','网络/OSI模型数据封装':'osi'}
for(const {kind,id,permalink} of manifest?.pages||[]){
  const key=kind?'post'+permalink.replace(/\/$/,''):short[id]||'doc/'+id
  bookmarks[key]=permalink
}
await writeFile(join(out,'bookmarks.json'),JSON.stringify(bookmarks))
console.log('咫尺云园 · '+Object.keys(park).length+' 景 · '+book.count+' 首诗词')
