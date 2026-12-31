import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {landmarks} from '../src/places.mjs'
const base=process.argv[2]||'http://127.0.0.1:4178/'
const dir='dist/review/overview/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
const errors=[]
async function page(options={}){
  const p=await browser.newPage({viewport:{width:1440,height:900},...options})
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,220))})
  await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  await p.goto(base)
  return p
}
async function ready(p,key='overview'){
  await p.locator('body[data-place="'+key+'"]:not(.crossing) #stage canvas').waitFor()
  await p.locator('#loading').waitFor({state:'hidden'})
}
async function shot(p,name,delay=690){
  await p.waitForTimeout(delay)
  await p.screenshot({path:dir+name+'.png',scale:'css'})
}
async function gallery(){
  const p=await page()
  await ready(p)
  await shot(p,'home')
  if(process.argv.includes('--poster')){
    const style=await p.addStyleTag({content:'.mast,#caption,#views,#pins,#title{display:none}'})
    await p.screenshot({path:'assets/overview.jpg',quality:88})
    await style.evaluate(el=>el.remove())
  }
  await p.locator('[data-enter=cloud]').hover()
  await shot(p,'hover',200)
  await p.locator('[data-enter=cloud]').click()
  await ready(p,'cloud')
  await shot(p,'cloud')
  await p.locator('#backGarden').click()
  await ready(p)
  await p.locator('[data-weather=night]').click()
  await shot(p,'night')
  await p.locator('[data-weather=sun]').click()
  await p.mouse.move(3,4)
  for(const [width,height] of [[1280,720],[972,1190],[844,390],[568,320],[390,844],[320,568]]){
    await p.setViewportSize({width,height})
    await shot(p,'home-'+width)
  }
  await p.locator('[data-enter=network]').click()
  await ready(p,'network')
  await shot(p,'small-network')
  await p.close()
}
async function interactions(){
  const p=await page({reducedMotion:'reduce'})
  const $=s=>p.locator(s)
  await ready(p)
  assert.equal(await $('#walk button').count(),10)
  assert(await $('#rotate').isHidden())
  const models=await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.glb')).map(r=>r.name))
  assert.equal(models.length,1)
  assert.match(models[0],/overview-/)
  const original=await $('#stage canvas').elementHandle()
  const points={systems:[531,356],network:[798,434],cloud:[721,301],data:[1077,381],
    delivery:[1035,499],platform:[933,306],tools:[546,554],life:[444,456],weekly:[754,581],about:[931,568]}
  assert.deepEqual(Object.keys(points),Object.keys(landmarks))
  for(const [key,[x,y]] of Object.entries(points)){
    const b=$('[data-enter='+key+']')
    await p.mouse.move(x,y)
    assert.equal(await $('.lit').getAttribute('data-enter',{timeout:1400}),key)
    assert.equal(await $('#landmark strong').innerText(),(await b.getAttribute('aria-label')).split(' · ')[1])
    await p.mouse.click(x,y)
    await ready(p,key)
    assert.equal(new URL(p.url()).hash,'#garden/'+key)
    assert(await $('#play').isVisible())
    assert(await $('#backGarden').isVisible())
    assert(await $('#actions').isVisible())
    assert.equal(await $('#walk').isVisible(),false)
    await $('#backGarden').click()
    await ready(p)
    assert.equal(new URL(p.url()).hash,'')
    assert(await original.evaluate(el=>el.isConnected))
    assert(await $('#landmark').isHidden())
  }
  console.log('PASS 10 ray hits, hover, reduced motion, same canvas, one initial GLB, all returns')
  await $('[data-enter=life]').focus()
  await p.keyboard.press('Enter')
  await ready(p,'life')
  await p.keyboard.press('Escape')
  await ready(p)
  await p.goBack()
  await ready(p,'life')
  await p.goForward()
  await ready(p)
  await $('#search').click()
  await $('#term').fill('kubectl')
  await $('.entry .toPlace').first().waitFor()
  await shot(p,'search')
  await $('.entry .toPlace').first().click()
  await ready(p,'cloud')
  await p.goBack()
  await ready(p)
  assert.equal(await $('#term').inputValue(),'kubectl')
  await $('#close').click()
  await $('#panel').waitFor({state:'hidden'})
  await $('#help').click()
  await p.locator('article a[href="#send"]').click()
  await ready(p,'network')
  await $('.choice').first().waitFor()
  await $('#close').click()
  await ready(p)
  await p.goto(base+'#calc')
  await ready(p,'network')
  await $('#addr').waitFor()
  await $('#close').click()
  await ready(p,'network')
  await $('#backGarden').click()
  await ready(p)
  await p.close()
  console.log('PASS keyboard, history, global lookup jump/return, bridge trial and legacy URLs')
  const m=await page({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await ready(m)
  await m.touchscreen.tap(172,381)
  await ready(m,'cloud')
  await m.locator('#backGarden').tap()
  await ready(m)
  await m.waitForTimeout(720)
  await m.touchscreen.tap(193,444)
  await ready(m,'network')
  await m.locator('#backGarden').tap()
  await ready(m)
  await m.emulateMedia({reducedMotion:'reduce'})
  for(const [width,height] of [[320,568],[360,736],[430,812],[568,320],[667,375],[768,1024],[812,375],[844,390],[900,600],[940,620],[1024,768],[1130,705],[1280,720]]){
    await m.setViewportSize({width,height})
    for(const key of ['overview','data']){
      if(key==='data')await m.locator('[data-enter=data]').tap()
      await ready(m,key)
      const bounds=await m.evaluate(()=>{
        const boxes=['.western','.top','#views','#caption nav:not([hidden])','#play','#help','.hint'].map(s=>{
          const el=document.querySelector(s)
          return {s,b:el.getBoundingClientRect(),overflow:el.scrollWidth>el.offsetWidth+2}
        }).filter(r=>r.b.width>0)
        const bad=[]
        for(const {s,b,overflow} of boxes){
          if(overflow||b.left<-.5||b.right>innerWidth+.5||b.top<-.5||b.bottom>innerHeight+.5)bad.push([s,'overflow',b.left,b.right])
          for(const {s:k,b:c} of boxes)if(s<k&&b.right>c.left&&c.right>b.left&&b.bottom>c.top&&c.bottom>b.top)bad.push([s,k])
        }
        return bad
      })
      if(bounds.length)errors.push({key,width,height,bounds})
    }
    await m.locator('#backGarden').tap()
    await ready(m)
  }
  await m.close()
  console.log('Checked touch picking and 13 mobile, landscape and desktop header and dock layouts',JSON.stringify(errors))
  const f=await browser.newPage({viewport:{width:1280,height:720}})
  await f.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...params){
      return name.includes('webgl')?null:original.call(this,name,...params)
    }
  })
  await f.goto(base)
  await f.locator('#poster img').evaluate(el=>el.decode())
  assert.match(await f.locator('#poster img').getAttribute('src'),/overview-/)
  await f.locator('[data-enter=weekly]').click()
  await f.locator('[data-go=notes]').click()
  await f.locator('.prose').waitFor()
  await f.close()
  console.log('PASS static fallback and reading without WebGL')
}

try{
  if(process.argv.includes('--check'))await interactions()
  else await gallery()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
