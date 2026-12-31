import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const base=process.argv[2]||'http://127.0.0.1:4179/garden/'
const dir='dist/review/verse-scenes'
const poems={
  spring:[1,26,0],summer:[0,1,27],autumn:[0,2,1],winter:[3,7,2],
  network:[2,3,0],systems:[123,0,23],cloud:[3,1,2],weekly:[0,2,1],guanshan:[0,3,4,1]
}
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
const errors=[]
try{
  for(const phone of [false,true]){
    const p=await browser.newPage(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:800}})
    p.setDefaultTimeout(8000)
    p.on('pageerror',err=>errors.push(err.message))
    p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,240))})
    p.on('response',r=>{if(r.status()>=400||r.url().includes('.mp3'))errors.push(r.url())})
    const $=s=>p.locator(s)
    const pin=$('[data-pin=calc]')
    const position=async()=>{const {x,y}=await pin.boundingBox();return [x,y]}
    const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
    async function go(k,i){
      await p.goto(base+'#'+k+'/'+i)
      await $('body[data-place="'+k+'"]:not(.crossing) #stage canvas').waitFor()
      await $('#loading').waitFor({state:'hidden'})
      await p.evaluate(()=>document.fonts.ready)
      await p.waitForTimeout(140)
      assert(await pin.isVisible(),k)
    }
    for(const [k,ids] of Object.entries(poems)){
      for(const [n,i] of ids.entries()){
        if(phone&&n>0)continue
        await go(k,i)
        const a=await position()
        await p.waitForTimeout(n?490:1740)
        const b=await position()
        if(!n)assert(distance(a,b)>1.3,k+' focus did not move '+a+' '+b)
        if(await $('#poster').isVisible())throw Error('WebGL missing '+k)
        const name=(phone?'mobile-':'')+k+'-'+i
        console.log(name,await $('.poem span').first().textContent(),Math.round(distance(a,b)))
        await p.screenshot({path:dir+'/'+name+'.png',scale:'css'})
        if(n===0){
          await $('#read').click()
          const before=await position()
          await p.waitForTimeout(240)
          assert(distance(before,await position())<.25,k+' camera moved behind poem')
          await $('#dismiss').click()
        }
      }
    }
    // Ensure a moving focus target cannot scroll the absolute canvas or sky.
    await go('weekly',2)
    await $('[data-pin=notes]').click()
    assert((await $('.lines .marked').textContent()).includes('轻舟已过万重山'))
    await $('#dismiss').click()
    assert.equal((await $('#sky').boundingBox()).x,0)
    assert.equal((await $('#stage').boundingBox()).x,0)
    await p.emulateMedia({reducedMotion:'reduce'})
    await go('cloud',3)
    const c=await position()
    await p.waitForTimeout(750)
    assert(distance(c,await position())<.25)
    await $('[data-weather=rain]').click()
    for(const [k,i] of [['winter',3],['guanshan',0],['guanshan',1],['autumn',2]]){
      await go(k,i)
      assert.equal(await $('body').getAttribute('data-mood'),'rain')
    }
    await p.close()
    console.log('PASS nine scenes, pause, manual mode, reduced motion',phone?'touch':'desktop')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
