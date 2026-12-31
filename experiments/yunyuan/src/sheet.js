// Keep drag recognition on the handle. Scrolling code, dragging the board
// and orbiting the landscape must never move the reading pane.
export function sheet(panel,expand,close){
  const grip=panel.querySelector('#grip')
  const wide=()=>document.body.classList.contains('wide')
  let drag,suppress=false
  grip.onclick=e=>{
    if(!suppress||!e.detail)expand(!wide())
    suppress=false
  }
  grip.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||drag)return
    suppress=false
    drag={id:e.pointerId,y:e.clientY,time:e.timeStamp}
    grip.setPointerCapture(e.pointerId)
  }
  grip.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const dy=e.clientY-drag.y
    if(Math.abs(dy)>6)suppress=true
    if(!suppress)return
    panel.classList.add('dragging')
    panel.style.translate='0 '+Math.max(wide()?-8:-60,Math.min(dy*(dy<0?.45:.73),180))+'px'
  }
  function stop(e){
    if(drag?.id!==e.pointerId)return
    const delta=e.clientY-drag.y
    const speed=Math.abs(delta)/Math.max(1,e.timeStamp-drag.time)
    drag=null
    panel.classList.remove('dragging')
    panel.style.removeProperty('translate')
    if(e.type!=='pointerup'||Math.abs(delta)<(speed>.48?24:52))return
    suppress=true
    if(delta<0)expand(true)
    else if(wide())expand(false)
    else close()
  }
  grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=stop
}
