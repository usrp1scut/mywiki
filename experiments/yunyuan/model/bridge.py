"""Build the Flying Bridge diorama in an isolated Blender process. Dimensions in metres.
Design coordinates use Y up, facing +Z, converted once when writing Blender data.
Run with Blender's background Python or bpy 4.5.3. No user scene is opened.
"""
from studio import V, group, shell, box, tube, cyl, line, mesh, lantern, plate, crown_pad, limb, rock, export
from math import sin, cos, pi, sqrt, exp

plate()
# Two low garden banks, drawn as closed splines. Keep water around their edges.
group('Garden')
def shore(points):
    out=[]
    for i,b in enumerate(points):
        a=points[i-1];c=points[(i+1)%len(points)];d=points[(i+2)%len(points)]
        for j in range(6):
            t=j/6
            out.append((2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)*.5)
    return out

def bank(sign,knots):
    rim=shore([V((x,z)) for x,z in knots])
    if sign<0:rim.reverse()
    def strand(k,y):
        return [(sign*(5.12+(x-5.12)*k),y,z*k) for x,z in rim]
    shell([strand(k,y) for k,y in [(1,-.05),(.992,.13),(.947,.31),(.907,.366)]],
          'b2b6a1',True,[.6,.86,.98,1.02])
    # Paint soft contact shadows into the lawn, including under the stonework.
    contours=[(.939,.30,.71),(.91,.401,.86),(.839,.48,1)]
    contours.extend((.75-i*.05,.51,1.03) for i in range(15))
    rows=[strand(k,y) for k,y,shade in contours]
    contacts=([(5.06,-.42,.52,.5),(5.971,.767,1.22,.812)] if sign<0 else
              [(5.097,-.885,1.868,1.828),(5.164,2.378,.933,.621)])
    contacts.append((3.58,0,.568,1.15))
    def shade_at(x,z):
        return 1-.62*max(exp(-(((x*sign-a)/w)**2+((z-b)/d)**2)) for a,b,w,d in contacts)
    n=len(rim)
    faces=[(a,a+n,b+n,b) for i in range(len(rows)-1) for j in range(n)
           for a,b in [(i*n+j,i*n+(j+1)%n)]]
    faces.append(tuple(reversed(range(n*(len(rows)-1),n*len(rows)))))
    mesh(sum(rows,[]),faces,'8dac86',[level*shade_at(x,z) for row,(_,_,level) in zip(rows,contours) for x,_,z in row])

bank(-1,[(3.05,.17),(3.47,-1.35),(3.61,-2.98),(4.19,-4.02),(5.62,-3.6),
         (7.16,-2.04),(7.83,-.1),(7.31,1.91),(5.89,3.07),(5.04,2.94),
         (4.49,1.98),(3.45,1.3)])
bank(1,[(3.07,-.12),(3.65,-1.95),(3.81,-3.2),(4.67,-3.74),(6.29,-2.96),
        (7.64,-1.01),(7.55,1.31),(6.13,3.07),(4.37,3.9),(3.82,3.55),
        (4.19,2.34),(3.54,1.29)])

# Continuous swept arch, capstone and a single slender rail on each side.
group('Bridge')
stone='e3decb'
def crown(x):return 2.045-1.535*(x/3.77)**2
def strip(xs,func,z,width,c,shades=(.75,1.0)):
    verts=[]
    for x in xs:
        lo,hi=func(x)
        verts.extend([(x,lo,z-width/2),(x,hi,z-width/2),(x,hi,z+width/2),(x,lo,z+width/2)])
    n=len(verts)
    faces=[(3,2,1,0),tuple(range(n-4,n))]
    for i in range(0,n-4,4):
        for j in range(4):
            a=i+j;b=i+(j+1)%4
            faces.append((a,b,b+4,a+4))
    mesh(verts,faces,c,[shades[0],shades[1],shades[1],shades[0]]*len(xs))

