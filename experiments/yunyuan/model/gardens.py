"""Nine companions to FlyingBridge. Run in an isolated Blender Python process."""
from math import pi, sin, cos, sqrt
import sys
import studio
from studio import V, group, shell, box, tube, cyl, line, mesh, lantern, crown_pad, limb, rock, reset, export

ink='294944'
tile='3a5d5c'
wood='985b39'
beam='743e29'
red='a74c32'
ivory='e8dfc8'
stone='bebca8'
gold='d1a054'
jade='5f978a'
paper='faf1d5'
leaf='6d9470'
tau=2*pi

def ring(x,y,z,rx,rz,n=48,tilt=0):
    return [(x+rx*cos(tilt+tau*i/n),y,z+rz*sin(tilt+tau*i/n)) for i in range(n)]

def ware(x,y,z,profile,c,n=24):
    rows=[ring(x,y+h,z,r,r,n) for h,r in profile]
    shell(rows,c)

def mound(x,z,w,d,h=.52,cap='94ad81',twist=0):
    def contour(k,y):
        row=[]
        for i in range(60):
            a=i*tau/60
            r=k*(1+.085*sin(3*a+twist)+.036*cos(5*a+twist))
            row.append((x+w*r*cos(a),y,z+d*r*sin(a)))
        return row
    shell([contour(k,y) for k,y in [(1,-.08),(.99,.12),(.94,h*.72),(.883,h*.84)]],
          'afb49e',True,[.55,.82,.99,1])
    shell([contour(k,h*y) for k,y in [(.942,.71),(.91,.88),(.81,1)]],cap,True,[.64,.89,1.05])

def block(x,y,z,w,h,d,c=ivory,b=.04):
    box((x,y+h*.5,z),(w,h,d),c,bevel=b)

def stairs(x,y,z,w,n,run=.34,rise=.145):
    for i in range(n):
        block(x,y-.024,z-i*run,w,(i+1)*rise+.024,run+.02,stone if i%2 else 'd7d2bd',.02)

def jetty(x,z,w,d,top=.53):
    for sign in (-1,1):
        for j in (-1,1):
            cyl(x+sign*(w*.5-.15),-.07,z+j*(d*.5-.16),.102,top+.22,beam)
    block(x,top-.177,z,w,.13,d,beam)
    count=max(2,round(d/.367))
    for i in range(count):
        block(x,top-.068,z-d/2+(i+.5)*d/count,w+.046,.068,d/count-.011,wood,.009)

def lamp(x,y,z,k=1):
    for height,w,material in [(.13,.66,stone),(.61,.25,'aaa893'),(.115,.68,ivory),(.47,.44,'!ffb555'),(.102,.722,ink)]:
        block(x,y,z,w*k,height*k,w*k,material,.026);y+=height*k
    shell([ring(x,y,z,.495*k,.495*k,4,pi/4),ring(x,y+.24*k,z,.11*k,.11*k,4,pi/4)],tile)
    cyl(x,y+.2*k,z,.081*k,.151*k,gold,8,.021*k)

def roof(x,y,z,w,d,h,c=tile,ridge=.38):
    """Swept tiled hips with a continuous ridge, raised corner tips and a dark fascia."""
    def pos(a,t):
        u,v=a
        return V((x+u*(ridge+t*(w/2-ridge)),y+h*((1-t)**2+.18*(1-t)+.26*(abs(u*v)**3)*t**3),z+v*d*t/2))
    for side in range(4):
        def point(i,j):
            u=i/6-1
            return pos([(u,1),(1,-u),(-u,-1),(-1,u)][side],j/9)
        verts=[point(i,j) for j in range(10) for i in range(13)]
        faces=[(k,k+13,k+14,k+1) for k in range(117) if k%13!=12]
        mesh(verts,faces,c)
        line(verts[-13:],.059,ink,7)
        hip=[point(0,j) for j in range(10)]
        line(hip+[hip[-1]+(hip[-1]-hip[-2])*.43+V((0,.051,0))],.068,ink,8)
    if ridge>.01:
        tube((x-ridge-.12,y+h*1.18,z),(x+ridge+.12,y+h*1.18,z),.082,ink,8)
    else:
        cyl(x,y+h*1.18-.075,z,.108,.34,gold,12,.022)

