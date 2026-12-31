import * as T from 'three'

// Bending is authored relative to the root of the grove. Sine/cosine weights
// give a travelling gust without touching the CPU position buffer each frame.
function bend(grove,flag,lotus=false){
  const g=grove.geometry,p=g.getAttribute('position')
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const curves=[0,Math.PI/2].map(offset=>{
    const data=new T.BufferAttribute(new Float32Array(p.count*3),3)
    for(let i=0;i<p.count;i++){
      if(flag){
        // Each flag is a separate strip. Its right edge stays on the pole.
        const d=max.x-p.getX(i),phase=offset+5.6*d
        data.setXYZ(i,0,.032*d*Math.cos(phase),.11*d*Math.sin(phase))
        continue
      }
      const h=(p.getY(i)-min.y)/(max.y-min.y)
      const phase=offset+.78*p.getX(i)+.44*h+.25*p.getZ(i)
      const gain=lotus?.87*h:h*h
      data.setXYZ(i,.165*gain*Math.sin(phase),.044*gain*Math.cos(phase+.7),.06*gain*Math.cos(phase))
    }
    return data
  })
  g.morphAttributes.position=curves
  g.morphTargetsRelative=true
  grove.updateMorphTargets()
}

export function rig(parts,key){
  const groups=Object.entries(parts)
  parts.lanterns=[]
  parts.reeds=[]
  for(const [name,meshes] of groups){
    const hanging=new Map()
    for(const mesh of meshes){
      const detail=mesh.material.name.split('/')[1]
      const flag=detail?.startsWith('Flag')
      const lotus=key==='summer'&&name==='A'
      if(detail==='Bamboo'||flag||lotus){
        bend(mesh,flag,lotus)
        parts.reeds.push(mesh)
      }
      if(!detail?.startsWith('Lantern'))continue
      if(!hanging.has(detail))hanging.set(detail,[])
      hanging.get(detail).push(mesh)
    }
    if(!hanging.size)continue
    const owner=meshes.find(o=>o.material.name===name)
    for(const lamp of hanging.values()){
      // Both metalwork and glow are in the owner's local coordinates.
      // Use the top of the cord as a common suspension point.
      const frame=lamp.find(o=>!o.material.name.endsWith('/Glow'))
      frame.geometry.computeBoundingBox()
      const box=frame.geometry.boundingBox,pivot=new T.Group()
      box.getCenter(pivot.position)
      pivot.position.y=box.max.y
      for(const o of lamp){
        meshes.splice(meshes.indexOf(o),1)
        o.position.copy(pivot.position).negate()
        pivot.add(o)
      }
      owner.add(pivot)
      parts.lanterns.push(pivot)
    }
  }
}

export function breeze(parts,t,rain){
  const d=parts.detail
  const wind=d==='banner'?1.72:d==='grove'||d==='bamboo'||d==='lotus'?1.48:d==='plume'?.42:1
  const gust=wind*((rain?1.2:.8)+.26*Math.sin(.88*t)+.15*Math.sin(1.42*t))
  const wave=t*1.93+.26*Math.sin(t*.84)
  for(const mesh of parts.reeds){
    mesh.morphTargetInfluences[0]=Math.cos(wave)*gust
    mesh.morphTargetInfluences[1]=Math.sin(wave)*gust
  }
  for(const lamp of parts.lanterns){
    const a=t*2.2+lamp.position.x*.29
    lamp.rotation.z=.126*gust*Math.sin(a)+.021*Math.sin(1.9*a)
    lamp.rotation.x=.067*gust*Math.sin(a*.91+.67)
  }
}

// A translucent ribbon widens, then disperses as the warm air rises.
const steps=22
export function vapor(){
  const group=new T.Group()
  for(let j=0;j<3;j++){
    const g=new T.PlaneGeometry(1,1,1,steps)
    const color=new T.BufferAttribute(new Float32Array((steps+1)*8),4)
    for(let i=0;i<color.count;i++){
      const f=Math.floor(i/2)/steps
      color.setXYZW(i,1,.96,.84,Math.sin(Math.PI*f)**.78*(1-.66*f))
    }
    g.setAttribute('color',color)
    const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
    mat.forceSinglePass=true
    const strand=new T.Mesh(g,mat)
    strand.frustumCulled=false
    group.add(strand)
  }
  return group
}
export function rise(group,t,hot){
  group.children.forEach((strand,j)=>{
    const p=strand.geometry.getAttribute('position'),phase=t*2.35+j*2.1
    strand.material.opacity=(hot?.82:.51)*(.87+.13*Math.cos(phase))
    for(let i=0;i<=steps;i++){
      const h=i/steps,a=h*8-phase
      const x=(j-1)*(.072+.11*h)+h*(.139*Math.sin(a)+.17*h*Math.sin(t*.96))
      const z=h*.152*Math.cos(a*.85)
      const y=h*((hot?1.67:1.21)+.11*Math.cos(phase))
      const wide=.014+h*.061
      p.setXYZ(i*2,x-wide,y,z+wide*.5)
      p.setXYZ(i*2+1,x+wide,y,z-wide*.5)
    }
    p.needsUpdate=true
  })
}
