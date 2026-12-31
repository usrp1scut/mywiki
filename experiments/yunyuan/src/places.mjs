// Each row binds a physical landmark, its accessible dock shortcut and a real collection.
export const slots=['notes','calc','send','extra']
export const places={
  network:{
    title:'飞桥水脉',category:'网络服务',seal:'网络',poem:'海内存知己，天涯若比邻',
    actions:[['网络笔记','network',[-.4,2.61,.6]],['子网计算','calc',[5.55,3.01,-.95]],['飞桥传信','send',[.62,.9,3.1]]],
    lights:[[5.1,2.22,-.46],[-3.52,1.66,1.08],[3.52,1.66,1.08],[1.61,.91,3.34]],
    halos:[[-3.515,1.54,.84],[3.515,1.54,.84],[3.797,2.42,.23],[6.407,2.42,.23],[1.64,.74,3.17]]
  },
  systems:{
    title:'磐石基座',category:'系统根基',seal:'磐石',poem:'千磨万击还坚劲，任尔东西南北风',
    actions:[['Linux','linux',[0,3.44,.28]],['Windows','windows',[0,1.28,1.1]],['安全与审计','security',[5.53,1.3,.65]]],
    lights:[[-2,3.27,.75],[1.99,3.27,.75],[-1.62,1.35,1.83],[1.62,1.35,1.83]]
  },
  cloud:{
    title:'云中叠阁',category:'云原生',seal:'凌云',poem:'行到水穷处，坐看云起时',height:1.57,
    actions:[['Kubernetes','kubernetes',[0,3.2,.65]],['Docker','docker',[-5.69,2.63,.49]],['Istio','istio',[5.57,2.46,.65]]],
    lights:[[5.58,1.52,1.2],[-4.85,1.56,1.05],[0,1.71,1.07],[0,3.7,.68]]
  },
  data:{
    title:'玉简藏楼',category:'数据与存储',seal:'藏楼',poem:'问渠那得清如许，为有源头活水来',
    actions:[['MySQL','mysql',[-1,2.26,.5]],['Oracle','oracle',[-.48,1.46,2.55]],['Redis','redis',[5.52,2.48,.74]],['Ceph','ceph',[-5.37,2.1,.042]]],
    lights:[[-3.5,2.75,.86],[1.6,2.75,.86],[-5.37,2.04,.05]]
  },
  delivery:{
    title:'水运天工坊',category:'自动化交付',seal:'天工',poem:'运转无穷已，功成自有时',
    actions:[['GitLab','gitlab',[2,1.82,.38]],['Ansible','ansible',[-2.23,1.92,2.044]],['Terraform','terraform',[-5.85,2.91,-1.22]],['Go / Python','coding',[2.83,1.523,2.34]]],
    lights:[[.01,2.15,.8],[3.81,2.15,.8],[-2.27,2.25,.36]]
  },
  platform:{
    title:'司天观星台',category:'平台与稳定性',seal:'观星',poem:'不畏浮云遮望眼，自缘身在最高层',height:1.32,
    actions:[['可观测性','observability',[.44,3.71,-.61]],['OpenStack','openstack',[-5.33,2.26,.14]],['SRE','sre',[5.71,2.374,.56]]],
    lights:[[.44,3.71,-.52],[-5.326,1.876,.513],[-2.17,2.21,.63],[3.08,2.21,.63]]
  },
  tools:{
    title:'百工活字台',category:'工具箱',seal:'利器',poem:'工欲善其事，必先利其器',pitch:27,height:.48,
    actions:[['全部工具','tools',[0,1.65,0]],['本地工具','local',[6.35,1.31,.52]],['联网工具','online',[2.96,1.65,2.47]]],
    lights:[[6.35,1.63,.52],[-3,3.18,1.81],[2.55,3.88,-2.26]]
  },
  life:{
    title:'晨露茶寮',category:'生活与博客',seal:'清欢',poem:'雪沫乳花浮午盏，人间有味是清欢',
    actions:[['生活指南','life',[-2.48,3.46,-.01]],['博客随笔','blog',[4.41,1.43,1.18]],['随手一篇','surprise',[-.85,1.544,2.431]]],
    lights:[[-4.345,2.55,.83],[-.583,2.55,.83],[5.46,1.22,.28]]
  },
  weekly:{
    title:'寄书扁舟',category:'周报与速查',seal:'锦书',poem:'云中谁寄锦书来，雁字回时月满西楼',height:1.48,
    actions:[['最新一期','latest',[-.26,3.52,1.31]],['周报归档','weekly',[-5.38,1.44,1.54]],['运维速查','cheats',[5.68,2.55,.63]]],
    lights:[[2.23,1.65,.63],[-5.38,1.444,1.54],[5.65,2.457,.66]]
  },
  about:{
    title:'弈棋水榭',category:'关于与小测',seal:'手谈',poem:'有约不来过夜半，闲敲棋子落灯花',height:1.16,
    actions:[['关于我','about',[-2.76,3.43,-1.57]],['手谈小测','quiz',[.145,1.26,1.56]],['代表文章','featured',[5.78,2.21,.32]]],
    lights:[[5.78,2.11,.34],[-3.322,1.68,-.54],[.56,2.65,2.531]]
  }
}
export const toolTiles=[
  ['json','整'],['base64','码'],['url','址'],['yaml','译'],['diff','比'],
  ['timestamp','时'],['cron','期'],['hash','摘'],['uuid','序'],['password','密'],
  ['regex','式'],['jwt','令'],['docker','容'],['chmod','权'],['certificate','证'],
  ['subnet','网'],['ip','段'],['qrcode','图'],['dns','域'],['public-ip','外']
]
export const toolKey=id=>'tool/'+id
export const keys=Object.keys(places)
// Each focus is in the miniature's world coordinates. The top is used only
// for the single floating label. The actual geometry is the click target.
export const landmarks={
  systems:['系统',[-4.65,1.17,-2.186],2.12],
  network:['网络',[0,1,0],1.46],
  cloud:['云原生',[-1.38,2.02,-3.46],4.16],
  data:['数据',[4.88,1.2,-2.08],2.3],
  delivery:['交付',[4.37,.82,.89],1.73],
  platform:['观测',[2.4,1.61,-3.31],2.62],
  tools:['工具',[-3.805,.8,2.806],1.35],
  life:['生活',[-5.96,.86,.63],1.63],
  weekly:['周报',[-.33,.74,3.54],1.88],
  about:['关于',[2.46,1,3.49],1.94]
}
export const views={...places,overview:{
  title:'咫尺云园',category:'十景总览',seal:'十景',poem:'行到水穷处，坐看云起时',
  height:.60,pitch:18.06,actions:[],
  lights:[[-1.23,1.97,-2.48],[2.32,1.22,3.92],[-5.26,.91,1.21],[5.02,1.16,-1.14]],
  halos:[[-1.23,1.87,-2.65],[2.83,1.114,4.12],[-4.99,.873,.731],[5.426,.884,-1.35],[-1.13,.45,3.54]]
}}
export function address(key,id=''){
  if(key==='overview'&&!id)return ''
  // Keep shared links made when the bridge was the entry point.
  if(key==='network'&&id)return id
  return 'garden/'+key+(id?'/'+id:'')
}
export function parseRoute(fragment){
  if(!fragment)return ['overview','']
  const [,key,id='']=/^garden\/([^/]+)(?:\/(.*))?$/.exec(fragment)||[]
  if(key==='overview')return [key,['play','send','quiz'].includes(id)?'':id]
  return keys.includes(key)?[key,id]:['network',fragment]
}
