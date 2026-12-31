"""One continuous miniature garden for the index. Coordinates in Y-up metres.
Run with the same Blender Python as gardens.py. No detailed scenes are opened.
"""
from math import pi, sin, cos, sqrt
from studio import objects, reset, group, shell, box, tube, cyl, mesh, rock, export
from gardens import ring, ink, tile, red, gold, wood, beam, ivory, paper

tau=2*pi
reset()
# The water mesh supplies the lid. Omit the saucer cap just below it: at
# a high view angle the reflector's clip bias can pick it up as a flat sky.
objects['Ground'][1].pop()

def course(knots,n=4,closed=True):
    """Interpolate the shore or a path without hard corners."""
    result=[]
    def at(i):
        return knots[i%len(knots)] if closed else knots[max(0,min(len(knots)-1,i))]
    for i in range(len(knots)-(0 if closed else 1)):
        for j in range(n):
            t=j/n
            result.append(tuple(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))
                                for a,b,c,d in zip(at(i-1),at(i),at(i+1),at(i+2))))
    if not closed:result.append(knots[-1])
    return result

# A notch at each end of the lake opens a sightline down the valley.
def bank(cx,cz,knots,h=.31,c='9db685'):
    outline=course(knots)
    def edge(r,y):
        return [(cx+(x-cx)*r,y,cz+(z-cz)*r) for x,z in outline]
    shell([edge(r,y) for r,y in [(1,-.045),(.993,.085),(.957,h-.075)]],
          'b6b8a2',True,[.49,.95,1.03])
    shell([edge(r,y) for r,y in [(.958,h-.078),(.943,h-.021),(.901,h)]],
          c,True,[.54,.83,1.04])
def path(points,y=.317,w=.18):
    line=course(points,6,False)
    strip=[]
    for i,(x,z) in enumerate(line):
        a,b=line[max(0,i-1)]
        u,v=line[min(i+1,len(line)-1)]
        f=w/2/max(.001,sqrt((u-a)**2+(v-b)**2))
        for k in (-f,f):strip.append((x+k*(b-v),y,z+k*(u-a)))
    mesh(strip,[(i,i+2,i+3,i+1) for i in range(0,len(strip)-2,2)],'e5d7ac')

group('Shores')
bank(-3.91,-.6,[(-7.49,-.83),(-6.2,-2.9),(-4.0,-4.19),(-2.15,-4.95),
   (-.46,-4.84),(.27,-3.81),(.08,-2.67),(-1.79,-1.71),(-1.78,-.84),
   (-1.52,.15),(-2.07,.93),(-3.61,1.31),(-3.77,2.1),(-3.13,2.95),
   (-4.07,3.54),(-5.47,2.86),(-6.85,1.97),(-7.56,.53)])
bank(4.19,-.31,[(1.52,-4.41),(2.67,-4.66),(4.3,-4.13),(5.32,-3.1),
   (6.49,-2.39),(7.38,-1.24),(7.55,.04),(6.91,1.23),(6.55,2.25),
   (4.53,3.57),(3.18,3.85),(2.66,3.26),(3.57,2.48),(4.84,1.61),
   (4.67,.59),(3.81,.41),(2.68,.89),(1.61,.34),(1.44,-.4),(2.45,-1.82),
   (1.36,-2.38),(.94,-3.67)],c='a8bc8b')
path([(-6,.66),(-5.1,.6),(-4.42,-.64),(-3.59,-.81),(-2.98,-.19),(-1.67,0)])
path([(-4.72,.14),(-4.45,1.18),(-4.84,2.02),(-4.34,2.52)])
path([(-3.6,-.81),(-3.11,-1.77),(-2.28,-2.05),(-1.44,-3.04)])
path([(1.68,0),(3,-.42),(3.89,-.56),(4.95,-1.31)])
path([(3,-.42),(3.39,-1.42),(3.08,-2.36),(2.66,-3.5)])
path([(3.89,-.56),(4.83,.11),(5.78,.89),(5.42,1.95),(3.57,3.11)])

