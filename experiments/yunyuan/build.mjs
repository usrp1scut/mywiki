import {createHash} from "node:crypto"
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {keys} from './src/places.mjs'
import {library} from './library-build.mjs'
import {integrate} from './wiki-build.mjs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=p=>readFile(p,'utf8')
const pack=buf=>gzipSync(buf,{level:9}).toString('base64')
const settings={absWorkingDir:process.cwd(),bundle:true,write:false,target:'es2022',minify:true,legalComments:'inline',
  define:{'process.env.NODE_ENV':'"production"'}}
const toolbox='../../src/components/Toolbox/'
const workers={}
for(const key of ['regex','qr','file-hash']){
  const task=await build({...settings,entryPoints:[toolbox+key+'.worker.js']})
  workers[key]=task.outputFiles[0].text
}
// The same worker code as the Wiki, kept local when opened as a file.
const workerPlugin={name:'inline-tool-workers',setup(b){
  b.onLoad({filter:/\/panels\/(QrTool|FileHash|InspectTools)\.js$/},async ({path})=>{
    let contents=await read(path)
    contents=contents.replace(/new URL\('\.\.\/(.*?)\.worker\.js', import\.meta\.url\)/g,
      (_,key)=>'getWorkerURL('+JSON.stringify(workers[key])+')')
    return {contents:'let cached;function getWorkerURL(src){return cached??=URL.createObjectURL(new Blob([src],{type:"text/javascript"}))}\n'+contents,loader:'jsx'}
  })
}}
const toolboxBundle=await build({...settings,entryPoints:['src/toolkit.jsx'],outdir:'dist',loader:{'.js':'jsx','.module.css':'local-css'},format:'esm',plugins:[workerPlugin]})
const toolJs=toolboxBundle.outputFiles.find(f=>f.path.endsWith('.js')).contents
const toolStyles=toolboxBundle.outputFiles.find(f=>f.path.endsWith('.css')).text
const js=await build({...settings,entryPoints:['src/library.js'],format:'iife'})
const integrated=process.argv[2]==='--site'
const output=integrated?process.argv[3]:'dist'
const wiki=integrated?output:'dist/wiki'
const manifest=JSON.parse(await read(integrated?process.argv[4]:'../../.docusaurus/yunyuan.json'))
const catalog=await library(manifest,wiki,integrated)
// Keep a file:// edition for offline reading. HTTP pages share content-addressed
// assets, so changing one article doesn't invalidate the models or renderer.
await mkdir(join(output,'garden-assets'),{recursive:true})
async function asset(name,ext,content){
  const hash=createHash('sha256').update(content).digest('hex').slice(0,16)
  const path='garden-assets/'+name+'-'+hash+'.'+ext
  await writeFile(join(output,path),content)
  if(ext!=='jpg')await writeFile(join(output,path+'.gz'),gzipSync(content,{level:9}))
  return './'+path
}
const landscapes={},urls={}
for(const key of keys){
  const glb=await readFile('assets/'+(key==='network'?'bridge':key)+'.glb')
  const still=await readFile('assets/'+(key==='network'?'preview':key)+'.jpg')
  if(!integrated)landscapes[key]={model:pack(glb),still:still.toString('base64')}
  const thumb=await readFile('assets/'+key+'-thumb.jpg')
  urls[key]={model:await asset(key,'glb',glb),still:await asset(key,'jpg',still),thumb:await asset('thumb','jpg',thumb)}
}
const panorama=await readFile('assets/overview.glb')
const still=await readFile('assets/overview.jpg')
urls.overview={model:await asset('overview','glb',panorama),still:await asset('overview','jpg',still)}
if(!integrated)landscapes.overview={model:pack(panorama),still:still.toString('base64')}
const summary=JSON.parse(catalog),texts={}
for(const entry of [...summary.docs,...summary.posts]){
  const {html,text}=entry
  texts[entry.id]=text
  entry.page=await asset('article','json',JSON.stringify({html}))
  entry.links=[...new Set(Array.from(html.matchAll(/href="#([^"]+)"/g),m=>m[1]))]
  entry.text=text.slice(0,150)
  delete entry.html
}
summary.fulltext=await asset('search','json',JSON.stringify(texts))
const styles=toolStyles+'\n'+(await Promise.all(['library','main','gardens','interactions','finish','overview',...(integrated?['wiki']:[])].map(k=>read('src/'+k+'.css')))).join('\n')
const lettering=await read('assets/lettering.css')
const three=createRequire(import.meta.url).resolve('three')
const license=await read(join(three,'../../LICENSE'))+'\n'+await read('../../src/fonts/noto-serif-sc/LICENSE')
let template=(await read('src/index.html')).replace('<!--NOTICES-->',()=>'<!--\n'+license.replaceAll('--','—')+'\n-->')
if(integrated)template=integrate(template,await read(join(output,'index.html')),manifest)
function render({network,...other},records,tools,css,app){
  return template.replace('<style>/*STYLE*/</style>',()=>css)
    .replace('<script>/*APP*/</script>',()=>app)
    .replace('/*CATALOG*/',()=>records)
    .replace('/*TOOLS*/',()=>tools)
    .replace('/*GARDENS*/',()=>JSON.stringify(network.thumb?{...other,network:{thumb:network.thumb}}:other))
    .replace('/*MODEL*/',()=>network.model)
    .replace('/*POSTER*/',()=>network.still)
}
const offline=!integrated&&render(landscapes,pack(catalog),pack(toolJs),'<style>'+lettering+styles+'</style>',
  '<script>'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const client=await asset('garden','js',js.outputFiles[0].contents)
const fonts=await asset('lettering','css',lettering)
const preview=render(urls,JSON.stringify(summary).replaceAll('<','\\u003c'),await asset('toolbox','js',toolJs),
  '<link rel="preload" href="'+client+'" as="script"><link rel="stylesheet" href="'+fonts+'" media="print" onload="this.media=\'all\'"><style>'+styles+'</style>',
  '<script src="'+client+'"></script>')
const zipped=gzipSync(preview,{level:9})
if(integrated){
  await writeFile(join(output,'index.html'),preview)
  await writeFile(join(output,'index.html.gz'),zipped)
  console.log('咫尺云园 • Wiki 首页 '+(zipped.length/1024).toFixed(1)+' KiB')
}else{
  await writeFile('dist/index.html',offline)
  await writeFile('dist/preview.html',preview)
  await writeFile('dist/preview.html.gz',zipped)
  console.log('咫尺云园 • 单文件 '+(Buffer.byteLength(offline)/1048576).toFixed(2)+' MiB • 预览 HTML '+(zipped.length/1024).toFixed(1)+' KiB')
}
