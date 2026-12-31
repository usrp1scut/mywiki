"""Dongli at two scales. Y is up. A-D are the flowers, cottage, field and wine."""
from math import cos, sin, pi
from random import Random
from studio import reset, export, group, objects, box, tube, cyl, line, shell, mesh, limb, rock, crown_pad
from miniature import bank, slab, path, crag, place

wood='79523a'
dark='533c2c'
rng=Random(405)
tau=2*pi

def cottage(x,y,z,k,mini=False):
    def at(u,v,w):return x+k*u,y+k*v,z+k*w
    def block(u,v,w,a,b,d,c):
        slab(*at(u,v,w),a*k,b*k,d*k,c)
    block(0,0,.06,4.32,.21,2.63,'a79c83')
    block(0,.21,0,3.92,1.64,2.02,'f4dfb7')
    for a in (-1.92,-.55,.55,1.92):
        for b in (-1,1):
            block(a,.21,b,.119,1.69,.14,wood)
    for side in (-1,1):
        block(0,1.61,side*1.057,4,.129,.106,dark)
        block(0,.224,side*1.054,4,.145,.086,wood)
        block(side*1.96,.2,0,.115,1.546,.112,wood)
        block(side*1.84,.21,1.39,.097,1.58,.096,wood)
    for u in (-1.23,1.23):
        block(u,.68,1.075,.937,.774,.082,dark)
        block(u,.746,1.125,.812,.627,.028,'!edac51')
        if not mini:
            for d in (-.241,0,.241):block(u+d,.731,1.15,.034,.661,.026,wood)
            block(u,1.031,1.15,.86,.048,.039,wood)
    block(0,.21,1.07,1.013,1.426,.09,'422e24')
    for i in range(4):block(-.423+.151*i,.24,1.132,.149,1.34,.061,['93613e','ab7947'][i%2])
    for h in (.392,1.35):block(-.205,h,1.17,.618,.054,.035,dark)
    block(0,.146,1.302,4.21,.118,.609,'af885b')
    block(0,.003,1.763,1.31,.126,.359,'d4be94')
    # Four slightly undulating courses of straw. The hips slope to a short ridge.
    def ring(t,up=0):
        def pt(a,b):
            return at(a*(1.65+.8*t),3.24-1.516*t-.125*sin(pi*t)+.09*a*a*t+up,b*1.69*t)
        return [pt(a,b) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    shell([ring(1,-.13),ring(1,-.03),ring(.5,-.06),ring(.022,-.048)],'916034',True,[.56,.83,1,1.05])
    courses=['ad834e','b58c56','c09961','cea970'] if mini else ['bb8744','c08c47','c99950','d3a05a']
    for j,shade in enumerate(courses):
        t=1-j*.25
        shell([ring(t,-.009),ring(t,.069),ring(max(.014,t-.29),.028)],
              shade,True,[.62,1,1.08])
    tube(at(-1.844,3.31,0),at(1.844,3.31,0),.131*k,'996637',8)
    for a in [-1.59,-.8,0,.8,1.59]:
        tube(at(a-.042,3.31,0),at(a+.042,3.31,0),.151*k,dark,7)
    if mini:
        for a in (-1.33,0,1.33):
            for side in (-1,1):
                line([at(a*(1+.4*t),3.4-1.49*t-.11*sin(pi*t),side*1.69*t)
                      for t in (0,.5,1)],.026*k,'896338',4)
        return
    for side in (-1,1):
        for i in range(65):
            a=i/32-1
            t=rng.uniform(.14,.89)
            def straw_end(v):
                return at(a*(1.64+.79*v),3.335-1.516*v-.124*sin(pi*v)+.09*v,v*1.69*side)
            tube(straw_end(t),straw_end(min(1.033,t+rng.uniform(.18,.47))),
                 rng.uniform(.008,.018),rng.choice(['ac7839','d6a254','e3b462']),4)
        for a in [-1.55,-.76,0,.76,1.55]:
            line([at(a*(1+.45*t),3.392-1.51*t-.113*sin(pi*t),side*1.7*t) for t in [0,.52,1.01]],.028,'8c5934')
    # Reed screen, bench and the small flue just behind the roof.
    block(2.37,.02,0,.78,.89,1.82,'aa8550')
    block(2.37,.91,0,.78,.07,1.84,'745139')
    for i in range(9):
        block(2.757,0,-.795+i*.199,.04,.95,.058,'cfb078')
    block(-1.31,.41,1.46,.939,.083,.34,wood)
    for u in (-1.672,-.94):block(u,.205,1.46,.086,.21,.32,dark)
    block(-1.14,2.38,-.45,.37,1.112,.35,'978477')
    block(-1.14,3.47,-.45,.447,.114,.45,'685847')
    block(-1.14,3.58,-.45,.288,.013,.32,'3b3830')

def fence(x,z,length,base,k=1,mini=False):
    n=round(length/(.422*k))
    def post(t,h):
        return (x+t*length,base+.76*h*k,z+.14*sin(t*pi)+.16*t)
    for j in range(n+1):
        a=j/n
        h=rng.uniform(.85,1.12)
        tube(post(a,-.08),post(a+.019*sin(j*3),h),.044*k,'a37743',5,.034*k)
        if j and not mini:
            tube(post(a-1/n,.08),post(a,.84),.021*k,'936038',5)
    for h in (.25,.691):
        line([post(j/n,h) for j in range(n+1)],.032*k,'694631',5)

def chrysanthemum(x,y,z,r,c,mini=False):
    if mini:
        cyl(x,y,z,r,.074,c,7,.065)
        return
    # The cupped petals fan towards the viewer, with a darker ochre disc.
    pts=[];faces=[]
    for i in range(11):
        a=i*tau/11
        for t,turn,h in [(.14,0,0),(.73,-.297,.16),(1,0,.37),(.73,.297,.16)]:
            u,v=r*t*cos(a+turn),r*t*sin(a+turn)
            pts.append((x+u,y+v*.65+r*h*.76,z-v*.76+r*h*.65))
        faces.append(tuple(range(i*4,i*4+4)))
    mesh(pts,faces,c)
    tube((x,y,z),(x,y+r*.21,z+r*.17),r*.39,'d0841f',7,r*.32)

def flowers(x,z,n,k,mini=False):
    for i in range(n):
        xx=x+.192*k*i
        h=.317+k*rng.uniform(.307,.606)
        zz=z+.114*sin(i*2)
        tube((xx,.3,zz),(xx,h,zz),.018*k,'4d672e',4)
        if i%2==0:rock(xx,.363,zz,.294*k,.273*k,.273*k,['698427','587039','8c9944'][i%3])
        chrysanthemum(xx,h,zz,k*rng.uniform(.119,.189),['ffcf31','ffb51c','fff0a6','ffd944'][i%4],mini)

def hamlet():
    group('dongli')
    # Set the door at the bend in the path from the bridge.
    cottage(-3.96,.325,2.52,.352,True)
    fence(-4.828,3.007,.601,.325,.537,True)
    flowers(-4.824,3.223,7,.539,True)
    place('dongli',-3.96,2.52,.462)
    for x,z,r in [(-3.08,3.51,.239),(-2.86,3.36,.161),(-3.3,3.67,.099)]:
        rock(x,.293,z,r,r*.94,r*.846,'91947c')

def elm(x,z,k):
    def at(a,b,c,r):return x+k*a,.322+k*b,z+k*c,k*r
    limb(at(0,-.15,0,.27),at(.27,.72,.08,.182),at(.018,1.8,-.044,.146),
         at(.37,2.52,-.126,.089),at(.29,3.73,-.13,.051))
    for i,(u,v,w,r) in enumerate([(-1.29,2.43,.18,1.01),(1.48,2.47,.21,1.087),
                                   (.25,2.8,-.94,1.28),(-.66,3.18,.17,1.13),
                                   (1,3.474,.27,1.25),(.21,3.984,-.16,1.24)]):
        limb(at(.201,1.01+i*.272,0,.112),at(u*.724,v-.66,w*.42,.076),at(u,v,w,.044))
        cx,cy,cz,_=at(u,v,w,0)
        crown_pad(cx,cy,cz,r*k,.683*r*k,.903*r*k,
                  ['50704b','719151','51724e','728d4f','91a657','a2ab57'][i],i)

def field():
    # Furrows follow the bend of the bank. Plants use the same centreline.
    for i in range(5):
        def bend(t):
            return -6.27+i*.697+.684*t+.32*sin(t*pi),-1.46+.041*i+3.36*t
        rows=[]
        for j in range(11):
            x,z=bend(j/10)
            rows.append([(x+d,.32+h,z) for d,h in [(-.321,0),(-.243,.141),(.174,.141),(.298,0)]])
        mesh(sum(rows,[]),[(s,s+4,s+5,s+1) for j in range(10) for s in range(4*j,4*j+3)],
             ['aa7b43','c49355'][i%2],[.69,.99,1.05,.82]*11)
        for j in range(10):
            x,z=bend(.055+.098*j)
            y=.45
            h=rng.uniform(.22,.38)
            tube((x,y,z),(x,y+h,z),.023,'577342',4)
            for a in [i+j,i+j+2.3,i+j+4.6]:
                def leaf(u,v,w):return x+.225*(u*cos(a)-w*sin(a)),y+h*v,z+.225*(u*sin(a)+w*cos(a))
                mesh([leaf(0,.6,0),leaf(.61,1,-.44),leaf(1.21,1.2,0),leaf(.61,1,.44),leaf(.59,1.19,0)],
                     [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],rng.choice(['6a9341','91b043','acbd48','58853d']))
    # A hoe left standing, and a woven basket at the end of a row.
    tube((-4.23,.325,2.09),(-3.63,1.656,2.11),.039,wood,7)
    box((-4.26,.356,2.11),(.38,.083,.262),'505f5f',.17)
    pot(-4.82,.324,2.014,[(.192,0),(.28,.343),(.26,.36),(.219,.178)],'c39251')
    for h in [.459,.602]:cyl(-4.82,h,2.014,.264,.026,wood,10)

def pot(x,y,z,profile,c):
    shell([[(x+r*cos(j*pi/6),y+h,z+r*sin(j*pi/6)) for j in range(12)]
           for r,h in profile],c,True,[.57]+[1]*(len(profile)-2)+[.29])

def wine():
    for x in (3.48,4.884):
        for z in (1.21,1.936):slab(x,.324,z,.111,.46,.115,dark)
    slab(4.19,.74,1.58,1.92,.13,1.043,wood)
    for z in (.71,2.43):
        slab(4.18,.312,z,.73,.304,.239,'916538')
        slab(4.18,.606,z,.943,.064,.364,'ba8550')
    pot(4.52,.87,1.489,[(.155,0),(.276,.301),(.223,.456),(.087,.546),(.078,.72),(.119,.742),(.129,.816),(.086,.826),(.064,.729)],'8e5032')
    for z in (1.341,1.88):
        pot(3.818,.873,z,[(.074,0),(.145,.18),(.129,.19),(.076,.054)],'e2e2bd')
    pot(5.505,.338,1.146,[(.228,0),(.398,.468),(.315,.713),(.224,.778),(.253,.824),(.214,.87)],'986039')
    cyl(5.505,1.165,1.146,.282,.096,'b13d21',10,.214)

def countryside():
    reset()
    objects['Ground'][1].pop()
    bank(0,-.14,[(-7.28,.15),(-6.81,-2.3),(-4.87,-3.67),(-2,-4.76),(1.79,-4.66),
                  (4.78,-3.46),(6.27,-2.18),(7.47,.14),(6.35,2.26),(4.38,3.426),
                  (2.99,3.3),(1.28,4.19),(-.851,4.427),(-2.89,3.61),(-5.04,3.064),(-6.73,1.67)],.318,'aeb962')
    for x,z,w,h,d,color in [(-5.14,-2.632,1.53,1.89,1.12,'839878'),(-3.68,-3.08,1.471,3.17,1.14,'6e9182'),
                            (-2.43,-3.39,1.25,2.38,1.12,'86a084'),(-.89,-3.859,1.7,1.64,1,'a1ac77'),
                            (2.746,-3.443,1.49,1.93,.883,'7d9669'),(5.39,-2.119,1.081,1.314,1,'afb16d')]:
        crag(x,z,w,h,d,color,x)
    elm(4.57,-1.541,1.031)
    elm(-6.02,-1.85,.61)
    path([(.37,.154),(.85,.91),(1.44,1.612),(.84,2.7),(1.438,3.97)],.326,.744)
    path([(-5.12,2.481),(-2.213,1.014),(.774,.915),(3.282,1.506)],.328,.344)
    for i in range(6):
        z=.88+i*.52
        x=[.74,1.21,1.37,1.04,.922,1.196][i]
        box((x,.341,z),(.533,.05,.304),'d2bc8b',.18*cos(i*1.54),.02)
    for i in range(4):
        slab(1.434,.108,3.98+.244*i,1.18,.153,.224,'b88854')
    for x in (.879,1.99):
        for z in [3.96,4.693]:cyl(x,.003,z,.071,.509,wood,8)
    for x,z in [(-6.51,-.763),(-4.84,2.76),(-2.466,3.259),(2.36,3.34),(5.79,2.187),(6.48,-.27),(-2.008,-1.83)]:
        for i in range(3):
            r=.391-.108*i
            rock(x+.329*i,.317,z+.103*i,r,r*1.26,r*.731,['80846a','a69f7e','c9b784'][i])
    group('B')
    cottage(.47,.32,-1.387,1)
    place('B',.47,-1.387,.093)
    group('C')
    field()
    group('A')
    fence(-3.43,1.964,3.62,.317)
    fence(2.207,2.664,2.057,.317,.82)
    # Low foliage joins the stems so a click between blossoms still hits the patch.
    for i in range(6):
        rock(-3.02+.531*i,.346,2.421+.047*sin(i),.511,.358,.278,'647c32')
    flowers(-3.191,2.429,16,1.046)
    flowers(-2.367,2.805,10,.856)
    flowers(2.503,3.041,9,.84)
    group('D')
    wine()
    export('dongli')

if __name__=='__main__':countryside()
