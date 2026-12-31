"""Four poetry gardens. Dimensions are shared with the existing porcelain basin."""
from math import sin, cos, pi
from random import Random
from studio import group, mesh, shell, tube, line, cyl, lantern, crown_pad, limb, rock, reset, export
from gardens import jetty, lamp, grove, bamboo, stones, mound, block, house, stairs, tile, ink, wood, beam, red, ring

rng=Random(17)
tau=2*pi

def floret(x,y,z,k,shade):
    for i in range(5):
        a=i*tau/5
        def at(h,w,r):
            return (x+k*(h*cos(a)-w*sin(a)),y+k*(h*sin(a)+w*cos(a)),z+k*r)
        mesh([at(0,0,0),at(.62,-.43,.25),at(.62,.43,.25),at(1,0,.33),at(.56,0,.12)],
             [(0,1,4),(0,4,2),(1,3,4),(4,3,2)],shade,[.73,1,1,1.22,.88])
    tube((x,y,z-.005),(x,y,z+k*.27),k*.21,'ffce64',6)

def flowering(x,z,k=1,y=.48,winter=False,sign=1):
    def knot(a,b,c,r):return (x+a*k*sign,y+b*k,z+c*k,k*r)
    limb(knot(0,-.1,0,.24),knot(-.32,.93,.12,.19),knot(.15,1.84,-.13,.137),knot(.23,2.5,0,.1),knot(-.23,3.4,-.1,.05))
    for i,(u,v,w) in enumerate([(-1.8,2,.2),(1.77,2.35,.52),(-1.29,3.01,-.8),(.97,3.32,-.59),(-.41,3.89,.06)]):
        start=[(-.32,.93,.12),(.14,1.84,-.13),(.18,2.22,-.1),(.24,2.46,0),(-.23,3.4,-.1)][i]
        mid=(u*.71,v-.62,w*.77)
        limb(knot(*start,.104),knot(*mid,.068),knot(u,v,w,.025))
        for j in range(3):
            p,q,r=u+(j-1)*.53,v+.22*sin(i+j),w-.32*cos(i+2*j)
            limb(knot(*mid,.04),knot(.4*mid[0]+.6*p,q-.36,r,.026),knot(p,q,r,.008))
            a,b,c=knot(p,q,r,0)[:3]
            if not winter:
                crown_pad(a,b,c,(.69+.12*cos(i))*k,.43*k,.74*k,['ee9190','ffb1a1','ffd3bc','fba69c'][(j+i)%4],i+j)
            for t in range(5 if winter else 7):
                h=t/5
                if winter:
                    # Seat each blossom on the tapered twig or a short side shoot.
                    center=knot(.4*mid[0]+.6*p,q-.36,r,0)
                    ox,oy,oz=[v+h*(u-v) for v,u in zip((a,b,c),center)]
                    fx,fy,fz=ox+k*.12*cos(t*3.1),oy+.068*k,oz+.07*k
                    tube((ox,oy,oz),(fx,fy,fz),.011*k,beam,5)
                    floret(fx,fy,fz,.128*k,['cc2942','e54858','f25463'][t%3])
                else:
                    angle=rng.uniform(-.85,.85)
                    lat=rng.uniform(-.1,1.21)
                    floret(a+.71*k*sin(angle)*cos(lat),b+.45*k*sin(lat),c+.745*k*cos(lat)*cos(angle),.086*k,'ffebda')

def spring():
    group('A')
    mound(1.1,-1.65,5.84,3.03,.64,'93ac6c')
    block(1.59,.6,-1.82,4.29,.36,3.17)
    house(1.61,.96,-1.79,3.9,2.32,1.89,1.27)
    block(1.6,1.1,-.715,1.3,1.68,.15,red)
    block(1.6,1.1,-.62,.062,1.67,.064,beam)
    for x in [.08,3.15]:lantern(x,2.27,-.26,1.06)
    stairs(1.6,.13,.93,2,5)
    group('B')
    mound(-4.46,-.3,2.88,3.34,.53,'99b279')
    flowering(-4.3,-.38,1.29)
    stones(-5.8,1.1,.85)
    flowering(5.02,-1.25,.78,.61,False,-1)
    group('C')
    for i in range(11):
        t=i/10
        cyl(-3.96+t*5.62,.015,1.02+1.74*sin(pi*t),.34,.23,'d6d3b9',8,.32)
    mound(4.48,1.58,2.32,1.69,.49)
    lamp(4.39,.44,1.67,1.26)
    bamboo(5.34,1.19,.72)
    for i in range(55):
        x=rng.uniform(-5,2)
        rock(x,.023,rng.uniform(1.54,3.84),.079,.014,.049,'ffb8af')
    export('spring')

