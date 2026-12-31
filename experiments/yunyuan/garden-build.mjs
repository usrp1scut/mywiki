import {build} from 'esbuild'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {keys} from './src/places.mjs'
import {anthology,seasons} from './src/poetry.mjs'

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
for(const key of ['overview',...keys,...Object.keys(seasons)]){
  const file=ext=>readFile(join(root,'assets',ext))
  models[key]={
    model:await asset(key,'glb',await file((key==='network'?'bridge':key)+'.glb')),
    still:await asset(key,'jpg',await file((key==='network'?'preview':key)+'.jpg')),
    thumb:key==='overview'?undefined:await asset('thumb','jpg',await file(key+'-thumb.jpg'))
  }
}
const bundle=await build({absWorkingDir:root,entryPoints:['src/poetry-tour.js'],bundle:true,
  write:false,minify:true,format:'iife',target:'es2022',legalComments:'inline'})
const js=await asset('tour','js',bundle.outputFiles[0].contents)
const css=await asset('garden','css',(await Promise.all(['main','gardens','finish','overview','poetry'].map(name=>read('src/'+name+'.css')))).join('\n'))
const font=await asset('lettering','css',await read('assets/lettering.css'))
const notices=await readFile(join(createRequire(import.meta.url).resolve('three'),'../../LICENSE'),'utf8')+'\n'+await read('../../src/fonts/noto-serif-sc/LICENSE')
const manifest=source?JSON.parse(await readFile(source,'utf8')):null
const raw=await read('assets/anthology/poems.json')
const {scenes,revision}=JSON.parse(raw)
const book={
  revision, src:await asset('poems','json',raw),
  count:anthology.length+Object.values(scenes).flat().length,
  opening:Object.fromEntries(Object.keys(seasons).map(k=>[k,scenes[k].slice(0,3)]))
}
await writeFile(join(out,'poetry-license.txt'),await read('assets/anthology/LICENSE.txt'))
const html=(await read('src/poetry.html'))
  .replace('/*CSS*/',css).replace('/*FONT*/',font).replace('/*JS*/',js)
  .replace('/*ORIGIN*/',manifest?.origin||'')
  .replace('/*MODELS*/',()=>JSON.stringify({models,book}).replaceAll('<','\\u003c'))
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
console.log('咫尺云园 · '+Object.keys(scenes).length+' 景 · '+book.count+' 首诗词')
