"""Original AI Learning Room jewel study for Blender 4.3 and Cycles.

For the current identity, use the finished tools/brand.png.

The scene uses only generated geometry and procedural materials. No external
assets or add-ons are required. A transparent PNG is the master image.

    blender -b -t 3 -P brand.py -- 1024 192 planet-study.png

The three arguments set the side length, sample count and output path.
For a quick preview use 440 12 draft.png. For the small site icon use
ImageMagick to export a copy of the final image.

    convert planet-study.png -resize 280x280 -quality 95 planet-study.webp
"""
from pathlib import Path
from math import sin, cos, pi, radians
import sys
import bpy

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
size=int(args[0]) if args else 1024
samples=int(args[1]) if len(args)>1 else 192
dest=Path(args[2] if len(args)>2 else 'planet-study.png').resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.render.resolution_x=sc.render.resolution_y=size
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.film_transparent=True
sc.render.filepath=str(dest)
sc.cycles.samples=samples
sc.cycles.use_denoising=False
sc.cycles.max_bounces=5
sc.cycles.transparent_max_bounces=3
sc.view_settings.view_transform='Khronos PBR Neutral'
sc.world=bpy.data.worlds.new('Midnight')
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.16,.12,.27,1)
bpy.ops.object.camera_add(location=(0,0,9))
sc.camera=bpy.context.object
sc.camera.data.type='ORTHO'
sc.camera.data.ortho_scale=3.12

def surface(name,rgb,metal=0.1,rough=0.25,coat=0.,light=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value=(*rgb,1)
    p['Metallic'].default_value=metal
    p['Roughness'].default_value=rough
    p['Coat Weight'].default_value=coat
    p['Coat Roughness'].default_value=.11
    p['Emission Color'].default_value=(*rgb,1)
    p['Emission Strength'].default_value=light
    return m

planet=surface('Dichroic opal',(.25,.04,.85),.21,.22,.46,.015)
nt=planet.node_tree
p=nt.nodes['Principled BSDF'].inputs
normal=nt.nodes.new('ShaderNodeNewGeometry')
dot=nt.nodes.new('ShaderNodeVectorMath')
dot.operation='DOT_PRODUCT'
dot.inputs[1].default_value=(-.57,.8,.21)
nt.links.new(normal.outputs['Normal'],dot.inputs[0])
mp=nt.nodes.new('ShaderNodeMapRange')
mp.inputs['From Min'].default_value=-1.
nt.links.new(dot.outputs['Value'],mp.inputs['Value'])
gradient=nt.nodes.new('ShaderNodeValToRGB')
cols=[(0,(.98,.09,.43)),(.13,(.5,.028,.53)),(.24,(.09,.004,.3)),(.42,(.12,.012,.63)),(.60,(.34,.05,.97)),(.74,(.22,.29,1.)),(.92,(.02,.86,.96)),(1.,(.54,.99,1.))]
ramp=gradient.color_ramp
ramp.elements.remove(ramp.elements[1])
ramp.interpolation='B_SPLINE'
for i,(x,c) in enumerate(cols):
    el=ramp.elements.new(x) if i else ramp.elements[0]
    el.color=(*c,1)
nt.links.new(mp.outputs[0],gradient.inputs[0])
nt.links.new(gradient.outputs[0],p['Base Color'])
p['Thin Film Thickness'].default_value=350
p['Thin Film IOR'].default_value=1.45
gold=surface('Champagne',(.98,.46,.095),.66,.215,.25,.07)
spark=surface('Sunrise',(1,.82,.49),.44,.20,.22,.33)
shine=surface('Starshine',(1,.97,.81),.27,.21,.24,.48)
amber=surface('Honey',(1,.54,.15),.46,.235,.15,.28)
slip=surface('Periwinkle',(.69,.46,1),.64,.21,.16,.19)

def sphere(name,center,radius,mat,scale=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=144,ring_count=96,radius=radius,location=center)
    ob=bpy.context.object
    ob.name=name
    ob.scale=scale
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob
sphere('Sky stone',(0,0,0),.985,planet)

def planet_ring(name,major,minor,mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=200,minor_segments=32,major_radius=major,minor_radius=minor,
         rotation=(radians(-70),0,radians(27)))
    ob=bpy.context.object
    ob.name=name
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
planet_ring('Primary ring',1.475,.076,gold)
planet_ring('Silk light',1.352,.033,slip)
planet_ring('Inner thread',1.292,.009,shine)

def star(name,c,s=1.,ratio=.79,turn=0):
    # Curved four-point enamel on a stepped metallic seat.
    v=[(0,0,.21*s)]
    faces=[]
    slots=[]
    uv=[]
    for i in range(4):
        for t in (0,.16,.295,.405,.5,.595,.705,.84):
            x=(1-t)**2+.16*t*(1-t)
            y=t*t+.16*t*(1-t)
            a=i*pi/2
            uv.append(((x*cos(a)-y*sin(a))*ratio,x*sin(a)+y*cos(a)))
    n=len(uv)
    for scale,z in ((.885,.05),(.99,.046),(1.,0),(.94,-.16)):
        v += [(x*scale*s,y*scale*s,z*s) for x,y in uv]
    for i in range(n):
        j=(i+1)%n
        faces.append((0,1+i,1+j));slots.append((1 if i%8<4 else 2) if i<16 else (3 if i%8<4 else 1))
        for k in range(3):
            a=1+n*k
            faces.append((i+a,i+a+n,j+a+n,j+a));slots.append(0)
    faces.append(tuple(range(4*n,3*n,-1)));slots.append(0)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],faces)
    for m in (gold,spark,shine,amber):mesh.materials.append(m)
    for f,i in zip(mesh.polygons,slots):f.material_index=i
    ob=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(ob)
    ob.location=c
    ob.rotation_euler[2]=radians(turn)
    mod=ob.modifiers.new('Polished edges','BEVEL')
    mod.width=.024*s;mod.segments=3
star('Compass',(-.095,.173,1.017),.629)
star('High star',(.86,1.09,.18),.244,.77)
star('Little glint',(-.98,-1.012,.48),.16,.78)
sphere('Pearl',(.557,1.126,.35),.056,spark)
sphere('Bead',(-.735,-1.119,.56),.045,slip)
def panel(pos,color,power,w,h=None,rot=0):
    bpy.ops.object.light_add(type='AREA',location=pos)
    ob=bpy.context.object
    ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
    ob.rotation_euler.rotate_axis('Z',radians(rot))
    ob.data.color=color
    ob.data.energy=power
    ob.data.shape='RECTANGLE' if h else 'DISK'
    ob.data.size=w
    if h:ob.data.size_y=h
panel((-3.1,4.5,3.4),(1,.87,.72),290,3.3,1.7,15)
panel((3.2,.5,4.8),(.85,.73,1),125,2.4)
panel((-3.8,-.15,-1.75),(.22,.87,1),340,3.2,.87)
panel((3.0,2.35,-1.4),(1,.42,.97),365,3.2,.8)
panel((.1,-4.2,-1.8),(1,.23,.4),280,2.7,1.1)
panel((1.,-4.8,2.6),(.84,.32,.55),60,3.,.6,10)
bpy.ops.render.render(write_still=True)
