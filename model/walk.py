"""Create a reusable two-direction walk cycle from Alvin.blend. Background only."""
import bpy, math
from pathlib import Path
from math import sin,cos,pi,radians
from mathutils import Vector
assert bpy.app.background
here=Path(__file__).resolve().parent
folder=here.parent/'assets'/'walk'
folder.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.open_mainfile(filepath=str(here/'Alvin.blend'),load_ui=False)
scene=bpy.context.scene
objs=scene.objects
root=objs['Alvin • 艾文']
head=objs['头部']
body=objs['身体']
arms=[objs['挥手'],objs['持尺']]
legs=[(o,o.location.copy()) for o in root.children if o.name.startswith(('腿','鞋面','鞋底'))]
cam=scene.camera
cam.location=(0,-14,4.77)
cam.rotation_euler=(Vector((0,0,2.32))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=5.25
scene.render.resolution_x=200
scene.render.resolution_y=224
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.cycles.samples=6
scene.cycles.max_bounces=3
scene.render.fps=18
scene.frame_start=1
scene.frame_end=25
scene.render.use_persistent_data=True
scene.render.filepath='//frames/'
def key(obj,t,props=('location','rotation_euler')):
    for prop in props:obj.keyframe_insert(data_path=prop,frame=t)
for t in range(1,26):
    idle=t==25
    theta=2*pi*((t-1)%12)/12
    side=1 if t<=12 else -1
    phase=0 if idle else cos(theta)
    bounce=0 if idle else .075*sin(theta)**2
    root.rotation_euler.z=0 if idle else radians(58*side)
    body.location=(.037*sin(theta),0,bounce)
    body.rotation_euler.z=.062*phase
    head.location.z=2.871+bounce*.85
    head.rotation_euler=(.02*sin(theta),radians(-5 if idle else 3*sin(theta)),0 if idle else -.29*side)
    for leg,p in legs:
        a=1 if p.x>0 else -1
        # Foot moves back at constant speed in stance; lift on the return stroke.
        t0=((t-1)%12/12 + (.5 if a==-1 else 0))%1
        travel=0 if idle else (.39-1.56*t0 if t0<.5 else -.39*cos((t0-.5)*2*pi))
        lift=.245*max(0,-a*sin(theta))
        leg.location=p.copy()
        if leg.name.startswith('腿'):
            leg.location.y-=travel*.5
            leg.location.z+=.5*(lift+bounce)
            leg.rotation_euler.x=-travel
        else:
            leg.location.y-=travel
            leg.location.z+=lift
            leg.rotation_euler.x=.14*max(0,-a*sin(theta))*a*phase
        key(leg,t)
    for a,arm in zip((-1,1),arms):
        arm.rotation_euler=(0 if idle else -.51-.5*a*phase,radians(65 if idle and a<0 else a*37),0)
        key(arm,t)
    for ob in (head,body,root):key(ob,t)
for i,name in [(1,'向右'),(13,'向左'),(25,'停步招手')]:scene.timeline_markers.new(name,frame=i)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Alvin-Walk.blend'),compress=True)
for i in range(1,26):
    scene.frame_set(i)
    scene.render.filepath=str(folder/('%02d.png'%i))
    bpy.ops.render.render(write_still=True)

