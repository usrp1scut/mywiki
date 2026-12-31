import {chromium} from 'playwright-core'
import {keys,toolTiles,places} from '../src/places.mjs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const local='http://127.0.0.1:4178/'
const dir='dist/review/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
const errors=[]
async function fresh(width,height,hasTouch=false,flat=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch,reducedMotion:'reduce'})
  page.setDefaultTimeout(6000)
  if(flat)await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{apply(target,ctx,args){return args[0].startsWith('webgl')?null:Reflect.apply(target,ctx,args)}})})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,125))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.route('**/*',r=>{
    if(/^https?:/.test(r.request().url())&&!r.request().url().startsWith(local)){
      errors.push(r.request().url())
      return r.abort()
    }
    return r.continue()
  })
  return page
}
try{
  const phone=await fresh(390,844,true)
  await phone.goto(local+'#garden/tools')
  await phone.locator('#loading').waitFor({state:'hidden'})
  const world=await phone.locator('#stage canvas').elementHandle()
  for(const [i,[id]] of toolTiles.entries()){
    const row=Math.floor(i/5),col=i%5
    const x=115-4*row+col*(42+row*.6),y=393+26*row+col*2.5
    await phone.touchscreen.tap(x,y)
    await phone.locator('article h1').waitFor()
    assert.equal(phone.url().split('#')[1],'garden/tools/'+(id==='subnet'?'calc':'tool/'+id))
    await phone.locator('#close').tap()
    await phone.locator('#panel').waitFor({state:'hidden'})
    await phone.waitForTimeout(160)
  }
  assert.ok(await world.evaluate(el=>el.isConnected))
  console.log('PASS 20 movable type objects tapped on the same 3D canvas')
  await phone.close()
  const p=await fresh(972,1190)
  const shot=name=>p.screenshot({path:dir+name+'.png'})
  const $=s=>p.locator(s)
  await p.goto(local+'#garden/delivery')
  await $('#stage canvas').waitFor()
  await p.waitForTimeout(300)
  await shot('delivery-tablet')
  await $('[data-pin=calc]').click()
  await $('.result').first().waitFor()
  assert.match(await $('#scope span').innerText(),/Ansible/)
  await $('#term').fill('502')
  await $('#everywhere').click()
  assert.match(await $('#quick').innerText(),/错误网关/)
  await $('#quick a').click()
  await p.reload()
  await $('article h1').waitFor()
  assert.equal(await $('body').getAttribute('data-place'),'delivery')
  await $('#close').click()
  await $('#panel').waitFor({state:'hidden'})
  await p.keyboard.press('ArrowRight')
  await $('body[data-place=platform]:not(.crossing)').waitFor()
  await $('[data-weather=night]').click()
  await p.waitForTimeout(300)
  await shot('platform-night')
  await p.keyboard.press('ArrowLeft')
  await p.waitForTimeout(300)
  await shot('delivery-night')
  await $('#atlas').click()
  await $('[data-destination=network]').click()
  await $('[data-go=notes]').click()
  for(const [key,count] of [['dns-vpn',2],['nginx',8],['network',8]]){
    await $('[data-network="'+key+'"]').click()
    assert.equal(await $('.result').count(),count)
  }
  await $('#close').click()
  await $('#panel').waitFor({state:'hidden'})
  await $('#prevGarden').click()
  await $('body[data-place=about]:not(.crossing)').waitFor()
  await $('[data-pin=calc]').click()
  await $('.quiz').waitFor()
  await shot('quiz-tablet')
  console.log('PASS topic pins, search, reload, history, keyboard, connected topics and quiz')
  await p.close()
  const fallback=await fresh(1280,800,false,true)
  await fallback.goto(local+'#garden/life')
  await fallback.locator('#poster').waitFor()
  for(const key of keys){
    await fallback.locator('#atlas').click()
    await fallback.locator('[data-destination='+key+']').click()
    await fallback.locator('#poster img').evaluate(el=>el.decode())
    assert.equal(await fallback.locator('#poster img').getAttribute('alt'),places[key].title+'三维园景')
    assert.equal(await fallback.locator('nav button:visible').count(),places[key].actions.length)
  }
  await fallback.locator('[data-go=notes]').click()
  await fallback.locator('article h1').waitFor()
  console.log('PASS static ten-scene navigation and biography')
  await fallback.close()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
