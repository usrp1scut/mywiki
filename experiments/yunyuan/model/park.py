"""A single garden across four seasons. Clickable groups share the lake, in Y-up metres."""
from math import sin,cos,pi
from random import Random
from studio import reset,group,limb,objects,rock,tube,cyl,mesh,shell,export
from gardens import ring,beam,ink,wood,ivory,red,tile
from miniature import crag,bank,path,place,slab,lamp,hall,tower,bridge,boat
from seasons import lily,floret
from guanshan import outpost
from dongli import hamlet

reset()
objects['Ground'][1].pop()
rng=Random(73)
tau=pi*2

def pad(x,y,z,r,h,c,phase=0):
    def level(radius,t):
        row=[]
        for j in range(13):
            a=tau*j/13
            s=r*radius*(1+.105*sin(3*a+phase)+.052*cos(5*a))
            row.append((x+s*cos(a),y+h*(t+.16*cos(a+phase)),z+.77*s*sin(a)))
        return row
    shell([level(u,v) for u,v in [(.62,-.77),(1,-.19),(.94,.36),(.55,.95)]],c,True,[.53,.76,1.05,1.19])

def tree(x,y,z,k,palette,sign=1):
    tones={
      'pine':['325747','3b7055','548064','628d62','799558'],
      'peach':['d96d73','ec9093','f19996','ffaea4','ffd0b2'],
      'maple':['9d3328','bd3821','d04d28','df6626','f39539']
    }[palette]
    def p(u,v,w,r):return (x+sign*k*u,y+k*v,z+w*k,r*k)
    limb(p(0,-.11,0,.145),p(-.18,.54,.03,.11),p(.13,1.16,0,.073),p(-.09,1.65,-.04,.032))
    for i,(a,b,d,r) in enumerate([(-.76,.79,.19,.58),(.71,1.02,.16,.62),(-.52,1.29,-.15,.63),(.38,1.5,-.23,.59),(-.1,1.8,.09,.64)]):
        start=(-.16,.47,.02) if i<2 else (.07,1,0)
        limb(p(*start,.064),p(a*.7,b-.23,d*.5,.044),p(a,b,d,.021))
        u,v,w,_=p(a,b,d,0)
        h=.146 if palette=='pine' else .31
        pad(u,v,w,k*r,k*h,tones[i],i)
        if palette=='peach':
            for j in range(3):
                cx,cz=rng.uniform(-.38,.38),rng.uniform(-.23,.3)
                pad(u+k*cx,v+k*(.16+.08*sin(j)),w+k*cz,k*.316,k*.193,tones[min(i+1,4)],i+j)
            for j in range(6):
                a=rng.uniform(-1.4,1.4)
                floret(u+k*r*.89*sin(a),v+k*.13,w+k*r*.76*cos(a),k*.07,'fff0ce')

def cobbles(x,z,r=.36,y=.16):
    for i in range(3):
        k=r*[1,.73,.49][i]
        rock(x+.54*r*i,y,z+.66*r*i,k,k*1.13,k*.91,['87927f','a8a794','c6bba2'][i])

# A high step and a red maple canopy echo the pavilion in the autumn view.
group('autumn')
bank(-4.69,-2.1,[(-7.32,-.52),(-6.28,-2.65),(-4.61,-3.86),(-2.75,-3.74),(-2.33,-1.84),(-3.34,-.97),(-5.28,-.52)],.44,'a3a869')
crag(-4.66,-2.41,1.6,1.06,1.21,'969d71')
cyl(-4.47,.53,-2.35,1.09,.57,'a5a471',10,.95)
hall(-4.47,1.1,-2.35,1.19,.93,.87,open=True)
for i in range(7):
    slab(-4.53+.12*sin(i*.57),.24,-.36-i*.213,.73,.09+i*.126,.226,'d7c5a4')
tree(-5.96,.43,-2.09,1.023,'maple',-1)
tree(-6.48,.37,-1.28,.58,'maple')
cobbles(-6.85,-.81)
for x,z,w,h in [(-4.11,-3.32,.96,1.97),(-3.49,-3.44,.73,2.47),(-2.85,-3.74,.72,1.75)]:
    crag(x,z,w,h,w*.78,'799186',x)

