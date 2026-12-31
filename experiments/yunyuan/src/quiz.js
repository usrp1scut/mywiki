const QUIZ_QS = [
  { q: '置身咫尺云园，你最先想登上哪一座景致？', opts: [['磐石基座下端详 Linux 城垛', 'A'], ['云中叠阁高处俯瞰集群流云', 'B'], ['司天观星台静观浑天仪与星轨', 'C'], ['百工活字台打磨趁手小器', 'D']] },
  { q: '面对突发生产告警，你的第一反应是？', opts: [['沉着排查内核、磁盘、端口与权限', 'A'], ['快速回滚发布、隔离流量保可用', 'B'], ['打开日志与链路追踪还原因果', 'C'], ['事后沉淀复盘与自动化脚本', 'D']] },
  { q: '哪一句古诗词最契合你的工程信条？', opts: [['千磨万击还坚劲，任尔东西南北风', 'A'], ['行到水穷处，坐看云起时', 'B'], ['不畏浮云遮望眼，自缘身在最高层', 'C'], ['工欲善其事，必先利其器', 'D']] },
  { q: '闲暇周末，你更喜欢怎样安排？', opts: [['整理书桌与主机，享受秩序感', 'A'], ['折腾一门新技术或搭个容器实验', 'B'], ['登山观云、读几首唐诗宋词', 'C'], ['写一个改善日常的小工具', 'D']] },
];
const QUIZ_RES = {
  A: { title: '山河筑基人', seal: '磐石', desc: '沉稳笃实，深谙系统底层的每一寸肌理，是团队最可靠的基石。' },
  B: { title: '御风调度师', seal: '凌云', desc: '视野开阔，在云原生与高可用集群间游刃有余，擅于优雅调度。' },
  C: { title: '临渊观澜客', seal: '观澜', desc: '洞察敏锐，善于借助可观测性与 SRE 思维拨开迷雾守护长稳。' },
  D: { title: '格物匠心者', seal: '天工', desc: '信奉「利其器」的长期主义，热衷于用简洁工具消除重复劳动。' },
};

export function quiz(article){
  const votes=[]
  function step(){
    const current=QUIZ_QS[votes.length]
    const options=document.createElement('div')
    options.className='choices quiz'
    if(current){
      article.innerHTML='<h1>手谈小测</h1><p>第 '+(votes.length+1)+' 题 / 共 '+QUIZ_QS.length+' 题</p><p>'+current.q+'</p>'
      for(const [text,value] of current.opts){
        const btn=document.createElement('button')
        btn.className='choice'
        btn.textContent=text
        btn.onclick=()=>{votes.push(value);step()}
        options.append(btn)
      }
    }else{
      const points=key=>votes.filter(v=>v===key).length
      const result=QUIZ_RES[[...votes].sort((a,b)=>points(b)-points(a))[0]]
      article.innerHTML='<h1>'+result.title+'</h1><p>'+result.desc+'</p>'
      const btn=document.createElement('button')
      btn.textContent='再测一次';btn.className='choice'
      btn.onclick=()=>quiz(article)
      options.append(btn)
    }
    article.append(options)
    article.scrollTop=0
    article.focus({preventScroll:true})
  }
  step()
}
