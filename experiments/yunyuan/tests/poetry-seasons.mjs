import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {readShare} from '../src/seasons.js'

const base=process.argv[2]||'http://127.0.0.1:4179/garden/'
const dir=process.argv[3]||'dist/review/seasons'
await mkdir(dir,{recursive:true})
const errors=[]
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
async function run(width,height){
  const mobile=width<600,requests=[]
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
    reducedMotion:'reduce',timezoneId:'Asia/Shanghai',permissions:['clipboard-read','clipboard-write']})
  page.setDefaultTimeout(12000)
  await page.clock.setFixedTime(new Date('2026-09-25T12:00:00+08:00'))
  const $=s=>page.locator(s)
  page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.on('request',r=>requests.push(r.url()))
  const press=async s=>mobile?$(s).tap():$(s).click()
  const choose=async (s,label)=>$(s).getByRole('button',{name:label,exact:true}).click()
  const ready=async place=>{
    await $('body[data-place='+place+']:not(.crossing,.flat) #stage canvas').waitFor()
    await $('#loading').waitFor({state:'hidden'})
    await page.evaluate(()=>document.fonts.ready)
  }
  const shot=async name=>{
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(160)
    await page.screenshot({path:dir+'/'+width+'-'+name+'.png',scale:'css'})
    if(await $('#map').isVisible())assert(await $('#map').evaluate(el=>el.scrollWidth<=el.clientWidth+1),name+' dialog overflow')
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),name+' page overflow')
  }
  if(!mobile){
    await page.goto(new URL('/',base).href)
    await $('#daily-poetry p a[href$="cloud/139"]').waitFor()
    assert.equal(await $('#daily-poetry p a').textContent(),'但愿人长久千里共婵娟')
    assert(!requests.some(u=>/\.glb|tour-.*\.js|bookmarks\.json/.test(u)))
    await shot('homepage')
    await press('#daily-poetry p a')
    await ready('cloud')
    assert.equal(await $('.poem span').first().textContent(),'但愿人长久')
    await press('#read')
    assert.match(await $('.lines').innerText(),/千里共婵娟/)
    await press('#dismiss')
    await page.goBack()
    await press('#daily-poetry > a')
    await ready('overview')
    await shot('overview')
    console.log('PASS Mid-Autumn, light home page, overview')
  }
  await page.goto(base+'#dongli/0')
  await ready('dongli')
  await press('#atlas')
  await shot('atlas')
  await press('#moments')
  assert.equal(await $('.terms button').count(),24)
  assert.equal(await $('.hours button').count(),12)
  await choose('.terms','霜降')
  await choose('.hours','酉时')
  await shot('clock')
  await choose('#parlor','看园景')
  await $('body[data-term=霜降][data-hour=酉时][data-mood=sun]').waitFor()
  await shot('dusk')
  assert.equal(await $('#sky').evaluate(s=>s.getContext('2d').globalAlpha),1)
  if(!mobile){
    await press('[data-weather=rain]')
    await page.goto(base+'#dongli/1')
    await $('body[data-mood=rain] .poem').waitFor()
    await press('[data-weather=auto]')
    await $('body[data-hour=午时][data-term=秋分]').waitFor()
    await page.goto(base+'#dongli/0')
    await ready('dongli')
    await press('#atlas')
    await press('#moments')
    await choose('.terms','霜降')
    await choose('.hours','酉时')
    await choose('#parlor','看园景')
    await page.mouse.move(720,450)
    await page.mouse.down()
    await page.mouse.move(804,439,{steps:7})
    await page.mouse.up()
  }
  await press('#read')
  await shot('read')
  await press('#share')
  const save=$('.printSettings .primary')
  await $('.printSettings .primary:enabled').waitFor()
  await $('.printSettings input[aria-label=个人题记]').fill('秋光正好，且看南山。')
  await $('.printChecks input').last().check()
  await $('.printChecks input').first().check()
  assert.doesNotMatch(await $('.printSettings').innerText(),/静态园景|无法导出/)
  await shot('share')
  if(!mobile){
    for(const [label,w,h] of [['竖幅',1080,1920],['方笺',1080,1080],['横卷',1920,1080]]){
      await choose('.printSettings',label)
      await $('.printSettings .primary:enabled').waitFor()
      const [download]=await Promise.all([page.waitForEvent('download'),save.click()])
      const path=dir+'/'+w+'x'+h+'.png'
      await download.saveAs(path)
      const png=await readFile(path)
      assert.equal(png.readUInt32BE(16),w)
      assert.equal(png.readUInt32BE(20),h)
    }
    for(const mode of ['纯景','诗画','完整诗笺']){
      await choose('.printSettings',mode)
      await $('.printSettings .primary:enabled').waitFor()
      assert.equal(await $('.printChecks').isVisible(),mode==='完整诗笺')
      await shot(mode)
    }
    await choose('.printSettings','复制链接')
    await page.getByText('诗景链接已复制').waitFor()
    const url=await page.evaluate(()=>navigator.clipboard.readText())
    assert(!decodeURIComponent(url).includes('秋光'))
    const state=readShare(new URL(url).search)
    assert.equal(new URL(url).hash,'#dongli/0')
    assert.equal(state.term,19)
    assert.equal(state.hour,9)
    assert(state.view)
    await page.goto(url)
    await ready('dongli')
    await $('body[data-hour=酉时][data-term=霜降]').waitFor()
    await shot('restored')
    await press('#read')
    await press('#share')
    await choose('.printSettings','复制链接')
    await page.getByText('诗景链接已复制').waitFor()
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),url)
    console.log('PASS 3 PNG dimensions, 3 modes, link, privacy, camera round trip')
  }
  await press('#up')
  await $('#leaf').waitFor()
  assert.equal(await $('.printPreview canvas').count(),0)
  await press('#dismiss')
  await press('[data-weather=auto]')
  await page.goto(base+'#summer/0')
  await ready('summer')
  await press('#atlas')
  await press('#moments')
  await choose('.terms','大暑')
  await choose('.hours','子时')
  await choose('#parlor','看园景')
  await $('body[data-mood=night]').waitFor()
  await shot('midnight')
  assert(!requests.some(u=>u.endsWith('.mp3')))
  if(!mobile){
    for(const [place,id,term,hour,weather,file] of [
      ['spring',4,'清明','辰时','rain','qingming'],
      ['summer',144,'大暑','午时','sun','hot'],
      ['autumn',0,'白露','卯时','sun','dew'],
      ['winter',7,'小寒','酉时','snow','ice']
    ]){
      await page.goto(base+'#'+place+'/'+id)
      await ready(place)
      await press('#atlas')
      await press('#moments')
      await choose('.terms',term)
      await choose('.hours',hour)
      await choose('#parlor','看园景')
      await $('body[data-mood='+weather+']').waitFor()
      await shot(file)
      if(file==='hot'||file==='dew'){
        const source=page.waitForResponse(res=>res.url().includes(file==='hot'?'cicada-':'birds-'))
        await press('#sound')
        assert.equal((await source).status(),200)
        await press('#sound')
      }
    }
    await press('[data-weather=auto]')
    await page.goto(base+'#autumn/40')
    await ready('autumn')
    await $('body[data-mood=night][data-hour=午时]').waitFor()
    console.log('PASS four seasons, two opt-in sounds and noon 静夜思')
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.startsWith('webgl')?null:get.call(this,kind,...args)
      }
    })
    await page.goto(base+'?sky=night&t=18&h=0#cloud/1')
    await $('#poster img').waitFor()
    await press('#read')
    await press('#share')
    await $('.printSettings .primary:enabled').waitFor()
    assert.match(await $('.printSettings').innerText(),/静态园景/)
    assert(await $('.printPreview canvas').evaluate(canvas=>canvas.getContext('2d').getImageData(5,5,1,1).data[0]>210))
    await shot('fallback')
    await press('#dismiss')
    await $('.printPreview canvas').waitFor({state:'detached'})
    console.log('PASS no-WebGL share fallback and cleanup')
  }
  await page.close()
  console.log('PASS '+width+' time, share and return, no automatic audio')
}
async function movingScenes(){
  const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Asia/Shanghai'})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  const $=s=>page.locator(s)
  await page.clock.setFixedTime(new Date('2026-05-04T23:58:00+08:00'))
  await page.goto(new URL('/',base).href)
  await $('#daily-poetry p a:not([href$="systems/233"])').waitFor()
  await page.clock.setFixedTime(new Date('2026-05-05T00:00:30+08:00'))
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  await $('#daily-poetry p a[href$="summer/144"]').waitFor()
  await $('#daily-poetry > a').click()
  await $('body[data-place=overview][data-mood=night][data-hour=子时]').waitFor()
  await page.clock.setFixedTime(new Date('2026-05-05T06:00:00+08:00'))
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  await $('body[data-mood=sun][data-hour=卯时][data-term=立夏]').waitFor()
  for(const scene of ['summer','spring','autumn','winter','network','systems','cloud','weekly','guanshan','dongli']){
    await page.goto(base+'#'+scene+'/0')
    await $('body[data-place='+scene+']:not(.crossing,.flat) #stage canvas').waitFor()
    await $('#loading').waitFor({state:'hidden'})
    await page.waitForTimeout(250)
    await $('#read').click()
    await $('#share').click()
    await $('.printSettings .primary:enabled').waitFor()
    assert.doesNotMatch(await $('.printSettings').innerText(),/静态园景|无法导出/)
    assert.equal(await $('.printPreview canvas').evaluate(c=>c.height),1920)
    await page.keyboard.press('Escape')
    await $('.printPreview canvas').waitFor({state:'detached'})
  }
  await page.close()
  console.log('PASS daily and automatic clock changes, all ten moving scenes to print')
}
try{
  for(const [w,h] of [[1440,900],[390,844],[320,620]])await run(w,h)
  await movingScenes()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
