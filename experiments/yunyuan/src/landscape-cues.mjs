// Coordinates are in the Y-up model space. Positive tilt looks down at the
// foreground, negative tilt brings the skyline up behind a roof or a ridge.
function view(focus,arc,tilt,sound='leaves'){
  return {focus,arc,tilt,sound}
}
const views={
  spring:{
    temple:view([1.61,3.1,-1.79],.117,-.054),
    blossom:view([-4.3,2.96,-.38],-.16,-.028),
    swallows:view([-3.7,3.86,.15],-.12,-.071),
    petals:view([-.57,.23,2.98],.092,.105,'brook')
  },
  summer:{
    dragonfly:view([-2.48,1.86,1.96],-.183,.063,'brook'),
    lotus:view([.84,.93,2.77],.12,.112,'brook'),
    dew:view([4.72,1.45,-.53],.172,.064,'brook'),
    egrets:view([-4.67,3.69,-2.08],-.135,-.066),
    terrace:view([3.08,1.65,-1.9],.092,-.036,'dusk')
  },
  autumn:{
    maple:view([-4.39,2.22,-.36],-.164,.036),
    steps:view([.48,.66,2.94],.158,.11),
    bell:view([-.39,3.51,-1.67],-.105,-.073,'dusk'),
    fireflies:view([.7,.93,2.68],.122,.047,'dusk'),
    goose:view([2.86,4.66,-1.4],.166,-.095)
  },
  winter:{
    plum:view([-3.6,2.36,.14],-.169,.015),
    gate:view([.82,2.24,-.92],-.089,-.082),
    flurry:view([3.78,2.59,-1.72],.13,-.023),
    hearth:view([4.1,1.16,2.18],.153,.053,'dusk'),
    footprints:view([1.09,.25,1.32],-.116,.115,'dusk')
  },
  network:{
    arch:view([-.4,2.23,.6],-.163,-.071,'brook'),
    crossing:view([-2.92,.22,1.83],-.084,.091,'brook'),
    bamboo:view([5.55,2.29,-.95],.141,-.02),
    mooring:view([1.58,.91,3.18],.139,.055,'dusk'),
    skiff:view([.62,.9,3.1],-.137,.086,'brook')
  },
  systems:{
    pines:view([-4.36,3.59,-.41],-.137,-.086),
    mist:view([-.35,3.33,-2.02],.163,-.097,'brook'),
    cascade:view([.19,2.21,-.43],-.185,-.029,'brook'),
    springWater:view([.19,.23,1.16],.109,.083,'brook'),
    grove:view([5.33,1.54,1.05],.174,.012)
  },
  cloud:{
    climb:view([0,5.96,-.66],-.16,-.14),
    clouds:view([3.14,2.19,-2.2],.152,-.064),
    geese:view([-4.35,4.97,-1.88],-.181,-.114),
    pavilion:view([5.57,2.16,.65],.184,.027),
    tower:view([0,3.46,-.67],.132,-.075,'dusk')
  },
  weekly:{
    sail:view([-.31,2.7,1.16],.156,-.046,'brook'),
    wake:view([1.33,.72,1.24],-.137,.104,'brook'),
    shore:view([-5.38,1.44,1.54],-.157,.009,'dusk'),
    gorge:view([4.66,3.45,-1.62],.166,-.066,'brook'),
    fishing:view([1.73,1.38,.65],.11,.052,'dusk')
  },
  guanshan:{
    plume:view([-5.22,3.63,-1.18],-.135,-.077,'dusk'),
    beacon:view([-5.22,3.46,-1.18],-.175,-.019),
    battlement:view([0,3.65,-.49],-.086,-.075),
    banner:view([5.32,4.67,-1.31],.18,-.103),
    patrol:view([.85,1.18,2.88],.14,.098),
    watch:view([0,1.45,.12],.116,-.02,'dusk'),
    passGeese:view([3.48,4.68,-1.14],.153,-.074),
    ford:view([-2.5,.3,2.94],-.16,.061,'brook')
  }
}

// The two volumes alternate in their stable share order. Each entry directs
// the eye to a particular object, with its own hour, angle and weather.
const frontier=[
  ['plume','sunset'],      ['watch','moon'],
  ['battlement','moon'],  ['beacon','amber'],
  ['banner','frost'],     ['banner','amber',-.14],
  ['patrol','clear'],     ['patrol','sunset',-.13],
  ['battlement','storm'], ['banner','moon',.128],
  ['passGeese','amber'],   ['watch','noon',-.12],
  ['watch','moon',-.16],  ['battlement','clear',.16],
  ['battlement','frost',.126],['ford','morning'],
  ['patrol','moon'],      ['banner','dawn'],
  ['battlement','sunset'],['beacon','clear',.105],
  ['banner','snowDawn'],  ['patrol','noon',.092],
  ['ford','amber'],       ['watch','sunset',.173]
]

