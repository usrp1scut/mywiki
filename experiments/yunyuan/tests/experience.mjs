import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {keys,address} from '../src/places.mjs'
import {sqlTasks} from '../src/games.mjs'
import {mkdir} from 'node:fs/promises'
const out='dist/review/de/'
await mkdir(out,{recursive:true})
const local='http://127.0.0.1:4178/'
const mode=process.argv[2]||'games'
const phone=['phone','study'].includes(mode)
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
const errors=[]
const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone,reducedMotion:mode==='games'?'reduce':'no-preference'})
p.setDefaultTimeout(5000)
await p.route('**/*',r=>{
  if(/^https?:/.test(r.request().url())&&!r.request().url().startsWith(local)){errors.push(r.request().url());return r.abort()}
  return r.continue()
})
p.on('pageerror',e=>{console.error(e.stack.slice(0,410));errors.push(e.message)})
p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
const $=s=>p.locator(s)
const click=async s=>phone?$(s).tap():$(s).click()
const press=name=>p.getByRole('button',{name,exact:true}).click()
const done=()=>$('.report.done').waitFor()
const shot=async(name,delay=415)=>{
  await p.waitForTimeout(delay)
  await p.screenshot({path:out+name+(phone?'-phone':'')+'.png'})
}
const enter=async key=>{
  await click('#atlas')
  await click('[data-destination='+key+']')
  await $('body[data-place="'+key+'"]:not(.crossing)').waitFor()
}
const close=async()=>{await click('#close');await $('#panel').waitFor({state:'hidden'})}
const within=async selector=>$(selector).evaluate(n=>n.scrollWidth<=n.clientWidth+2)
const text=async selector=>$(selector).innerText()
try{
  await p.goto(local+'#garden/network')
  await $('#stage canvas').waitFor()
  await $('#loading').waitFor({state:'hidden'})
  if(mode==='errors'){
    await click('#play')
    for(const color of ['白绿','橙','白橙','蓝','白蓝','绿','白棕','棕'])await press(color)
    await press('测试连通')
    assert.match(await text('.report'),/引脚 1/)
    await press('取回第 1 根白绿线')
    assert.equal(await $('.plug button:disabled').count(),1)
    await press('重排')
    assert.equal(await $('.plug button:disabled').count(),8)
    await close()
    await enter('delivery');await click('#play')
    for(const name of ['构建制品','检出代码','格式检查','集成测试','发布上线'])await press(name)
    await press('运行流水线')
    assert.match(await text('.report'),/未通过/)
    await press('重组')
    for(const label of ['检出代码','格式检查','构建制品','集成测试','发布上线'])await press(label)
    await press('运行流水线');await done()
    await press('下一条流水线')
    for(const label of ['部署预发','冒烟测试','灰度 5%','观察指标','全量发布'])await press(label)
    await press('运行流水线');await done()
    await close()
    await enter('systems');await click('#play')
    for(const [round,perms] of [[1,['主人读','主人写','同组读']],[2,['主人读','主人写','主人执行','同组读','同组执行']],[3,['主人读','主人写','其他人读']]]){
      for(const name of perms)await press(name)
      await press('试开城门');await done()
      if(round!==3)await press('下一关')
    }
    await close()
    await enter('tools');await click('#play')
    await $('#sourceText').fill('oops')
    await $('#sourceText').press('Control+Enter')
    assert.match(await text('.report'),/第 1 步/)
    await $('#sourceText').fill('{"ok":true}')
    await $('#sourceText').press('Control+Enter');await done()
    await close()
    await enter('platform');await click('#play')
    await press('增加入口带宽')
    assert.match(await text('.report'),/至少/)
    await press('主机负载');await press('增加入口带宽')
    assert.match(await text('.report'),/告警仍在/)
    await press('修复连接未释放');await done()
    await close()
    await enter('about');await click('#play')
    await p.reload()
    await $('.goban').waitFor()
    await $('.goban button').nth(84).focus()
    await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter')
    await $('.goban .white').waitFor()
    assert.equal(await $('.goban .black').getAttribute('aria-label'),'H7 黑子')
    await press('重新开局')
    assert.equal(await $('.goban .black').count(),0)
    console.log('PASS incorrect wiring and retry, both pipelines, three gates, local tool shortcut, incident recovery, keyboard play')
  }else if(mode==='study'){
    await enter('life')
    await click('#search')
    await $('#term').fill('Docker')
    await shot('search')
    await $('.result').first().tap()
    await $('article h1').waitFor()
    await press('关联');await shot('links')
    await press('查找')
    await $('.inFind input').fill('docker')
    await shot('find')
    await press('关闭查找');await close()
    await enter('network')
    await click('#play')
    for(const color of ['白橙','橙','白绿','蓝','白蓝','绿','白棕','棕'])await press(color)
    await press('测试连通');await done();await shot('wired')
    for(const key of ['data','about','life']){
      await close();await enter(key);await click('#play')
      if(key==='data'){
        await press('填入示例');await press('运行查询');await done()
        await shot('sql')
      }else if(key==='about'){
        await $('.goban button').nth(84).tap()
        await $('.goban .white').waitFor()
        await shot('chess')
      }else{
        await press('温盏投茶');await press('注水浸泡');await press('出汤选文')
        await done();await shot('tea')
      }
      assert.ok(await within('article'))
      const bottom=await $('article').evaluate(n=>n.getBoundingClientRect().bottom)
      assert.ok(await $('.report').evaluate(n=>n.getBoundingClientRect().bottom)<=bottom+2)
    }
    console.log('PASS touch search, read and game feedback visible')
  }else if(mode==='layout'){
    for(const [width,height] of [[972,1190],[320,568],[768,1024],[844,390],[1220,730],[390,844],[900,900]]){
      await p.setViewportSize({width,height})
      for(const key of ['cloud','delivery','network']){
        await enter(key)
        await p.waitForTimeout(110)
        const collisions=await p.evaluate(()=>{
          const names=['#play','#help','#views','#actions','.hint','.western','.top']
          const boxes=names.map(id=>document.querySelector(id).getBoundingClientRect())
          return boxes.flatMap((a,i)=>boxes.flatMap((b,j)=>i<j&&a.width&&b.width&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1?[names[i]+names[j]]:[]))
        })
        if(collisions.length)errors.push(width+' '+key+' '+collisions)
        if((width===972&&key==='network')||collisions.length)await shot(key+'-'+width)
      }
      console.log(width,'checked')
    }
    await p.setViewportSize({width:972,height:1190})
    await enter('about');await click('#play');await shot('about-972')
  }else if(mode==='read'){
    await enter('life')
    await click('#search')
    await $('#term').fill('k8s Pod')
    await shot('search')
    assert.match(await text('.entry:first-child .toPlace'),/云中叠阁/)
    await click('.entry:first-child .toPlace')
    await $('body[data-place=cloud]:not(.crossing)').waitFor()
    assert.ok(await $('#panel').isHidden())
    await click('.located span')
    await $('.prose').waitFor()
    assert.match(await text('article h1'),/pod基础/i)
    assert.equal(await $('body').getAttribute('data-place'),'cloud')
    await close()
    await p.goBack()
    await $('#term').waitFor()
    assert.equal(await $('#term').inputValue(),'k8s Pod')
    await click('.entry:first-child a')
    assert.match(await text('article h1'),/pod基础/i)
    assert.equal(await $('body').getAttribute('data-place'),'life')
    await click('#return')
    await $('#term').fill('Docker命令速查')
    await $('.result').first().click()
    assert.match(await text('article h1'),/Docker/i)
    await press('关联')
    await shot('links')
    assert.match(await text('.bookTray'),/Kubernetes|[pP]od/)
    assert.match(await text('.bookTray'),/Docker.*Compose/)
    await press('目录')
    assert.ok(await $('.bookTray button').count()>1)
    await $('.bookTray button').last().click()
    assert.ok(await $('article').evaluate(el=>el.scrollTop>0))
    await press('查找')
    await $('.inFind input').fill('docker')
    await press('下一处')
    assert.match(await text('.inFind output'),/^2 \/ /)
    await shot('find')
    await p.keyboard.press('Escape')
    assert.ok(await $('article').isVisible())
    await $('article').evaluate(el=>el.scrollTop=512)
    await p.waitForTimeout(260)
    await close()
    await click('#search')
    await click('#recent summary')
    await shot('past')
    await click('#recent a:first-of-type')
    await p.waitForTimeout(430)
    assert.ok(Math.abs(512-await $('article').evaluate(el=>el.scrollTop))<5)
    await p.reload()
    await $('article h1').waitFor()
    assert.ok(Math.abs(512-await $('article').evaluate(el=>el.scrollTop))<5)
    await close()
    await click('#search')
    if(!await $('#recent a:first-of-type').isVisible())await click('#recent summary')
    await click('#recent button')
    assert.ok(await $('#recent').isHidden())
    console.log('PASS two-way travel, query retention, inline reading, links, outline, find, progress and clearing')
  }else for(const key of keys){
    if(key!=='network')await enter(key)
    if(mode!=='games'){
      if(key==='systems'&&!phone)await $('[data-go=notes]').hover()
      await shot(key+'-home')
    }
    const overlap=await p.evaluate(()=>{
      const boxes=['#play','#actions','#views','#help'].map(id=>document.querySelector(id).getBoundingClientRect())
      return boxes.some((r,i)=>boxes.some((b,j)=>j>i&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top))
    })
    if(overlap)errors.push(key+' overlap')
    await click('#play')
    await $('#activity').waitFor()
    assert.equal(p.url(),local+'#'+address(key,'play'))
    if(mode!=='games')await shot(key)
    if(!await within('article'))errors.push(key+' overflow')
    if(phone){
      await p.locator('#activity button:enabled').first().tap()
      if(key==='about')await shot('move')
      if(key==='cloud')await shot('cloud-first')
    }else if(mode==='games'){
      if(key==='network'){
        for(const color of ['白橙','橙','白绿','蓝','白蓝','绿','白棕','棕'])await press(color)
        await press('测试连通');await done()
        await press('T568A')
        for(const color of ['白绿','绿','白橙','蓝','白蓝','橙','白棕','棕'])await press(color)
        await press('测试连通');await done()
        await shot('wired')
      }else if(key==='systems'){
        await press('试开城门')
        assert.match(await text('.report'),/缺少/)
        for(const permission of ['主人读','主人写','同组读'])await press(permission)
        await press('试开城门');await done()
        await shot('gate')
        await press('下一关')
      }else if(key==='cloud'){
        for(const changes of [['甲减','丙增'],['甲增','乙增'],['乙增','丙增'],['乙减','乙减','乙减']]){
          for(const [host,op] of changes)await press(host+'机'+(op==='增'?'增加':'减少')+'副本')
          await press('提交调度');await done()
          if(changes.length<3)await press('下一轮')
        }
      }else if(key==='data'){
        await $('#sql').fill('select foo from books');await press('运行查询')
        assert.match(await text('.report'),/找不到列/)
        for(let i=0;i<3;i++){
          await $('#sql').fill(sqlTasks[i][1])
          await press('运行查询');await done()
          if(i<2)await press('下一题')
        }
      }else if(key==='delivery'){
        for(const name of ['检出代码','格式检查','构建制品','集成测试','发布上线'])await press(name)
        await press('运行流水线');await done()
        await shot('pipeline')
      }else if(key==='platform'){
        await press('连接等待');await press('修复连接未释放');await done()
        await press('下一个告警');await press('新版错误');await press('暂停放量并回退新版');await done()
      }else if(key==='tools'){
        const before=await $('#sourceText').inputValue()
        await press('运行组合');await done()
        await press('用作输入');await press('还原网址参数');await press('运行组合');await done()
        assert.deepEqual(JSON.parse(await $('#resultText').inputValue()),JSON.parse(before))
      }else if(key==='life'){
        await press('温盏投茶');await press('注水浸泡');await press('出汤选文');await done()
        const before=await text('.report')
        await press('换一篇')
        assert.notEqual(await text('.report'),before)
        await press('开卷阅读');await $('.prose').waitFor()
        await click('#return');await done()
      }else if(key==='weekly'){
        await press('上一期');await press('上一期')
        const label=await text('.round')
        await shot('voyage')
        await press('阅读本期')
        await $('.prose').waitFor()
        await click('#return');await $('.round').waitFor()
        assert.equal(await text('.round'),label)
      }else if(key==='about'){
        await $('.goban button').nth(84).click()
        await $('.goban .white').waitFor()
        await shot('chess')
        await press('悔棋');assert.equal(await $('.goban .black').count(),0)
      }
    }
    await close()
    console.log('PASS',key)
  }
  assert.deepEqual(errors,[])
}catch(e){await shot('failed-'+mode,0).catch(()=>{});console.error(p.url(),errors);throw e}
finally{await browser.close()}
