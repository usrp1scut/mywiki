import * as T from 'three'
import {setPoemEffect} from './poem-motion.js'

// The original GLBs have per-vertex pigments, shared by roofs, flowers and
// ground. Repaint only the selected family of colours, never the whole model.
// A copy of the original buffer lives only as long as its cached geometry.
function orchard(parts,key,air){
  if(parts.tinted===air.term)return
  parts.tinted=air.term
  const early=new T.Color(0xffb4af),lotus=new T.Color(0xff6483)
  const maple=new T.Color(air.term<16?0xe3a43e:air.term===16?0xe7873b:0xc3371d)
  const rice=new T.Color(air.season==='summer'?0x63ab53:0xc39d49)
  const gold=new T.Color(0xffc342),plum=new T.Color(0xd31b29),snow=new T.Color(0xfffdf6)
  const park=key==='overview'
  const names=park?['spring','summer','autumn','winter','dongli']:['A','B','C']
  for(const name of names)for(const mesh of parts[name]||[]){
    const place=park?name:key
    if(!['spring','summer','autumn','winter','dongli'].includes(place))continue
    const a=mesh.geometry.attributes.color
    if(!a||mesh.material.name.includes('/'))continue
    const saved=mesh.userData.unpainted??=a.clone()
    a.copyArray(saved.array)
    if(place===air.season||place==='dongli'&&air.inSeason){
      const color=new T.Color()
      for(let i=0;i<a.count;i++){
        color.fromBufferAttribute(saved,i)
        const {r,g,b}=color,leaf=g>r*1.03&&g>b*1.23
        const pink=r>g*1.35&&b>g*.8&&r>.33
        const amber=r>g*1.44&&g>b*1.8&&r>.22
        if(place==='spring'){
          if(pink)color.lerp(early,air.term===2?.73:.26)
          if(leaf)color.multiplyScalar(air.term<=3?.89:1.19)
        }else if(place==='summer'){
          if(pink)color.lerp(lotus,air.term<10?.12:.54)
          if(leaf)color.multiplyScalar(air.term===8?1.24:air.term>10?.82:1.06)
        }else if(place==='autumn'&&amber){
          color.lerp(maple,air.term===19?.61:.43)
        }else if(place==='dongli'){
          if(leaf)color.lerp(rice,.28)
          if(amber&&air.season==='autumn')color.lerp(gold,.42)
        }else if(place==='winter'){
          if(pink&&air.term<2)color.lerp(plum,.47)
          if(g>.43&&b>.47&&air.term!==20)color.lerp(snow,air.term===22||air.term===23?.54:.24)
        }
        a.setXYZ(i,color.r,color.g,color.b)
      }
    }
    a.needsUpdate=true
  }
}

export function seasonScene(key,root,parts,air,{hemi,rim,sun,lights,halos,luminous,water,baseWater}){
  orchard(parts,key,air)
  const {light,dim,mood,inSeason,term}=air
  parts.seasonEffect=air.effect
  const waterColor=water.material.uniforms.color.value
  water.position.y=inSeason&&(term===2||term===3)?.025:0
  // A lower roughness catches the sky on wet roof tiles by the peach stream.
  if(key==='spring'||key==='overview'){
    for(const tile of parts[key==='spring'?'A':'spring']||[]){
      const m=tile.material
      if(m.name.includes('/'))continue
      m.userData.dryRoughness??=m.roughness
      m.roughness=mood==='rain'?.43:m.userData.dryRoughness
    }
  }
  water.material.uniforms.ice.value=air.ice?.73:0
  water.material.uniforms.silver.value=mood==='night'&&air.hour===0?1:0
  if(mood==='sun'){
    if(dim||light==='amber'||light==='dawn'){
      sun.color.set(dim?0xffad66:0xffd495)
      hemi.intensity=dim?1.49:1.78
      rim.intensity=dim?1.24:.87
      if(baseWater!==undefined)waterColor.set(baseWater)
      waterColor.lerp(new T.Color(dim?0xd4ac89:0x9bc1a9),.34)
    }else if(light==='noon'){sun.intensity=2.28;hemi.intensity=2.12}
    else if(light==='afternoon')sun.color.set(0xffdea1)
    if(inSeason&&(term===14||term===15))sun.color.lerp(new T.Color(0xffac5b),.23)
  }
  if(air.ice)waterColor.lerp(new T.Color(mood==='night'?0x496f82:0xb5d6dd),.72)
  if(air.lamps&&mood!=='night'){
    for(const m of luminous)m.emissiveIntensity=Math.max(m.emissiveIntensity,1.12)
    for(const lamp of lights)if(lamp.intensity>0)lamp.intensity=Math.max(lamp.intensity,1.63)
    for(const halo of halos)if(halo.userData.active&&!halo.visible){
      halo.visible=true
      halo.material.opacity=.33
    }
  }
  if(key==='overview'){
    for(const name of ['spring','summer','autumn','winter','dongli']){
      for(const mesh of parts[name]||[]){
        if(!mesh.material.name.includes('/'))mesh.material.color.setScalar(name===air.season?1.22:1)
      }
    }
  }
  // Reuse the animated poem details, with at most one extra group per scene.
  const ambient=parts.ambient??={}
  let detail
  if(inSeason){
    if((term===4||term===5)&&(key==='spring'||key==='overview'))detail='swallows'
    if((term===6||term===7)&&(key==='spring'||key==='overview'))detail='petals'
    if((term===8||term===9)&&key==='summer')detail='dew'
    if(term>=10&&term<=13){
      if(mood==='night'&&key!=='dongli')detail='fireflies'
      else if(mood!=='night'&&(key==='summer'||key==='overview'))detail='dragonfly'
    }
    if((term===14||term===15||term===18||term===19)&&key==='autumn')detail='steps'
    if(term===17)detail='geese'
  }
  if(air.mist&&!detail)detail='mooring'
  if(light==='morning'&&mood==='sun'&&!detail&&key==='summer')detail='dew'
  if(air.hour===9&&mood==='sun'&&!detail)detail='geese'
  if(mood==='snow'||parts.detail===detail||parts.detail==='birds'&&detail==='geese')detail=null
  if(ambient.detail!==detail){
    ambient.detail=detail
    setPoemEffect(root,ambient,detail)
    if(ambient.effect){
      const g=ambient.effect.group
      g.position.set(0,0,0);g.scale.setScalar(1)
      if(key==='overview'){
        if(detail==='swallows'){g.scale.setScalar(.48);g.position.set(-2.5,-.7,.3)}
        if(detail==='dragonfly'){g.scale.setScalar(.55);g.position.set(3.53,0,1.53)}
        if(detail==='petals'){g.scale.setScalar(.52);g.position.set(-3.67,0,.65)}
      }
    }
  }
}