def house(x,y,z,w,d,h,roofh=.84,walls=True):
    block(x,y,z,w+.38,.18,d+.38,ivory)
    if walls:block(x,y+.167,z,w-.26,h-.155,d-.26,'f0e9d5')
    for s in (-1,1):
        for t in (-1,1):
            cyl(x+s*(w/2-.075),y+.12,z+t*(d/2-.075),.096,h,red)
        if walls:
            block(x+s*(w/2-.127),y+.49,z,.065,h*.47,d*.61,beam)
            block(x+s*(w/2-.125),y+.568,z,.082,h*.355,d*.55,'dca869')
        block(x,y+h-.105,z+s*(d/2-.05),w+.45,.18,.14,beam)
    block(x,y+h,z,w+.51,.115,d+.44,beam)
    roof(x,y+h+.098,z,w+1.24,d+1.22,roofh,ridge=w*.31)

def grove(x,z,k=1,base=.51,autumn=False,mirror=1):
    # Few broad shapes keep the mountain and sky visible through the branches.
    def pt(a,b,c,r):return (x+mirror*a*k,base+b*k,z+c*k,r*k)
    limb(pt(.14,-.05,0,.22),pt(-.21,1.25,0,.14),pt(.13,2.07,-.06,.101),pt(-.19,2.85,-.11,.067),pt(.38,3.37,0,.04))
    limb(pt(-.18,1.27,0,.1),pt(-.72,1.57,.11,.08),pt(-1.06,1.85,.29,.04))
    limb(pt(.05,1.88,0,.083),pt(.71,2.06,.29,.064),pt(1.14,2.34,.32,.04))
    limb(pt(.09,2.083,-.06,.084),pt(-.68,2.34,-.29,.067),pt(-1.09,2.75,-.28,.04))
    hues=['a14129','cb5930','ce6931','d99948'] if autumn else ['326153','42735f','47785d','53876c']
    for i,(a,b,d,w) in enumerate([(-1.05,1.87,.26,1.08),(1.14,2.39,.32,1.13),(-.92,2.79,-.28,1.04),(.17,3.35,0,1.2)]):
        crown_pad(x+mirror*a*k,base+b*k,z+d*k,w*k,(.6 if autumn else .371)*k,.79*k,hues[i],i*1.68)

def bamboo(x,z,k=1,y=.49):
    parent=studio.part
    group(parent+'/Bamboo')
    for i,(offset,h,lean) in enumerate([(-.45,2.6,-.24),(-.11,3.53,.3),(.3,3.1,.54),(.65,2.04,.4)]):
        def pt(t):return V((x+(offset+lean*t)*k,y+h*k*t,z+.24*k*sin(i*4)*t))
        tube(pt(0),pt(1),.058*k,'658657',8,.028*k)
        for j in range(2,6):
            node=pt(j/5.3)
            tube(node,node+V((0,.058*k,0)),.056*k,'9caa69')
            if j<3:continue
            a=(i*3+j*2.4)
            tip=node+V((cos(a),.63,sin(a)))*k*.67
            tube(node,tip,.024*k,'456845',5,.009)
            for angle in [a-.82,a,a+.82]:
                v=V((cos(angle),-.3,sin(angle)))*k
                mid=tip+v*.29+V((0,.125*k,0))
                e=V((-sin(angle),.32,cos(angle)))*.092*k
                mesh([tip,mid-e,mid+e,tip+v*.69],[(0,1,2),(2,1,3)],'547b50' if i%2 else leaf)
    group(parent)

def stones(x,z,k=1,y=.42):
    rock(x,y,z,.75*k,1.07*k,.55*k,'80928d')
    rock(x+.63*k,y,z+.18*k,.59*k,.52*k,.47*k,'a3afa1')
    rock(x-.54*k,y,z+.42*k,.45*k,.32*k,.45*k,'a8afa0')

def books(x,y,z,k=1):
    for i,c in enumerate(['547f79','ad5741','496460']):
        a=(i-1)*.13
        for b,h,col in [(0,.067,c),(.067,.191,paper),(.258,.043,c)]:
            box((x,y+(i*.31+b+h/2)*k,z),((1.66-i*.1)*k,h*k,1.31*k),col,a,.018)
    block(x+.34*k,y+.92*k,z,.288*k,.014,.89*k,ivory,.004)


