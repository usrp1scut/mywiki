import {fieldLife} from './dongli-motion.js'
import {rig,vapor,rise} from './breeze.js'
import {resource} from './resources.js'
import * as T from 'three'
import {slots,toolTiles,toolKey} from './places.mjs'

// The carved faces are local canvas textures, kept on their pickable GLB sorts.
function character(o,n,print){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=160
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=n<18?'#17443a':'#fff2cf'
  ctx.textBaseline='middle';ctx.textAlign='center'
  ctx.font='bold 117px "Songti SC","Noto Serif SC",serif'
  ctx.fillText(print?.[n]??toolTiles[n][1],80,88)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const stamp=new T.Mesh(new T.PlaneGeometry(1.25,1.25),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  stamp.rotation.x=-Math.PI/2
  stamp.position.y=1.626
  o.add(stamp)
}

export async function unpackModel(bytes,loader,key,signal,print,landmarks){
  const glb=await (await resource(bytes,signal)).arrayBuffer()
  const root=(await loader.parseAsync(glb,'')).scene
  const luminous=[],pickable=[],parts={}
  let current
  const native={Bridge:'notes',Pavilion:'calc',Boat:'send'}
  root.traverse(o=>{
    if(!o.isMesh)return
    const name=o.material.name.split('/')[0]
    ;(parts[name]??=[]).push(o)
    const slot=/^([ABCD])(?:[A-Z]|$)/.exec(name)
    const sort=/^Sort(\d+)$/.exec(name)
    o.userData.area=native[name]||slots['ABCD'.indexOf(slot?.[1])]
    if(key==='overview'){
      if(name==='Wheel')parts.BWheel=[o]
      o.userData.area=name==='Wheel'?'delivery':Object.hasOwn(landmarks,name)?name:null
    }
    if(sort)o.userData.area=toolKey(toolTiles[+sort[1]][0])
    o.material.flatShading=true
    o.material.side=o.material.shadowSide=T.DoubleSide
    o.castShadow=o.receiveShadow=true
    if(o.material.name.includes('Glow')){
      o.material.emissive.set(0xe0490b);luminous.push(o.material)
    }
    if(o.material.name.endsWith('/Current')){
      // Project the moving highlights along the ledges and down the falls.
      const time=current={value:0}
      o.material.onBeforeCompile=shader=>{
        shader.uniforms.fallTime=time
        shader.vertexShader='varying vec3 stream;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\nstream=position;')
        shader.fragmentShader='varying vec3 stream; uniform float fallTime;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>',`#include <color_fragment>
          float lane=stream.x*31.+stream.z*.71;
          float streak=sin(lane+sin(lane*.31));
          float field=stream.y*7.-stream.z*3.2+fallTime*9.+streak*3.;
          float foam=smoothstep(.50,1.,sin(field)+.23*cos(field*1.94+lane));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.94,.98),.52*foam);
          totalEmissiveRadiance+=vec3(.021,.054,.064)*(.75+foam);`)
      }
    }
    if(o.userData.area)pickable.push(o)
  })
  rig(parts,key)
  if(current)parts.current=current
  if(key==='tools')toolTiles.forEach((_,i)=>character(parts['Sort'+i][0],i,print))
  if(key==='life'){
    const steam=vapor()
    root.add(steam)
    // Follow the spout in model space. The stream accelerates vertically as
    // it falls into the rear cup, with a slight taper towards the surface.
    const flow=new T.Group()
    const amber=new T.MeshBasicMaterial({color:0xe9b561,transparent:true,opacity:.88})
    for(let i=0;i<10;i++){
      const width=.045-i*.0018
      const segment=new T.Mesh(new T.CylinderGeometry(width-.0018,width,1,8),amber)
      flow.add(segment)
    }
    flow.visible=false
    root.add(flow);parts.flow=flow;parts.vapor=steam
  }
  if(key==='guanshan'){
    // Smoke curls away from the fire and thins into the paper sky.
    const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
      new T.MeshBasicMaterial({color:0x64473b,transparent:true,opacity:.068,depthWrite:false}),20)
    root.add(smoke)
    smoke.frustumCulled=false
    const puff=new T.Object3D()
    parts.scatter=time=>{
      const straight=parts.detail==='plume',wind=parts.detail==='banner'
      smoke.material.opacity=straight?.121:.068
      for(let i=0;i<smoke.count;i++){
        const age=(i/smoke.count+time*.19)%1
        const r=(.12+(straight?.106:.32)*age)*Math.sin(Math.PI*age)**.48
        puff.position.set(-5.22-(straight?.064:wind?1.42:.53)*age*age+.073*Math.sin(9*age-time),3.39+age*(straight?3.33:2.65),-1.18+.11*Math.cos(12*age))
        puff.scale.set(r,.31,r)
        puff.rotation.set(0,i,time*.34)
        puff.updateMatrix()
        smoke.setMatrixAt(i,puff.matrix)
      }
      smoke.instanceMatrix.needsUpdate=true
    }
  }
  if(key==='dongli'){
    const smoke=vapor()
    smoke.position.set(-.71,3.88,-1.73)
    smoke.scale.set(1.33,1.52,1.33)
    root.add(smoke)
    parts.life=fieldLife(root,parts)
    parts.scatter=t=>rise(smoke,t*(parts.detail==='chimney'||parts.dusk?.64:.4),false)
  }
  if(key==='spring'||key==='autumn'||key==='winter'){
    const plum=key==='winter',blossom=key==='spring'
    const drift=new T.InstancedMesh(new T.SphereGeometry(1,5,3),
      new T.MeshStandardMaterial({color:plum?0xc53b38:blossom?0xffb5ac:0xc45823}),plum?9:blossom?27:15)
    drift.frustumCulled=false
    root.add(drift)
    const transform=new T.Object3D()
    parts.scatter=time=>{
      const full=parts.detail==='blossom'||parts.detail==='maple'||parts.detail==='plum'
      drift.visible=!plum||full||parts.seasonEffect==='plum'
      if(!drift.visible)return
      drift.count=full||parts.seasonEffect==='petal'||parts.seasonEffect==='maple'||!parts.detail?drift.instanceMatrix.count:Math.ceil(drift.instanceMatrix.count*.42)
      for(let i=0;i<drift.count;i++){
        const age=(time*(.121+.009*(i%6))+i*.618)%1
        const x=plum?-3.89:i%4===0?4.6:-4.35,phase=i*2.43+time*1.18
        const y=4.14-4.3*age+Math.sin(phase*1.5)*.08
        const radius=(plum?.071:blossom?.095:.123)*Math.min(1,age*12,(1-age)*10)
        transform.position.set(x+Math.cos(phase)*.78+age*1.18,Math.max(.055,y),Math.sin(i*.71)+age*2.6)
        transform.rotation.set(phase,2*age+2*i,time*.74+i)
        transform.scale.set(radius,radius*.13,radius*.53)
        transform.updateMatrix()
        drift.setMatrixAt(i,transform.matrix)
      }
      drift.instanceMatrix.needsUpdate=true
    }
  }
  return {root,luminous,pickable,parts}
}
export function setLevels(parts,n){
  if(!parts.ACap)return
  for(let i=1;i<=7;i++)for(const item of parts['AFloor'+i])item.visible=i<=n
  const sum=1.185*(.89**n-.89**7)/.11
  for(const item of parts.ACap)item.position.y=-sum
}
export function tick(parts,t,hovered,dt,state,still,verseTime){
  parts.scatter?.(t)
  if(parts.current){
    if(parts.detail)parts.current.value+=still?0:dt*(parts.detail==='cascade'?1.51:parts.detail==='springWater'?1:.68)
    else parts.current.value=t
  }
  if(parts.BGateL)for(const side of ['BGateL','BGateR']){
    const gate=parts[side][0]
    const target=gate.userData.goal||0
    gate.position.x=still?target:T.MathUtils.damp(gate.position.x,target,5,dt)
  }
  if(parts.CPot){
    const pot=parts.CPot[0]
    parts.pour=still?1:Math.min(1,(parts.pour??1)+dt*.65)
    const f=Math.sin(Math.PI*parts.pour)
    pot.rotation.z=-f*.58
    pot.position.y=1.17+f*.87
    pot.position.x=-.878+f*.49
    parts.vapor.position.set(0,.85,0).applyQuaternion(pot.quaternion).add(pot.position)
    parts.flow.visible=f>.69
    if(parts.flow.visible){
      const lip=new T.Vector3(1.558,.625,0).applyQuaternion(pot.quaternion).add(pot.position)
      const delta=new T.Vector3(1.614,.967,1.956).sub(lip)
      const up=new T.Vector3(0,1,0)
      let a=lip
      parts.flow.children.forEach((mesh,i)=>{
        const t=(i+1)/10
        const b=new T.Vector3(t,t*t,t).multiply(delta).add(lip)
        mesh.position.lerpVectors(a,b,.5)
        mesh.scale.y=a.distanceTo(b)+.014
        mesh.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
        a=b
      })
    }
  }
  if(parts.BWheel&&!still)parts.BWheel[0].rotation.z-=(state?.speed??.245)*dt
  if(parts.ASphere)for(const o of parts.ASphere)o.rotation.y=.327*t
  if(parts.ACap&&parts.detail){
    // Follow the travelling sunlight along the five visible eaves.
    const climb=parts.detail==='climb'
    const floor=.52+Math.min(1,verseTime/3.5)*5.52
    for(let n=1;n<=5;n++){
      const glow=climb?.26*Math.max(0,1-Math.abs(n-floor)/1.33):0
      for(const mesh of parts['AFloor'+n]){
        if(!mesh.material.name.includes('Glow')&&hovered!=='notes')
          mesh.material.emissive.setRGB(glow,glow*.44,glow*.115)
      }
    }
  }
  if(parts.ACap)for(const i of [-1,1]){
    const mist=parts['Mist'+i][0]
    mist.position.x=.39*Math.sin(.45*t+i)
    mist.position.y=.09*Math.cos(.6*t+i)
    if(parts.detail==='clouds'||parts.detail==='climb')
      mist.position.y+=.74+.71*Math.sin(verseTime*.65-.93+i*.39)
  }
  if(parts.Sort0)toolTiles.forEach(([id],i)=>{
    const item=parts['Sort'+i][0]
    item.position.y=T.MathUtils.damp(item.position.y,(hovered===toolKey(id)||item.userData.raised) ? .24 : 0,15,still?1:dt)
  })
  if(parts.vapor)rise(parts.vapor,t,state?.hot)
}

