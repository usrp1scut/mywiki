"""The pass in two scales. A-D are the gate, beacon, standard and caravan."""
from math import cos, sin, pi, atan2, hypot
from random import Random
from studio import reset, export, objects, group, box, tube, cyl, shell, mesh, rock, col
from miniature import slab, roof, bank, path, lamp, course
from gardens import beam, red, gold

loess='c88a53'
stone='cba06b'
cap='e1b881'
slate='635846'
ochre='ac6332'
sand='e1b775'
rng=Random(312)

def rampart(x,y,z,w,d,h,mini=False):
    def ring(t,r):
        return [(x+u*(w/2+r),y+t,z+v*(d/2+r)) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    shell([ring(0,.14*h),ring(.28*h,.10*h),ring(h,0)],stone,True,[.55,.79,1.04])
    slab(x,y+h,z,w+.12,.091,d+.12,slate)
    slab(x,y+h+.09,z,w+.16,.079,d+.16,cap)
    crenels(x,y+h+.16,z,w,d,.20 if mini else .29)
    if not mini:
        for side in [-1,1]:
            for k in [-.27,0,.27]:
                slab(x+w*k,y+.63*h,z+side*(d*.5+h*.049),.094,.228,.04,'493e35')
                slab(x+side*(w*.5+h*.049),y+.63*h,z+d*k,.044,.228,.094,'493e35')

def crenels(x,y,z,w,d,r):
    for s in [-1,1]:
        for i in range(2):
            length=(w,d)[i]
            count=round(length/(1.56*r))
            for j in range(count+1):
                a=length*(j/count-.5)
                if i and j in (0,count):continue
                slab(x+(w*.5*s if i else a),y,z+(a if i else s*d*.5),
                     r*.67 if i else r,.88*r,r if i else r*.67,stone)

def standard(x,y,z,k=1,mini=False):
    cyl(x,y,z,.033*k,2.41*k,beam,7,.023*k)
    cyl(x,y+2.4*k,z,.064*k,.214*k,gold,6,.001)
    if not mini:group("C/Flag"+str(len(objects)))
    for start,end,c in [(0,1,'ae3020'),(.077,.123,'f4b557'),(.89,.936,'f4b557')]:
        rows=[]
        for i in range(13):
            t=i/12
            def point(v):
                u=t*(1-.155*(1-abs(2*v-1))**2)
                return (x-u*1.42*k,y+k*(2.33-.775*v+u*.084*sin(u*7)-.092*u),
                        z+k*(.176*sin(8*u)+.21*u+(.014 if start else 0)))
            rows.append([point(start),point(end)])
        mesh(sum(rows,[]),[(i,i+2,i+3,i+1) for i in range(0,24,2)],c,[.84+.28*sin(i*.8) for i in range(13) for _ in range(2)])

    if not mini:group("C")

def gate(x,y,z,k=1,mini=False):
    # A vaulted passage open to the road, voussoirs on both faces.
    def block(a,b,c,w,h,d,color):
        slab(x+a*k,y+b*k,z+c*k,w*k,h*k,d*k,color)
    for side in [-1,1]:
        block(side*1.132,0,0,1.13,1.78,1.82,stone)
        block(side*1.16,0,0,1.17,.241,1.94,slate)
        block(side*1.146,.244,0,1.146,.076,1.91,cap)
        block(side*.634,.31,0,.145,.55,1.91,'aa774e')
        if not mini:
            for i in range(24):
                a=.82+rng.random()*.782
                block(a*side,.43+rng.randrange(10)*.124,.913,.085+rng.random()*.17,.094,.014,rng.choice(['c09362','d3aa71','d8ac76']))
    for i in range(16):
        a,b=i*pi/16,(i+1)*pi/16
        def curve(t,r,d):return (x+k*r*cos(t),y+k*(.86+r*sin(t)),z+k*d)
        def lintel(t):
            return [curve(t,.57,-.91),curve(t,.57,.91)]+[(x+k*.57*cos(t),y+1.78*k,z+d*k) for d in [.91,-.91]]
        shell([lintel(a),lintel(b)],stone)
        shell([[curve(t,r,d) for r,d in [(.56,-.951),(.714,-.951),(.714,.951),(.56,.951)]] for t in (a,b)],'946340' if i%2 else 'b07a4e')
    block(0,1.77,0,3.47,.107,1.938,slate)
    block(0,1.877,0,3.56,.107,1.974,cap)
    crenels(x,y+1.98*k,z,3.38*k,1.84*k,.248*k)
    for j,(h,w,d) in enumerate([(1.99,2.38,1.27),(3.04,1.84,.973)]):
        block(0,h,0,w,.824,d,red)
        block(0,h+.197,0,w+.015,.42,d+.013,'63392b')
        for s in (-1,1):
            for n in range(-2,3):
                block(w*.206*n,h+.231,s*(d/2+.025),w*.123,.358,.038,'!cc7933')
                if not mini:block(w*.206*n,h+.231,s*(d/2+.058),.027,.36,.036,beam)
            for n in range(-3,4):
                block(w*n/5.36,h,s*(d/2+.145),.069,.79,.077,'8c3426')
        block(0,h+.72,0,w+.57,.13,d+.5,beam)
        block(0,h+.85,0,w+.64,.053,d+.54,gold)
        roof(x,y+(h+.927)*k,z,(w+1.07)*k,(d+.9)*k,(.55 if j else .48)*k,w*.32*k,'3e5954')
    for s in [-1,1]:lamp(x+s*1.32*k,y+2.482*k,z+.813*k,.121*k)
    block(0,1.505,.964,.59,.232,.06,beam)
    for n in [-1,1]:block(n*.112,1.554,1,.108,.119,.036,gold)

def outpost():
    # This small gate sits between the snowy pass and the pagoda on the back rim.
    group('guanshan')
    bank(2.38,-4.18,[(1.23,-4.75),(1.99,-5.27),(3.17,-4.96),(4.3,-4.42),(4.4,-3.94),(3.21,-3.37),(1.35,-3.65)],.67,'c49561')
    for x,z,w,h in [(1.77,-4.13,.68,.81),(2.53,-4.19,.976,.87),(3.68,-4.08,.6,.98)]:
        rock(x,.35,z,w,h,w*.83,'aa8b5e')
    slab(2.53,.58,-4.14,1.59,.687,.91,stone)
    gate(2.53,1.264,-4.14,.416,True)
    for side in [-1,1]:
        rampart(2.53+side*.95,.49,-4.16,.434,.54,1.255,True)
    standard(3.702,1.86,-4.18,.53,True)
    for i in range(9):
        slab(2.54-i*.106,.28,-3.64+i*.133,.45,.987-i*.101,.176,'ceb88e')

def wall(knots):
    # A walkable parapet follows the changes of height on the ridge.
    points=course(knots,6,False)
    def section(i):
        x,y,z=points[i]
        a,_,b=points[max(0,i-1)]
        c,_,d=points[min(i+1,len(points)-1)]
        return x,y,z,atan2(d-b,c-a)
    def row(i,h,r,foot=False):
        x,y,z,t=section(i)
        return [(x-s*sin(t),v,z+s*cos(t)) for v,s in
                [(-.07 if foot else y-.09,-r),(y+h,-r),(y+h,r),(-.07 if foot else y-.09,r)]]
    shell([row(i,0,.34,True) for i in range(len(points))],stone)
    shell([row(i,.055,.38) for i in range(len(points))],cap)
    offset=0
    for i in range(1,len(points)):
        a,b,c,t=section(i-1)
        x,y,z,_=section(i)
        length=hypot(x-a,z-c)
        while offset<length:
            f=offset/length
            for s in [-.295,.295]:
                box((a+f*(x-a)-s*sin(t),b+f*(y-b)+.166,c+f*(z-c)+s*cos(t)),(.24,.258,.151),stone,t)
            offset+=.43
        offset-=length

def dune(x,z,w,d,h,c):
    # A windward slope folds over a sharp crest, with a shaded lee side.
    def ring(u,v,shift):
        return [(x+w*(u*cos(a)+shift),.09+h*v*(1+.11*sin(a*2+x)),z+d*(u*sin(a)+.16*v))
                for a in (j*pi/12 for j in range(24))]
    shell([ring(1,-.15,0),ring(.82,.34,.09),ring(.371,.814,.26),ring(.13,1,.382)],c,True,[.74,.89,1.08,1.21])

def camel(x,z,k):
    # Bactrian camels in single file, facing the pass.
    def p(a,b,c):return x+k*a,.258+k*b,z+k*c
    hide='875230'
    def leg(a,b,r,color):
        tube(p(*a),p(*b),r*k,color,6,.72*r*k)
    for side in [-1,1]:
        for end in [-1,1]:
            a=side*.258; c=end*.094
            stride=side*end*.094
            knee=(a+stride,.255,c)
            leg((a,.572,c),knee,.063,hide)
            leg(knee,(a+stride*.72,.026,c),.035,hide)
            box(p(a+stride*.72+.017,.025,c),(.092*k,.055*k,.068*k),beam)
        rock(*p(side*.151,.701,0),.143*k,.214*k,.126*k,hide)
        box(p(0,.54,side*.156),(.311*k,.29*k,.138*k),'9d3924',bevel=.04*k)
        box(p(0,.54,side*.159),(.046*k,.291*k,.142*k),gold)
    box(p(0,.575,0),(.746*k,.287*k,.303*k),hide,bevel=.093*k)
    leg((.258,.566,0),(.451,.637,0),.129,hide)
    leg((.445,.607,0),(.567,1.013,0),.092,hide)
    box(p(.64,1.036,0),(.283*k,.154*k,.134*k),hide,bevel=.043*k)
    leg((.552,1.063,0),(.51,1.167,0),.033,hide)
    leg((-.34,.615,0),(-.432,.3,0),.029,beam)

def pass_scene():
    reset()
    objects['Ground'][1].pop()
    # The river is the renderer's reflective surface revealed between two banks.
    bank(.7,-1.35,[(-7.94,-.6),(-6.67,-3.04),(-4.37,-4.47),(-.54,-5.55),(3.08,-5.11),(6.36,-3.45),(8.08,-.38),(7.44,1.95),(6.03,3.63),(4.26,4.69),(2.19,4.29),(.84,3.7),(-1.52,3.56),(-2.4,2.93),(-2.8,1.89),(-4.21,1.29),(-6.11,1.17)],.248,sand)
    bank(-3.41,3.28,[(-7.76,.857),(-6,2.01),(-4.01,2.52),(-3.8,3.49),(-2.48,4.41),(-.41,4.49),(1.35,5.39),(-1.95,5.37),(-4.8,4.39),(-6.73,3.05)],.212,'d7a566')
    for x,z,w,h in [(-6.12,-1.71,1.8,1.7),(-4.35,-3.24,1.81,2.54),(-3.21,-3.25,1.36,3.9),(-1.98,-3.57,1.32,2.54),(.65,-4.31,2.34,1.35),(2.86,-3.37,1.76,2.45),(4.42,-3.42,1.27,3.31),(5.57,-2.81,1.17,2.31),(6.49,-1.53,.85,1.64)]:
        rock(x,.069,z,w,h,w*.736,'967761' if x<0 else '957866')
        if h>3:
            # Frost follows the ridgeline of the top ring.
            colors=objects['Ground'][2]
            colors[-7:]=[col('e9d2ab')+(1,)]*7
    for x,z,w,d,h in [(-5.1,-1.1,2.16,1.62,1.36),(-3.16,-1.31,1.7,1.91,1.1),(2.71,-1.12,2.01,1.77,.961),(4.59,-1.21,1.86,2.32,1.41),(5.97,.339,1.74,1.32,1.07),(5.55,2.09,1.29,.808,.535),(-4.61,3.14,1.17,.59,.456),(-3.39,4.099,.712,.334,.36),(-5.87,.265,1.32,.515,.534)]:
        dune(x,z,w,d,h,loess)
    path([(-1.42,3.03),(.122,2.92),(2.51,2.86),(3.41,2.15),(1.92,1.58),(.35,1.199),(0,.619),(0,-1.73)],.255,.36)
    # A little landing at the start of the caravan road.
    for i in range(6):
        slab(-1.36-i*.147,.17,3.035-.02*i,.145,.139,.691,'986037')
    for x in [-1.45,-2.09]:
        for z in [2.692,3.31]:cyl(x,-.026,z,.039,.471,beam,7)
    for i in range(46):
        x,z=rng.choice([(-2.7,.517),(4.54,1.07),(4.07,3.17),(-1.36,1.83),(6.823,-.07)])
        a=rng.uniform(.08,.228)
        rock(x+rng.uniform(-.73,.73),.267,z+rng.uniform(-.31,.31),a,.85*a,.8*a,ochre)
    group('A')
    gate(0,.244,-.594,1.072)
    group('B')
    wall([(-1.73,1.65,-.48),(-2.73,1.65,-.19),(-3.72,2.093,-.277),(-4.36,2.49,-1.214),(-5.49,2.72,-1.194)])
    rampart(-5.22,.21,-1.18,1.409,1.36,2.55)
    cyl(-5.22,2.933,-1.18,.466,.282,slate,8,.51)
    for i in range(11):
        x,z=-5.22+.219*cos(2.4*i),-1.18+.225*sin(2.4*i)
        tube((x,3.161,z),(x+.075,3.45+.211*sin(i*2),z),.13,'!ff9029' if i%2 else '!e74e1c',6,.009)
    group('C')
    wall([(1.73,1.66,-.61),(2.71,1.702,.022),(3.85,2.13,-.361),(4.675,2.56,-1.135),(5.66,2.64,-1.242)])
    rampart(5.213,.216,-1.29,1.53,1.39,2.463)
    standard(5.45,2.765,-1.35,1.093)
    standard(4.81,2.685,-1.11,.677)
    for x in [-2.23,2.33]:
        standard(x,1.675,-.04,.554)
    group('D')
    for i,k in enumerate([1,.876,.789]):
        camel(2.14-i*1.364,2.88-.05*sin(i),k)
        if i:
            tube((2.14-i*1.364+.71*k,.26+k,2.88),(2.14-(i-1)*1.364-.233,.856,2.86),.012,beam,4)
    export('guanshan')

if __name__=='__main__':pass_scene()