def lily(x,z,k):
    for j in range(4):
        a=j*2.4+x
        u=x+1.2*k*cos(a);v=z+1.12*k*sin(a)
        r=(.74+.16*sin(j+z))*k
        h=.063+j*.029
        edge=[(u+r*cos(a+t*.29),h+.042*sin(t*.63),v+r*sin(a+t*.29)) for t in range(21)]
        mesh([(u,h-.07,v)]+edge,[(0,t,t+1) for t in range(1,21)],['4d865e','7daa60','72a462','81ab66'][j])
        tube((u,h-.05,v),edge[11],.011,'b7c881',5)
    h=1.24*k
    tube((x,0,z),(x,h,z),.032*k,'53734a')
    for j in range(2):
        for t in range(9):
            a=(t+j*.5)*tau/9
            def pt(r,w,b):
                return (x+(r*cos(a)-w*sin(a))*k,h+b*k,z+(r*sin(a)+w*cos(a))*k)
            p=[pt(.09,0,0),pt(.36,-.18,.14),pt(.36,.18,.14),pt(.4,0,.085),pt(.76-.34*j,0,.33+j*.31),
               pt(.61-.19*j,-.127,.235+j*.21),pt(.61-.19*j,.127,.235+j*.21)]
            mesh(p,[(0,1,3),(0,3,2),(1,5,3),(2,3,6),(5,4,3),(3,4,6)],'f58a98' if j else 'ffd6d1',[.55,.92,.92,.78,1.32,1.1,1.1])
    cyl(x,h+.11*k,z,.132*k,.17*k,'ffcc59',9,.172*k)

def summer():
    group('B')
    mound(3.31,-2,3.14,2.39,.47)
    house(3.08,.48,-1.9,3,2.4,1.72,1.07,False)
    lantern(1.81,1.74,-.47)
    lantern(4.36,1.74,-.47)
    bamboo(5,-1.96,1.12)
    jetty(3.2,1.18,1.21,3.71)
    jetty(4.53,2.62,2.39,1.02)
    group('C')
    mound(-4.2,-2.1,2.55,2.01,.49,'91ab78')
    grove(-4.67,-2.08,1.1)
    stones(-3.55,-1.63,1.02)
    group('A')
    for x,z,k in [(-5.2,.81,.84),(-2.48,1.96,1.23),(-.62,-.67,.75),(.84,2.77,.78),(-1.17,-2.89,.72),(5.76,.35,.73)]:
        lily(x,z,k)
    export('summer')

def autumn():
    group('A')
    for i in range(3):
        mound(-.3,-1.9+i*.28,5.04-1.02*i,2.93-.56*i,1+.62*i,'bb9958',i)
    house(-.39,2.22,-1.67,2.57,1.88,1.83,.99,False)
    for x in [-1.45,.68]:lantern(x,3.56,-.45)
    group('B')
    mound(-4.65,.18,2.3,2.7,.68,'b39756')
    grove(-4.39,-.36,1.41,.68,True)
    grove(-5.28,1.43,.68,.62,True,-1)
    mound(4.35,-.03,2.5,2.58,.68,'b99556')
    grove(4.51,-.61,1.14,.68,True,-1)
    stones(4.04,1.28,.91,.595)
    group('C')
    for i in range(16):
        x=-.37+.94*sin(i*pi/15)
        block(x,-.04,3.05-i*.256,1.72,.16+.14*i,.278,'cec1a8' if i%2 else 'cab89d')
    lamp(-1.59,.01,2.95,1.01)
    lamp(.93,.01,2.95,1.01)
    export('autumn')

def winter():
    snow='eef5ed'
    group('A')
    mound(.54,-1.1,6.36,2.99,.51,snow)
    # The circular garden gate has a clear aperture and a dark stone lip.
    for i in range(48):
        def pt(a,r,z):return (.82+cos(a)*r,2.23+sin(a)*r,z)
        a=tau*i/48;b=tau*(i+1)/48
        for z in [-1.35,-.81]:
            mesh([pt(a,1.58,z),pt(b,1.58,z),pt(b,1.94,z),pt(a,1.94,z)],[(0,1,2,3)],'d8ded6')
        for r in [1.58,1.94]:
            mesh([pt(a,r,-1.35),pt(a,r,-.81),pt(b,r,-.81),pt(b,r,-1.35)],[(0,1,2,3)],snow if a<pi else '9aaba9')
        tube(pt(a,1.63,-.785),pt(b,1.63,-.785),.068,ink,6)
    block(.8,.41,-1.07,3.2,.31,1.03,'bcccc5')
    grove(3.75,-1.72,.94,.53)
    stones(4.95,-.85,.94)
    group('B')
    mound(-4.39,.17,2.54,2.58,.55,snow)
    flowering(-3.6,.14,1.36,.54,True)
    stones(-4.8,.76,.75)
    group('C')
    for x,z in [(1,.05),(.72,.86),(.9,1.61),(1.49,2.27),(2.39,2.58)]:
        cyl(x,-.05,z,.53,.27,'b1bfc0',9,.52)
        cyl(x,.22,z,.55,.075,snow,9,.49)
    mound(4.17,2.13,1.93,1.47,.4,snow)
    lamp(4.1,.397,2.18,1.34)
    export('winter')

if __name__=='__main__':
    for season in spring,summer,autumn,winter:
        reset()
        season()
