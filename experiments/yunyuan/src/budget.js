// Cap both the backing store and the expensive secondary render passes.
// Touch by itself is not a signal to turn off antialiasing.
const touch=matchMedia('(pointer:coarse)').matches
export const light=!!navigator.connection?.saveData||
  (navigator.deviceMemory??8)<=2||(navigator.hardwareConcurrency??8)<=4
export const budget={
  models:touch||light?2:3,
  area:light?950000:touch?1650000:3300000,
  ratio:light?1.18:touch?1.65:1.8,
  shadow:light?768:touch?1024:2048,
  mirror:light?256:touch?384:512,
  interval:light?220:touch?155:115,
  idle:light?48:touch?40:32,
  particles:light?155:touch?330:540
}
export function scale(width,height){
  return Math.min(devicePixelRatio,budget.ratio,Math.sqrt(budget.area/(width*height)))
}
