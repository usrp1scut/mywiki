import {scale} from './budget.js'
// Layered ridge profiles and pine silhouettes on a paper sky, drawn only on resize or weather change.
export const skies = {
  sun:   ['#e8e3cf','#fcf3df','#eee6d2','#406d65','#de734a'],
  rain:  ['#a5bdbc','#e0e7d9','#c6d5c8','#345e5b','#ead5a4'],
  snow:  ['#b5cbcf','#f6f5ec','#e8eeeb','#547581','#fff5db'],
  night: ['#101e30','#2f5966','#122836','#8bb8bd','#ffe5a0']
}
const seasonalSkies={
  dongli:['#ccd8cb','#fff0cb','#e9e3c7','#365d58','#e89549'],
  guanshan:['#e4b68f','#ffe5b0','#f4dec1','#935134','#ce4824'],
  spring:['#f4e4d5','#fff5e2','#ebe8ce','#456d59','#e48a67'],
  summer:['#c6dedb','#f6f6df','#e1ebd9','#32695f','#e2a950'],
  autumn:['#edc49d','#fff0d5','#f0ddbf','#875744','#ce5730']
}
// A fixed paper sky per poem. Sun height is a ratio of the viewport.
const times={
  midnight:['#0d1931','#224659','#0d293a','#84aebd','#ffefbf',.134],
  deep:['#10192e','#263a52','#122237','#8db1bd','#f0e8bb',.206],
  predawn:['#273653','#836e79','#31495c','#bdd0d2','#ffeaca',.241],
  twilight:['#243754','#607080','#20384a','#c2d4cc','#ffdc9c',.245],
  afternoon:['#d4e0ce','#fff2d4','#ebdfbd','#536b58','#efad4c',.166],
  storm:['#909da1','#ffdda8','#dfc197','#684a38','#c9532a',.222],
  snowDusk:['#95b1bf','#e1e7e7','#dce5eb','#345465','#fff3d9',.241],
  snowDawn:['#c7d2dc','#ffe7cc','#e1e9e8','#657387','#f69862',.24],
  haze:['#c2d6c9','#fff0c8','#e3e5c4','#38645d','#e99c43',.18],
  dawn:['#bdcfd0','#ffe8c8','#eadaca','#496462','#e58348',.256],
  amber:['#e7be96','#ffe1a5','#ead6b4','#754d39','#dd6438',.245],
  noon:['#c6dfdd','#fff9de','#e5e6cb','#3a6257','#e8b554',.132],
  clear:['#c0d2d3','#f7edcd','#d8ddc6','#355e53','#eda059',.157],
  morning:['#c2d1bd','#ffedbf','#dfdfae','#496954','#ed9246',.22],
  sunset:['#b39793','#ffc88b','#f4d3a6','#614d54','#d84a28',.28]
}
let grainTile
function paperGrain(){
  if(grainTile)return grainTile
  const tile=document.createElement('canvas')
  tile.width=tile.height=256
  const c=tile.getContext('2d'),img=c.createImageData(256,256)
  let s=817
  for(let i=0;i<img.data.length;i+=4){
    s=Math.imul(s,1664525)+1013904223>>>0
    const d=(s/4294967296-.5)*7
    const v=d>=0?255:0
    img.data[i]=img.data[i+1]=img.data[i+2]=v
    img.data[i+3]=Math.round(Math.abs(d))
  }
  c.putImageData(img,0,0)
  return grainTile=tile
}
export function drawSky(canvas,mode,place,cue,size){
  const dpr=size?1:scale(innerWidth,innerHeight)
  const w=canvas.width=size?.[0]||Math.round(innerWidth*dpr),h=canvas.height=size?.[1]||Math.round(innerHeight*dpr)
  const ctx=canvas.getContext('2d')
  ctx.save()
  const hour=cue?.light
  const snowLight=hour==='snowDusk'||hour==='snowDawn'
  const paper=mode==='night'?times[hour]:mode==='snow'&&snowLight?times[hour]:mode==='sun'&&(!snowLight&&times[hour]||seasonalSkies[place])
  const [top,mid,bottom,ink,sun,altitude]=paper||skies[mode]
  let state=817
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const gradient=ctx.createLinearGradient(0,0,0,h)
  for(const [k,c] of [[0,top],[.46,mid],[1,bottom]])gradient.addColorStop(k,c)
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
  const small=w/h<1.05
  const pass=place==='guanshan'
  const lowSun=!small&&pass&&hour==='sunset'&&mode==='sun'
  const skyX=w*(small?.775:lowSun?.695:.77),skyY=h*(lowSun?.21:altitude||(small?.186:h/dpr<550?.201:.176)),radius=Math.min(h,w)*(pass?.056:.041)
  if(mode==='night'){
    ctx.fillStyle='#fff7cf'
    for(let i=0;i<180;i++){
      ctx.globalAlpha=.12+random()*.7
      ctx.beginPath();ctx.arc(w*random(),h*random()*.4,.25+dpr*random()*.77,0,Math.PI*2);ctx.fill()
    }
  }
  ctx.globalAlpha=mode==='rain'?.24:.84
  ctx.fillStyle=sun;ctx.shadowColor=sun;ctx.shadowBlur=radius*1.25
  ctx.beginPath();ctx.arc(skyX,skyY,radius,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0
  // Each silhouette has a non-repeating ridgeline, pale at its foot.
  const fade=(y,n)=>{const g=ctx.createLinearGradient(0,h*y,0,h*(y+n));g.addColorStop(0,ink);g.addColorStop(1,ink+'00');return g}
  for(let j=0;j<6;j++){
    const base=pass?.31+j*.072:.28+j*.081
    const phases=Array.from({length:7},()=>random()*7)
    const profile=t=>{
      const scale=small?.64:1, x=t*scale
      let v=0
      for(let k=0;k<7;k++) v+=Math.sin(x*(13*2.32**k)+phases[k])*.059/(2.1**k)
      return h*(base+v+Math.sin(t*Math.PI)*.065+.04*Math.sin(t*7+j)-Math.pow(Math.abs(t-.5)*2,4)*.05)
    }
    ctx.fillStyle=fade(base-.065,.27);ctx.globalAlpha=(j===0?.105:.144)*(mode==='night'?.65:1)*(cue?.mist?.62:cue?.season==='winter'?.86:1)
    ctx.beginPath();ctx.moveTo(0,h)
    for(let x=0;x<w+3;x+=2)ctx.lineTo(x,profile(x/w))
    ctx.lineTo(w,h);ctx.fill()
    if(j===0||pass)continue
    ctx.fillStyle=ink
    ctx.globalAlpha=.07
    ctx.beginPath()
    for(let i=0;i<1000;i++){
      const t=random(),x=w*t,y=profile(t),size=h*(.001+random()**3*.002*j)
      if(t>.26&&t<.73)continue
      ctx.moveTo(x-size*.25,y+2);ctx.lineTo(x,y-size);ctx.lineTo(x+size*.32,y+3)
    }
    ctx.fill()
  }
  if(cue?.mist){
    const mist=ctx.createLinearGradient(0,h*.26,0,h*.65)
    mist.addColorStop(0,mid+'00');mist.addColorStop(.58,mid);mist.addColorStop(1,mid+'00')
    ctx.fillStyle=mist;ctx.globalAlpha=.52;ctx.fillRect(0,0,w,h)
  }
  // Distant birds lead the eye towards the sun.
  ctx.lineCap='round';ctx.strokeStyle=mode==='night'?mid:'#334f4c'
  if(!['birds','geese','swallows','goose','egrets','passGeese','plume','gate','flurry','footprints'].includes(cue?.detail))for(const [a,b,k] of [[-.12,-.024,1],[-.145,.006,.67],[-.174,.025,.45],[-.088,-.005,.52],[-.059,.013,.31]]){
    const x=skyX+w*a,y=skyY+h*b,r=h*.014*k*(small?.65:1)
    ctx.globalAlpha=.82;ctx.lineWidth=Math.max(1,r*.13);ctx.beginPath()
    ctx.moveTo(x-r,y-r*.28);ctx.quadraticCurveTo(x-r*.18,y-r*.32,x,y+r*.26)
    ctx.quadraticCurveTo(x+r*.41,y-r*.28,x+r,y-r*.55);ctx.stroke()
  }
  // Tile a pre-rendered fine tooth so resize and scene switches avoid full-frame pixel loops.
  ctx.globalAlpha=1
  ctx.fillStyle=ctx.createPattern(paperGrain(),'repeat')
  ctx.fillRect(0,0,w,h)
  // A print can draw an opaque 3D model onto this same canvas next.
  ctx.restore()
}