// Match the inscription before the title. A familiar phrase is more stable
// than an array position when the complete anthology replaces the preview.
const motifs={
  spring:[
    [/莺|燕|啼鸟|黄鹂|杜鹃|鹧鸪/,'swallows'],
    [/流水|溪|舟|江|水|池|渡|落花|扬州/,'petals'],
    [/寺|楼|阁|帘|窗|庭|院|春眠|夜雨|好雨/,'temple'],
    [/桃|柳|花|树|枝|风|草/,'blossom']
  ],
  summer:[
    [/鹭|鸥|黄鹂|飞鸟|惊起/,'egrets'],
    [/露|清响|雨|滴/,'dew'],
    [/亭|楼|栏|槛|纳凉|夜|暮|月/,'terrace'],
    [/蜻蜓|罗裙|芙蓉|花开|采莲|莲花/,'dragonfly'],
    [/舟|棹|船|池|荷|莲|菱|波|藕|水/,'lotus']
  ],
  autumn:[
    [/萤|烛/,'fireflies'],[/雁|鹤|鸿|鸟/,'goose'],
    [/钟|寺|楼|亭|阁|登高|重阳/,'bell'],
    [/叶|枫|红|木|林|霜|风/,'maple'],[/行|路|月|水|舟|阶/,'steps']
  ],
  winter:[
    [/梅|花|芳|枝|香/,'plum'],[/归人|行人|路|迹|行客/,'footprints'],
    [/酒|炉|灯|烛|饮|茶/,'hearth'],[/风雪|吹|竹|松|大雪|雪重|飞雪/,'flurry'],
    [/门|窗|月|山|云|寒江/,'gate']
  ],
  network:[
    [/泊|渔火|灯|月|夜/,'mooring'],[/断桥|桥|飞虹/,'arch'],
    [/竹|叶|林|亭|楼|阁|岸柳/,'bamboo'],[/舟|楫|船|帆|棹/,'skiff'],
    [/渡|津|风|水|波|浪|流|江|溪/,'crossing']
  ],
  systems:[
    [/瀑|飞流|飞泉|香炉|银河|悬泉|急湍/,'cascade'],
    [/松间照|泉|溪|流|水|潭|涧/,'springWater'],
    [/竹|篁|钟|寺|禅|灯/,'grove'],[/山|峰|烟|雾|云|岭|壑/,'mist'],
    [/松|林|木|树|鸟|蝉/,'pines']
  ],
  cloud:[
    [/风急天高/,'pavilion'],[/雁|鸟|鸿|鹤|凤凰|燕/,'geese'],[/更上|登|千里目|凌空|高处|上.*楼|绝顶/,'climb'],
    [/灯|夜|月|星|楼|塔/,'tower'],[/亭|阁|栏|栏杆|酒|台/,'pavilion'],
    [/山|烟|雾|云|雨|风|峰/,'clouds']
  ],
  weekly:[
    [/轻舟已过|扬帆|长风|挂帆|疾|急|行舟|归舟/,'sail'],
    [/泊|渡口|岸|客愁|别|送|西岩宿|津/,'shore'],
    [/渔|月|灯|夜|暮|孤舟/,'fishing'],[/山|峡|峰|烟|雾|云|岭|猿/,'gorge'],
    [/水|江|波|浦|流|浪|棹|潮/,'wake']
  ]
}

function daylight(line){
  if(/落日|夕阳|斜阳|返照|日暮|日西|日夕|黄昏|枫林晚|晚回舟|日落|暮色/.test(line))return 'sunset'
  if(/晓|晨|平明|日出|初日|朝辞|早莺|朝阳|黎明/.test(line))return 'dawn'
  if(/暮|斜晖|晚|秋风|红叶|霜叶/.test(line))return 'amber'
  if(/日照|白日|午|炎|暑|晴空/.test(line))return 'noon'
  if(/烟|云|雾|雨/.test(line))return 'haze'
}

export function landscapeCue(key,poem){
  if(!views[key]||!poem)return
  let {index,first,second,title,mood}=poem
  const line=first+second
  let detail,light,arc
  if(key==='guanshan'){
    ;[detail,light,arc]=frontier[index]
  }else{
    const match=s=>motifs[key].find(([pattern])=>pattern.test(s))?.[1]
    detail=match(line)||match(title)
    if(!detail){
      // With no matching image, keep to scenery. Do not invent night,
      // migration, or a special weather event on an unrelated inscription.
      const options=Object.keys(views[key]).filter(d=>!['fireflies','goose','swallows','egrets','geese','dragonfly','flurry'].includes(d))
      detail=options[index%options.length]
    }
    // "一夜春风" here is snow. Do not turn a snow scene into a spring night.
    if(mood==='snow'){
      light=/夜|暮|晚|灯|黄昏/.test(line)?'snowDusk':/晓|朝阳|晨/.test(line)?'snowDawn':'frost'
    }else if(detail==='fireflies'||/夜半|明月|月色|灯火|星河/.test(line)){
      mood='night'
    }else if(mood==='sun'){
      light=daylight(line)||daylight(title)
      if(!light&&detail==='climb'&&title==='登鹳雀楼')light='amber'
      if(!light&&detail==='temple')light='morning'
    }
  }
  const v=views[key][detail]
  return {...v,detail,light,mood,arc:arc??v.arc}
}
