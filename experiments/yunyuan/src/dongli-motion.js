import * as T from 'three'
import {light} from './budget.js'

// The coat of leaves moves from the stem tips. Field tools, earth and roots stay put.
function stems(mesh){
  const g=mesh.geometry,p=g.attributes.position
  const waves=[0,Math.PI/2].map(offset=>{
    const data=new T.BufferAttribute(new Float32Array(p.count*3),3)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
      if(z>1.99||y<.47)continue
      const h=Math.min(1,(y-.47)/.45),a=offset+x*.9+z*2.2
      data.setXYZ(i,.088*h*h*Math.sin(a),-.013*h*h*Math.cos(a),.024*h*h*Math.sin(a))
    }
    return data
  })
  g.morphAttributes.position=waves
  g.morphTargetsRelative=true
  mesh.updateMorphTargets()
}

// Folded wings are anchored at the spine; both the body and the flight path
// turn as the birds come in over the rear ridge.
export function flyer(root,color,insect=false){
  const group=new T.Group()
  const material=new T.MeshBasicMaterial({color,side:T.DoubleSide})
  const body=new T.Mesh(new T.OctahedronGeometry(1),material)
  body.scale.set(.033,.04,insect?.09:.22)
  group.add(body)
  const wing=new T.BufferGeometry()
  const outline=insect?[0,0,.065,.19,.03,.13,.14,0,-.09,0,0,.065,.14,0,-.09,.019,0,-.08]:
    [0,0,.124,.31,.045,.026,.22,0,-.12,0,0,.124,.22,0,-.12,0,0,-.071,.31,.045,.026,.61,0,-.144,.22,0,-.12]
  wing.setAttribute('position',new T.Float32BufferAttribute(outline,3))
  const wings=[-1,1].map(sign=>{
    const part=new T.Mesh(wing,material)
    part.scale.x=sign;group.add(part)
    return part
  })
  root.add(group)
  return {group,beat(a){wings[0].rotation.z=-a;wings[1].rotation.z=a}}
}

export function fieldLife(root,parts){
  const beans=parts.C.find(o=>o.material.name==='C')
  if(beans)stems(beans)
  const butterfly=flyer(root,0xffdc77,true)
  const flock=Array.from({length:light?3:5},()=>flyer(root,0x3d4941))
  const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(.034,0),new T.MeshBasicMaterial({color:0xffec9d}),light?6:13)
  sparks.frustumCulled=false
  root.add(sparks)
  const point=new T.Object3D()
  return (time,detail,still,mode)=>{
    const t=still?0:time
    if(beans){
      const gain=still?0:detail==='beans'?1.18:.4
      beans.morphTargetInfluences[0]=gain*Math.sin(t*1.75)
      beans.morphTargetInfluences[1]=gain*Math.cos(t*1.75)
    }
    butterfly.group.visible=detail==='butterfly'&&mode==='sun'
    if(butterfly.group.visible){
      const a=t*.93
      butterfly.group.position.set(-1.4+1.1*Math.sin(a),1.38+.26*Math.sin(2.6*a)+.09*Math.sin(7*a),2.7+.44*Math.sin(a*2))
      butterfly.group.rotation.y=Math.atan2(1.1*Math.cos(a),.88*Math.cos(2*a))
      butterfly.beat(.6+.58*Math.sin(t*17))
    }
    for(const [i,bird] of flock.entries()){
      bird.group.visible=detail==='birds'&&mode==='sun'
      if(!bird.group.visible)continue
      const f=((t+3)/13+i*.047)%1
      bird.group.scale.setScalar((.49+.11*Math.cos(i*6.9))*Math.min(1,f*9,(1-f)*10))
      bird.group.position.set(-6.5+12*f,5.19-.11*i+.34*Math.sin(4*f+i),-3.8+2.3*f-.48*i)
      bird.group.rotation.y=1.36
      bird.beat(.08+Math.sin(6.1*t+i)*.49)
    }
    sparks.visible=mode==='night'
    if(sparks.visible){
      for(let i=0;i<sparks.count;i++){
        const a=t*.82+i*4.7
        point.position.set(-5.6+(i%5)*.77+.28*Math.cos(a),.93+.24*Math.cos(a*.78),-.7+(i%4)*.87+.2*Math.sin(a))
        point.scale.setScalar(.58+.48*Math.sin(a*1.4))
        point.updateMatrix()
        sparks.setMatrixAt(i,point.matrix)
      }
      sparks.instanceMatrix.needsUpdate=true
    }
  }
}
