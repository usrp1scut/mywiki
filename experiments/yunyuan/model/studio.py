"""Shared, Y-up Blender geometry for the ten small landscapes."""
import bpy
from pathlib import Path
from math import sin, cos, pi, sqrt, exp
from mathutils import Vector
from functools import lru_cache

root=Path(__file__).resolve().parent
V=Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
objects={}
part='Ground'
def group(name):
    global part
    part=name
@lru_cache(None)
def col(c):
    return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mesh(v,f,c,shades=None,tone=1):
    key=part+('/Glow' if c.startswith('!') else '')
    verts,faces,colors=objects.setdefault(key,([],[],[]))
    start=len(verts)
    color=col(c.lstrip('!'))
    verts.extend((x,-z,y) for x,y,z in v)
    faces.extend(tuple(i+start for i in face) for face in f)
    colors.extend(tuple(min(1,x*tone*(shades[i] if shades else 1)) for x in color)+(1,) for i in range(len(v)))
def shell(rows,color,cap=True,shades=None,tone=1):
    n=len(rows[0])
    # Rings run clockwise as viewed from above.
    f=[(i,i+n,j+n,j) for k in range(len(rows)-1) for i,j in [(k*n+p,k*n+(p+1)%n) for p in range(n)]]
    if cap:f.extend([tuple(range(n)),tuple(reversed(range((len(rows)-1)*n,len(rows)*n)))])
    mesh(sum(rows,[]),f,color,[s for s in shades for _ in range(n)] if shades else None,tone)
def box(p,d,c,ang=0,bevel=0,tone=1):
    x,y,z=p;a,b,h=[k/2 for k in d]
    bevel=min(bevel,a*.55,b*.55,h*.55)
    rows=[]
    for yy,r in ([(-b,0),(b,0)] if not bevel else [(-b,bevel),(-b+bevel,0),(b-bevel,0),(b,bevel)]):
        rows.append([(x+xx*(a-r)*cos(ang)-zz*(h-r)*sin(ang),y+yy,z+zz*(h-r)*cos(ang)+xx*(a-r)*sin(ang)) for xx,zz in [(-1,-1),(1,-1),(1,1),(-1,1)]])
    shell(rows,c,True,[.8,1] if not bevel else [.68,.82,1,1.07],tone)
def tube(p,q,r,c,n=8,r2=None,tone=1):
    p,q=V(p),V(q)
    vec=(q-p).normalized()
    tangent=vec.orthogonal().normalized()
    binormal=tangent.cross(vec)
    ring=[cos(i*2*pi/n)*tangent+sin(i*2*pi/n)*binormal for i in range(n)]
    shell([[pt+d*rr for d in ring] for pt,rr in [(p,r),(q,r if r2 is None else r2)]],c,tone=tone)
def line(pts,r,c,n=6):
    for a,b in zip(pts,pts[1:]):tube(a,b,r,c,n)
def cyl(x,y,z,r,h,c,n=12,r2=None):
    tube((x,y,z),(x,y+h,z),r,c,n,r2)

# Name movable details within the parent's picking group. The web renderer
# can then hang each shade from its own eave, including on the moving boats.
def lantern(x,y,z,s=1):
    parent=part
    group(parent+'/Lantern'+str(len(objects)))
    cyl(x,y+.19*s,z,.012*s,.22*s,'473228')
    for yy in [-.21,.17]:cyl(x,y+yy*s,z,.089*s,.04*s,'774126')
    shell([[(x+r*s*cos(i*pi/8),y+h*s,z+r*s*sin(i*pi/8)) for i in range(16)]
           for h,r in [(-.175,.083),(-.11,.133),(0,.145),(.11,.133),(.175,.083)]],
          '!e06a34',True,[.65,1,1.13,1,.74])
    for h in [-.135,.135]:
        cyl(x,y+h*s,z,.119*s,.012*s,'eab463',16)
    cyl(x,y-.267*s,z,.032*s,.067*s,'c78c46',8)
    cyl(x,y-.399*s,z,.036*s,.139*s,'b3432b',8,.014*s)
    group(parent)

def base(levels,c):
    shell([[(8.25*r*cos(i*pi/48),y,5.65*r*sin(i*pi/48)) for i in range(96)] for r,y in levels],c)
def plate():
    group("Ground")
    base([(.917,-.806),(.947,-.73),(.947,-.52)],'456966')
    base([(.926,-.64),(.963,-.591),(.99,-.404),(.999,-.206),(1,-.11),(1,-.03),(.998,-.009)],'d8decd')

def crown_pad(x,y,z,w,h,d,shade,spin):
    def ring(radius,v):
        row=[]
        for i in range(24):
            a=2*pi*i/24
            r=radius*(1+.117*sin(3*a+spin)+.06*cos(5*a-spin)+.045*sin(7*a+2*spin))
            dy=.091*r*cos(a+spin)+.025*sin(3*a-spin)*r
            row.append((x+w*r*cos(a),y+h*v+dy,z+d*r*sin(a)))
        return row
    shell([ring(r,v) for r,v in [(.52,-.74),(.897,-.46),(1,-.11),(.896,.41),(.57,.831),(.28,1)]],
          shade,True,[.45,.59,.78,.986,1.15,1.19])

def limb(*knots):
    # Average the incoming and outgoing directions to join the tapered segments.
    p=[V(k[:3]) for k in knots]
    rows=[]
    for i,(center,k) in enumerate(zip(p,knots)):
        direction=(p[min(i+1,len(p)-1)]-p[max(0,i-1)]).normalized()
        u=direction.cross(V((0,0,1))).normalized()
        v=u.cross(direction)
        rows.append([center+k[3]*(u*cos(j*pi/5)+v*sin(j*pi/5)) for j in range(10)])
    shell(rows,'5d4635')

def rock(x,y,z,w,h,d,c):
    shell([[(x+w*(r*cos(a)+v*.41*cos(x)),y+h*v*(1+.164*sin(a+x)),z+d*r*sin(a))
            for a in [0,.63,1.86,2.764,3.71,4.647,5.654]]
           for v,r in [(-.29,.817),(.16,1),(.761,.707),(1,.382)]],c,True,[.5,.67,.94,1.105])

def reset():
    objects.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    plate()

def export(name,blend=None,pivots=None):
    pivots=pivots or {}
    for key,(verts,faces,colors) in objects.items():
        data=bpy.data.meshes.new(key)
        data.from_pydata(verts,[],faces)
        data.update()
        color=data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        color.data.foreach_set('color',[x for row in colors for x in row])
        mat=bpy.data.materials.new(key)
        mat.use_nodes=True
        bsdf=mat.node_tree.nodes.get('Principled BSDF')
        attr=mat.node_tree.nodes.new('ShaderNodeVertexColor')
        attr.layer_name='Color'
        attr.location=(-600,150)
        mat.node_tree.links.new(attr.outputs['Color'],bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value=.85
        data.materials.append(mat)
        obj=bpy.data.objects.new(key,data)
        if key.split('/')[0] in pivots:
            x,y,z=pivots[key.split('/')[0]]
            obj.location=(x,-z,y)
            if name!='bridge':
                for vertex in data.vertices:vertex.co-=obj.location
        bpy.context.collection.objects.link(obj)

    bpy.ops.wm.save_as_mainfile(filepath=str(root/((blend or name)+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(root.parent/'assets'/(name+'.glb')),export_format='GLB',
        export_yup=True,export_normals=False,export_vertex_color='ACTIVE',export_materials='EXPORT',
        export_cameras=False,export_lights=False,export_animations=False)