# A ravine fringed with dark pine. The white threads return to open water.
group('systems')
for x,z,w,h in [(-2.94,-2.42,.93,1.88),(-2.02,-2.82,.87,2.67),(-1.48,-2.46,.59,1.42),(-3.6,-1.78,.72,1.23)]:
    crag(x,z,w,h,w*.82,'648579',z)
tree(-2.98,1.41,-2.23,.74,'pine')
group('systems/Current')
for n in range(9):
    x=-2.59+n*.062
    width=.065
    height=1.65-.08*sin(n*.85)
    rows=[(height,-2.48),(height-.04,-2.04),(.89,-1.92),(.67,-1.66),(.05,-1.21)]
    v=[(x+u,y,z-.03*sin(n*3)) for y,z in rows for u in [0,width]]
    mesh(v,[(j,j+1,j+3,j+2) for j in range(0,8,2)],['87c4c2','c0e9df','a8d7d7'][n%3])
group('systems')
for i in range(9):
    rock(-2.67+i*.088,.045,-1.18+.06*sin(i),.159,.07,.101,'e5f2e4')
cobbles(-1.72,-1.42,.46,.075)

group('cloud')
tower(lit=True)
place('cloud',-1.23,-3.29,.12,1.44,-.32,.87)
bank(.18,-3.36,[(-1.61,-3.66),(-1.15,-4.85),(.48,-5.21),(1.69,-4.47),(1.87,-3.05),(1.04,-2.28),(.18,-1.78),(-1.15,-2.15)],.31,'98ae7b')
cobbles(-1.15,-2.49,.33)
tree(1.19,.28,-3.15,.51,'pine')
for i in range(5):
    cyl(.25+.44*sin(i*.94),.005,-1.86+i*.37,.182,.136,'d8d3b4',8,.164)

# Snow, carved stone and a single red plum at a moon gate.
group('winter')
snow='f0f4ec'
bank(4.24,-2.27,[(1.92,-3.39),(2.56,-4.63),(4.68,-3.89),(6.52,-2.51),(7.26,-1.14),(6.15,-.21),(4.34,-.43),(2.81,-1.35)],.39,snow)
for x,z,w,h in [(2.86,-3.77,1.07,1.55),(3.75,-3.65,.81,1.21),(5.77,-2.1,.88,.97)]:
    crag(x,z,w,h,w*.7,'a6bebe',x)
    rock(x+w*.17,h*.84,z,w*.46,h*.227,w*.36,snow)
x,y,z=3.48,1.22,-2.17
def gate(a,r,d):return (x+r*cos(a),y+r*sin(a),z+d)
for i in range(32):
    a=tau*i/32;b=tau*(i+1)/32
    shell([[gate(t,r,d) for r,d in [(.701,-.153),(.915,-.153),(.915,.153),(.701,.153)]] for t in [a,b]],'dae0d8',False,[.91,1.08])
    tube(gate(a,.735,.161),gate(b,.735,.161),.041,ink,6)
    if i<16:tube(gate(a,.92,0),gate(b,.92,0),.102,snow,7)
slab(3.48,.34,-2.17,1.68,.19,.61,'aabfbb')
def plum(x,z,k):
    def p(u,v,w,r):return x+u*k,.4+v*k,z+w*k,r*k
    limb(p(0,-.1,0,.113),p(.23,.71,0,.09),p(-.08,1.34,.1,.068),p(.19,1.87,0,.05),p(.84,2.28,0,.019))
    for i,(u,v) in enumerate([(-.83,1.26),(.9,1.07),(-.64,1.87),(.18,2.54),(.96,2.21)]):
        w=.28*sin(i)
        a,b=[(.22,.65),(.22,.67),(-.08,1.34),(.19,1.87),(.19,1.87)][i]
        m=(u*.84,v-.32,w)
        limb(p(a,b,.02,.047),p(*m,.029),p(u,v,w,.014))
        for j in range(3):
            f=u+.31*(j-1)
            g=v+.13*sin(i+j*5)
            tube(p(*m,0)[:3],p(f,g,w,.02)[:3],k*.023,beam,6,k*.008)
            for h in [.61,.91,1.13]:
                floret(*p(m[0]+(f-m[0])*h,m[1]+(g-m[1])*h,w+.02,0)[:3],k*.116,['b92639','dc343d','ed5259'][j])