arch=[-2.81*cos(i*pi/56) for i in range(57)]
xs=[-3.77,-3.48,-3.14]+arch+[3.14,3.48,3.77]
def vault(x):return -.05+1.54*sqrt(max(0,1-(x/2.81)**2))
strip(xs,lambda x:(vault(x),crown(x)-.081),0,1.48,'c7c5b5',(.62,1.02))
strip(xs,lambda x:(crown(x)-.11,crown(x)),0,1.68,'ebe5d3')
for side in (-1,1):
    z=.736*side
    molding=[]
    for x in arch:
        y=vault(x)
        molding.append([(x*k,-.05+(y+.05)*h,side*d)
                        for k,h,d in [(1,1,.735),(1,1,.785),(1.07,1.124,.785),(1.07,1.124,.735)]])
    shell(molding,'e3ddc8')
    rail_path=[-3.515]+xs[1:-1]+[3.515]
    strip(rail_path,lambda x:(crown(x)-.01,crown(x)+.085),z,.145,stone)
    for i in range(-2,3):
        x=1.171*i
        box((x,crown(x)+.295,z),(.147,.63,.146),stone,bevel=.011)
    strip(rail_path,lambda x:(crown(x)+.504,crown(x)+.618),z,.163,'eae4ce')
    for x in [-3.515,3.515]:
        box((x,crown(x)+.34,z),(.223,.792,.215),stone,bevel=.024)
        if side>0:
            box((x,crown(x)+.827,z),(.169,.213,.169),'!f6c678',bevel=.01)
            box((x,crown(x)+.958,z),(.261,.062,.261),'736551',bevel=.013)

# A single open waterside pavilion. The four ridges define the entire roof.
group('Pavilion')
def pavilion(x,z):
    box((x-1.325,.556,z+.73),(.36,.14,1.416),'c9c4ad',bevel=.018)
    box((x,.582,z),(2.53,.19,2.53),'c9c4ad',bevel=.046)
    box((x,.721,z),(2.62,.132,2.62),'e3dcc4',bevel=.03)
    for i in (-1,1):
        for j in (-1,1):
            px,pz=x+i*1.039,z+j*1.039
            cyl(px,.748,pz,.157,.202,'b7b59f')
            cyl(px,.942,pz,.107,1.82,'a6533a',16,.096)
            box((px,2.653,pz),(.275,.19,.279),'874535',bevel=.018)
        box((x,2.738,z+i*1.04),(2.74,.17,.142),'8e4936',bevel=.012)
        box((x+i*1.04,2.738,z),(.142,.17,2.74),'8e4936',bevel=.012)
        lantern(x+i*1.305,2.42,z+1.034,.935)
    # An empty bench, visible from the water.
    box((x,.995,z-.84),(1.68,.094,.396),'874939',bevel=.015)
    for i in (-1,1):box((x+i*.66,.896,z-.84),(.121,.226,.337),'744539')
    box((x,2.848,z),(2.79,.094,2.79),'543f33',bevel=.023)
    def tile(i,t,u):
        a=i*pi/2
        h=1.136*(1-t)**2.13+.195*(1-t)+.335*abs(u)**2.78*t**3
        r=t*1.736
        return V((x+r*(u*cos(a)-sin(a)),2.851+h,z+r*(cos(a)+u*sin(a))))
    for side in range(4):
        rows=[[tile(side,t/12,u/8) for u in range(-8,9)] for t in range(1,13)]
        top=tile(side,0,0)
        faces=[(i,i+17,i+18,i+1) for i in range(17*11) if i%17<16]
        faces.extend([(204,i,i+1) for i in range(16)])
        mesh(sum(rows,[])+[top],faces,'355557')
        ridge=[top]+[r[-1] for r in rows]
        ridge.append(ridge[-1]+(ridge[-1]-ridge[-2])*.56+V((0,.08,0)))
        line(ridge,.055,'284746',8)
        line(rows[-1],.052,'2d4341',8)
    cyl(x,4.141,z,.109,.108,'405755')
    cyl(x,4.229,z,.076,.164,'ad8048',10,.014)
pavilion(5.102,-.887)

# Curving trunk and a few joined masses of foliage, like a cloud-pruned pine.
group('Garden')
limb((-5.01,.426,-.416,.254),(-5.17,.947,-.503,.184),(-5.6,1.439,-.571,.139),
     (-5.681,1.678,-.597,.131),(-5.604,2.123,-.65,.124),(-5.215,2.424,-.602,.104),
     (-5.076,2.684,-.587,.096),(-5.257,3.174,-.579,.078),(-5.153,3.576,-.653,.062),
     (-5.262,3.907,-.643,.046),(-4.932,4.39,-.569,.022))
