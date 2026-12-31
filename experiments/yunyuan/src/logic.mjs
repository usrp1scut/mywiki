import {calculateSubnet} from '../../../src/components/Toolbox/logic.mjs'
export {calculateSubnet}
export const trials=[
  {from:'192.168.1.42/26',choices:['192.168.1.63','192.168.1.58','192.168.1.75']},
  {from:'10.0.0.98/27',choices:['10.0.0.109','10.0.0.96','10.0.0.128']},
  {from:'172.16.4.213/30',choices:['172.16.4.215','172.16.4.211','172.16.4.214']}
]
export function assess(from,ip){
  const net=calculateSubnet(from)
  const same=net.cidr===calculateSubnet(ip+'/'+from.split('/')[1]).cidr
  const why=ip===from.split('/')[0]?'这是寄信人的地址':!same?'这个地址在另一个子网':ip===net.network&&net.broadcast!=='不适用'?'这是网络地址':ip===net.broadcast?'这是广播地址':''
  return {ok:!why,explanation:(why||'同一子网，可以直接送达')+'。可用地址范围为 '+net.first+' 至 '+net.last+'。'}
}
export function queryIndex(items,text){
  const terms=text.trim().toLowerCase().split(/\s+/)
  return items.filter(i=>terms.every(term=>i.index.includes(term)))
}