def oval(x,y,z,rx,rz,h,c,n=16):
    shell([ring(x,y+h*v,z,rx*r,rz*r,n) for v,r in [(-.11,1),(.3,.94),(.76,.68),(1,.38)]],
          c,True,[.66,.79,.95,1.04])

# Loose, stepped pine pads leave the temple silhouettes open.
def pine(x,z,k=1,y=.3,autumn=False,sign=1):
    group('Grove')
    greens=['375f50','48785d','62875f','78975e'] if not autumn else ['99452a','bb5731','cd7039','e1974f']
    def p(u,v,w=0):return x+sign*u*k,y+v*k,z+w*k
    tube(p(0,-.04),p(-.1,.58),.085*k,'674833',6,.049*k)
    tube(p(-.1,.58),p(.09,1.17),.057*k,'60422e',6,.026*k)
    for i,(u,v,w,r) in enumerate([(-.38,.76,.11,.45),(.31,.94,.04,.45),(-.13,1.13,-.14,.42),(.06,1.32,0,.39)]):
        tube(p(-.07,v*.65),p(u,v,w),.04*k,'69472f',5,.022*k)
        a,b,d=p(u,v,w)
        angles=[j*tau/11 for j in range(11)]
        shell([[(a+k*rr*r*cos(t)*(1+.089*sin(3*t+i)),b+k*h+.052*k*sin(t+i),d+k*rr*r*.78*sin(t))
                for t in angles] for rr,h in [(.64,-.124),(1,-.041),(.86,.064),(.47,.162)]],
              greens[i],True,[.49,.67,1.02,1.12])

group('Cliffs')
for x,z,w,h in [(-3.42,-3.35,1.28,1.46),(-2.76,-3.75,.91,1.94),(-1.84,-4.31,.91,1.26),
                 (-.55,-4.07,.76,1.08),(1.94,-4.06,.76,1.15),(3.88,-3.39,.91,1.61),
                 (4.52,-3.38,.72,1.05),(-6.35,-1.48,.83,1.09),(6.49,-.65,.77,.86)]:
    rock(x,.18,z,w,h,.78*w,'7f9b8b')
for x,z,r,h in [(-2.68,-.21,1.01,.295),(-5.58,1.96,.79,.23),(-5.83,-1.05,1.34,.39),
                 (.0,-3.85,.33,.28),(6.1,-.41,1.04,.37),(4.91,2.43,.79,.31)]:
    oval(x,.29,z,r,.66*r,h,'8ca97b')
for args in [(-6.72,-1,.86),(-5.71,-.86,.89,.54,True),(-3.22,-2.64,1.04,.77),
             (-2.58,-.48,1.07,.446),(-3.27,-.49,.56,.39),
             (-6.54,1.49,.51,.36),(-.30,-3.37,.63),
             (3.72,-2.58,.91,.62),(6.22,-.49,1.12,.53,False,-1),(6.74,-.17,.57,.35),
             (5.52,2.51,.68,.34,True),(4.87,2.58,.49,.37),(2.76,-1.1,.65)]:
    pine(*args)
group('Lakeside')
for x,z,k in [(-6.9,1.26,.56),(-5.78,2.32,.41),(-2.07,.44,.39),(-3.48,1.21,.32),
              (-.52,-2.75,.336),(1.49,-2.35,.4),(2.23,.53,.46),(6.26,1.84,.57),
              (4.53,3.36,.44),(-4.28,3.41,.34),(-2.75,-1.22,.36)]:
    rock(x,.09,z,k,k*1.13,k*.84,'8b9987')
    rock(x+.78*k,.08,z+.41*k,k*.67,k*.65,k*.57,'b1af91')

def slab(x,y,z,w,h,d,c=ivory):
    box((x,y+h*.5,z),(w,h,d),c)
