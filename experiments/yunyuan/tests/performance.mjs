import {chromium} from 'playwright-core'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const mode=process.argv[2]||'after',base='http://127.0.0.1:4178/'
const folder='dist/review/f/'
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
const phone={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}
async function visible(p) {
  await p.locator('#stage canvas').waitFor({timeout:18000})
  await p.locator('#loading').waitFor({state:'hidden'})
  await p.locator('body:not(.crossing)').waitFor()
}
async function cold(){
  const p=await browser.newPage(phone)
  const client=await p.context().newCDPSession(p)
  await client.send('Network.enable')
  await client.send('Network.emulateNetworkConditions',{offline:false,latency:50,downloadThroughput:1250000,uploadThroughput:500000})
  p.on('pageerror',e=>console.error(e.message))
  await p.addInitScript(()=>{
    new MutationObserver((changes,observer)=>{
      if(document.querySelector('#loading')?.hidden&&document.querySelector('#stage canvas')){
        window.rendered=performance.now()
        observer.disconnect()
      }
    }).observe(document,{attributes:true,subtree:true,childList:true})
  })
  await p.goto(base,{timeout:60000,waitUntil:'domcontentloaded'})
  await visible(p)
  await p.waitForTimeout(600)
  const metrics=await p.evaluate(()=>{
    const files=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(x=>x.name.startsWith(location.origin))
    return {encoded:files.reduce((sum,x)=>sum+x.encodedBodySize,0),ms:Math.round(window.rendered),files:files.map(x=>[new URL(x.name).pathname,x.encodedBodySize])}
  })
  if(mode==='after'){
    assert(metrics.encoded<800000)
    assert.equal(metrics.files.filter(([url])=>url.endsWith('.glb')).length,1)
    assert(metrics.files.every(([url])=>!url.endsWith('.jpg')&&!/toolbox-|article-|search-/.test(url)))
  }
  console.log(mode,metrics)
  await writeFile(folder+mode+'.json',JSON.stringify(metrics,null,2))
  await p.screenshot({path:folder+mode+'.png'})
  await p.close()
}
try{
  if(mode==='before'||mode==='after')await cold()
  else await interactions()
}finally{await browser.close()}