def systems():
    group('Bank')
    mound(0,-.45,7.32,4.21,.5)
    group('A')
    # Battlements emerge from the stone embankment.
    block(0,.425,-.88,8.94,1.576,3.33,'9daba3',.131)
    block(0,1.971,-.88,9.04,.158,3.44,stone)
    for i in range(-6,7):
        for z in [-2.42,.65]:block(i*.682,2.11,z,.412,.31,.317,stone)
    for s in (-1,1):
        for j in range(-1,2):block(s*4.263,2.11,-.88+j*.77,.355,.31,.505,stone)
    house(0,2.109,-.84,4.49,2.07,1.6,.91)
    for i in [-1,0,1]:
        block(i*1.129,2.58,.096,.938,.836,.126,beam)
        block(i*1.129,2.646,.17,.79,.678,.03,'ddac6f')
        for q in (-1,0,1):block(i*1.129+q*.207,2.664,.196,.038,.671,.042,red)
    for s in (-1,1):lantern(s*1.988,3.27,.645,1.13)
    group('B')
    block(0,.47,.82,2.426,1.626,.317,'6d7064')
    block(0,.505,.982,2.001,1.448,.026,'2a372e')
    for s in (-1,1):
        group('BGateL' if s<0 else 'BGateR')
        block(s*.506,.48,1.023,.989,1.461,.108,red)
        tube((s*.206,1.173,1.071),(s*.206,1.173,1.156),.093,gold,12)
    group('B')
    block(0,1.97,.94,2.77,.175,.632,ivory)
    jetty(0,3.468,2.59,2.78,.54)
    stairs(0,.51,2.03,2.643,3,rise=.049)
    lamp(-1.62,.5,1.78,.841);lamp(1.62,.5,1.78,.841)
    group('C')
    stones(5.463,.332,1.45)
    bamboo(5.161,-1.416,1.131)
    group('Tree')
    grove(-5.419,-.824,.93,.48)
    stones(-4.91,.76,.74)
    export('systems')

def cloud():
    group('Rock')
    mound(0,-.61,4.98,3.67,.615,'b5c7ac')
    for s in (-1,1):
        mound(s*5.64,.53,1.758,1.552,.62,'a4b99c',s)
        rock(s*4.38,.13,-1.01,1.28,1.72,1.462,'8fa69e')
    group('A')
    for i,r in enumerate([2.875,2.587,2.419]):cyl(0,.558+i*.154,-.67,r,.18,stone if i==1 else ivory,8)
    stairs(0,.26,3.234,1.57,6,.33,.128)
    # Independently grouped storeys can be raised and lowered in the viewer.
    y=1.044
    for i in range(7):
        group('AFloor'+str(i+1))
        k=.89**i
        cyl(0,y,-.67,1.56*k,.79*k,'ebe1c6',8)
        cyl(0,y+.259*k,-.67,1.566*k,.335*k,'cc8d4e',8)
        for j in range(8):
            a=j*pi/4
            cyl(1.57*k*cos(a),y,-.67+1.57*k*sin(a),.085*k,.781*k,red,8)
        cyl(0,y+.674*k,-.67,1.79*k,.137*k,beam,8)
        roof(0,y+.782*k,-.67,4.18*k,4.18*k,.622*k,ridge=0)
        y+=1.185*k
    group('ACap')
    ware(0,y-.09,-.67,[(0,.103),(.128,.147),(.189,.109),(.326,.054),(.466,.015)],gold)
    group('B')
    grove(-5.79,.49,.77,.594,False,-1)
    lamp(-4.854,1.011,1.05,.67)
    group('C')
    house(5.57,.595,.51,1.522,1.392,1.28,.856,False)
    lantern(5.58,1.528,1.174,1.117)
    for side in (-1,1):
        for i in range(4):cyl(side*(2.54+i*.543),.11,.644+.31*sin(i),.33,.532,ivory,12)
    for side in (-1,1):
        group('Mist'+str(side))
        for i in range(4):
            x=side*(2.5+i*.782)
            crown_pad(x,1.35+sin(i*1.6)*.181,-2.2,1.16,.461,.64,'e5ede2',i)
    export('cloud')

