"""Render the R6 display mesh. blender -b --factory-startup -P scripts/arm-studio.py -- OUTPUT [preview]"""
import bpy as b, numpy as np, gzip, json, sys, math
from mathutils import Vector, Quaternion
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0])
preview='preview' in args
root=Path(__file__).resolve().parents[1]/'public/cases/arm'
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
prefs=b.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type='OPTIX'
    prefs.get_devices()
    for d in prefs.devices: d.use=d.type=='OPTIX'
    if any(d.use for d in prefs.devices): sc.cycles.device='GPU'
except TypeError: pass
sc.cycles.samples=5 if preview else 36
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.render.film_transparent=True
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.quality=95
sc.world=b.data.worlds.new("Fill")
sc.world.color=(.22,.23,.26)
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
def paint(name,rgb,metal,rough):
    m=b.data.materials.new(name)
    if not m.use_nodes: m.use_nodes=True
    tree=m.node_tree
    p=tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    bevel=tree.nodes.new('ShaderNodeBevel')
    bevel.inputs[0].default_value=.00014
    bevel.samples=4
    tree.links.new(bevel.outputs[0],p.inputs['Normal'])
    return m
light=paint('satin',(.56,.575,.6),.52,.31)
dark=paint('graphite',(.046,.053,.067),.48,.31)
ink=paint('motor',(.023,.026,.033),.23,.38)
accent=paint('vermilion',(1,.064,.002),.24,.28)
steel=paint('machined',(.55,.58,.62),.91,.235)
raw=gzip.decompress((root/'r6-bodies.bin').read_bytes())
offset=8
objects=[]
points=[]
for i in range(98):
    n,t=map(int,np.frombuffer(raw,'<u4',2,offset));offset+=8
    xyz=np.frombuffer(raw,'<i2',n*3,offset).reshape((-1,3))/256;offset+=n*6
    tri=np.frombuffer(raw,'<u2',t*3,offset).reshape((-1,3));offset+=t*6
    mesh=b.data.meshes.new(str(i))
    mesh.from_pydata((xyz/1000).tolist(),[],tri.tolist())
    mesh.update()
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(35))
    ob=b.data.objects.new(str(i),mesh);sc.collection.objects.link(ob)
    ob.data.materials.append(light if i in [0,16,24,32,65] else dark if i in [1,2,3,44,45,46,47,66] else ink if 67<=i<=74 else accent if i in [17,25,33,42,43,75] else steel)
    objects.append(ob);points.append(xyz)
cam=b.data.objects.new('studio',b.data.cameras.new('ortho'))
sc.collection.objects.link(cam);sc.camera=cam
cam.data.type='ORTHO';cam.data.clip_start=.01
lights=[]
for x,y,z,w,h,p,color in [(-.24,.36,.28,.32,.48,4.6,(1,.96,.91)),(.33,.08,.12,.09,.48,2.2,(.87,.92,1)),(.1,.32,-.28,.47,.14,6,(1,1,1)),(-.19,-.23,-.24,.17,.28,2,(.83,.89,1)),(0,-.33,.19,.52,.14,1.3,(1,.94,.88))]:
    l=b.data.lights.new('strip','AREA');l.shape='RECTANGLE';l.size=w;l.size_y=h;l.energy=p;l.color=color
    ob=b.data.objects.new('box',l);sc.collection.objects.link(ob)
    lights.append((ob,Vector((x,y,z))))
table=json.loads((root/'parts.json').read_text())['parts']
steps=json.loads((root/'assembly-steps.json').read_text())['channels']
def render(name,yaw,pitch,roll,ids=range(98),size=(1600,1600),margin=1.09,target=None,span=None,mode=''):
    if len(args)>1 and not preview and name not in args[1:]: return
    q=Quaternion((0,1,0),math.radians(yaw))@Quaternion((1,0,0),math.radians(-pitch))@Quaternion((0,0,1),math.radians(roll))
    R=np.array(q.to_matrix())
    allpts=[]
    for i,o in enumerate(objects):
        o.hide_render=i not in ids
        if o.hide_render: continue
        pos=np.zeros(3);rot=Quaternion()
        if mode=='flat':
            v=table[i]['flat'];pos=np.array(v[:3]);rot=Quaternion([v[6],*v[3:6]])
        if mode=='explode':
            for c in steps:
                if i in c['ids']:pos+=c['offset']
        o.location=pos/1000;o.rotation_mode='QUATERNION';o.rotation_quaternion=rot
        allpts.append((points[i]@np.array(rot.to_matrix()).T+pos)@R)
    a=np.concatenate(allpts)
    center=Vector(target) if target else q@Vector((a.max(0)+a.min(0))*.5)
    w,h=size
    span=span or max(np.ptp(a,axis=0)[:2]/[w,h])*max(w,h)*margin
    print(name, 'span',round(span,3), 'center',[round(x,3) for x in center],flush=True)
    cam.data.ortho_scale=span*.001
    cam.rotation_mode='QUATERNION';cam.rotation_quaternion=q
    cam.location=q@Vector((0,0,.7))+center*.001
    for o,p in lights:
        o.location=q@p+center*.001
        o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.resolution_percentage=25 if preview else 100
    sc.render.filepath=str(out/(name+'.webp'))
    b.ops.render.render(write_still=True)