// Mirror the playable 13 by 13 board on the original carved wooden surface.
function layStones(root,parts,moves){
  if(!parts.BStones)return
  for(const o of parts.BStones)o.visible=!moves
  if(!moves&&!parts.played)return
  if(!parts.played){
    const shell=new T.SphereGeometry(.14,14,8)
    parts.played=[0x172c2b,0xfff6df].map(color=>{
      const mesh=new T.InstancedMesh(shell,new T.MeshStandardMaterial({color,roughness:.5}),85)
      mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
      return mesh
    })
  }
  const transform=new T.Matrix4()
  for(const m of parts.played)m.count=0
  for(const [n,cell] of (moves||[]).entries()){
    transform.makeScale(1,.52,1).setPosition(.153+(cell%13-6)*.302,1.23,1.477+(Math.floor(cell/13)-6)*.285)
    const mesh=parts.played[n%2]
    mesh.setMatrixAt(mesh.count++,transform)
  }
  for(const m of parts.played)m.instanceMatrix.needsUpdate=true
}
export function setActivity(root,parts,state,levels){
  setLevels(parts,state?.floors||levels)
  layStones(root,parts,state?.moves)
  if(parts.Sort0)toolTiles.forEach(([id],i)=>{
    parts['Sort'+i][0].userData.raised=state?.tiles?.includes(id)
  })
  if(parts.CPot&&state?.pour)parts.pour=0
  if(parts.BGateL){
    for(const [side,sign] of [['BGateL',-1],['BGateR',1]]){
      parts[side][0].userData.goal=state?.open?sign*1.01:0
    }
  }
}