limb((-5.643,1.552,-.57,.11),(-5.866,1.771,-.33,.089),(-6.633,1.905,-.125,.071),(-7.05,2.195,.025,.034))
limb((-6.309,1.854,-.198,.053),(-6.393,2.288,-.495,.032))
limb((-5.313,2.319,-.546,.083),(-4.846,2.379,.147,.075),(-4.099,2.54,.451,.062),(-3.678,2.794,.348,.03))
limb((-4.61,2.408,.257,.056),(-4.392,2.895,.48,.041))
limb((-5.14,2.937,-.594,.079),(-5.622,3.103,-.918,.063),(-6.267,3.169,-.794,.048),(-6.715,3.44,-.567,.032))
limb((-5.903,3.117,-.837,.051),(-6.013,3.773,-1.033,.027))
limb((-5.225,3.797,-.637,.05),(-4.646,3.882,-.595,.045),(-4.071,4.079,-.285,.02))
for x,y,z,w,h,d,shade,spin in [
    (-6.87,2.263,.066,.998,.316,.665,'376552',.74),
    (-6.264,2.461,-.388,.836,.326,.767,'497865',2.15),
    (-3.735,2.761,.386,.922,.249,.554,'45725c',1.8),
    (-4.39,2.958,.382,.791,.317,.641,'53846a',.25),
    (-6.621,3.445,-.683,.88,.292,.651,'336155',3.4),
    (-5.966,3.642,-.941,.934,.332,.846,'417359',2.56),
    (-4.17,4.113,-.32,.87,.291,.713,'43755e',.7),
    (-4.948,4.284,-.657,1.141,.386,.859,'4b7e61',4.98)]:
    crown_pad(x,y,z,w,h,d,shade,spin)

# Small clusters of rock keep the banks legible when viewed in reverse.
rock(-5.99,.462,.521,.687,.918,.536,'82928d')
rock(-5.52,.46,.911,.617,.469,.433,'a2ada1')
rock(-6.661,.449,.916,.412,.335,.509,'8f9c8c')
rock(5.233,.434,2.281,.661,.591,.474,'8f9f95')
rock(4.703,.436,2.48,.443,.327,.336,'a6afa1')


# Hand-built sampan at local origin, bow at +X. Curved gunwales and a bamboo canopy.
group('Boat')
def rail(k,side,upper=True):
    t=k/16
    return V(((t-.5)*2.53,.126+(.18 if upper else -.167)+.213*(t*2-1)**4,side*(.039+.325*sin(pi*t)**.63)*(1 if upper else .71)))
for s in [-1,1]:
    for k in range(16):
        mesh([rail(k,s),rail(k+1,s),rail(k+1,s,False),rail(k,s,False)],[(0,1,2,3)],'75452b')
        a,b=rail(k,s),rail(k+1,s)
        tube(a,b,.032,'bc7c40')
        if s==1:
            mesh([a,b,rail(k+1,-1),rail(k,-1)],[(0,1,2,3)],'9b6234')
    tube((-.77,.29,s*.33),(-.77,.61,s*.33),.025,'5e3b27')
for k in (0,16):
    mesh([rail(k,1),rail(k,-1),rail(k,-1,False),rail(k,1,False)],[(0,1,2,3)],'75452b')
def awning(j,x):
    a=j*pi/15
    return V((x,.321+.627*sin(a),.431*cos(a)))
for k in range(15):
    a,b=awning(k,-.71),awning(k,.27)
    mesh([a,b,awning(k+1,.27),awning(k+1,-.71)],[(0,1,2,3)],'344f52')
    for xx in [-.71,.27]:
        tube(awning(k,xx),awning(k+1,xx),.018,'ad875b',5)
tube((.825,.33,.092),(.825,1.05,.092),.023,'553121')
tube((.82,1.035,.09),(1.19,1.035,.074),.021,'6d422b')
lantern(1.078,.742,.083,.71)
tube((-.92,.7,-.34),(-1.57,-.025,.91),.027,'8b5736')
tube((-1.39,.161,.59),(-1.57,-.025,.91),.064,'916243',6)
export('bridge','FlyingBridge',{'Boat':(.56,0,3.004)})
