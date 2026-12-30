"""Build the desk clock with Blender 4.5. All dimensions are illustrative, in mm."""
from pathlib import Path
from math import pi
import bpy
import bmesh
from mathutils import Matrix

out = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = .001

# Use the final viewer's x/right, y/up, z/forward coordinates throughout.
to_blender = Matrix.Rotation(pi / 2, 4, 'X')
parts = {}
materials = {}


def paint(name, color, metal=0, rough=.48, alpha=1):
    mat = bpy.data.materials.new(name)
    rgb = tuple((int(color[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4))
    mat.diffuse_color = (*rgb, alpha)
    mat.metallic, mat.roughness = metal, rough
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    for key, value in [('Base Color', mat.diffuse_color), ('Roughness', rough),
                       ('Metallic', metal), ('Alpha', alpha)]:
        shader.inputs[key].default_value = value
    if alpha < 1:
        mat.surface_render_method = 'BLENDED'
    materials[name] = mat


paint('PCB', '08734d')
paint('Traces', '469961')
paint('LCD_PCB', '284997')
paint('Chips', '20252a')
paint('Socket', '0c1016')
paint('Gasket', '424954')
paint('Gold', 'e6ad4c', .65, .3)
paint('Steel', 'b7bdc4', .66, .33)
paint('Chrome', 'fafaff', .84, .19)
paint('Nylon', 'dbd6cb')
paint('LED', 'ff432a')
paint('Glass', 'b3ddf0', .16, .17, .14)
paint('Rim', 'c1e4ed', .42, .17, .61)


def solid(group, color, pos, size, bevel=0, sides=0, rotate=0):
    """Batch pieces sharing material and movement to avoid a draw per screw."""
    if (group, color) not in parts:
        parts[group, color] = bmesh.new()
    mesh = parts[group, color]
    unit = bmesh.new()
    if sides:
        radius, depth = size
        bmesh.ops.create_cone(unit, cap_ends=True, cap_tris=False, segments=sides,
                              radius1=radius, radius2=radius, depth=depth, calc_uvs=False)
    else:
        bmesh.ops.create_cube(unit, size=1, calc_uvs=False)
        bmesh.ops.scale(unit, vec=size, verts=list(unit.verts))
    if bevel:
        bmesh.ops.bevel(unit, geom=list(unit.edges), offset=bevel, segments=2, affect='EDGES')
    matrix = to_blender @ Matrix.Translation(pos) @ Matrix.Rotation(rotate, 4, 'Z')
    points = {v: mesh.verts.new(matrix @ v.co) for v in unit.verts}
    for face in unit.faces:
        mesh.faces.new([points[v] for v in face.verts])
    unit.free()


def board(*args, **kwargs):
    solid('Board', *args, **kwargs)


def lcd(*args, **kwargs):
    solid('Display', *args, **kwargs)


# Rear plate, spacers and front acrylic. Edge strips catch the light.
for group, z in [('Back', -13.5), ('Cover', 14.5)]:
    solid(group, 'Glass', (0, 0, z), (104, 68, 2), .95)
    for sign in [-1, 1]:
        solid(group, 'Rim', (0, 33.6*sign, z), (102, .65, 2), .28)
        solid(group, 'Rim', (51.6*sign, 0, z), (.65, 66, 2), .28)
    for x in [-47.4, 47.4]:
        for y in [-29.4, 29.4]:
            front = 1 if z > 0 else -1
            solid(group, 'Steel', (x, y, z+front), (3.15, .6), .16, 20)
            solid(group, 'Chrome', (x, y, z+front*1.8), (2.5, 1.5), .55, 20)
            for angle in [.32, .32+pi/2]:
                solid(group, 'Gasket', (x, y, z+front*2.56), (3.1, .68, .1), rotate=angle)
            if z < 0:
                board('Nylon', (x, y, .5), (2.95, 26), .25, 16)
                board('Gold', (x, y, -10), (3.05, 3.5), .25, 6)

# Single-board computer. Port layout follows the orientation in mm-2.jpg.
board('PCB', (0, 0, -9), (85, 56, 1.6), .7)
for x in [-39, 19]:
    for y in [-24.5, 24.5]:
        board('Gold', (x, y, -9), (2.85, 1.8), sides=16)
        board('Socket', (x, y, -9), (1.5, 1.93), sides=12)
for i in range(15):
    board('Traces', (-17+i*2, 0, -9.84), (.3, 44-i, .1))
    board('Traces', (-32+i*3, 1, -8.18), (.2, 35, .1))
for x, y, width, height in [(-9, 3, 15, 15), (13, -1, 10, 10), (-29, 1, 12, 14)]:
    board('Chips', (x, y, -7.4), (width, height, 1.6), .38)
    if x < 0:
        board('Steel', (x, y, -6.4), (width-1, height-1, .85), .26)
    for i in range(8):
        for sign in [-1, 1]:
            board('Steel', (x-3.5+i, y+sign*height/2, -8), (.42, 1.32, .39))
for i in range(18):
    for y in [-14, 15]:
        x = -35 + 3*i
        board('Steel', (x, y, -7.85), (1.6, .9, .7))
        board('Chips', (x, y, -7.8), (.95, .99, .79))
for x in [-25, -18, -11]:
    board('Gasket', (x, 21, -6), (2.55, 4.5), .12, 12)
    board('Steel', (x, 21, -3.66), (2.4, .35), sides=12)
board('Socket', (-10, -24.5, -6.8), (51, 5, 3), .18)
for i in range(20):
    for y in [-25.8, -23.2]:
        board('Gold', (-34+i*2.54, y, -4.2), (.63, .63, 12))
for y in [-18, 0, 18]:
    board('Steel', (36, y, -1), (18, 15.6, 14.5), .48)
    for dz in ([0] if y > 10 else [-3.5, 3.5]):
        board('Socket', (45, y, -1+dz), (.33, 13.25, 10.8 if y > 10 else 5.25))
        board('Gasket', (45.23, y, -2.2+dz), (.23, 11.5, 1.8))
        for pin in range(6):
            board('Gold', (45.37, y-4.25+pin*1.7, -1.3+dz), (.21, .49, .49))
for x, width in [(-32, 8), (2, 15)]:
    board('Steel', (x, 23.5, -5), (width, 11, 6.5), .34)
    board('Socket', (x, 29.1, -5), (width-1.4, .35, 4.8))
board('Chips', (-37, 0, -10.7), (14, 13, 1.9), .34)
board('Gasket', (-44, 0, -10.9), (5, 11, 1.3), .25)
board('LED', (42, 26, -7), (2.2, 1.6, 2.4), .39)

lcd('LCD_PCB', (0, 0, 6.95), (85, 56, 1.4), .45)
lcd('Socket', (-10, -24.5, 4.1), (51, 5, 4.6), .2)
lcd('Steel', (0, 0, 9.6), (84.5, 55, 4.1), .6)
lcd('Gasket', (0, 0, 11.7), (82.3, 53.3, .6), .18)
lcd('Socket', (0, 0, 12), (80.6, 51.7, .4))
for x in [-41.94, 41.94]:
    for y in range(-19, 20, 8):
        lcd('Chrome', (x, y, 10), (1.56, 4.25, 4), .29)
for i in range(8):
    lcd('Gold', (-34+i*2, 25, 6.15), (.86, 2, .28))

for (group, color), part in parts.items():
    mesh = bpy.data.meshes.new(group + '_' + color)
    part.to_mesh(mesh)
    part.free()
    mesh.materials.append(materials[color])
    obj = bpy.data.objects.new(mesh.name, mesh)
    obj['layer'] = group
    scene.collection.objects.link(obj)

bpy.ops.wm.save_as_mainfile(filepath=str(out / 'clock.blend'), compress=True)
bpy.ops.export_scene.gltf(filepath=str(out / 'clock.glb'), export_format='GLB',
                          export_extras=True, export_animations=False, export_cameras=False)
