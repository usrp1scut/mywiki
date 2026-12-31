// Validate a finished Wiki build without contacting the public site.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {load} from 'cheerio'
import {destination} from '../experiments/yunyuan/src/knowledge.mjs'
import {places} from '../experiments/yunyuan/src/places.mjs'

const out=resolve(process.argv[2]||'build')
const read=name=>readFileSync(join(out,name),'utf8')
const home=load(read('index.html'))
const source=JSON.parse(readFileSync(process.argv[3]||'.docusaurus/yunyuan.json','utf8'))
const data=JSON.parse(home('#records').text())
const canonical=home('link[rel=canonical]').attr('href')
assert.equal(canonical,source.origin+'/')
assert.equal(home('html').attr('data-wiki'),'true')
assert(home('meta[name=description]').attr('content'))
assert.equal(home('meta[property="og:url"]').attr('content'),canonical)
assert.equal(home('iframe').length,0)
assert.equal(home('link[type="application/rss+xml"]').length,2)
assert.equal(home('#destinations').length,1)
assert.equal(home('#classicHome').attr('href'),'/directory')
assert.equal(home('#siteLinks a[href="/directory"]').text(),'原版首页')
assert.equal(home('#siteLinks .siteRoutes a').length,source.navbar.flatMap(item=>item.items||[item]).length)
assert(existsSync(join(out,'sitemap.xml')))
const routeSet=new Set()
function file(url){
  const path=decodeURI(new URL(url,canonical).pathname)
  return path.replace(/\/$/,'')+'/index.html'
}
for(const a of home('#siteLinks a').toArray()){
  const url=home(a).attr('href')
  if(!url.startsWith('/'))continue
  const html=read(file(url))
  const anchor=url.split('#')[1]
  if(anchor)assert(html.includes('id="'+anchor+'"'),url)
}
const text=JSON.parse(read(data.fulltext))
const articles=[...data.docs,...data.posts]
assert.equal(articles.length,source.pages.length+1)
const skills=new Map(source.branches.flatMap(b=>b.skills.flatMap(s=>s.notes.map(n=>[n.permalink,s.id]))))
let images=0
for(const item of articles){
  assert(!routeSet.has(item.permalink),item.permalink)
  routeSet.add(item.permalink)
  const dest=destination(item)
  assert(places[dest.place],item.title)
  if(skills.has(item.permalink))assert.equal(item.skill,skills.get(item.permalink))
  const html=read(file(item.permalink))
  const original=load(html)
  assert.equal(original('link[rel=canonical]').attr('href')?.replace(/\/$/,''),source.origin+item.path)
  assert.equal(original('a.navbar__brand').attr('href'),'/')
  assert(!html.includes('garden-assets/'),item.title)
  const doc=load(JSON.parse(read(item.page)).html)
  assert(typeof text[item.id]==='string'&&(text[item.id]||doc('img').length),item.title)
  for(const img of doc('img[src^="/"]').toArray()){
    const src=doc(img).attr('src')
    assert(existsSync(join(out,decodeURIComponent(new URL(src,canonical).pathname))),src)
    images++
  }
}
for(const page of source.pages)assert(routeSet.has(page.permalink),page.title)
console.log('PASS Wiki SEO, menus, feeds, route and scene coverage',articles.length,'pages,',images,'images')