def lamp(x,y,z,r=.071):
    cyl(x,y-r,z,r,r*2,'!de5424',8,r*.91)
    cyl(x,y+r,z,r*.66,r*.39,beam,6)
    cyl(x,y-r*1.58,z,r*.36,r*.58,gold,6)

def roof(x,y,z,w,d,h,ridge,c=tile):
    # A quadratic sweep in three bands and raised eave tips, continuous ridgeline.
    def row(t,drop=0):
        out=[]
        for face in range(4):
            for i in range(6):
                s=i/3-1
                u,v=[(s,-1),(1,s),(-s,1),(-1,-s)][face]
                out.append((x+u*(ridge+(w*.5-ridge)*t),
                            y+h*((1-t)**2+.15*(1-t)+.34*(abs(u*v)*t)**3)-drop,z+v*d*t*.5))
        return out
    shell([row(1,.058),row(1)],ink,True,[.57,.84])
    shell([row(t) for t in [1,.63,.28,.006]],c,True,[.93,1,1.02,1.04])
    for j in range(0,24,6):
        a=row(.01)[j]
        for t in [.28,.63,1,1.084]:
            b=row(t)[j]
            tube(a,b,.026,ink,5)
            a=b
    if ridge:
        slab(x,y+h*1.12,z,2*ridge+.14,.058,.067,ink)
    else:cyl(x,y+h*1.12,z,.048,.164,gold,8,.016)

def hall(x,y,z,w,d,h,c=tile,open=False):
    slab(x,y,z,w+.17,.107,d+.17)
    if not open:
        slab(x,y+.1,z,w-.13,h-.1,d-.1,'f6eccf')
        for t in [-.29,0,.29]:
            slab(x+w*t,y+.167,z+d*.5-.042,w*.221,h*.61,.046,beam)
            slab(x+w*t,y+.231,z+d*.5-.012,w*.171,h*.38,.023,'e3a25b')
            slab(x+w*t,y+.231,z+d*.5+.001,.028,h*.38,.018,red)
    for s in [-1,1]:
        for a in [-1,1]:cyl(x+s*(w*.5-.035),y+.055,z+a*(d*.5-.035),.048,h,red,6)
    slab(x,y+h,z,w+.21,.086,d+.21,beam)
    roof(x,y+h+.121,z,w+.61,d+.57,.41,w*.307,c)
    for s in [-1,1]:lamp(x+s*(w*.5+.067),y+h-.118,z+d*.49)

group('systems')
slab(-4.57,.28,-2.01,2.26,.559,1.27,'9fa99a')
slab(-4.57,.84,-2.01,2.36,.082,1.33)
for i in range(-4,5):slab(-4.57+.261*i,.916,-1.42,.157,.142,.143,'cbc4a9')
slab(-4.57,.31,-1.37,.5,.42,.067,'573b2a')
hall(-4.57,.918,-2.04,1.34,.79,.572)
group('cloud')
x,z=-1.23,-3.29
for i in range(3):cyl(x,.283+i*.122,z,1.18-i*.117,.136,ivory if i!=1 else 'bdbaa2',8)
y=.63
for i in range(5):
    k=.89**i
    cyl(x,y,z,.713*k,.469*k,paper,8)
    cyl(x,y+.124*k,z,.72*k,.237*k,'bc683a',8)
    for j in range(8):cyl(x+.711*k*cos(j*pi/4),y,z+.711*k*sin(j*pi/4),.042*k,.471*k,red,5)
    cyl(x,y+.42*k,z,.83*k,.08*k,beam,8)
    roof(x,y+.511*k,z,2.06*k,2.06*k,.382*k if i<4 else .69*k,0)
    y+=.749*k
cyl(x,y+.26,z,.066,.381,gold,7,.017)

for i in range(4):
    slab(-1.23,.312,-1.919-i*.113,.544,(i+1)*.079,.115,ivory)