def data():
    group('Bank')
    mound(-.67,-.76,6.645,3.52,.529,'a3b08c')
    group('A')
    house(-.95,.5,-1.038,5.81,2.68,2.762,1.056)
    # Stepped white gables carry a narrow dark coping.
    for s in (-1,1):
        for j in range(-2,3):
            h=4.077-abs(j)*.379
            x=-.95+s*2.987
            block(x,.54,-1.038+j*.669,.32,h,.682,'f4edd6')
            block(x,.54+h,-1.038+j*.669,.473,.103,.721,ink)
    for n in range(-2,3):
        x=-.95+n*1.02
        block(x,.705,.211,.963,2.295,.157,beam)
        for j in range(3):
            block(x,.758+j*.67,.327,.821,.623,.237,'55392b')
            for i in range(4):
                block(x+(i-1.5)*.193,.8+j*.67,.42,.161,.4+cos(j+n+i)*.106,.23,[jade,'ca9062',ivory,red,'89a999'][(i+j+n)%5])
    for s in (-1,1):lantern(-.95+s*2.55,2.778,.683,1.03)
    group('B')
    jetty(.16,2.46,5.976,2.964)
    books(-1.04,.53,2.37,1.28)
    for i in range(3):
        x=.75+i*.425
        tube((x,.75,1.56),(x,.75,3.221),.216,paper,16)
        tube((x,.75,2.265),(x,.75,2.39),.226,red,16)
        tube((x,.75,3.221),(x,.75,3.346),.089,beam)
    group('C')
    mound(5.378,.348,2.045,2.067,.435)
    grove(5.511,.243,.898,.424,True)
    stones(5.86,1.18,.65,.343)
    group('D')
    lamp(-5.374,.49,-.02,1.465)
    stones(-5.89,.361,.823)
    export('data')

def circle(center,u,v,r,wire,c,n=40):
    p=V(center);u=V(u);v=V(v)
    line([p+r*(cos(tau*i/n)*u+sin(tau*i/n)*v) for i in range(n+1)],wire,c,8)

def delivery():
    group('Bank')
    mound(2.588,-.831,4.59,3.11,.581)
    group('A')
    house(1.894,.556,-.966,4.19,2.544,2.032,1.05)
    block(1.924,.731,.232,1.333,1.861,.158,wood)
    for i in range(4):block(1.922+(i-1.5)*.304,.74,.312,.043,1.841,.063,beam)
    for x in [.56,3.271]:
        block(x,1.296,.21,.872,.921,.179,beam)
        block(x,1.396,.312,.669,.719,.042,'dcae6f')
        block(x,1.396,.347,.045,.724,.054,wood)
    lantern(.011,2.113,.757,1.077);lantern(3.809,2.113,.757,1.077)
    group('B')
    jetty(-2.316,-.722,3.77,2.32,.656)
    block(-2.23,.52,-.624,.657,1.51,.657,beam)
    for side in [-1,1]:
        tube((-2.23+side*1.17,.657,-.512),(-2.23,1.92,-.512),.107,wood)
    # Leave an open channel under the paddles and brace the axle at the front.
    for side in [-1,1]:
        tube((-2.23+side*.82,-.07,1.86),(-2.23,1.92,1.86),.105,beam)
    tube((-2.23,1.92,1.56),(-2.23,1.92,2.044),.254,gold,12)
    tube((-2.23,1.92,-1.022),(-2.23,1.92,1.651),.163,wood)
    group('BWheel')
    for z in (.647,1.427):
        circle((-2.23,1.92,z),(1,0,0),(0,1,0),1.927,.104,beam)
        for i in range(10):
            a=tau*i/10
            tube((-2.23,1.92,z),(-2.23+1.938*cos(a),1.92+1.938*sin(a),z),.053,wood,6)
            tube((-2.23+1.941*cos(a),1.92+1.941*sin(a),.48),(-2.23+1.941*cos(a),1.92+1.941*sin(a),1.61),.158,'ad7144',6)
    tube((-2.23,1.92,.41),(-2.23,1.92,1.602),.349,wood,16)
    tube((-2.23,1.92,1.602),(-2.23,1.92,1.671),.227,gold,12)
    group('C')
    mound(-5.78,-1.025,1.64,2.04,.43)
    grove(-5.85,-1.4,.849,.423,False,-1)
    stones(-5.818,.051,.72)
    group('D')
    jetty(2.854,2.372,3.341,2.916,.578)
    for x,z,s in [(2.08,2.4,.97),(3.185,1.96,1.25),(3.318,3.056,.79)]:
        block(x,.578,z,s,s,s,wood)
        for a in (-.301,.301):block(x+a*s,.565,z,.092,s+.041,s+.044,'644b35',.01)
    group('Tree');bamboo(5.34,-.344,.824)
    export('delivery',pivots={'BWheel':(-2.23,1.92,1.031)})