plum(5.37,-1.38,1.07)
cobbles(6.06,-1.04,.4,.32)
for i in range(6):
    cyl(3.52+.36*sin(.68*i),.12,-1.781+i*.28,.18,.29,snow,8)
place('winter',4.46,-2,-.29)

# Keep the shared bank neutral so the cottage and peach trees can be picked
# independently, including the touch margin around each silhouette.
group('Ground')
bank(-4.72,1.33,[(-7.36,-.43),(-5.38,-.97),(-4.03,-.63),(-3.17,-.83),
                 (-1.68,-.44),(-1.75,.74),(-2.64,1.46),(-2.48,2.49),
                 (-2.79,3.58),(-3.89,3.99),(-5.19,3.52),(-6.61,2.35),
                 (-7.49,.88)],.325,'a6bd78')
group('spring')
tree(-5.61,.29,1.39,1.015,'peach',-1)
tree(-4.09,.29,.74,.713,'peach',1)
cobbles(-6.15,1.56,.428,.31)
rock(-5.2,.318,2.12,.194,.159,.254,'97a17b')
for j in range(15):
    a=tau*j/15
    rock(-5.61+cos(a)*.8,.341,1.35+sin(a)*.78,.06,.012,.041,'ffae99')
group('Ground')
cobbles(-2.74,.84,.379,.095)
path([(-1.96,.22),(-3.41,.18),(-3.13,1.09),(-2.936,2.22),(-3.05,2.81),(-3.69,3.093)],.332,.184)
# Fallen petals follow the curve of the cove, out of the boat's path.
for i in range(18):
    t=i/17
    r=rng.uniform(.022,.054)
    x=-2.31+.41*sin(pi*t)+rng.uniform(-.21,.21)
    rock(x,.021,1.27+2.244*t+rng.uniform(-.19,.19),r,.012,r*.72,'ffb6a1')
hamlet()

# Summer: a single tea pavilion and scattered, raised lotus flowers.
group('summer')
bank(5.1,1.34,[(1.64,-.38),(2.92,-.61),(3.98,-.14),(5.11,-.69),(6.15,-.87),(7.37,-.31),(7.24,1.24),(5.63,2.89),(4.36,3.55),(3.87,2.66),(4.21,1.41),(3.07,.98),(1.86,.82)],.317,'88aa75')
path([(1.74,.23),(3.35,.15),(4.28,.56),(5.19,1.02)],.321,.198)
tree(6.35,.31,.5,.91,'pine',-1)
cobbles(5.61,1.53,.49,.28)
cobbles(2.24,.65,.39,.13)
for x,z,k in [(2.25,2.01,.51),(3.11,3.36,.59),(3.86,4.09,.31),(1.83,4.16,.366),(3.31,1.91,.319)]:
    lily(x,z,k)
group('summer/Pavilion')
for s in [-1,1]:
    for t in [-1,1]:
        cyl(4.83+.93*s,.07,1.53+.741*t,.054,.407,beam,7)
slab(4.83,.361,1.53,2.32,.114,1.84,wood)
hall(4.83,.473,1.53,1.61,1.21,1.067,open=True)

for x,z in [(4.03,2.18),(4.7,2.18),(5.58,2.18)]:
    cyl(x,.5,z,.038,.307,beam,7)
tube((4.03,.79,2.18),(5.58,.79,2.18),.031,beam)
place('summer/Pavilion',4.83,1.53,-.24)

group('network')
bridge()
place('network',0,0,.035,0,.136,1.094)
group('weekly')
boat()
outpost()
export('park',pivots={'weekly':(-.33,0,3.54)})
