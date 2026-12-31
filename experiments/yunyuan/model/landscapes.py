"""Poetry gardens for the pine ravine and the returning sail."""
from math import sin,cos,pi
from studio import group,reset,mesh,tube,line,rock,cyl,export
from gardens import grove,mound,stones,lamp,bamboo,river_boat,jetty
from miniature import crag,place,slab

def reeds(x,z,k):
    for i in range(11):
        a=i*2.41
        u,v=x+.41*k*cos(a),z+.25*k*sin(a)
        h=k*(.63+.35*sin(4*a)+.34*(i%2))
        end=(u+k*.28*cos(a),h,v+k*.18*sin(a))
        tube((u,-.04,v),end,.026*k,'799357',5,.013*k)
        for s in [-1,1]:
            mesh([(u,0,v),(u+.22*s*k,h*.6,v-.05),(u+.22*s*k,h*.6,v+.05),(u+.54*s*k,h*.74,v)],
                 [(0,1,2),(1,3,2)],'93ac5d')
        if i%2:
            tube(end,(end[0]+.041,h+.336*k,end[2]),.044*k,'e2c893',5,.016*k)

def falls():
    reset()
    group('A')
    mound(-4.39,.09,2.76,3.235,.61,'91a774')
    grove(-4.31,-.21,1.43,.61)
    stones(-5.38,.96,1.08,.58)
    stones(-3.42,1.52,.86,.56)
    reeds(-4.1,2.89,.74)
    group('B')
    for x,z,r,h,d,c in [(-3.21,-2.28,1.62,2.28,1.5,'7c9889'),(-2.27,-2.69,1.52,4.14,1.41,'64867e'),
      (-.89,-3.48,1.54,5.13,1.31,'7c9a94'),(1.02,-2.84,1.84,3.42,1.49,'759584'),
      (2.57,-2.94,1.14,4.17,1.02,'738e85'),(3.43,-1.56,1.33,2.83,1.16,'809d92'),
      (-.99,-1.78,1.01,2.24,1.03,'54796f'),(1.93,-1.47,.96,2.04,1.184,'58786f')]:
        crag(x,z,r,h,d,c,x)
    grove(-2.2,-2.39,.54,3.873,False,-1)
    grove(2.46,-2.82,.352,3.946)
    # The lip of each cascade curves away from the shelf before dropping.
    for x,z,r,h,d in [(.5,-1.56,1.38,3.03,1.02),(.25,-.73,1.4,1.24,1)]:
        rock(x,h*.32,z,r,h*.56,d,'5b8274')
        rock(x,h*.78,z,r*.94,h*.23,d*.84,'7b9779')
    group('B/Current')
    for n in range(20):
        v=[]
        x=-.28+n*.068
        for i,(y,z) in enumerate([(3.2,-2.29),(3.22,-1.42),(3.167,-1.02),(3.051,-.86),(2.78,-.73),
                  (1.54,-.53),(1.4,-.44),(1.34,-.12),(1.27,.1),(1.19,.232),(.92,.36),(.06,.53)]):
            for j in [0,1]:
                f=(n+j)/20
                v.append((x+.068*j+(.13 if i>=7 else 0)*sin(f*6)-.062*i/3,y+.016*cos(f*12),z-.055*cos(f*38)))
        mesh(v,[(i,i+1,i+3,i+2) for i in range(0,22,2)],['99d3d3','afdfd7','92cccc','9ccfcb','a9d9d8'][n%5])
    group('B')
    for j in range(26):
        for x,y,z in [(0,.059,.53),(.3,1.39,-.41)]:
            rock(x+sin(2.4*j)*.89,y,z+.184*cos(j),.18,.09+.06*sin(j),.17,'e6f6ef')
    for x,z,k in [(-1.43,-.81,.78),(-.97,-.33,.33),(1.42,-.31,.64),(1.95,-.69,.86)]:
        stones(x,z,k,.05)
    group('C')
    mound(4.98,.33,2.657,2.294,.46,'88a16d')
    bamboo(5.83,-.59,1.05,.44)
    bamboo(4.69,-.92,.61,.44)
    stones(3.96,.13,1.26,.414)
    lamp(5.33,.46,1.05,1.12)
    reeds(4,2.19,.74)
    for i in range(10):
        t=i/9
        cyl(-3+t*7.72,-.02,2.1+1.36*sin(pi*t)+.13*sin(i*2),.4,.25,'ccc9ae',9,.37)
    export('ravine')

def sail():
    reset()
    river_boat()
    # A pair of stays meets the mast, the canopy shades the stern.
    for side in [-1,1]:
        tube((-1.206,5.54,.704),(-3.81,1.16,.761+side*.29),.021,'9c764b',6)
        tube((-1.206,5.54,.704),(2.369,1.193,.761+side*.254),.021,'a07952',6)
        for x in [-3.19,-2.08]:
            cyl(x,.817,.761+side*.702,.046,.68,'6b4228',8)
    for i in range(8):
        def at(t,x):return (x,1.48+.32*sin(pi*t),.76+1.64*(t-.5))
        a=i/8;b=(i+1)/8
        mesh([at(t,x) for t in [a,b] for x in [-3.33,-1.941]],[(0,1,3,2)],'485a49' if i%2 else '546454')
    for x in [-3.33,-2.64,-1.941]:
        line([at(i/8,x) for i in range(9)],.037,'a5753d',6)
    for x in [-.77,.56,1.42]:
        slab(x,.809,.761,.219,.088,2.09 if x<.6 else 1.58,'bd8954')
    place('A',-.763,.761,0,scale=.834,base=0)
    group('B')
    mound(-5.72,-.81,1.769,2.262,.39,'8aab79')
    for x,z,w,h,d in [(-5.17,-1.79,1.36,3.54,1.16),(-4.14,-2.81,1.42,4.65,1.18),
                       (-2.99,-3.22,.93,3.23,.76),(-1.85,-3.92,.82,2.14,.63)]:
        crag(x,z,w,h,d,'829c8f',z)
    grove(-4.21,-2.82,.43,4.35)
    grove(-5.91,-.12,.79,.36,True,-1)
    stones(-5.28,.18,.72,.36)
    jetty(-5.25,1.48,1.38,2.02,.446)
    lamp(-5.35,.45,1.44,.821)
    reeds(-4.72,2.54,.72)
    group('C')
    for x,z,r,h in [(2.22,-3.6,1.03,2.27),(3.47,-3.07,1.33,3.19),(4.53,-2.3,1.5,4.52),
                    (5.85,-1.76,1.24,2.4)]:
        crag(x,z,r,h,r*.78,'668981',x)
    mound(5.61,.01,1.93,2.13,.42,'9bb273')
    grove(5.6,-.14,.92,.41)
    stones(4.41,.187,1.12,.36)
    reeds(4.44,1.69,.81)
    reeds(5.83,1.92,.54)
    export('sail',pivots={'A':(-.763,0,.761)})

if __name__=='__main__':
    falls()
    sail()
