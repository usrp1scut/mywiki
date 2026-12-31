import {hiddenPoems,skies} from './pastime.mjs'
import {localDay} from './cabinet.mjs'
import {address} from './reading.mjs'

export function studio({panel,page,button,make,ref,heading,title,cabinet,openPoem,visit,library,ready,models}){
  const data=cabinet.data
  const note=()=>make('p',cabinet.persistent?'只保存在此浏览器，可在「迁移」中导出。':'浏览器存储不可用，离开前请导出诗册。','fine')
  const tabs=['诗册','摘句','批注','拾遗','迁移']
  function row(label,sub,click){
    const b=button('',click)
    b.className='inkRow'
    b.append(make('strong',label),make('small',sub))
    return b
  }
  function pressed(label,selected,action){
    const b=button(label,()=>{b.setAttribute('aria-pressed',String(action()))})
    b.setAttribute('aria-pressed',String(selected))
    return b
  }
  function newBook(id,done){
    const form=make('form','','writing'),input=make('input'),error=make('p','','fine')
    input.placeholder='新诗册的名字'
    input.setAttribute('aria-label',input.placeholder)
    input.maxLength=24
    error.setAttribute('role','status')
    form.onsubmit=e=>{
      e.preventDefault()
      if(cabinet.create(input.value,id))done()
      else error.textContent='请给诗册另取一个未用过的名字。'
    }
    form.append(input,make('button',id?'新建并收入':'新建诗册'))
    panel.append(form,error)
  }
  function edit(p,back,selected=0){
    const id=address(p)
    page('知己诗集',back)
    panel.append(make('h3',title(p)))
    const nav=make('div','','silkTabs')
    for(const [n,label] of tabs.slice(0,3).entries()){
      const b=button(label,()=>edit(p,back,n))
      b.setAttribute('aria-pressed',String(n===selected))
      nav.append(b)
    }
    panel.append(nav)
    if(selected===0){
      newBook(id,()=>edit(p,back))
      if(data.books.length)panel.append(make('p','点册名收入这首诗，再点移出。','fine'))
      for(const book of data.books){
        const chosen=()=>cabinet.contains(book,id)
        const b=pressed(book.name,chosen(),()=>{cabinet.include(book,id);return chosen()})
        b.className='pickLine'
        panel.append(b)
      }
    }else if(selected===1){
      panel.append(make('p','轻点喜欢的一联，再点取消摘录。','fine'))
      for(const [n,line] of p.content.split('\n').entries()){
        const chosen=()=>cabinet.clipped(id,n)
        const b=pressed(line,chosen(),()=>{cabinet.clip(id,n);return chosen()})
        b.className='pickLine'
        panel.append(b)
      }
    }else{
      const field=make('textarea'),status=make('p','','fine')
      field.value=cabinet.note(id)
      field.maxLength=1000
      field.placeholder='此刻想到什么？'
      field.setAttribute('aria-label','我的批注')
      status.setAttribute('role','status')
      const submit=button('保存批注',()=>{
        cabinet.annotate(id,field.value)
        status.textContent=cabinet.persistent?(cabinet.note(id)?'已保存。':'已清除批注。'):'仅在本页保留，请导出。'
      })
      field.oninput=()=>{status.textContent=''}
      submit.className='primary'
      panel.append(field,submit,status)
    }
    panel.append(note())
  }
  function showBook(book){
    page(book.name,()=>shelf())
    if(!book.ids.length)panel.append(make('p','打开一首诗，在「入册」里选这本诗册。','fine'))
    for(const id of book.ids){
      const p=ref(id)
      if(!p)continue
      const bar=make('div','','bookLine')
      bar.append(row(title(p),p.author+' · '+p.first,()=>openPoem(p,()=>showBook(book))),
        button('移出',()=>{cabinet.include(book,id);showBook(book)}))
      panel.append(bar)
    }
    const remove=button('删除诗册',()=>{
      if(remove.textContent!=='确认删除诗册'){remove.textContent='确认删除诗册';return}
      cabinet.drop(book)
      shelf()
    })
    remove.onblur=()=>{remove.textContent='删除诗册'}
    remove.className='removeBook'
    panel.append(remove)
  }
  function transfer(){
    const status=make('p','','fine')
    status.setAttribute('role','status')
    const download=button('导出诗册',()=>{
      const blob=new Blob([JSON.stringify(cabinet.snapshot())],{type:'application/json'})
      const a=make('a')
      a.download='咫尺云园-'+localDay()+'.json'
      a.href=URL.createObjectURL(blob)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    })
    const input=make('input')
    input.type='file';input.accept='.json,application/json';input.hidden=true
    input.onchange=async()=>{
      const file=input.files[0]
      if(!file)return
      input.value=''
      if(file.size>8*1024*1024){status.textContent='文件过大，请选择云园导出的诗册。';return}
      try{
        const raw=JSON.parse(await file.text())
        if(!status.isConnected)return
        cabinet.merge(raw,ref)
        status.textContent=cabinet.persistent?'已合并，可以翻阅了。':'已合并，离开前请导出。'
      }catch{status.textContent='未导入。请检查诗册文件和版本，原有记录已保留。'}
    }
    const bar=make('div','','inks')
    download.className='primary'
    bar.append(download,button('导入合并',()=>input.click()),input)
    panel.append(make('p','收藏、诗册、摘句、批注、拾遗和最近五十首足迹会一起导出。文件保存在你的设备上。','copy'),
      make('p','导入时会合并同名诗册。已有的批注、初遇日期和足迹优先保留。','copy'),bar,status)
  }
  function album(back){
    panel.append(make('p','点线索借来晴雨，再到景中寻找金光。','fine'))
    for(const place of new Set(hiddenPoems.map(r=>r.place))){
      const chapter=make('section','','chapter')
      const head=make('h3',heading(place)),img=make('img')
      img.src=models[place].thumb
      img.alt=''
      head.prepend(img)
      chapter.append(head)
      for(const r of hiddenPoems.filter(r=>r.place===place)){
        const found=data.finds.find(f=>f.id===r.id)
        const b=button('',()=>visit(r,found,back))
        b.className='clueRow'
        b.dataset.seek=r.id
        b.append(make('b',skies[found?.mood||r.mood]),make('span',found?title(ref(r.id)):r.clue))
        if(found)b.append(make('time',found.day),make('i','得','vermillion'))
        chapter.append(b)
      }
      panel.append(chapter)
    }
  }
  async function shelf(selected=0,back=library){
    page('知己诗集',back)
    const nav=make('div','','silkTabs')
    for(const [n,label] of tabs.entries()){
      const b=button(label,()=>shelf(n,back))
      b.setAttribute('aria-pressed',String(n===selected))
      b.dataset.shelf=n
      nav.append(b)
    }
    panel.append(nav)
    const again=()=>shelf(selected,back)
    if(!await ready(again))return
    if(selected===0){
      newBook(null,()=>shelf(0,back))
      for(const book of data.books)panel.append(row(book.name,book.ids.length+' 首',()=>showBook(book)))
      if(!data.books.length)panel.append(make('p','自编一册，收下旅途、故乡或某个季节的诗。','copy'))
    }else if(selected===3)album(again)
    else if(selected===4)transfer()
    else{
      const list=selected===1?data.clips:data.notes
      if(!list.length)panel.append(make('p','读诗时点「入册」，可摘下一联或写下批注。','copy'))
      for(const {id,text,n} of list){
        const p=ref(id)
        if(!p)continue
        panel.append(row(text||p.content.split('\n')[n],p.author+' · '+title(p),()=>openPoem(p,again,n)))
      }
    }
    panel.append(note())
  }
  return {shelf,edit}
}