def platform():
    group('A')
    for i,(r,h,c) in enumerate([(4.016,.36,'96a19b'),(3.66,1.209,'aeb5a9'),(3.833,1.412,ivory)]):
        cyl(.44,-.068,-.61,r,h,c,8,r*.975)
    stairs(.44,.01,4.478,2.064,9,rise=.15)
    for s in [-1,1]:
        for i in [0,3,6]:
            block(.44+s*1.071,.021,4.418-i*.34,.141,(i+1)*.15+.54,.15,ivory)
        tube((.44+s*1.071,.65,4.522),(.44+s*1.071,1.96,1.581),.074,stone)
    ware(.44,1.307,-.61,[(0,1.33),(.16,1.33),(.24,1.107),(.51,.624),(.73,.58)],ink)
    cyl(.44,2.028,-.61,.72,.083,gold,32)
    for i in [-1,1]:
        tube((.44+i*.747,1.72,-.61),(.44+i*1.71,3.594,-.61),.072,'a2793d')
    origin=(.44,3.712,-.61)
    circle(origin,(1,0,0),(0,1,0),1.818,.079,'926136',56)
    circle(origin,(1,0,0),(0,0,1),1.905,.074,gold,56)
    group('ASphere')
    circle(origin,(.84,.543,0),(0,0,1),1.72,.066,'e2b66b')
    circle(origin,(0,1,0),(0,0,1),1.482,.071,gold)
    circle(origin,(.87,-.493,0),(0,0,1),1.198,.051,'ba7f45')
    tube((-.524,2.032,-.61),(1.404,5.392,-.61),.043,gold)
    ware(.44,3.712,-.61,[(.421*sin(i*pi/12),.424*cos(i*pi/12)) for i in range(-5,6)],'!dda03e')
    group('B')
    mound(-5.061,-.27,2.31,2.321,.48)
    house(-5.326,.474,-.36,1.967,1.851,1.769,1.115,False)
    lantern(-5.326,1.876,.513,1.19)
    group('C')
    mound(5.45,.073,1.852,2.201,.567)
    # Bronze sighting tube on three legs.
    for i in range(3):
        a=tau*i/3
        tube((5.61+.778*cos(a),.52,.554+.784*sin(a)),(5.609,2.129,.554),.074,wood)
    tube((4.824,1.873,.866),(6.698,2.963,.11),.127,'a77336',16,.267)
    tube((6.515,2.86,.18),(6.711,2.97,.103),.293,gold,16)
    tube((6.711,2.97,.103),(6.743,2.991,.091),.215,ink,16)
    group('Tree');bamboo(5.142,-1.28,.779,.53)
    for x in [-2.171,3.079]:lamp(x,1.318,.582,.76)
    export('platform',pivots={'ASphere':origin})

