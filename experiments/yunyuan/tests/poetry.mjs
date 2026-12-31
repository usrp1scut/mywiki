import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {collections,scenes,seasons} from '../src/poetry.mjs'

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
// Hit the rendered GLB silhouettes, independently of menu navigation.
async function visitLandmarks(page,touch){
  const points=touch?{
    spring:[53,454],summer:[291,474],autumn:[55,387],winter:[277,416],
    network:[194,458],systems:[146,415],cloud:[203,378],weekly:[187,510],guanshan:[256,367],dongli:[101,485]
  }:{
    spring:[437,459],summer:[973,581],autumn:[455,295],winter:[994,331],
    network:[795,441],systems:[661,366],cloud:[810,286],weekly:[766,592],guanshan:[944,263],dongli:[524,535]
  }
  await page.waitForTimeout(380)
  for(const [key,xy] of Object.entries(points)){
    let preview
    if(touch)await page.touchscreen.tap(...xy)
    else{
      await page.mouse.move(...xy)
      assert.equal(await page.locator('#walk .lit').first().getAttribute('data-enter',{timeout:1400}),key)
      preview=await page.locator('#landmark small').textContent()
      await page.mouse.click(...xy)
    }
    assert.equal(await page.locator('body').getAttribute('data-place'),key,'Direct hit '+key)
    await ready(page,key)
    if(!touch)assert.equal(await page.locator('.poem span').first().textContent(),preview)
    if(key==='guanshan')await checkVolumes(page,touch)
    if(key==='dongli')await checkDongli(page,touch)
    if(key==='systems'){
      for(const [slot,line] of [['calc','日照香炉生紫烟'],['send','独坐幽篁里']]){
        await page.locator('[data-pin='+slot+']').click()
        assert((await page.locator('.lines').textContent()).includes(line))
        await page.locator('#dismiss').click()
      }
    }
    await page.locator('#backGarden').click()
    await ready(page,'overview')
  }
  console.log('PASS all ten landmarks',touch?'touch':'mouse')
}
async function checkDongli(page,touch){
  const $=s=>page.locator(s)
  const press=s=>touch?$(s).tap():$(s).click()
  const prefix=touch?'mobile-':''
  const lines=['采菊东篱下','守拙归园田','带月荷锄归','吾驾不可回']
  assert.equal(await $('#title b').textContent(),'守拙')
  assert(await $('#volumes').isHidden())
  for(const [n,slot] of ['notes','calc','send','extra'].entries()){
    await press('[data-pin='+slot+']')
    assert.equal(new URL(page.url()).hash,'#dongli/'+n)
    assert.equal(await $('#leaf small').textContent(),'东晋·陶渊明')
    assert((await $('.lines .marked').textContent()).includes(lines[n]))
    assert.match(await $('#poemSource').getAttribute('href'),/^https:\/\/zh\.wikisource\.org\//)
    if(n===3)await shot(page,prefix+'dongli-wine')
    await press('#dismiss')
  }
  await press('#help')
  assert.equal(await $('#filter').inputValue(),'dongli')
  await page.waitForFunction(()=>document.querySelectorAll('#shelf button').length===12)
  await shot(page,prefix+'dongli-book')
  await $('#genre').selectOption('晋诗')
  assert.equal(await $('#shelf button').count(),8)
  await $('#genre').selectOption('')
  await $('#filter').selectOption('')
  for(const name of ['陶潜','陶渊明']){
    await $('#query').fill(name)
    const authors=await $('#shelf button small').allTextContents()
    assert.equal(authors.filter(text=>text.startsWith('东晋·陶渊明')).length,8)
    assert(authors.slice(0,8).every(text=>text.startsWith('东晋·陶渊明')))
  }
  await $('#query').fill('山水田园')
  assert.equal(await $('#shelf button').count(),12)
  await $('#shelf button').last().click()
  assert.equal(new URL(page.url()).hash,'#dongli/11')
  const content=await $('.lines').textContent()
  assert(content.includes('不爱人间紫与绯'))
  await page.reload()
  await ready(page,'dongli')
  await press('#read')
  assert.equal(await $('.lines').textContent(),content)
  await press('#dismiss')
  await press('#quiz')
  await press('[data-game=next]')
  const choices=await $('.choices button').allTextContents()
  const n=choices.findIndex(text=>content.includes(text))
  assert.notEqual(n,-1)
  await $('.choices button').nth(n).click()
  await $('.choices .matched').waitFor()
  await press('#dismiss')
  await press('#help')
  await $('#filter').selectOption('')
  await press('#dismiss')
  console.log('PASS Dongli, 4 pins, 8 Jin poems, shared works, search, quiz and deep link')
}
async function checkVolumes(page,touch){
  const el=s=>page.locator(s)
  const press=async s=>touch?el(s).tap():el(s).click()
  const volume=()=>el('#volumes [aria-pressed=true]').textContent()
  const bodies=[
    ['大漠孤烟直','秦时明月汉时关','青海长云暗雪山','马上相逢无纸笔'],
    ['醉里挑灯看剑','烽火连三月','三十功名尘与土','当年万里觅封侯']
  ]
  const prefix=touch?'mobile-':''
  for(const [n,name] of ['边塞诗','爱国诗'].entries()){
    await press('#volumes button:nth-child('+(n+1)+')')
    assert.equal(await volume(),name)
    const inscription=await el('.poem span').first().textContent()
    await press('#read')
    assert((await el('.lines').textContent()).includes(inscription))
    assert((await el('#mapTitle').textContent()).includes(name))
    await press('#dismiss')
    await page.evaluate(()=>document.fonts.ready)
    await shot(page,prefix+'pass-'+n)
    for(const [pin,slot] of ['notes','calc','send','extra'].entries()){
      const beacon=el('[data-pin='+slot+']')
      if(!n&&slot==='calc'&&await beacon.evaluate(b=>b.classList.contains('gleam'))){
        await press('[data-pin=calc]')
        await el('.finding').waitFor()
        assert((await el('.lines').textContent()).includes('大漠孤烟直'))
        await press('#dismiss')
      }
      await press('[data-pin='+slot+']')
      assert((await el('.lines').textContent()).includes(bodies[n][pin]))
      assert((await el('#mapTitle').textContent()).includes(name))
      if(pin===1)await shot(page,prefix+'leaf-'+n)
      await press('#dismiss')
    }
    await press('#help')
    assert.equal(await el('#filter').inputValue(),name)
    await page.waitForFunction(()=>document.querySelectorAll('#shelf button').length===12)
    assert((await el('#shelf button small').allTextContents()).every(s=>s.endsWith(name)))
    await shot(page,prefix+'book-'+n)
    await el('#shelf button').last().click()
    await press('#dismiss')
    await press('#another')
    assert.equal(await volume(),name)
    await press('#read')
    const text=await el('.lines').textContent()
    await press('.paperActions button:nth-child(2)')
    const options=await el('.choices button').allTextContents()
    assert.equal(options.length,3)
    const answer=options.findIndex(option=>text.includes(option))
    assert.notEqual(answer,-1)
    await el('.choices button').nth(answer).click()
    await page.getByText('下一题',{exact:true}).click()
    assert.equal(await volume(),name)
    await press('#dismiss')
    const hash=page.url()
    await page.reload()
    await ready(page,'guanshan')
    assert.equal(page.url(),hash)
    assert.equal(await volume(),name)
  }
  await press('#atlas')
  await shot(page,prefix+'ten')
  await press('#dismiss')
  console.log('PASS both volumes, 8 pin readings, 24 titles and deep links')
}
async function checkRandomEntrances(page){
  const el=s=>page.locator(s)
  const line=()=>el('.poem span').first().textContent()
  const latest=new Map()
  async function check(key){
    const recent=latest.get(key)||[]
    const text=await line()
    assert(!recent.slice(-5).includes(text),key+' repeated '+text)
    recent.push(text)
    latest.set(key,recent)
    return text
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  // Cold first visits still vary if the anthology cannot be fetched.
  await page.route('**/poems-*.json',route=>route.abort())
  await page.goto(base+'garden/')
  await ready(page,'overview')
  await check('overview')
  for(let i=0;i<6;i++){
    if(i===0){
      await el('#atlas').click()
      const caption=await el('[data-destination=spring] small').textContent()
      await el('[data-destination=spring]').click()
      await ready(page,'spring')
      assert.equal(await line(),caption)
    }else{
      await page.reload()
      await ready(page,'spring')
    }
    await check('spring')
  }
  await el('#read').click()
  const url=page.url(),poem=await el('.lines').textContent()
  assert.match(url,/#spring\/\d+$/)
  await page.reload()
  await ready(page,'spring')
  await el('#read').click()
  assert.equal(await el('.lines').textContent(),poem)
  await el('#dismiss').click()
  await page.unroute('**/poems-*.json')
  await el('#backGarden').click()
  await ready(page,'overview')
  await check('overview')
  await el('[data-enter=cloud]').click()
  await ready(page,'cloud')
  const visit=await line()
  await page.keyboard.press('ArrowRight')
  await ready(page,'weekly')
  await page.goBack()
  await ready(page,'cloud')
  assert.equal(await line(),visit)
  await page.goto(base+'garden/#cloud/0')
  await page.waitForFunction(text=>document.querySelector('.poem span').textContent===text,collections.cloud[0].first)
  await page.goto(base+'garden/#guanshan')
  await ready(page,'guanshan')
  await el('[data-weather=rain]').click()
  for(let i=0;i<6;i++){
    for(const volume of ['边塞诗','爱国诗']){
      await page.getByRole('button',{name:volume,exact:true}).click()
      await check(volume)
      assert.equal(await el('body').getAttribute('data-mood'),'rain')
    }
  }
  console.log('PASS random visits, offline openings, pinned URLs, history and volume separation')
}
async function checkPoemType(page){
  await page.goto(base+'garden/#cloud/1')
  await ready(page,'cloud')
  await page.locator('#read').tap()
  await page.evaluate(()=>document.fonts.ready)
  const lines=page.locator('#leaf .lines p')
  assert.deepEqual(await lines.allTextContents(),collections.cloud[1].content.split('\n'))
  // A computed font-family alone cannot identify per-character fallback.
  const client=await page.context().newCDPSession(page)
  await client.send('DOM.enable')
  await client.send('CSS.enable')
  const {root}=await client.send('DOM.getDocument')
  const {nodeIds}=await client.send('DOM.querySelectorAll',{
    nodeId:root.nodeId,selector:'#leaf h3,#leaf small,#leaf .lines span,.paperActions button'
  })
  assert(nodeIds.length>7)
  for(const nodeId of nodeIds){
    const {fonts}=await client.send('CSS.getPlatformFontsForNode',{nodeId})
    assert.equal(fonts.length,1)
    assert(fonts[0].isCustomFont && fonts[0].familyName==='Noto Serif CJK SC',JSON.stringify(fonts))
  }
  await client.detach()
  for(const [width,height] of [[320,568],[390,844],[1366,768]]){
    await page.setViewportSize({width,height})
    assert(await page.locator('#map').evaluate(el=>{
      const rows=Array.from(el.querySelectorAll('.lines p'))
      const x=rows[0].firstChild.getBoundingClientRect().left
      return el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight &&
        rows.every(r=>Math.abs(r.firstChild.getBoundingClientRect().left-x)<1 &&
          r.offsetHeight<=parseFloat(getComputedStyle(r).lineHeight)+1)
    }),'Poem does not fit at '+width)
  }
  console.log('PASS single embedded typeface, aligned lines and complete poem at 320/390/1366')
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
  await $('[data-enter=spring]').click()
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
  assert(await $('#poemSource').isVisible())
  assert.match(await $('#poemSource').getAttribute('href'),/^https:\/\/github.com\/chinese-poetry\/chinese-poetry\/blob\//)
  await $('.paperActions button').nth(1).click()
  assert(await $('#poemSource').isHidden())
  await $('#dismiss').click()
  await ready(p,'summer')
  const url=p.url()
  await p.reload()
  await ready(p,'summer')
  assert.equal(p.url(),url)
  console.log('PASS first swap, verse game, collection, matching garden and reload')
  await p.emulateMedia({reducedMotion:'reduce'})
  await $('#backGarden').click()
  await ready(p,'overview')
  await visitLandmarks(p,false)
  for(const key of [...Object.keys(seasons),...Object.keys(scenes)]){
    await $('#atlas').click()
    await $('#destinations [data-destination='+key+']').click()
    await ready(p,key)
    if(seasons[key])await shot(p,key)
    await $('[data-pin=notes]').click()
    await $('.lines').waitFor()
    assert((await $('.lines').innerText()).length>10)
    await $('#dismiss').click()
  }
  await $('#help').click()
  await $('#query').fill('')
  await $('#filter').selectOption('')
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
  await p.goto(base+'garden/#tools')
  await ready(p,'winter')
  await $('#read').click()
  assert.equal(await $('#leaf h3').textContent(),'江雪')
  await $('#dismiss').click()
  await p.goto(base+'garden/#life/1')
  await ready(p,'weekly')
  await $('#read').click()
  assert.equal(await $('#leaf h3').textContent(),'将进酒')
  await $('#dismiss').click()
  await p.goto(base+'#rj45')
  await $('.theme-doc-markdown').waitFor()
  console.log('PASS ten gardens and linked poems, genre filter, legacy pages')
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
    for(const k of ['cloud','guanshan','dongli','overview']){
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
  await m.setViewportSize({width:390,height:844})
  await ready(m,'overview')
  await visitLandmarks(m,true)
  await checkPoemType(m)
  await m.close()
  const f=await open({viewport:{width:390,height:844}})
  await f.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind.startsWith('webgl')?null:get.call(this,kind,...args)
    }
  })
  await f.goto(base+'garden/#winter/0')
  await f.locator('#poster img').evaluate(img=>img.decode())
  await f.locator('#read').click()
  assert.match(await f.locator('.lines').innerText(),/折竹声/)
  await f.locator('#dismiss').click()
  await f.goto(base+'garden/#guanshan/1')
  await f.locator('#poster img[src*="guanshan-"]').evaluate(img=>img.decode())
  await f.locator('#read').click()
  assert.match(await f.locator('.lines').innerText(),/醉里挑灯看剑/)
  await f.locator('#dismiss').click()
  await f.goto(base+'garden/#dongli/0')
  await f.locator('#poster img[src*="dongli-"]').evaluate(img=>img.decode())
  await f.locator('#read').click()
  assert.match(await f.locator('.lines').innerText(),/采菊东篱下/)
  await f.close()
  const visits=await open()
  await checkRandomEntrances(visits)
  await visits.close()
  console.log('Checked touch, 14 viewports, static fallback',JSON.stringify(failures))
  assert.deepEqual(failures,[])
}finally{await browser.close()}
