import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {scenes,seasons} from '../src/poetry.mjs'

const base=process.argv[2]||'http://127.0.0.1:4179/'
const dir='dist/review/poetry'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
const failures=[]
async function open(options={}){
  const p=await browser.newPage({viewport:{width:1440,height:900},...options})
  p.setDefaultTimeout(8000)
  p.on('response',r=>{if(r.status()>=400)failures.push([r.status(),r.url().slice(0,100)])})
  p.on('pageerror',e=>failures.push(e.message))
  await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
  return p
}
async function ready(p,key){
  await p.locator('body[data-place="'+key+'"]:not(.crossing) #stage canvas').waitFor()
  await p.locator('#loading').waitFor({state:'hidden'})
}
async function shot(p,name){
  await p.mouse.move(1,1)
  await p.waitForTimeout(350)
  await p.screenshot({path:dir+'/'+name+'.png',scale:'css'})
}
try{
  const p=await open()
  const $=s=>p.locator(s)
  const resources=[]
  p.on('request',r=>resources.push(r.url()))
  await p.goto(base)
  const before=await $('html').getAttribute('data-theme')
  const toggle=$('button[data-dark]:visible').first()
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const mode of [before==='dark'?'light':'dark',before]){
    await toggle.click()
    await $('html[data-theme="'+mode+'"]').waitFor()
    await p.waitForFunction(name=>Array.from(document.querySelector('#daily-poetry').children)
      .some(el=>getComputedStyle(el).backgroundImage.includes(name)), mode==='dark'?'bridge-night':'bridge-sun')
    assert.equal(await $('canvas').count(),0)
  }
  await p.emulateMedia({reducedMotion:'no-preference'})
  await $('#home-note-query').fill('Kubernetes')
  await $('#home-note-query').press('Enter')
  await $('main a[href*="/docs/"]').first().click()
  await $('.theme-doc-markdown').waitFor()
  await $('.navbar__brand').first().click()
  await $('#skill-tree').waitFor()
  assert(!resources.some(s=>s.includes('/garden-assets/')||s.endsWith('.glb')))
  await shot(p,'wiki')
  await $('#daily-poetry').click()
  await ready(p,'overview')
  assert.equal(resources.filter(s=>s.endsWith('.glb')).length,1)
  assert(!resources.some(s=>s.includes('/poems-')))
  await shot(p,'full')
  await p.mouse.click(798,434)
  await ready(p,'network')
  await $('#backGarden').click()
  await ready(p,'overview')
  console.log('PASS native Wiki search, reading, no garden preloads, direct picking')
  await $('#seasons [data-destination=spring]').click()
  await ready(p,'spring')
  await $('#another').click()
  await p.waitForFunction(()=>location.hash.startsWith('#spring/'))
  await $('#read').click()
  const poem=await $('.lines').innerText()
  await $('.paperActions button').nth(1).click()
  const choices=await $('.choices button').allInnerTexts()
  const exact=choices.findIndex(t=>poem.includes(t))
  assert(exact!==-1)
  await $('.choices button').nth((exact+1)%3).click()
  await $('.choices .miss').waitFor()
  await $('.choices button').nth(exact).click()
  await $('.choices .matched').waitFor()
  await p.getByText('下一题',{exact:true}).click()
  assert.equal(await $('.choices button:disabled').count(),0)
  await p.keyboard.press('Escape')
  await $('#help').click()
  await $('#query').fill('荷叶罗裙')
  await $('#shelf button').first().click()
  await $('#leaf').waitFor()
  assert.match(await $('.lines').innerText(),/荷叶罗裙/)
  await $('#dismiss').click()
  await ready(p,'summer')
  const url=p.url()
  await p.reload()
  await ready(p,'summer')
  assert.equal(p.url(),url)
  console.log('PASS first swap, verse game, collection, matching garden and reload')
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const key of [...Object.keys(seasons),...Object.keys(scenes)]){
    await $('#atlas').click()
    await $('#destinations [data-destination='+key+']').click()
    await ready(p,key)
    if(seasons[key])await shot(p,key)
    if(key!=='tools'){
      await $('[data-pin=notes]').click()
      await $('.lines').waitFor()
    }else await $('#read').click()
    assert((await $('.lines').innerText()).length>10)
    await $('#dismiss').click()
  }
  await $('#help').click()
  await $('#query').fill('')
  await $('#genre').selectOption('宋词')
  await $('#shelf button').first().click()
  await $('#leaf').waitFor()
  await $('#dismiss').click()
  await $('#wiki').click()
  await $('#skill-tree').waitFor()
  await p.goto(base+'directory/#skill-tree')
  await $('#skill-tree').waitFor()
  assert.equal(new URL(p.url()).pathname,'/')
  await p.goto(base+'#garden/cloud')
  await ready(p,'cloud')
  await p.goto(base+'#rj45')
  await $('.theme-doc-markdown').waitFor()
  console.log('PASS fourteen gardens and linked poems, genre filter, legacy pages')
  await p.close()

  const m=await open({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  await m.goto(base+'docs/Linux/Bash命令与脚本速查')
  const code=m.locator('.theme-code-block').first()
  const controls=code.locator('[class*=buttonGroup_] button')
  await controls.first().waitFor()
  assert(await code.evaluate(el=>el.querySelector('[class*=buttonGroup_]').getBoundingClientRect().bottom
    <=el.querySelector('pre').getBoundingClientRect().top+1),'touch controls overlap code')
  assert(!await m.locator('#daily-poetry,canvas').count())
  await m.goto(base)
  await shot(m,'mobile-wiki')
  await m.locator('#daily-poetry').tap()
  await ready(m,'overview')
  await shot(m,'mobile')
  await m.locator('#atlas').tap()
  await shot(m,'map')
  await m.locator('#destinations [data-destination=summer]').tap()
  await ready(m,'summer')
  await shot(m,'m-summer')
  await m.locator('#read').tap()
  await shot(m,'m-leaf')
  await m.locator('.paperActions button').nth(1).tap()
  await shot(m,'m-quiz')
  await m.locator('#dismiss').tap()
  await m.locator('#help').tap()
  await m.locator('#query').fill('李白')
  await m.locator('#shelf button').first().waitFor()
  await shot(m,'m-shelf')
  await m.locator('#dismiss').tap()
  await m.emulateMedia({reducedMotion:'reduce'})
  for(const season of ['spring','autumn','winter']){
    await m.locator('#atlas').tap()
    await m.locator('#destinations [data-destination='+season+']').tap()
    await ready(m,season)
    await shot(m,'m-'+season)
  }
  for(const [width,height] of [[320,568],[360,760],[390,844],[436,890],[568,320],[667,375],[710,832],[768,1024],[844,390],[900,600],[1024,768],[1121,780],[1181,720],[1440,900]]){
    await m.setViewportSize({width,height})
    for(const k of ['cloud','overview']){
      await m.goto(base+'garden/#'+k)
      await ready(m,k)
      const issues=await m.evaluate(()=>{
        const boxes=['.western','.top','#views','#caption nav:not([hidden])','#help','.hint'].map(sel=>{
          const e=document.querySelector(sel)
          return {sel,r:e.getBoundingClientRect(),over:e.scrollWidth>e.offsetWidth+2}
        }).filter(item=>item.r.width)
        const bad=[]
        for(const {sel,r,over} of boxes){
          if(over||r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+1)bad.push([sel,'overflow',r.left,r.right])
          for(const {sel:s,r:b} of boxes)if(sel<s&&r.right>b.left&&b.right>r.left&&r.bottom>b.top&&b.bottom>r.top)bad.push([sel,s])
        }
        return bad
      })
      if(issues.length)failures.push([width,k,issues])
    }
  }
  await m.close()
  const f=await open({viewport:{width:390,height:844}})
  await f.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind.startsWith('webgl')?null:get.call(this,kind,...args)
    }
  })
  await f.goto(base+'garden/#winter')
  await f.locator('#poster img').evaluate(img=>img.decode())
  await f.locator('#read').click()
  assert.match(await f.locator('.lines').innerText(),/折竹声/)
  await f.close()
  console.log('Checked touch, 14 viewports, static fallback',JSON.stringify(failures))
  assert.deepEqual(failures,[])
}finally{await browser.close()}