// Validate cache behavior without enabling Playwright request interception,
// which would turn off the browser's HTTP cache.
async function interactions(){
  const errors=[]
  const p=await browser.newPage(phone)
  p.setDefaultTimeout(6000)
  const urls=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>urls.push(r.url()))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  const client=await p.context().newCDPSession(p)
  const frame=async name=>{
    await p.waitForTimeout(550)
    await p.screenshot({path:folder+name+'.png',scale:'css'})
  }
  const drag=async(x,y,distance,dx=0)=>{
    const fire=(type,k)=>client.send('Input.dispatchTouchEvent',{
      type,touchPoints:k==null?[]:[{x:x+dx*k,y:y+distance*k,id:0,radiusX:2,radiusY:2}]})
    await fire('touchStart',0)
    for(let k=1;k<=7;k++)await fire('touchMove',k/7)
    await fire('touchEnd')
  }
  const swipe=async distance=>{
    const rect=await p.locator('#grip').boundingBox()
    await drag(rect.x+rect.width/2,rect.y+13,distance)
    await p.waitForTimeout(345)
  }
  await p.goto(base+'#garden/life')
  await visible(p)
  await frame('teahouse-mobile')
  assert.equal(urls.filter(u=>u.endsWith('.glb')).length,1)
  assert(urls.some(u=>u.includes('/life-')))
  assert(!urls.some(u=>u.endsWith('.jpg')||/toolbox-|search-|article-/.test(u)))
  await p.locator('[data-weather=night]').tap()
  await frame('night-mobile')
  // Spread two fingers over the diorama. Neither release should open a pin.
  for(const width of [48,57,67,78,90]){
    await client.send('Input.dispatchTouchEvent',{type:width===48?'touchStart':'touchMove',
      touchPoints:[{x:192-width,y:523,id:0},{x:192+width,y:523,id:1}]})
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await p.locator('body.closeup').waitFor()
  assert(await p.locator('#panel').isHidden())
  await p.locator('#reset').tap()
  await p.waitForTimeout(450)
  await drag(153,426,30,82)
  assert(await p.locator('#panel').isHidden())
  await p.locator('#search').tap()
  await p.locator('#term').fill('T568B')
  await p.locator('#quick a').waitFor()
  await swipe(-146)
  assert.equal(await p.locator('#grip').getAttribute('aria-expanded'),'true')
  assert((await p.locator('#panel').boundingBox()).height>=810)
  await swipe(160)
  assert.equal(await p.locator('#grip').getAttribute('aria-expanded'),'false')
  assert.equal(await p.locator('#term').inputValue(),'T568B')
  await p.locator('#quick a').tap()
  await p.locator('.prose').waitFor()
  await frame('reading-mobile')
  await swipe(-110)
  assert((await p.locator('#panel').boundingBox()).height>=810)
  await swipe(106)
  await swipe(110)
  await p.locator('#panel').waitFor({state:'hidden'})
  assert.equal(urls.filter(u=>u.includes('/article-')).length,1)
  assert.equal(urls.filter(u=>u.includes('/search-')).length,1)
  await p.reload()
  await visible(p)
  const warm=await p.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('/garden-assets/')).map(e=>[new URL(e.name).pathname,e.transferSize]))
  assert(warm.length>=3&&warm.every(([,bytes])=>bytes===0),JSON.stringify(warm))
  assert(!urls.some(u=>u.startsWith('http')&&!u.startsWith(base)))
  console.log('PASS direct scene, tap, pinch and orbit, expand/collapse/dismiss, on-demand article and full-text search, cache',warm)
  await p.close()

  const lite=await browser.newPage({...phone,reducedMotion:'reduce'})
  lite.on('pageerror',e=>errors.push(e.message))
  lite.setDefaultTimeout(6000)
  await lite.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{value:2}))
  await lite.goto(base)
  await visible(lite)
  const pixels=await lite.locator('#stage canvas').evaluate(c=>c.width*c.height)
  assert(pixels<470000)
  assert(await lite.locator('#rotate').isHidden())
  await lite.locator('#atlas').tap()
  await lite.waitForTimeout(500)
  await lite.screenshot({path:folder+'atlas.png',scale:'css'})
  await lite.locator('[data-destination=delivery]').tap()
  await visible(lite)
  assert.equal(await lite.locator('#wash').isVisible(),false)
  await lite.setViewportSize({width:667,height:375})
  await lite.waitForTimeout(440)
  await lite.screenshot({path:folder+'landscape.png',scale:'css'})
  await lite.locator('#play').tap()
  await lite.locator('#grip').tap()
  assert.equal(await lite.locator('#grip').getAttribute('aria-expanded'),'true')
  await lite.locator('#close').tap()
  await lite.setViewportSize({width:320,height:568})
  await lite.waitForTimeout(400)
  await lite.screenshot({path:folder+'small.png',scale:'css'})
  await lite.close()
  console.log('PASS reduced motion, compact render buffer',pixels,'pixels and landscape sheet')

  const q=await browser.newPage({viewport:{width:1280,height:800}})
  q.setDefaultTimeout(6300)
  q.on('pageerror',e=>errors.push(e.message))
  await q.goto(base+'#garden/network')
  await visible(q)
  const canvas=await q.locator('#stage canvas').elementHandle()
  await q.mouse.click(563,469)
  await q.waitForTimeout(470)
  await q.screenshot({path:folder+'ripples.png'})
  assert(await q.locator('#panel').isHidden())
  await q.locator('[data-weather=rain]').click()
  await q.waitForTimeout(425)
  await q.screenshot({path:folder+'rain.png'})
  await q.route('**/systems-*.glb',async route=>{
    await new Promise(r=>setTimeout(r,600))
    await route.abort().catch(()=>{})
  })
  await q.locator('#nextGarden').click()
  await q.locator('#nextGarden').click()
  await q.locator('#nextGarden').click()
  await visible(q)
  await q.waitForTimeout(840)
  assert.match(await q.locator('#stage canvas').getAttribute('aria-label'),/玉简藏楼/)
  assert(await canvas.evaluate(el=>el.isConnected))
  await q.locator('#nextGarden').click()
  await visible(q)
  await q.locator('[data-weather=night]').click()
  await q.waitForTimeout(750)
  await q.screenshot({path:folder+'workshop.png'})
  await q.route('**/platform-*.glb',r=>r.abort(),{times:1})
  await q.locator('#nextGarden').click()
  await q.locator('#retryModel').waitFor()
  await q.locator('#poster img').evaluate(el=>el.decode())
  await q.locator('#retryModel').click()
  await visible(q)
  assert.match(await q.locator('#stage canvas').getAttribute('aria-label'),/司天观星台/)
  assert(await q.locator('#poster').isHidden())
  assert.deepEqual(errors,[])
  await q.close()
  console.log('PASS fast navigation with delayed error, static fallback, retry')
}