def tools():
    group('Table')
    # The individual sorts stay separate so a ray can pick any of the 20 tools.
    for s in [-1,1]:
        for t in [-1,1]:block(4.51*s,-.076,2.849*t,.572,.927,.552,beam)
    block(0,.385,0,10.47,.45,6.98,beam,.079)
    block(0,.802,0,10.823,.213,7.282,wood,.064)
    block(0,1.002,0,10.273,.046,6.864,'4b352a')
    for s in [-1,1]:
        block(5.196*s,.993,0,.14,.232,7.117,'c18750')
        block(0,.993,s*3.467,10.363,.232,.149,'c18750')
    for j in range(20):
        group('Sort'+str(j))
        x=(j%5-2)*1.969;z=(j//5-1.5)*1.649
        block(x,1.017,z,1.825,.468,1.508,'668379' if j<18 else '8c3b29',.064)
        block(x,1.357,z,1.783,.264,1.468,'acccc0' if j<18 else 'c15d41',.061)
    group('A')
    mound(-6.304,-.349,1.34,2.155,.397)
    bamboo(-6.411,-.645,.963,.382)
    group('B')
    mound(6.317,-.04,1.407,2.557,.432)
    lamp(6.339,.413,.529,1.142)
    group('C')
    block(4.621,1.182,-3.458,.577,.427,.572,red)
    cyl(4.617,1.608,-3.454,.184,.363,red,10,.248)
    export('tools',pivots={'Sort'+str(i):((i%5-2)*1.969,0,(i//5-1.5)*1.649) for i in range(20)})

def life():
    group('A')
    mound(-2.57,-.982,4.771,3.496,.502)
    house(-2.47,.487,-1.017,4.677,3.232,2.49,1.486,False)
    for x in [-4.345,-.583]:
        block(x,.705,-2.374,.733,2.07,.104,wood)
        for i in range(4):block(x,.882+i*.446,-2.309,.589,.401,.028,'e1bb80',.012)
        lantern(x,2.549,.831,1.113)
    block(-2.461,1.025,-1.534,3.487,.163,.734,beam)
    for x in [-3.65,-1.266]:block(x,.655,-1.564,.228,.451,.498,wood)
    bamboo(-5.963,-.29,.827)
    group('B')
    mound(5.51,-1.359,1.847,2.224,.531)
    grove(5.807,-1.911,.972,.486,False,-1)
    jetty(4.098,.871,3.542,2.459,.492)
    books(4.43,.492,1.1,1.027)
    lamp(5.456,.499,.223,.702)
    group('C')
    # Large celadon teapot and pair of flared cups on a timber tea tray.
    jetty(-.418,2.394,5.391,2.74,.554)
    group('CPot')
    ware(-.878,.554,2.201,[(0,.527),(.107,.669),(.436,.854),(.857,.777),(1.113,.531),(1.199,.446)],jade)
    ware(-.878,1.687,2.201,[(0,.571),(.096,.591),(.235,.204),(.282,.08),(.396,.125),(.436,.103)],ink)
    line([(-1.39,1.458,2.201),(-1.977,1.659,2.201),(-2.188,1.38,2.201),(-2.183,1.058,2.201),(-1.491,.79,2.201)],.101,ink,10)
    tube((-.348,1.227,2.201),(.336,1.384,2.201),.331,jade,14,.172)
    tube((.293,1.344,2.201),(.68,1.795,2.201),.181,jade,14,.123)
    group('C')
    for x,z in [(1.091,2.981),(1.614,1.956)]:
        ware(x,.529,z,[(0,.249),(.128,.25),(.351,.384),(.453,.387)],ivory)
        cyl(x,.967,z,.342,.018,'b76f31',24)
    export('life',pivots={'CPot':(-.878,1.17,2.201)})

def river_boat():
    group('A')
    # High curved prow and a battened sail with a visible belly.
    def hull(t,r=1):
        return (-.763+3.534*t,.798+.61*t**4,(1.263*(1-t*t)**.69+.024)*r)
    for side in [-1,1]:
        edge=[]
        for i in range(33):
            t=(i-16)/16
            x,y,w=hull(t)
            edge.append((x,y,.761+side*w))
        line(edge,.065,'c38d50',8)
        lower=[(x,(y-.798)*.66-.118,.761+(z-.761)*.715) for x,y,z in edge]
        mesh(lower+edge,[(i,i+1,i+34,i+33) for i in range(32)],beam,[.55]*33+[1]*33)
        mesh(edge+[(x,y,.761) for x,y,z in edge],[(i,i+1,i+34,i+33) for i in range(32)],wood)
    cyl(-1.204,.771,.714,.083,5.478,beam,10,.054)
    def sail(t,u):
        return (-1.334+(3.051-.827*t)*u,.96+t*4.917+(.356-.692*t)*u,.781+.536*sin(pi*u)*(.73+.27*sin(pi*t))+.059*sin(10*pi*t))
    cloth=[sail(i/30,j/16) for i in range(31) for j in range(17)]
    mesh(cloth,[(i,i+1,i+18,i+17) for i in range(510) if i%17<16], 'f3dfb7')
    for i in range(6):line([sail(i/5,j/16) for j in range(17)],.036,wood)
    for j in (0,1):line([sail(i/30,j) for i in range(31)],.033,wood)
    mesh([(-1.212,6.177,.715),(-2.74,5.958,.795),(-1.211,5.762,.715)],[(0,1,2)],red)
    cyl(1.865,.931,.63,.045,1.131,beam)
    tube((1.564,2.051,.63),(2.33,2.051,.63),.047,beam)
    lantern(2.226,1.65,.63,1)

def weekly():
    river_boat()
    group('B')
    mound(-5.66,-1.161,1.987,2.283,.411)
    grove(-5.567,-1.419,.977,.408,True)
    stones(-5.682,-.381,.68,.36)
    jetty(-5.162,1.203,1.911,2.429,.473)
    lamp(-5.379,.466,1.538,.931)
    group('C')
    mound(5.722,-.302,1.948,2.203,.544)
    # A wayside post box for the reference volumes.
    block(5.68,.537,.031,.324,1.132,.274,beam)
    block(5.68,1.651,.031,1.649,1.173,1.095,red)
    block(5.68,2.338,.583,1.14,.185,.098,'54362a')
    roof(5.68,2.806,.031,2.289,1.799,.587,ridge=.583)
    stairs(5.58,.013,2.478,1.6,4,.322,.132)
    export('weekly',pivots={'A':(-.763,0,.761)})

def about():
    group('A')
    mound(-.71,-1.71,6.045,2.394,.486)
    # A circular moon gate, carved completely through the plaster screen.
    for s in [-1,1]:
        block(s*3.306,.47,-1.84,2.25,4.412,.417,ivory)
        for j in [-1,1]:
            rows=[]
            for i in range(25):
                dx=i*2.186/24
                y=2.67+j*sqrt(max(0,2.186**2-dx**2))
                rows.append([(s*dx,yy,z) for yy,z in [(y,-2.05),(y,-1.635),(2.67+j*2.213,-1.635),(2.67+j*2.213,-2.05)]])
            shell(rows,ivory)
    for z in [-2.031,-1.631]:circle((0,2.67,z),(1,0,0),(0,1,0),2.18,.121,ink,64)
    block(0,4.852,-1.85,9.256,.191,.764,ink)
    block(0,5.011,-1.85,9.126,.11,.331,tile)
    grove(-5.64,-.811,1.076,.418,True)
    group('B')
    jetty(.212,1.267,7.482,4.814,.506)
    block(.153,.474,1.477,4.151,.568,3.899,'bc743d')
    block(.153,.993,1.477,4.169,.165,3.929,'e4af6c')
    for j in range(-6,7):
        block(.153+j*.302,1.157,1.477,.017,.011,3.443,beam,.002)
        block(.153,1.157,1.477+j*.285,3.639,.011,.019,beam,.002)
    for x in [-4,0,4]:
        for z in [-4,0,4]:cyl(.153+x*.302,1.166,1.477+z*.285,.049,.014,ink,10)
    group('BStones')
    for i,(x,z) in enumerate([(-4,3),(4,-4),(3,3),(-3,-3),(-3,2),(-4,1),(2,3),(2,2),(1,1),(1,2),(3,2),(0,2),(-3,-1),(-2,0),(2,-3),(-2,1),(-2,2),(0,-1),(3,1),(0,1)]):
        ware(.153+x*.302,1.17,1.477+z*.285,[(0,.115),(.046,.143),(.111,.093)],'243836' if i%2==0 else 'ffffeb',12)
    group('B')
    for s in [-1,1]:
        x=.158+s*2.858
        ware(x,.497,1.054,[(0,.378),(.21,.571),(.551,.622),(.689,.536)],beam)
        cyl(x,1.175,1.054,.476,.011,'44342a',18)
        for i in range(7):
            a=i*tau/7
            ware(x+.321*cos(a),1.147,1.054+.323*sin(a),[(0,.116),(.067,.149),(.126,.083)],'213233' if s==1 else 'ffffeb',12)
    group('C')
    mound(5.793,-.238,1.812,2.334,.429)
    lamp(5.78,.421,.31,1.598)
    bamboo(5.743,-1.111,1.06,.421)
    stones(5.06,.641,.726,.411)
    export('about')

if __name__=='__main__':
    for build in (systems,cloud,data,delivery,platform,tools,life,weekly,about):
        if len(sys.argv)==1 or build.__name__ in sys.argv[1:]:
            reset()
            build()