group('data')
hall(5.05,.305,-1.87,1.64,1.04,.692,'3f6263')
hall(5.05,1.163,-1.87,1.18,.831,.489,'3a5657')
group('life')
hall(-5.96,.308,.63,1.45,.89,.708,'8b6139')
slab(-5.25,.31,1.28,.57,.146,.48,wood)
cyl(-5.25,.461,1.28,.166,.13,'336454',9)
group('about')
for s in (-1,1):
    for t in (-1,1):cyl(3.05+s*.789,-.07,3.225+t*.57,.058,.548,beam,7)
slab(3.05,.318,3.225,2,.099,1.382,wood)
hall(3.05,.418,3.09,1.208,.99,.91,open=True)
slab(3.05,.52,3.63,.57,.188,.44,wood)
slab(3.05,.709,3.63,.67,.052,.484,'e5b767')


group('network')
def arch(t):
    return .308+.748*(1-t*t)
def deck(t):
    h=arch(t)
    return [(1.964*t,h+.12,-.453),(1.964*t,h+.12,.453),
            (1.964*t,h-.237-.62*t**4,.453),(1.964*t,h-.237-.62*t**4,-.453)]
shell([deck(i/16) for i in range(-16,17)],'ede2c9')
for side in (-1,1):
    z=side*.432
    for i in range(-8,9):
        t=i/8
        if i%2==0:
            slab(1.964*t,arch(t)+.115,z,.093,.332,.091,ivory)
        if i<8:tube((1.964*t,arch(t)+.383,z),(1.964*(t+.125),arch(t+.125)+.383,z),.04,ivory,6)
    for x in (-1.96,1.96):lamp(x,.632,z,.066)

group('tools')
# Movable type on a table under a short hanging scroll.
x,z=-3.63,2.62
for a in (-1,1):
    for b in (-1,1):slab(x+a*.851,.03,z+b*.591,.093,.519,.093,beam)
slab(x,.402,z,2.04,.16,1.39,beam)
slab(x,.56,z,2.13,.061,1.48,wood)
for j in range(3):
    for i in range(5):
        high=i==3 and j==1
        h=.35 if high else .145
        a=x+(i-2)*.38
        b=z+(j-1)*.412
        slab(a,.625,b,.348,h,.37,red if high else 'edcb8d')
        # Incised type: 工, 山 and 三. Vary the sorts without a font texture.
        color=paper if high else ink
        ch=(i+j)%3
        for t in [-1,1]:
            if ch==1:slab(a+t*.084,.626+h,b,.039,.012,.177,color)
            else:slab(a,.626+h,b+t*.084,.194,.012,.039,color)
        if ch==1:slab(a,.626+h,b+.084,.203,.012,.041,color)
        if ch==2:slab(a,.626+h,b,.158,.012,.035,color)
        else:slab(a,.626+h,b-.014,.041,.012,.205,color)
for a in [-.909,.909]:cyl(x+a,.56,z-.69,.035,.713,beam,7)
tube((x-1.03,1.283,z-.69),(x+1.03,1.283,z-.69),.05,wood)
for a in [-.8,.8]:lamp(x+a,1.12,z-.681)

def hoop(p,u,v,r,thick,c,n=28):
    # Closed bands, sharing the vertices between adjacent faces.
    def band(t,w):
        return [tuple(a+r*t*(cos(i*tau/n)*b+sin(i*tau/n)*d)+w*(u[(k+1)%3]*v[(k+2)%3]-u[(k+2)%3]*v[(k+1)%3])
                      for k,(a,b,d) in enumerate(zip(p,u,v))) for i in range(n)]
    shell([band(a,b) for a,b in [(1,-thick),(1,thick),(1-thick*2/r,thick),(1-thick*2/r,-thick),(1,-thick)]],c,False)
group('platform')
x,z=2.4,-3.31
for y,r,h,c in [(.29,1.12,.19,'a5aa97'),(.476,1.01,.263,'cdc7af'),(.737,1.054,.105,ivory),
                (.838,.33,.29,ink),(1.12,.29,.072,gold)]:
    cyl(x,y,z,r,h,c,8)