# Standalone concept plate. All 98 solids keep the exported assembly pose.
# The orbit and grooved plinth are studio props only.
def concept():
    sc.render.film_transparent=False
    sc.view_settings.exposure=-.27
    sc.world.color=(.033,.038,.05)
    sc.cycles.samples=8 if preview else 88
    sc.cycles.max_bounces=7
    sc.render.resolution_x=2048
    sc.render.resolution_y=1280
    sc.render.resolution_percentage=38 if preview else 100
    sc.render.image_settings.color_mode='RGB'
    sc.render.image_settings.quality=96
    cam.location=(0,.013,.53)
    cam.data.type='PERSP'
    cam.data.lens=57
    cam.rotation_euler=(-math.atan2(.013,.53),0,0)
    def angle(axis,d):
        return Quaternion(axis,math.radians(d))
    q=(angle((0,1,0),-30)@angle((1,0,0),26)@angle((0,0,1),61)).inverted()
    def local(x,y,z):
        return q@Vector((x,y+14,z))+Vector((-1,-6,70))
    for ob in objects:
        ob.rotation_mode='QUATERNION';ob.rotation_quaternion=q
        ob.location=local(0,0,0)/1000
    for ob,_ in lights:
        ob.hide_render=True
    def box(pos,size,energy,color,target=(0,0,0)):
        light=b.data.lights.new('Softbox','AREA')
        light.shape='RECTANGLE'
        light.size,light.size_y=size
        light.energy=energy;light.color=color
        ob=b.data.objects.new('Softbox',light)
        sc.collection.objects.link(ob)
        ob.location=Vector(pos)/1000
        ob.rotation_euler=(Vector(target)/1000-ob.location).to_track_quat('-Z','Y').to_euler()
    box((-135,210,220),(.13,.31),1.35,(.95,.97,1))
    box((140,90,-54),(.05,.27),3.3,(.75,.83,1))
    box((-138,42,-90),(.12,.19),1.8,(1,.13,.023))
    box((214,-30,224),(.10,.31),.8,(.91,.93,1))
    box((-48,-87,212),(.21,.019),.24,(.8,.86,1))
    box((15,240,-19),(.30,.05),1.7,(1,.98,.92))
    def surface(obj,mat):
        obj.data.materials.append(mat)
        for p in obj.data.polygons:p.use_smooth=True
        return obj
    def disc(loc,r,h,mat,rotation=(0,0,0)):
        b.ops.mesh.primitive_cylinder_add(vertices=256,radius=r/1000,depth=h/1000,location=Vector(loc)/1000,rotation=rotation)
        obj=surface(b.context.object,mat)
        obj.data.set_sharp_from_angle(angle=math.radians(30))
        edge=obj.modifiers.new('Turned edge','BEVEL');edge.width=.00036;edge.segments=3
        return obj
    def torus(loc,r,t,mat,rotation=(0,0,0)):
        b.ops.mesh.primitive_torus_add(major_radius=r/1000,minor_radius=t/1000,major_segments=240,minor_segments=12,location=Vector(loc)/1000,rotation=rotation)
        surface(b.context.object,mat)
    black=paint('Black ceramic',(.027,.028,.035),.64,.25)
    alloy=paint('Honed aluminium',(.28,.30,.345),.89,.29)
    orange=paint('Studio orange',(.68,.034,.001),.05,.63)
    p=orange.node_tree.nodes.get('Principled BSDF')
    p.inputs['Emission Color'].default_value=(1,.073,.004,1)
    p.inputs['Emission Strength'].default_value=.34
    floor=(math.radians(83),0,0)
    back=paint('Studio graphite',(.006,.007,.010),.17,.61)
    disc((0,0,-347),650,10,back)
    disc((0,-20,-219),162,9,orange)
    disc((0,-20,-210),137,10,back)
    torus((0,-20,-196),167,.39,alloy)
    disc((0,-120,0),600,18,black,floor)
    disc((-67,-107,12),174,18,alloy,floor)
    disc((-67,-98,12),171,4,black,floor)
    for n in range(12):
        torus((-67,-96,12),40+n*7,.27,alloy,floor)
    sc.render.filepath=str(out/'concept.webp')
    b.ops.render.render(write_still=True)
if 'concept' in args:
    concept()
else:
    render('studio',-18,-25,-44,size=(1920,1920))
    render('assembly',-19,14,-24)
    render('explode',-20,15,-36,mode='explode')
    render('flat',0,0,0,size=(3200,1966),mode='flat')
    render('palm',-10,-58,18,[0,*range(16,40),95,96,97],size=(1350,1150),margin=1.05)
    render('lever',-22,24,-16,range(42,65),size=(1680,1050))
    render('drive',31,22,19,range(65,95),size=(1040,920))
    render('joints',-14,-15,68,[*range(24,32),96],size=(1200,760))
    render('spring',100,-8,-22,[*range(24,32),96],size=(1160,820),target=(32,-64,0),span=20)
    render('lock',64,33,43,[45,*range(56,60)],size=(960,800))
    render('wrist',-15,-21,22,[*range(16),40,41,47,65],size=(1140,940))
    render('prints',0,0,0,[0,1,2,3,16,17,24,25,32,33,42,43,44,45,46,47,65,66,75],size=(1650,980),mode='flat')
