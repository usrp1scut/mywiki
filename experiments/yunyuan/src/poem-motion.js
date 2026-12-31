import * as T from 'three'
import {light} from './budget.js'
import {flyer} from './dongli-motion.js'

const {sin,cos,PI}=Math
const sweep=t=>sin(PI*Math.min(1,t))**2
const stone=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1})

// A single draw call per group of airborne or floating specks. Allocate only
// the effects a reader has seen and keep them with the model in the LRU.
function flecks(root,n,color,opacity,geometry=new T.IcosahedronGeometry(1,0)){
  const mesh=new T.InstancedMesh(geometry,stone(color,opacity),light?Math.ceil(n*.61):n)
  mesh.frustumCulled=false
  root.add(mesh)
  const point=new T.Object3D()
  return fn=>{
    for(let i=0;i<mesh.count;i++){
      fn(point,i,mesh.count)
      point.updateMatrix()
      mesh.setMatrixAt(i,point.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

function flight(root,detail){
  const swallow=detail==='swallows',egret=detail==='egrets',lone=detail==='goose'
  const n=lone?1:swallow||egret?2:light?3:5
  const birds=Array.from({length:n},()=>flyer(root,egret?0xfffbee:0x344443))
  return (t,mode)=>{
    for(const [i,b] of birds.entries()){
      const side=i%2?-1:1,rank=Math.ceil(i/2)
      const f=((t+(swallow?2:3))/(swallow?10:15))%1
      const u=sin(PI*f)
      const x=-7.4+f*14.8
      const h=detail==='geese'?6.12:swallow?5.78:egret?4.13:5.87
      const y=h+.6*sin(f*4.6+i*.31)+.24*rank*side
      const z=swallow?1.5+.72*sin(7*f+i):egret?2.43:-3.35+side*rank*.87
      b.group.position.set(x-rank*.94,y-(swallow||egret?.7*i:0),z)
      b.group.rotation.set(-.11*cos(f*4.6),swallow?1.57-.65*cos(7*f+i):1.57,swallow?.27*sin(7*f+i):.09*sin(f*9))
      b.group.scale.setScalar((lone||egret?.99:.73)*Math.min(1,u*3.7))
      b.beat(.07+sin(t*(swallow?10.6:egret?3.8:5.45)+i)*(.34+.22*cos(t*1.51+i)))
      b.group.children[0].material.color.set(egret?0xfffbee:mode==='night'?0x99b3b3:0x344443)
    }
  }
}

function skimmer(root){
  // Two pairs of wings and a vermilion abdomen. Pause at the lotus, dip the
  // tail into open water and lift off as the ring expands from that point.
  const body=new T.Group()
  const tail=new T.Mesh(new T.OctahedronGeometry(1),stone(0xc2381b))
  tail.scale.set(.041,.052,.36)
  const head=new T.Mesh(new T.IcosahedronGeometry(.07,0),stone(0x74301c))
  head.position.z=.31
  body.add(tail,head)
  const wing=new T.SphereGeometry(1,7,4),silk=stone(0xfff1bf,.86)
  const wings=[]
  for(const side of [-1,1]){
    const hinge=new T.Group()
    for(const pair of [-1,1]){
      const o=new T.Mesh(wing,silk)
      o.scale.set(.293,.013,.081)
      o.position.set(side*.27,.018,pair*.114+.066)
      o.rotation.y=-pair*side*.27
      hinge.add(o)
    }
    body.add(hinge)
    wings.push(hinge)
  }
  root.add(body)
  return (t,mode)=>{
    body.visible=mode==='sun'
    const a=t%6.8,dip=sweep(Math.max(0,(a-.72)/3.2))
    const lift=1-dip
    body.position.set(-1.23+lift*(-1.12+.54*sin(t*2)),.13+lift*(2.39+.18*cos(3*t)),3.47-lift*(1.27+.37*cos(1.85*t)))
    body.rotation.set(-.27*dip,1.24+.98*sin(t*1.6),-.16*cos(4*t))
    const beat=.25+.4*sin(t*27)
    wings[0].rotation.z=-beat;wings[1].rotation.z=beat
  }
}

function dew(root){
  const drop=new T.Mesh(new T.SphereGeometry(1,8,6),stone(0xe2fffb,.87))
  root.add(drop)
  return (t,mode)=>{
    const u=(t+1.77)%3.85/3.85
    drop.visible=mode!=='snow'&&u<=.69
    const v=Math.max(0,(u-.43)/.26)
    drop.position.set(4.79-.28*v,2.33*(1-v*v),-.22+.45*v)
    drop.scale.setScalar(.084*Math.min(1,u*3.2))
    drop.scale.y*=1+v*1.31
  }
}

function spray(root){
  const particles=flecks(root,31,0xe2fffb,.82)
  return t=>particles((p,i,n)=>{
    const u=(i/n+t*(.9+.074*(i%7)))%1
    p.position.set((.92+.23*u)*sin(71*i),.085+u*(1-u)*(.62+.33*(i%4)),.54+.63*u+.11*cos(i*3))
    p.scale.setScalar(.055*sin(u*PI))
  })
}
function gauze(root,detail){
  // Thin low banks of mist leave the rock face and tall structures legible.
  const fog=flecks(root,14,0xf5f2d8,.076,new T.SphereGeometry(1,9,5))
  return t=>fog((p,i,n)=>{
    const u=(t*.062+i/n)%1,r=sin(PI*u)
    const high=detail==='mist'||detail==='gorge'
    p.position.set(-6+12*u,.24+(high?1.36:.12)+.14*sin(8*u+i),high?-1.9+.3*cos(i):1.9+.76*sin(i))
    p.scale.set((1.74+.48*cos(i))*r,.22*r,.46*r)
  })
}
function glimmer(root,detail){
  const fire=detail==='beacon'
  const lights=flecks(root,fire?17:21,fire?0xffb348:0xffef8a,.94)
  return (t,mode)=>{
    root.visible=mode!=='rain'&&mode!=='snow'&&(fire||mode==='night')
    lights((p,i,n)=>{
      const u=(t*.56+i/n)%1,a=t*.91+i*2.4
      if(fire)p.position.set(-5.22-.76*u+.16*cos(i*2.1+u*3),3.45+u*1.71,-1.18+sin(i)*.28)
      else p.position.set(-3.2+6.1*i/n+.43*sin(a),.57+.45*sin(a*.81)+.21*cos(i*.2),3.03+.91*cos(i*2)+.23*sin(a*.61))
      p.scale.setScalar(fire?.056*sin(u*PI):.038+.028*sin(a*1.81))
    })
  }
}
function floating(root,detail){
  const peach=detail==='petals'
  const leaves=flecks(root,peach?21:10,peach?0xffb5b2:0xd56327,1,new T.SphereGeometry(1,5,3))
  return t=>leaves((p,i,n)=>{
    const u=(t*.063+i/n)%1,r=(peach?.105:.17)*Math.min(1,9*u,9*(1-u))
    p.position.set(-4.84+u*8.28,.033+.009*cos(4*t+i),3.45+sin(i*3.86)*.89+.22*cos(12*u+i))
    p.rotation.set(.13*sin(t+i),i+t*.46,.12*cos(i-t))
    p.scale.set(r,.013,r*.61)
  })
}

// The footprints sit on the individual snowy caps of the stepping stones.
function trail(root){
  const steps=[[2.39,2.58],[1.49,2.27],[.9,1.61],[.72,.86],[1,.05]]
  const prints=flecks(root,5,0x789298,.53,new T.SphereGeometry(1,7,3))
  return t=>prints((p,i,n)=>{
    const s=Math.round(i*4/(n-1)),[x,z]=steps[s]
    p.position.set(x+(i%2?.112:-.112),.298,z)
    p.rotation.y=s<2?.88:.095
    p.scale.set(.085,.009,.183).multiplyScalar(Math.min(1,Math.max(0,t*2-s+.48)))
  })
}
function dust(root){
  const grit=flecks(root,19,0xffcc80,.53)
  return (t,mode)=>{
    root.visible=mode==='sun'
    grit((p,i,n)=>{
      const u=(t*.36+i/n)%1
      p.position.set(1.94-1.27*(i%3)-u*.86,.31+.13*sin(u*PI),2.86+.19*sin(i*3.6))
      p.scale.set(.18,.063,.095).multiplyScalar(sin(u*PI))
    })
  }
}
const effects={
  swallows:flight,egrets:flight,geese:flight,goose:flight,passGeese:flight,
  dragonfly:skimmer,dew,cascade:spray,mist:gauze,gorge:gauze,mooring:gauze,
  fireflies:glimmer,beacon:glimmer,petals:floating,steps:floating,footprints:trail,patrol:dust
}
export function setPoemEffect(root,parts,detail){
  if(parts.effect)parts.effect.group.visible=false
  parts.effect=null
  if(!effects[detail])return
  const cache=parts.effects??=new Map()
  if(!cache.has(detail)){
    const group=new T.Group()
    root.add(group)
    cache.set(detail,{group,update:effects[detail](group,detail)})
  }
  parts.effect=cache.get(detail)
  parts.effect.group.visible=true
}