o=(x,1.82,z)
for u,v,r,c in [((1,0,0),(0,1,0),.775,'a66932'),((1,0,0),(0,0,1),.839,gold),
                ((.8,.6,0),(0,0,1),.67,'e6b056'),((0,1,0),(0,0,1),.56,gold)]:
    hoop(o,u,v,r,.037,c)
oval(x,1.707,z,.227,.227,.31,'!eb9f36',10)
tube((x-.523,1.2,z),(x+.591,2.55,z),.029,beam)

for i in range(5):
    slab(2.4,.31,-1.92-i*.109,.514,(i+1)*.106,.112,ivory)
group('delivery')
hall(5.37,.302,.638,1.42,.944,.636)
slab(4.25,.387,.37,1.21,.126,.42,wood)
for sign in [-1,1]:tube((3.925+sign*.477,.04,1.49),(3.925,.741,1.49),.063,beam,6)
tube((3.925,.741,.447),(3.925,.741,1.622),.111,gold,9)
group('Wheel')
for side in [-1,1]:
    hoop((3.925,.741,1.158+.15*side),(1,0,0),(0,1,0),.824,.052,wood)
for i in range(12):
    a=i*pi/6
    x=3.925+.811*cos(a)
    y=.741+.811*sin(a)
    tube((3.925,.741,1.158),(x,y,1.158),.035,wood,5)
    tube((x,y, .949),(x,y,1.367),.056,'bc8046',5)

group('weekly')
x,z=-.33,3.54
shell([[(x+1.146*r*cos(a),v+.201*cos(a)**6,z+.411*r*sin(a)) for a in [i*pi/10 for i in range(20)]]
      for r,v in [(.69,-.07),(.94,.16),(1,.226)]],beam,True,[.45,.98,1.33])
cyl(x-.189,.2,z,.026,1.638,wood,7)
def sail(t,u):return (x-.215+(.968-.31*t)*u,.297+t*1.4+(.134-.224*t)*u,z+.174*sin(pi*u)+.038*sin(t*3*pi))
mesh([sail(i/10,j/6) for i in range(11) for j in range(7)],
     [(k,k+1,k+8,k+7) for k in range(70) if k%7<6],'f9e4bc')
for j in range(5):
    for i in range(4):tube(sail(j/4,i/4),sail(j/4,(i+1)/4),.014,'a46030',5)
mesh([(x-.2,1.855,z),(x-.718,1.764,z+.123),(x-.2,1.654,z)],[(0,1,2)],'c34028')
lamp(x-.797,.45,z)
# Turn the buildings toward the water. Preserve the wheel axle in local space.
def place(name,x,z,turn,dx=0,dz=0,scale=1):
    for key,(v,_,_) in objects.items():
        if key.split('/')[0]!=name:continue
        for i,(u,b,h) in enumerate(v):
            v[i]=(x+dx+scale*((u-x)*cos(turn)-(b+z)*sin(turn)),
                  -z-dz+scale*((u-x)*sin(turn)+(b+z)*cos(turn)),.312+(h-.312)*scale)

place('systems',-4.57,-2.01,.235,-.08,-.176,.94)
place('life',-5.96,.63,.449,.09,.02,.964)
place('tools',-3.63,2.62,.162,-.175,.186,.902)
place('about',3.05,3.09,-.38,-.586,.401,.886)
place('data',5.05,-1.87,-.39,-.17,-.213,.901)
place('delivery',4,.85,0,.211,-.27,.937)
place('Wheel',4,.85,0,.211,-.27,.937)
place('cloud',-1.23,-3.29,.169,-.148,-.171,.947)
place('platform',2.4,-3.31,-.14,-.02,-.111,.97)
export('overview',pivots={'weekly':(x,0,z),'Wheel':(4.141,.714,.869)})
