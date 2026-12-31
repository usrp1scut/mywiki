import {seasonScene} from './season-motion.js'
import {setPoemEffect} from './poem-motion.js'
import {breeze} from './breeze.js'
import {budget,scale,light} from './budget.js'
import {views,landmarks as originalLandmarks,slots} from './places.mjs'
import {unpackModel,setLevels,tick,setActivity} from './exhibits.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Reflector} from 'three/addons/objects/Reflector.js'

const V=(...a)=>new T.Vector3(...a)
const moods={
  sun:   [0xfff8e7,2.01,0xffefcf,2.04,0x82c5be,0x6b827a],
  rain:  [0xd6eef4,1.74,0xe9ffff,1.25,0x508b8c,0x465a60],
  snow:  [0xf1fcff,2.16,0xfff7ec,1.72,0x87b6bf,0x66888e],
  night: [0x82aadc,1.04,0x96d7fe,.86,0x124358,0x1a3046]
}
const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,t))
function glowTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
  for(const [s,a] of [[0,1],[.1,.82],[.28,.35],[.59,.09],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  return new T.CanvasTexture(canvas)
}
function river(){
  const shader={
    name:'Bridge water',
    uniforms:{...Reflector.ReflectorShader.uniforms,ice:{value:0},silver:{value:0},t:{value:0},shade:{value:1},splash:{value:V(0,0,-10)},rain:{value:0},wake:{value:new T.Vector3()}},
    vertexShader:`
      uniform mat4 textureMatrix;
      varying vec4 projected;
      varying vec2 plane;
      void main(){
        projected=textureMatrix*vec4(position,1.);
        plane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform vec3 color;
      uniform float t,shade,ice,silver;
      uniform vec3 wake,splash;
      uniform float rain;
      varying vec4 projected;
      varying vec2 plane;
      void main(){
        // CircleGeometry is already scaled to world metres.
        vec2 p=plane;
        vec2 hull=p-wake.xy;
        float d=length(hull*vec2(.78,1.24));
        float w=sin(p.y*15.+1.16*t+sin(2.68*p.x+t*.7)*.82)+.45*cos(p.x*3.-t*.6+p.y*9.);
        float ring=wake.z*sin(16.*d-2.*t)*(1.-smoothstep(.7,2.42,d))*.4;
        vec2 tap=p-splash.xy;
        float age=t-splash.z;
        float r=length(tap);
        float ridge=r-age*1.53;
        float crest=(1.-smoothstep(.35,2.18,age))*exp(-8.*ridge*ridge);
        float pulse=crest*cos(ridge*22.);
        // Cool, short rain rings catch the light between the larger swells.
        float shower=0.;
        if(rain>.5){
          vec2 tile=p*.68;
          float seed=dot(floor(tile),vec2(47.31,19.63));
          vec3 jitter=fract(sin(vec3(seed,seed+5.,seed+9.))*443.71);
          float cycle=fract(t*1.14+jitter.z);
          float drop=length(fract(tile)-.5+(jitter.xy-.5)*.35)-cycle*.295;
          shower=(1.-smoothstep(.003,.024,abs(drop)))*(1.-cycle)*.48;
        }
        w*=1.-ice;
        vec2 distortion=vec2(.00092*w,.0039*(w+ring+shower))+
          .008*pulse*tap/max(r,.01);
        vec2 uv=projected.xy/projected.w+distortion;
        vec2 blur=vec2(.0017,.0035);
        vec4 ref=.5*texture2D(tDiffuse,uv)+.25*(texture2D(tDiffuse,uv-blur)+texture2D(tDiffuse,uv+blur));
        float intensity=(.37-.151*shade)*(1.-.85*smoothstep(.73,1.,length(p/vec2(8.25,5.65))));
        float glint=smoothstep(1.36,1.6,w+ring)*.037;
        float under=smoothstep(.0,4.1,abs(p.y+.24));
        vec2 offset=hull*vec2(.871,2.41);
        float shadow=.34*wake.z*exp(-dot(offset,offset));
        vec2 banks=vec2((abs(p.x)-5.28)*.45,p.y*.32);
        shadow+=.24*(1.-smoothstep(.84,1.31,length(banks)));
        shadow+=.12*exp(-.62*p.y*p.y);
        vec3 jade=color*(.59+under*.29+sin(p.x*.88+t*.37)*.032+w*.008);
        vec3 result=mix(jade,ref.rgb,intensity*ref.a)*(1.-shadow)+vec3(glint*shade);
        result+=vec3(.72,.91,.83)*(max(pulse,0.)*.26+shower*.125)*(.32+.68*shade);
        result*=1.-.15*max(-pulse,0.);
        result+=vec3(.48,.64,.72)*silver*glint*5.*exp(-.46*pow(abs(p.x-2.85),2.));
        result=mix(result,vec3(.56,.73,.76)*(.25+.64*shade),ice*smoothstep(.25,1.,length(p/vec2(8.25,5.65)))*.81);
        gl_FragColor=vec4(result,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }
  const mesh=new Reflector(new T.CircleGeometry(1,96),{textureWidth:budget.mirror,textureHeight:budget.mirror*.75,multisample:0,clipBias:.001,shader})
  // Bake the non-uniform scale, so the reflected camera retains the surface normal.
  mesh.geometry.scale(8.237,5.646,1)
  mesh.rotation.x=-Math.PI/2
  return mesh
}
function release(root){
  root.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    o.geometry?.dispose()
    o.material?.map?.dispose()
    o.material?.dispose()
  })
}

export async function startScene(host,source,callbacks,signal){
  const places=callbacks.places||views
  const landmarks=callbacks.landmarks||originalLandmarks
  const renderer=new T.WebGLRenderer({antialias:!light,alpha:true,powerPreference:light?'low-power':'default'})
  const canvas=renderer.domElement
  const vec=V(),ray=new T.Raycaster()
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.22,650)
  const cache=new Map(),loader=new GLTFLoader()
  let key=callbacks.place(),ticket=0,hovered,levels=5,pending
  // The cache owns only finished models. Cancel a superseded transfer, and
  // release a stale parse even when GLTFLoader couldn't stop mid-decode.
  async function landscape(name,signal){
    const cached=cache.get(name)
    if(cached)return cached
    const model=await unpackModel(source(name),loader,name,signal,callbacks.print,landmarks)
    if(signal.aborted){
      release(model.root)
      signal.throwIfAborted()
    }
    return model
  }
  function retain(name,model){
    cache.delete(name)
    cache.set(name,model)
    if(cache.size<=budget.models)return
    const oldest=cache.keys().next().value
    release(cache.get(oldest).root)
    cache.delete(oldest)
  }
  try{retain(key,await landscape(key,signal))}
  catch(err){renderer.dispose();throw err}
  let {root,luminous,pickable,parts}=cache.get(key)
  let boats=parts.Boat||[]
  setLevels(parts,levels)
  scene.add(root)
  renderer.setClearColor(0x000000,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  renderer.toneMapping=T.LinearToneMapping
  renderer.toneMappingExposure=1.0
  canvas.tabIndex=-1
  canvas.setAttribute('aria-label',(callbacks.title?.(key)??places[key].title)+'三维园林，拖动旋转，双指或滚轮缩放')
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight()
  sun.position.set(-7,14,8)
  sun.castShadow=true
  const shadow=sun.shadow
  shadow.mapSize.set(budget.shadow,budget.shadow)
  Object.assign(shadow.camera,{left:-9,right:9,top:8,bottom:-8,far:40,near:.5})
  shadow.camera.updateProjectionMatrix()
  shadow.bias=-.00019;shadow.normalBias=.026;shadow.radius=2
  const rim=new T.DirectionalLight(0xffcb8a,.52);rim.position.set(4,6,-9)
  scene.add(hemi,sun,rim)
  const water=river()
  if(light||!renderer.extensions.has('EXT_color_buffer_float')){
    water.getRenderTarget().texture.type=T.UnsignedByteType
  }
  scene.add(water)
  const glow=glowTexture()
  const lights=[],halos=[]
  // Allocate a fixed light count so a scene change never recompiles the materials.
  for(let i=0;i<5;i++){
    if(i<4){
      const light=new T.PointLight(0xff9e3e,0,4.9,1.37)
      lights.push(light);scene.add(light)
    }
    const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff8922,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    sprite.scale.setScalar(1.6);scene.add(sprite);halos.push(sprite)
  }
  const seeds=Array.from({length:budget.particles},()=>[Math.random()*17-8.5,Math.random()*10,Math.random()*10-5,Math.random()])
  const drops=new T.BufferGeometry()
  const coords=new T.BufferAttribute(new Float32Array(seeds.length*3),3)
  drops.setAttribute('position',coords)
  const weather=new T.Points(drops,new T.PointsMaterial({transparent:true,depthWrite:false}))
  weather.frustumCulled=false;scene.add(weather)
  let packet,path,trail,travel=null
  function ensurePacket(){
    if(packet)return
    // A lit letter travels from the pine, over the crown and towards the pavilion.
    packet=new T.Group()
    path=new T.CatmullRomCurve3([V(-4.58,1.18,0),V(-3,1.81,0),V(0,2.92,0),V(3,1.81,0),V(4.98,1.82,-1.18)])
    const bead=new T.Mesh(new T.OctahedronGeometry(.168),new T.MeshBasicMaterial({color:0xffed9b}))
    const aura=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff9e16,blending:T.AdditiveBlending,depthWrite:false}))
    aura.scale.setScalar(1.3);packet.add(bead,aura)
    trail=new T.Mesh(new T.TubeGeometry(path,72,.027,6,false),new T.MeshBasicMaterial({color:0xffae24,transparent:true,opacity:.88}))
    trail.visible=packet.visible=false;scene.add(trail,packet)
  }
  const ctrl=new OrbitControls(cam,canvas)
  ctrl.enablePan=false;ctrl.enableDamping=true;ctrl.dampingFactor=.095
  ctrl.minPolarAngle=.42;ctrl.maxPolarAngle=1.35;ctrl.zoomSpeed=.73
  ctrl.autoRotateSpeed=.72
  const baseTarget=V(0,places[key].height||.82,0),homeDir=V()
  const pins=slots.map(name=>({name,p:V(),el:document.querySelector('[data-pin="'+name+'"]')}))
  let width,height,dist,frameRect,frame=0,last=-1,dirty=true,activeMotion=0,wasCloseup=false,phase=0,mode='sun',paused=false,ended=false,move=null,drag=null
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let activity=null,drift=0,recital=null,verseTime=0,skiff=0
  let panel=false,rotation=false,selected=null
  const bounds=document.querySelector('#frame')
  const marker=document.querySelector('#landmark')
  function landmarkPosition(name,top=false){
    const [,point,h]=landmarks[name]
    vec.set(...point)
    if(top)vec.y=h
    if(name==='weekly')vec.x=parts.weekly[0].position.x
    return vec
  }
  function positionMarker(){
    if(marker.hidden||!landmarks[hovered])return
    const v=landmarkPosition(hovered,true).project(cam)
    const x=(v.x+1)*width*.5,y=(1-v.y)*height*.5
    const inset=Math.min(114,width/2)
    marker.style.transform='translate3d('+Math.max(inset,Math.min(width-inset,x))+'px,'+
      Math.max(114,Math.min(height-96,y-10))+'px,0) translate(-50%,-100%)'
  }
  const reflect=water.onBeforeRender
  let mirrorUpdate=-Infinity,reflectionDirty=true
  ctrl.addEventListener('change',()=>{reflectionDirty=true})
  water.onBeforeRender=function(...args){
    if(reflectionDirty||performance.now()-mirrorUpdate>budget.interval){
      reflect.apply(this,args)
      mirrorUpdate=performance.now();reflectionDirty=false
    }
  }
  function layout(){
    const old=dist?cam.position.distanceTo(ctrl.target)/dist:1
    const box=bounds.getBoundingClientRect()
    // The observer also fires once immediately after mount, at identical size.
    if(width!==innerWidth||height!==innerHeight||box.width!==frameRect?.width||box.height!==frameRect?.height)recital=null
    frameRect=box
    width=innerWidth;height=innerHeight
    const ratio=width/height
    cam.aspect=ratio
    const atHome=!dist||(Math.abs(old-1)<.025&&cam.position.clone().sub(ctrl.target).normalize().dot(homeDir)>.999)
    const overview=key==='overview'
    homeDir.set(overview?1.78:key==='tools'?2:6,
      overview&&ratio<1.05?22:places[key].pitch||(ratio<.84?18:12.9),24).normalize()
    // Frame the model in the space left by the live search pane. The canvas and
    // picking rays share viewport coordinates, including during the transition.
    const span=ratio<1.05?18.1:ratio<1.35?22.6:23.6
    const horizontal=overview?(ratio<1.05?17.3:22.1):span*(ratio<1.05?1:.908)
    const vertical=overview?(height<535?15.9:height<770?13.9:12.87):(height<620?14.6:12.55)*(ratio<1.05?.93:.976)
    dist=Math.max(horizontal*height/Math.max(box.width,80),vertical*height/Math.max(box.height,64))/(2*Math.tan(cam.fov*Math.PI/360))
    ctrl.minDistance=dist*.36;ctrl.maxDistance=dist*1.35
    if(atHome)cam.position.copy(homeDir).multiplyScalar(dist).add(baseTarget)
    else cam.position.sub(ctrl.target).normalize().multiplyScalar(dist*old).add(ctrl.target)
    const ratioLimit=scale(width,height)
    if(renderer.getPixelRatio()!==ratioLimit)renderer.setPixelRatio(ratioLimit)
    if(canvas.clientWidth!==width||canvas.clientHeight!==height)renderer.setSize(width,height)
    cam.setViewOffset(width,height,width/2-box.left-box.width/2,height/2-box.top-box.height/2,width,height)
    move=null;reflectionDirty=true;dirty=true
  }
  // Keep badge placement independent of the render loop's layout writes.
  const badges=new ResizeObserver(entries=>{
    for(const entry of entries){
      const pin=pins.find(b=>b.el.firstChild===entry.target)
      pin.half=entry.borderBoxSize[0].inlineSize/2+8
    }
    dirty=true
  })
  for(const pin of pins)badges.observe(pin.el.firstChild)
  const observer=new ResizeObserver(layout)
  observer.observe(bounds)
  ctrl.target.copy(baseTarget);cam.position.copy(homeDir).add(baseTarget)
  layout()
  function go(to,zoom,dir=homeDir,duration=390){
    recital=null
    move={duration,from:cam.position.clone(),focus:ctrl.target.clone(),end:dir.clone().multiplyScalar(zoom*dist).add(to),to,time:performance.now()}
    dirty=true
  }
  // One slow excursion from the reader's current angle, then precisely back.
  // Use render time, so reading a poem or switching tabs pauses the camera.
  function recite(cue){
    if(key==='overview')return
    parts.detail=cue?.detail
    parts.hour=cue?.light
    if(key!=='dongli')setPoemEffect(root,parts,parts.detail)
    verseTime=0
    theme(mode)
    // A poem chosen in the reading room can change the garden while its
    // animation is paused. Paint the new scenery once behind the paper.
    if(paused){dirty=true;draw(performance.now(),true)}
    // If the reader pages through poems quickly, return to the same origin
    // instead of accumulating zoom or angle from every interrupted excursion.
    const home=recital?.position&&recital
    recital=null
    if(!cue||reduce.matches||rotation||touches.size)return
    recital={cue,home,elapsed:0,duration:4.8}
  }
  function glance(delta){
    const r=recital
    if(!r.position){
      r.position=r.home?.position||cam.position.clone()
      r.target=r.home?.target||ctrl.target.clone()
      r.home=null
      r.start=cam.position.clone();r.from=ctrl.target.clone()
      const offset=r.position.clone().sub(r.target)
      const ratio=offset.length()/dist
      if(ratio<.82){recital=null;return}
      r.focus=V(...r.cue.focus)
      const small=width/height<1.35||light
      // Leave a strip of paper between the water, vertical toolbar and dock.
      const field=key==='dongli',bound=field?(small?1:1.6):small?.57:.94
      r.focus.x=T.MathUtils.clamp(r.focus.x,-bound,bound)
      r.focus.y=T.MathUtils.clamp(r.focus.y,.76,2.15)
      r.focus.z=T.MathUtils.clamp(r.focus.z,field?-1.3:-.68,2.4)
      const angle=new T.Spherical().setFromVector3(offset)
      angle.theta+=r.cue.arc*(small?.82:1)
      angle.phi=T.MathUtils.clamp(angle.phi-(r.cue.tilt||0)*(small?.72:1),ctrl.minPolarAngle,ctrl.maxPolarAngle)
      const zoom=field?(small?.956:.923):small?.98:r.focus.y>2?.968:.949
      r.offset=offset.setFromSpherical(angle).multiplyScalar(zoom)
      r.focus.lerp(r.target,.63)
      r.offset.add(r.focus)
    }
    r.elapsed+=delta
    const progress=Math.min(1,r.elapsed/r.duration)
    const f=Math.sin(Math.PI*progress)**2
    ctrl.target.lerpVectors(progress<.5?r.from:r.target,r.focus,f)
    cam.position.lerpVectors(progress<.5?r.start:r.position,r.offset,f)
    if(progress===1)recital=null
  }
  function theme(name){
    const [a,b,c,d,e,f]=moods[name]
    mode=name;reflectionDirty=true
    hemi.color.set(a);hemi.groundColor.set(f);hemi.intensity=b
    sun.color.set(c);sun.intensity=d
    rim.intensity=mode==='night'?.22:.52
    water.material.uniforms.color.value.set(e)
    water.material.uniforms.rain.value=name==='rain'&&!reduce.matches?1:0
    water.material.uniforms.shade.value=name==='night'?.18:.93
    for(const mat of luminous)mat.emissiveIntensity=mode==='night'?1.41:.19
    const setup=places[key]
    for(const [i,light] of lights.entries()){
      const pos=setup.lights[i]
      if(pos)light.position.set(...pos)
      light.intensity=pos?(mode==='night'?4.2:.04):0
    }
    for(const [i,halo] of halos.entries()){
      const pos=(setup.halos||setup.lights)[i]
      halo.userData.active=!!pos
      halo.visible=!!pos&&mode==='night'
      if(pos)halo.position.set(...pos)
      halo.material.opacity=.59
    }
    if(key==='dongli'){
      const warm=['birds','wine'].includes(parts.detail)
      if(mode==='sun'&&(warm||parts.detail==='chimney')){
        sun.color.set(warm?0xffbf73:0xffdb9d)
        rim.intensity=warm?1.04:.7
        hemi.intensity=warm?1.56:1.85
        water.material.uniforms.color.value.set(warm?0x93ad98:0x82b4ad)
        if(warm){
          for(const mat of luminous)mat.emissiveIntensity=.83
          lights[0].intensity=1.8
          if(parts.detail==='wine'){
            lights[2].position.set(4.32,2.13,1.88)
            lights[2].intensity=1.65
            halos[2].position.set(4.32,2.13,1.88)
            halos[2].userData.active=true
          }
        }
      }
    }
    const {detail,hour}=parts
    if(key!=='dongli'&&mode==='sun'){
      if(hour==='amber'||hour==='sunset'||hour==='storm'||hour==='dawn'){
        const late=hour==='sunset'||hour==='storm'
        sun.color.set(late?0xffbe7c:0xffdeaa)
        hemi.intensity=late?1.56:1.85
        rim.intensity=late?.96:.73
        water.material.uniforms.color.value.set(late?0x92a89a:0x89bab3)
        if(late)for(const mat of luminous)mat.emissiveIntensity=.86
      }
    }
    if(mode==='snow'&&hour==='snowDusk'){
      hemi.color.set(0xc2dbf0);hemi.intensity=1.46
      sun.color.set(0xbcd5eb);sun.intensity=1.35
      water.material.uniforms.color.value.set(0x608690)
    }
    const warmth=detail==='beacon'||detail==='watch'||detail==='hearth'||detail==='footprints'||detail==='bell'
    if(warmth||detail==='flurry'&&hour==='snowDusk'){
      const i=detail==='watch'?3:0
      const lit=mode==='night'||mode==='snow'&&hour==='snowDusk'||detail==='beacon'
      if(lit){
        lights[i].intensity=5.1
        halos[i].visible=true
        halos[i].material.opacity=.68
        for(const mat of luminous)mat.emissiveIntensity=1.46
      }
    }
    const air=callbacks.air?.()
    if(air&&air.place===key){
      parts.dusk=air.dim
      seasonScene(key,root,parts,air,{hemi,rim,sun,lights,halos,luminous,water,baseWater:e})
    }
    weather.visible=mode!=='sun'
    weather.material.color.set(mode==='night'?0xffda7c:0xf3faff)
    weather.material.size=mode==='rain'?.042:mode==='snow'?.072:.045
    weather.material.opacity=mode==='rain'?.65:.91
    drops.setDrawRange(0,mode==='night'?39:seeds.length)
    dirty=true
  }
  function hit(e,dx=0,dy=0){
    ray.setFromCamera({x:(e.clientX+dx)/width*2-1,y:1-(e.clientY+dy)/height*2},cam)
    return ray.intersectObjects(pickable,false).find(hit=>hit.object.visible)?.object.userData.area
  }
  function pick(e){
    const exact=hit(e)
    if(exact)return exact
    // A few pixels between petals or bean leaves should still hit the plant.
    // Keep hover and click in sync, with the wider finger margin on touch.
    const touch=e.pointerType==='touch'
    if(!touch&&key!=='dongli')return
    const radius=touch?10:5,steps=touch?8:4
    for(let i=0;i<steps;i++){
      const a=i*2*Math.PI/steps
      const near=hit(e,radius*Math.cos(a),radius*Math.sin(a))
      if(near&&(touch||near==='notes'||near==='send'))return near
    }
  }
  const abort=new AbortController(),on=(o,n,f)=>o.addEventListener(n,f,{signal:abort.signal})
  const touches=new Set()
  function ripple(e){
    if(reduce.matches||panel)return
    ray.setFromCamera({x:e.clientX/width*2-1,y:1-e.clientY/height*2},cam)
    const surface=ray.intersectObject(water,false)[0]
    if(!surface)return
    const front=ray.intersectObject(root,true).find(h=>h.object.visible)
    if(front&&front.distance<surface.distance-.002)return
    water.material.uniforms.splash.value.set(surface.point.x,-surface.point.z,phase)
  }
  let picked=null
  on(canvas,'pointerdown',e=>{
    picked=null
    touches.add(e.pointerId);move=recital=null
    drag=touches.size===1&&e.button===0?[e.clientX,e.clientY]:null
  })
  on(canvas,'pointermove',e=>{
    if(drag&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)>6)drag=null
    if(e.pointerType==='mouse'&&!e.buttons&&!callbacks.quiet?.()){
      const area=pick(e)
      if(hovered!==area&&!panel){hovered=area;lightSelection()}
      callbacks.tooltip(area,e)
      canvas.style.cursor=area&&!panel?'pointer':'grab'
      for(const {el,name} of pins)el.classList.toggle('hovered',!panel&&area===name)
    }
  })
  on(canvas,'pointerleave',()=>{if(hovered!==null){hovered=null;lightSelection()}callbacks.tooltip();for(const {el} of pins)el.classList.remove('hovered')})
  on(canvas,'pointercancel',e=>{drag=null;touches.delete(e.pointerId)})
  on(canvas,'pointerup',e=>{
    touches.delete(e.pointerId)
    activeMotion=performance.now()+550
    if(drag&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<6){
      const which=pick(e)
      // In search mode the highlighted result badge is the only active target.
      if(which&&!panel)picked=which
      else if(!which)ripple(e)
    }
    drag=null
  })
  on(canvas,'wheel',()=>{activeMotion=performance.now()+550},{passive:true})
  // On touch the browser dispatches a compatibility click after pointerup.
  // Open once on click so it cannot retarget a freshly revealed sheet control.
  on(canvas,'click',()=>{
    const area=picked
    picked=null
    if(area&&!panel&&!callbacks.quiet?.())callbacks.open(area)
  })
  on(canvas,'webglcontextlost',e=>{e.preventDefault();paused=true;callbacks.fail()})
  on(window,'resize',layout)
  ctrl.addEventListener('start',()=>{move=recital=null;dirty=true})
  ctrl.addEventListener('change',()=>{if(reduce.matches||paused)dirty=true})
  function resume(){
    cancelAnimationFrame(frame)
    last=-1;dirty=true
    if(!document.hidden&&!ended&&!paused)frame=requestAnimationFrame(draw)
  }
  on(document,'visibilitychange',resume)
  on(reduce,'change',()=>{
    water.material.uniforms.splash.value.z=-10
    recital=null;theme(mode);resume()
  })
  function draw(now,single=false){
    if(ended||document.hidden||(paused&&!single))return
    if(!single)frame=requestAnimationFrame(draw)
    const still=reduce.matches||single
    const smooth=!!(move||travel||touches.size||(!light&&(recital||rotation||now<activeMotion)))
    if(!single&&!dirty&&!smooth&&last>=0&&now-last<(still?Infinity:budget.idle))return
    dirty=false
    const delta=last<0?0:Math.min(.08,(now-last)/1000);last=now
    if(!still)phase+=delta
    if(move){
      const f=still?1:ease((now-move.time)/move.duration)
      cam.position.lerpVectors(move.from,move.end,f);ctrl.target.lerpVectors(move.focus,move.to,f)
      if(f>=1)move=null
    }
    if(recital&&!move&&!still)glance(delta)
    const detail=parts.detail
    if(!still&&detail)verseTime+=delta
    const t=still?2.5:verseTime
    parts.effect?.update(t,mode)
    parts.ambient?.effect?.update(still?2.5:phase,mode)
    if(parts.life){
      parts.life(verseTime,parts.detail,still,mode)
      if(!still&&parts.detail==='water'&&mode!=='snow'&&verseTime>1&&verseTime<1.12&&phase-water.material.uniforms.splash.value.z>2){
        water.material.uniforms.splash.value.set(1.52,-4.9,phase)
      }
    }
    if((detail||parts.ambient?.detail)&&!still&&mode!=='snow'){
      // Use the same water displacement as a tap. Never overwrite a fresh tap.
      const hit=water.material.uniforms.splash.value
      const contact=(x,z,age)=>{
        if(age>=0&&age<.11&&phase-hit.z>2.18)hit.set(x,-z,phase)
      }
      if(detail==='dragonfly'&&mode==='sun')contact(-1.27,3.44,t%6.8-2.26)
      if(detail==='dew')contact(4.51,.23,t%3.85-.885)
      if(detail==='springWater'||detail==='cascade')contact(.03,1.05,t%4-.89)
      if(detail==='arch'||detail==='crossing')contact(-1.59,1.57,t%5-1.42)
      if(detail==='bell')contact(-.48,3.7,t%4-1.25)
      if(detail==='petals'||detail==='lotus')contact(-.69,3.9,t%5-1.39)
      if(detail==='ford')contact(-2.49,2.51,t%5-1.14)
      if(detail==='wake'||detail==='sail')contact(-3.44+drift,1.29,t%4.8-1.26)
      if(detail==='skiff')contact(-.59+skiff,3.14,t%4.8-1.37)
      const amb=key!=='overview'&&parts.ambient?.detail
      if(amb==='dragonfly'&&mode==='sun')contact(-1.27,3.44,phase%6.8-2.26)
      if(amb==='dew')contact(4.51,.23,phase%3.85-.885)
      if(amb==='petals')contact(-.69,3.9,phase%5-1.39)
    }
    ctrl.autoRotate=rotation&&!panel&&!move&&!still&&!travel
    ctrl.update(delta)
    const closeup=!recital&&cam.position.distanceTo(ctrl.target)<dist*.94
    if(closeup!==wasCloseup){wasCloseup=closeup;document.body.classList.toggle('closeup',closeup)}
    tick(parts,phase,hovered,delta,activity,still,t)
    breeze(parts,phase,mode==='rain')
    if(boats.length){
      const to=detail==='skiff'?1.37*ease(t/4.8):0
      skiff=still?0:T.MathUtils.damp(skiff,to,3,delta)
    }
    for(const o of boats){
      o.position.y=.025*Math.sin(phase*1.65)
      o.rotation.z=.028*Math.cos(phase*1.2)
      o.position.x=.56+skiff+.19*Math.sin(.44*phase)
    }
    if(key==='overview'){
      for(const sail of parts.weekly){
        sail.position.x=-.33+.129*Math.sin(.38*phase)
        sail.position.y=.018*Math.sin(phase)
        sail.rotation.z=.026*Math.sin(.84*phase)
      }
      positionMarker()
    }
    if(key==='weekly'){
      const offset=activity?.voyage??(detail==='sail'?.63*ease(t/4.35):detail==='shore'?-.49:0)
      drift=still?(activity?.voyage??0):T.MathUtils.damp(drift,offset,4,delta)
      const travelX=drift+(detail==='sail'?.124:.26)*Math.sin(.41*phase)
      for(const ship of parts.A){
        ship.position.x=-.763+travelX
        ship.position.y=.033*Math.sin(1.09*phase)
        ship.rotation.z=.017*Math.sin(.93*phase)
      }
      lights[0].position.x=halos[0].position.x=places.weekly.lights[0][0]+travelX
    }
    if(boats.length){
      const x=boats[0].position.x+1.078
      lights.at(-1).position.x=halos.at(-1).position.x=x
    }
    if(travel){
      const f=reduce.matches?1:Math.min(1,(now-travel.start)/2550)
      packet.position.copy(path.getPointAt(f));packet.rotation.y=phase*5
      trail.geometry.setDrawRange(0,Math.round(f*72)*36)
      if(f>=1){travel.done();travel=null;packet.visible=trail.visible=false}
    }
    if(weather.visible){
      const bluster=mode==='snow'&&(detail==='flurry'||detail==='banner'||detail==='footprints')
      const v=bluster?1.29:mode==='snow'?.79:mode==='rain'?6.72:.21
      for(let i=0;i<drops.drawRange.count;i++){
        const [x,y,z,k]=seeds[i]
        coords.setXYZ(i,x+.39*Math.sin(k*79+phase)+(bluster?1.21*Math.sin(phase*.82+y):0),((y+phase*v*(.71+k*.35))%10)*(mode==='night'?.48:1)*-1+(mode==='night'?5.3:10),z)
      }
      coords.needsUpdate=true
    }
    const wake=water.material.uniforms.wake.value
    if(boats.length)wake.set(boats[0].position.x,-3.004,1)
    else if(key==='overview')wake.set(parts.weekly[0].position.x,-3.54,.7)
    else if(key==='weekly')wake.set(parts.A[0].position.x,-.6,1.3)
    else if(parts.current)wake.set(0,-.55,.56)
    else if(key==='delivery')wake.set(-2.23,-1.1,.72)
    else wake.set(0,0,0)
    water.material.uniforms.t.value=phase
    renderer.render(scene,cam)
    let bridgePin
    for(const pin of pins){
      const {el,p,name,half=53}=pin
      if(key==='overview'){
        const focus=selected==='catalog'?(name==='calc'?'tools':'network'):selected
        if(!panel||!el.classList.contains('active')||!landmarks[focus]){
          if(!el.hidden)el.hidden=true
          continue
        }
        p.copy(landmarkPosition(focus))
      }else if(!places[key].actions[slots.indexOf(name)]||(!panel&&key==='tools')){
        if(!el.hidden)el.hidden=true
        continue
      }
      if(name==='send'&&boats.length)p.x=boats[0].position.x
      if(name==='notes'&&key==='weekly')p.x=parts.A[0].position.x+.5
      vec.copy(p).project(cam)
      const x=(vec.x+1)*.5*width,y=(1-vec.y)*.5*height
      const tx='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%)'
      if(pin.tx!==tx){pin.tx=tx;el.style.transform=tx}
      if(name==='notes')bridgePin={x,y}
      const showBadge=el.classList.contains('active')
      const edge=panel?frameRect.right:width
      const shift=Math.round(Math.max(half-x,Math.min(0,edge-x-half)))
      if(pin.sh!==shift){pin.sh=shift;el.style.setProperty('--shift',shift+'px')}
      const overlap=selected==='catalog'&&name==='calc'&&bridgePin&&Math.abs(bridgePin.x-x)<120&&Math.abs(bridgePin.y-y)<48
      const below=y<68||overlap
      if(pin.bl!==below){pin.bl=below;el.classList.toggle('below',below)}
      const hide=(panel&&!showBadge)||!!travel||vec.z>1||x<19||x>edge-19||y<(panel?18:65)||y>(panel?frameRect.bottom:height)-24
      if(el.hidden!==hide)el.hidden=hide
    }
  }
  function updatePins(){
    places[key].actions.forEach(([, ,xyz],i)=>pins[i].p.set(...xyz))
  }
  function lightSelection(){
    for(const o of pickable)if(!o.material.name.includes('Glow')){
      const hot=!panel&&hovered===o.userData.area
      const glow=activity?.glow&&o.userData.area===activity.glow
      o.material.emissive.setHex(hot?0x593d1a:glow?(activity.alert?0x882a12:0x455e35):o.userData.area===selected?0x1e2716:0)
    }
    reflectionDirty=true;dirty=true
  }
  async function switchTo(next,depart){
    recital=null
    const seq=++ticket
    pending?.abort()
    pending=new AbortController()
    const origin=key
    const advance=depart&&key==='overview'&&!!landmarks[next]
    if(advance){
      const dir=cam.position.clone().sub(ctrl.target).normalize()
      go(landmarkPosition(next).clone(),.39,dir,525)
    }
    const veil=reduce.matches?null:new Promise(resolve=>setTimeout(resolve,advance?510:165))
    const fromCache=cache.has(next)
    let model
    try{model=await landscape(next,pending.signal)}
    catch(err){if(ended||seq!==ticket)return;throw err}
    await veil
    if(ended||seq!==ticket){
      if(!fromCache)release(model.root)
      return
    }
    pending=null
    scene.remove(root)
    retain(next,model)
    water.material.uniforms.splash.value.z=-10
    key=next
    skiff=drift=0
    ;({root,luminous,pickable,parts}=model)
    scene.add(root)
    boats=parts.Boat||[]
    setLevels(parts,levels)
    canvas.setAttribute('aria-label',(callbacks.title?.(key)??places[key].title)+'三维园林，拖动旋转，双指或滚轮缩放')
    baseTarget.y=places[key].height||.82
    ctrl.target.copy(baseTarget);dist=0;move=null;hovered=null
    updatePins();layout();callbacks.onSwap?.();theme(callbacks.mood());lightSelection()
    if(!reduce.matches&&!panel){
      if(next==='overview'&&landmarks[origin]){
        ctrl.target.copy(landmarkPosition(origin))
        cam.position.copy(homeDir).multiplyScalar(dist*.47).add(ctrl.target)
        go(baseTarget,1,homeDir,620)
      }else if(advance){
        cam.position.copy(homeDir).multiplyScalar(dist*1.13).add(baseTarget)
        go(baseTarget,1,homeDir,410)
      }
    }
    renderer.shadowMap.needsUpdate=true
    drawFrame()
    // With no transition the first pointer event can precede the next frame.
    // Publish the new camera and mesh transforms before picking resumes.
    if(reduce.matches&&!paused)draw(performance.now(),true)
  }
  function view(){
    const a=new T.Spherical().setFromVector3(cam.position.clone().sub(ctrl.target))
    return [a.theta,a.phi,a.radius/dist,...ctrl.target.toArray()].map(x=>+x.toFixed(4)).join(',')
  }
  function recall(values){
    if(!values)return
    const [theta,phi,zoom,x,y,z]=values
    move=recital=null
    ctrl.target.set(x,y,z)
    cam.position.setFromSphericalCoords(zoom*dist,phi,theta).add(ctrl.target)
    cam.lookAt(ctrl.target)
    drawFrame()
    if(paused)draw(performance.now(),true)
  }
  // Render the frozen scene at print resolution in the existing WebGL context.
  // Never copy UI pixels or allocate a second scene, renderer or shadow map.
  function capture(ctx,box,place){
    if(place!==key||ended||renderer.getContext().isContextLost())return false
    const w=ctx.canvas.width,h=ctx.canvas.height
    const lens=cam.clone(),size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio()
    const [x,y,width,height]=box
    const frame=Math.max(17.9*h/width,10.5*h/height)
    lens.clearViewOffset()
    lens.fov=2*Math.atan(frame/(2*dist))*180/Math.PI
    lens.setViewOffset(w,h,w/2-x-width/2,h/2-y-height/2,w,h)
    try{
      renderer.setDrawingBufferSize(w,h,1)
      reflectionDirty=true
      renderer.render(scene,lens)
      ctx.drawImage(canvas,0,0,w,h)
    }finally{
      renderer.setDrawingBufferSize(size.x,size.y,ratio)
      reflectionDirty=true
      renderer.render(scene,cam)
      drawFrame()
    }
    return true
  }
  function drawFrame(){dirty=true;reflectionDirty=true}
  updatePins()
  theme(callbacks.mood())
  host.append(canvas)
  draw(performance.now())
  return {
    theme,recite,view,recall,capture,reset(){
      if(!panel)return go(baseTarget,1)
      move=null
      ctrl.target.copy(baseTarget)
      cam.position.copy(homeDir).multiplyScalar(dist).add(baseTarget)
      dirty=true
    },
    rotate(v){rotation=v;if(v)recital=null;dirty=true},
    zoom(f){const d=T.MathUtils.clamp(cam.position.distanceTo(ctrl.target)*f,ctrl.minDistance,ctrl.maxDistance)
      go(ctrl.target.clone(),d/dist,cam.position.clone().sub(ctrl.target).normalize())},
    switchTo,
    levels(n){
      levels=n;setLevels(parts,n);renderer.shadowMap.needsUpdate=true;drawFrame()
    },
    emphasize(area){hovered=area;lightSelection()},
    effect(next,saved){
      activity=next
      setActivity(root,parts,next,saved)
      renderer.shadowMap.needsUpdate=true;lightSelection()
    },
    panel(value,focus){
      panel=value;selected=focus;hovered=null;lightSelection()
    },
    cancel(){travel=null;if(packet)packet.visible=trail.visible=false;dirty=true},
    pause(value){if(paused!==value){paused=value;resume()}},
    send(done){ensurePacket();travel={start:performance.now(),done};packet.visible=trail.visible=true;dirty=true},
    dispose(){
      ended=true;observer.disconnect();badges.disconnect();cancelAnimationFrame(frame);abort.abort();ctrl.dispose()
      scene.remove(root)
      pending?.abort()
      for(const model of cache.values())release(model.root)
      cache.clear()
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      glow.dispose();water.dispose();renderer.dispose();canvas.remove()
    }
  }
}
