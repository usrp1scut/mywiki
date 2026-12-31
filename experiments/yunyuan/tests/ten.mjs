import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {keys,places,slots} from '../src/places.mjs'
import assert from 'node:assert/strict'

const mode=process.argv[2]||'--check'
await mkdir('dist/review',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
const tiny=mode==='--thumbs'
const phone=mode==='--phone',checking=mode==='--check',posters=mode==='--posters'
const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:tiny?.196:mode==='--small'?.45:1,reducedMotion:tiny?'reduce':'no-preference',isMobile:phone,hasTouch:phone})
const bad=[]
p.on('pageerror',e=>{bad.push(e.message);console.error(e.stack.slice(0,450))})
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!m.text().includes('GPU stall'))console.log(m.text().slice(0,240))})
p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4178/'))bad.push(r.url())})
p.setDefaultTimeout(7000)
const $=s=>p.locator(s)
const shot=name=>p.screenshot({path:'dist/review/'+name+'.png',timeout:12000})
try{
  await p.goto('http://127.0.0.1:4178/#garden/network')
  await $('#stage canvas').waitFor()
  await $('#loading').waitFor({state:'hidden'})
  for(const key of keys){
    if(key!=='network'){
      if(phone||checking){
        await $('#atlas').click()
        if(key==='systems'&&phone)await shot('atlas-phone')
        await $('[data-destination="'+key+'"]').click()
      }else await $('#nextGarden').click()
    }
    await $('body[data-place="'+key+'"]:not(.crossing)').waitFor()
    await p.mouse.move(2,2)
    await p.waitForTimeout(checking?100:485)
    assert.equal(await $('.flat').count(),0)
    assert.equal(await $('#title h1').textContent(),places[key].title)
    assert.equal(await $('nav button:visible').count(),places[key].actions.length)
    if(tiny||posters&&key!=='network'){
      const style=await p.addStyleTag({content:'.mast,#caption,#views,#pins,#title,#loading{display:none!important}'})
      await p.screenshot({path:'assets/'+key+(tiny?'-thumb':'')+'.jpg',quality:tiny?78:83,timeout:12000})
      await style.evaluate(el=>el.remove())
    }
    if(tiny)continue
    if(!checking||key==='delivery')await shot(key+(phone?'-phone':mode==='--small'?'-small':''))
    const dim=await $('#actions').evaluate(el=>[el.offsetWidth,el.scrollWidth])
    if(dim[0]+1<dim[1])bad.push(key+' dock '+dim)
    if(checking||phone){
      for(const [i,[label,id]] of places[key].actions.entries()){
        if(phone&&i!==0)continue
        const btn=$('[data-go='+slots[i]+']')
        await btn.click()
        await $('#panel').waitFor()
        if(await $('#desk').isVisible()){
          assert.ok(await $('.result').count(),key+' '+label+' empty')
          const scoped={nginx:8,cheats:26,online:2,local:18,featured:6}
          if(id in scoped)assert.match(await $('#scope span').innerText(),new RegExp('· '+scoped[id]+' 项'))
          if(!phone)console.log(id,(await $('.result b').first().textContent()).slice(0,22))
          if(!i){
            await p.waitForTimeout(470)
            if(key==='cloud'||key==='life')await shot(key+'-list'+(phone?'-phone':''))
            await $('.result').first().click()
            await $('article h1').waitFor()
            await $('#return').click()
            await $('#desk').waitFor()
          }
        }else{
          await $('article h1').waitFor()
          if(id==='quiz'){
            for(let i=0;i<4;i++)await $('.quiz button').first().click()
            assert.match(await $('article h1').textContent(),/山河筑基人/)
          }
          if(id==='about')assert.match(await $('article').textContent(),/我是 Jacob/)
          if(id==='latest')assert.match(await $('article h1').textContent(),/周报/)
        }
        await $('#close').click()
        await $('#panel').waitFor({state:'hidden'})
        assert.equal(await $('body').getAttribute('data-place'),key)
      }
      if(key==='cloud'){
        await $('#floors').click()
        await $('#floors').click()
        assert.match(await $('#floors').textContent(),/七层/)
        await p.waitForTimeout(375)
        await shot(key+'-seven'+(phone?'-phone':''))
        await $('#floors').click()
        assert.match(await $('#floors').textContent(),/三层/)
      }
    }
    console.log('OK',key)
  }
  await $('#atlas').click()
  await p.waitForTimeout(220)
  await shot('atlas'+(phone?'-phone':mode==='--small'?'-small':''))
  assert.deepEqual(bad,[])
}finally{await browser.close()}
