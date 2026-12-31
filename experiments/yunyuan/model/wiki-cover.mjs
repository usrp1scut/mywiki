// Regenerate the static Wiki cover from a running local production preview.
// Run once when the model changes. No garden scripts are needed on the Wiki.
import {chromium} from 'playwright-core'
import {mkdir, writeFile} from 'node:fs/promises'

const out = new URL('../../../src/art/', import.meta.url)
await mkdir(out, {recursive:true})
const save = async (name, url) => {
  if (!url.startsWith('data:image/webp;base64,')) throw Error('WebP export failed')
  await writeFile(new URL(name+'.webp',out), Buffer.from(url.split(',')[1],'base64'))
}

// A wide variant of the garden sky (src/sky.js). The alpha channel carries
// the ink wash so the same landscape can be printed in either theme.
function panorama() {
  const canvas = document.createElement('canvas')
  const w = canvas.width = 1920, h = canvas.height = 520
  const c = canvas.getContext('2d')
  let seed = 817
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296
  for (let j=0; j<6; j++) {
    const phases = Array.from({length:8},()=>random()*7)
    const base = .23 + j*.111
    const profile = t => {
      let y = base + .25*Math.sin(Math.PI*t) + .09*Math.sin(t*12+j) - .04
      for (let k=0;k<8;k++) y+=Math.sin(t*29*2.17**k+phases[k])*.08/2**k
      return h*y
    }
    const g = c.createLinearGradient(0,(base-.08)*h,0,(base+.38)*h)
    g.addColorStop(0, '#000')
    g.addColorStop(1, '#0000')
    c.fillStyle = g
    c.globalAlpha = .22+j*.082
    c.beginPath()
    c.moveTo(0,h)
    for (let i=0;i<=w;i++) c.lineTo(i,profile(i/w))
    c.lineTo(w,h)
    c.fill()
    if (j<2) continue
    c.globalAlpha = .28
    for (let i=0; i<1300; i++) {
      const x = w*random(), y = profile(x/w), r = 1+random()**4*j*3.5
      c.beginPath()
      c.moveTo(x-r*.22,y+2)
      c.lineTo(x,y-r)
      c.lineTo(x+r*.24,y+2)
      c.fill()
    }
  }
  return canvas.toDataURL('image/webp')
}

const browser = await chromium.launch({channel:'chrome',chromiumSandbox:true})
try {
  const page = await browser.newPage({viewport:{width:1500,height:900}, reducedMotion:'reduce'})
  await save('ridges',await page.evaluate(panorama))
  // Keep the transparent WebGL drawing buffer just for these two exports.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type, options) {
      return get.call(this,type,type==='webgl2' ? {...options,preserveDrawingBuffer:true} : options)
    }
  })
  await page.goto('http://127.0.0.1:4179/garden/#network')
  const model = page.locator('#stage canvas')
  await model.waitFor()
  await page.locator('#loading').waitFor({state:'hidden'})
  for (const mood of ['sun','night']) {
    await page.locator('[data-weather='+mood+']').click()
    await page.waitForFunction(m => document.body.dataset.mood===m, mood)
    await page.waitForTimeout(650)
    await save('bridge-'+mood,await model.evaluate(canvas => canvas.toDataURL('image/webp',.93)))
  }
} finally {
  await browser.close()
}
