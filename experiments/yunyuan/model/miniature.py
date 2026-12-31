"""Small scale garden structures shared by the two overview models."""
from math import sin, cos, pi, sqrt
from studio import objects, shell, box, tube, cyl, mesh
from gardens import ink, tile, red, gold, wood, beam, ivory, paper
tau=2*pi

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

def place(name,x,z,turn,dx=0,dz=0,scale=1,base=.312):
    for key,(v,_,_) in objects.items():
        if key!=name and not key.startswith(name+'/'):continue
        for i,(u,b,h) in enumerate(v):
            v[i]=(x+dx+scale*((u-x)*cos(turn)-(b+z)*sin(turn)),
                  -z-dz+scale*((u-x)*sin(turn)+(b+z)*cos(turn)),base+(h-base)*scale)


def tower(lit=False):
    x,z=-1.23,-3.29
    for i in range(3):cyl(x,.283+i*.122,z,1.18-i*.117,.136,ivory if i!=1 else 'bdbaa2',8)
    y=.63
    for i in range(5):
        k=.89**i
        cyl(x,y,z,.713*k,.469*k,paper,8)
        cyl(x,y+.124*k,z,.72*k,.237*k,'bc683a',8)
        for j in range(8):cyl(x+.711*k*cos(j*pi/4),y,z+.711*k*sin(j*pi/4),.042*k,.471*k,red,5)
        if lit:
            for j in range(8):
                a=(j+.5)*pi/4
                box((x+.669*k*cos(a),y+.232*k,z+.669*k*sin(a)),(.026*k,.151*k,.211*k),'!d5904b',a)
        cyl(x,y+.42*k,z,.83*k,.08*k,beam,8)
        roof(x,y+.511*k,z,2.06*k,2.06*k,.382*k if i<4 else .69*k,0)
        y+=.749*k
    cyl(x,y+.26,z,.066,.381,gold,7,.017)

    for i in range(4):
        slab(-1.23,.312,-1.919-i*.113,.544,(i+1)*.079,.115,ivory)

def bridge():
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

def boat():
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

def crag(x,z,w,h,depth,c,phase=0):
    # Uneven ridge above the river, with a nearly vertical cliff face.
    layers=[]
    for y,r in [(-.01,1),(.25,.96),(.74,.64),(.91,.44),(1,.24)]:
        row=[]
        for j in range(10):
            a=tau*j/10
            q=r*(1+.125*sin(j*9+phase))
            row.append((x+w*(q*cos(a)+y*.16),h*y*(1+.082*sin(j*3+phase)),z+depth*q*sin(a)))
        layers.append(row)
    shell(layers,c,True,[.61,.82,.96,1.03,1.14])
