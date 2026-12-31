import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {trails,poets} from '../src/trails.mjs'

const base=process.argv[2]||'http://127.0.0.1:4179/garden/'
const dir=process.argv[3]||'dist/review/trails'
const errors=[]
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
async function run(width,height){
  const mobile=width<600
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
  const resources=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());resources.push(r.url())})
  const $=s=>page.locator(s)
  const click=async s=>{
    if(process.env.TRACE)console.log(width,s,new URL(page.url()).hash)
    await (mobile?$(s).tap():$(s).click())
  }
  const check=async()=>{
    assert(await $('#map').evaluate(d=>d.scrollWidth<=d.clientWidth+1),width+'px wide dialog overflow')
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),width+'px wide viewport overflow')
  }
  const shot=async name=>{
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(220)
    if(await $('#map').isVisible())await check()
    await page.screenshot({path:dir+'/'+width+'-'+name+'.png',scale:'css'})
  }
  await page.goto(base)
  await $('body[data-place=overview] #stage canvas').waitFor()
  assert(!resources.some(path=>/\/(guides|poems)-/.test(path)))
  await click('#atlas')
  await click('#browseRoutes')
  await shot('routes')
  assert.equal(await $('[data-trail]').count(),6)
  await click('[data-trail="0"]')
  await $('[data-stop="4"]').waitFor()
  await shot('itinerary')
  await click('[data-stop="0"]')
  await $('body[data-place=systems]:not(.crossing) #stage canvas').waitFor()
  await shot('walk')
  await click('#read')
  assert(!(await $('details').evaluate(d=>d.open)))
  assert(!resources.some(path=>path.includes('/guides-')))
  await click('.paperActions button:first-child')
  assert.equal(new URL(page.url()).hash,'#network/2')
  await click('#atlas')
  await click('.trailActions button:first-child')
  assert.equal(new URL(page.url()).hash,'#systems/0')
  if(!mobile){
    await page.reload()
    await $('body.onTrail').waitFor()
    await click('#another')
    await page.goBack()
    await $('body.onTrail[data-place=systems]').waitFor()
  }
  await click('#atlas')
  await click('[data-stop="4"]')
  await click('#another')
  assert.equal(await $('#another').textContent(),'换一首')
  await click('#backGarden')
  await click('#help')
  await $('#count').getByText('共 3000 首').waitFor()
  await click('[data-list=choice]')
  assert.equal(await $('#count').textContent(),'共 300 首')
  await shot('choice')
  await click('[data-poem="dongli/0"]')
  await $('body[data-place=dongli]:not(.crossing)').waitFor()
  await shot('leaf')
  await click('summary')
  await $('.appreciation h4').first().waitFor()
  await $('#map').evaluate(d=>{d.scrollTop=d.scrollHeight})
  await shot('guide')
  assert((await $('.appreciation').textContent()).includes('日夕'))
  assert.equal(await $('.appreciation h4').count(),4)
  await click('.appreciation button')
  assert.equal(new URL(page.url()).hash,'#dongli/2')
  await click('#toList')
  assert.equal(await $('#count').textContent(),'共 300 首')
  await click('[data-list=poets]')
  await shot('poets')
  for(const [name] of poets){
    await click('[data-author="'+name+'"]')
    const results=await $('#shelf small').allTextContents()
    assert(results.length>=4&&results.every(s=>s.includes('·'+name)),name)
    if(name==='苏轼')await shot('su')
    await click('#shelf button:first-child')
    await $('.appreciation').waitFor()
    await click('#toList')
    assert.equal(await $('#authors strong').textContent(),name)
    await click('#authors button')
  }
  await click('[data-list=all]')
  await $('#query').fill('举头望明月')
  assert.equal(await $('#count').textContent(),'共 1 首')
  await click('[data-poem="autumn/40"]')
  assert((await $('.lines').textContent()).includes('床前看月光'))
  await click('#dismiss')
  if(!mobile){
    for(const [i,trail] of trails.entries()){
      await click('#atlas')
      await click('#browseRoutes')
      await click('[data-trail="'+i+'"]')
      await click('[data-stop="0"]')
      for(const [id,quote] of trail.stops){
        assert.equal(new URL(page.url()).hash,'#'+id)
        await click('#read')
        assert((await $('.lines .marked').allTextContents()).some(line=>line.includes(quote)),quote)
        await click('summary')
        await $('.appreciation h4').first().waitFor()
        await check()
        await click('.paperActions button:first-child')
      }
      assert.equal(await $('#another').textContent(),'换一首')
    }
    await page.goto(base+'#weekly/187')
    await $('body[data-place=weekly]').waitFor()
    await click('#read')
    assert.equal(await $('.lines p').count(),18)
    await shot('river')
    await page.goto(base+'#summer/144')
    await $('body[data-place=summer]:not(.crossing)').waitFor()
    await click('#read')
    assert.equal(await $('#leaf h3').textContent(),'小池')
    await shot('pond')
  }
  await page.close()
  console.log('PASS',width)
}
try{
  for(const [w,h] of [[1440,900],[390,844],[320,640]])if(!process.env.WIDTH||w==process.env.WIDTH)await run(w,h)
  assert.deepEqual(errors,[])
}catch(error){
  console.error(error)
  for(const ctx of browser.contexts())for(const page of ctx.pages()){
    await page.screenshot({path:dir+'/error.png',scale:'css'}).catch(()=>{})
  }
  throw error
}finally{await browser.close()}
