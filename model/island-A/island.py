"""Alvin • Blender source for the offline demo. Run in Blender background factory startup."""
import bpy as b, math, os, random, sys
from math import sin, cos, pi, radians as rad
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parent
out=ROOT
out.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.name='艾文小镇 · A · 前院广场'
def group(name,parent=None,p=(0,0,0)):
    obj=b.data.objects.new(name,None)
    sc.collection.objects.link(obj)
    obj.parent=parent;obj.location=p;obj.empty_display_size=.12
    return obj
def rgb(cl):
    return tuple(((v/255+.055)/1.055)**2.4 if v>10 else v/3294.6 for v in bytes.fromhex(cl))+(1.,)
def mat(name,c,rough=.42,emit=0):
    m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=rgb(c)
    bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value=rgb(c);bs.inputs['Roughness'].default_value=rough
    if emit:bs.inputs['Emission Color'].default_value=rgb(c);bs.inputs['Emission Strength'].default_value=emit
    return m
cream=mat('暖瓷 • ivory','fff2db',.35)
seam=mat('软边','dbbe9f')
glass=mat('显示屏','152038',.21)
teal=mat('蓝绿外壳','21a79e',.36)
cloth=mat('织物','168581',.68)
deep=mat('接缝','12555d')
gold=mat('徽章','ffb515',.28)
lamp=mat('信号灯','ffb713',.3,.45)
eye=mat('显示 · 薄荷','64ffcc',.3,1.9)
pink=mat('显示 · 桃粉','ff866b',.38,1.2)
def mesh(name,vs,fs,ma,pa,p=(0,0,0),smooth=True):
    data=b.data.meshes.new(name);data.from_pydata(vs,[],fs);data.update()
    ob=b.data.objects.new(name,data);sc.collection.objects.link(ob);ob.location=p;ob.parent=pa;data.materials.append(ma)
    if smooth:
        for poly in data.polygons:poly.use_smooth=True
    return ob
def bevel(ob,r):
    if r:
        mod=ob.modifiers.new('圆角','BEVEL');mod.width=r;mod.segments=4;mod.harden_normals=True
        ob.modifiers.new('平滑','WEIGHTED_NORMAL')
    return ob
def box(name,p,d,ma,pa,r=0):
    x,y,z=[v*.5 for v in d]
    return bevel(mesh(name,[(i*x,j*y,k*z) for k in (-1,1) for j in (-1,1) for i in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],ma,pa,p,False),r)
def power(a,e):return math.copysign(abs(a)**e,a)
def egg(name,p,d,ma,pa,e=1, taper=0,n=48):
    a,c,h=d;vs=[];fs=[];m=n//2
    for j in range(1,m):
        ang=pi*(j/m-.5);z=power(sin(ang),e);r=power(cos(ang),e)*(1-taper*z)
        for i in range(n):
            t=2*pi*i/n
            vs.append((a*r*power(cos(t),e),c*r*power(sin(t),e),z*h))
    for j in range(m-2):
        for i in range(n):
            k=j*n+i;l=j*n+(i+1)%n;fs.append((k,l,l+n,k+n))
    q=len(vs);vs.extend([(0,0,-h),(0,0,h)])
    for i in range(n):
        l=(i+1)%n;k=(m-2)*n;fs.extend([(q,l,i),(q+1,k+i,k+l)])
    return mesh(name,vs,fs,ma,pa,p)
def path(name,pts,r,ma,pa,cyclic=False,ends=True):
    data=b.data.curves.new(name,'CURVE');data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=4;data.resolution_u=10
    sp=data.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1);sp.use_cyclic_u=cyclic
    for v,co in zip(sp.bezier_points,pts):v.co=co;v.handle_left_type=v.handle_right_type='AUTO'
    ob=b.data.objects.new(name,data);sc.collection.objects.link(ob);ob.parent=pa;data.materials.append(ma)
    if ends and not cyclic:
        for p in (pts[0],pts[-1]):egg(name+' · 端',p,(r,)*3,ma,pa,n=16)
    return ob
def extrude(name,pts,depth,ma,pa,r=0):
    n=len(pts)
    vs=[(x,y,z) for y in (-depth/2,depth/2) for x,z in pts]
    fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
    for i in range(n):
        j=(i+1)%n;fs.append((i,i+n,j+n,j))
    return bevel(mesh(name,vs,fs,ma,pa,smooth=False),r)
def aim(ob,at):ob.rotation_euler=(Vector(at)-ob.location).to_track_quat('-Z','Y').to_euler()
def camera(name,p,at,scale):
    cam=b.data.objects.new(name,b.data.cameras.new(name));sc.collection.objects.link(cam);cam.location=p
    aim(cam,at);cam.data.type='ORTHO';cam.data.ortho_scale=scale;sc.camera=cam;return cam
def area(p,power_,size,col,at):
    data=b.data.lights.new('柔光','AREA');data.energy=power_;data.shape='DISK';data.size=size;data.color=col
    ob=b.data.objects.new('柔光',data);sc.collection.objects.link(ob);ob.location=p;aim(ob,at)
def studio(w,h,samples=10):
    sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.cycles.max_bounces=4
    sc.render.resolution_percentage=100;sc.render.resolution_x=w;sc.render.resolution_y=h
    sc.render.film_transparent=True;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
    sc.world=b.data.worlds.new('天光');sc.world.color=(.52,.59,.72)
    sc.view_settings.view_transform='AgX'
    try:sc.view_settings.look='AgX - Medium High Contrast'
    except:pass
def snap(fn):
    sc.render.filepath=str(out/(fn+'.png'));b.ops.render.render(write_still=True,scene=sc.name)
def project(fn):
    sc.render.filepath='//'+fn+'.png'
    for a in b.context.screen.areas if b.context.screen else []:
        if a.type=='VIEW_3D':
            a.spaces.active.region_3d.view_perspective='CAMERA'
            a.spaces.active.overlay.show_overlays=False
            a.spaces.active.shading.color_type='MATERIAL'
    b.ops.wm.save_as_mainfile(filepath=str(ROOT/(fn+'.blend')),compress=True)


# All dimensions in design units. One unit equals 2.5 metres on the math site.
assert b.app.background
sc.unit_settings.system='METRIC'
sc.unit_settings.scale_length=2.5
b.context.preferences.filepaths.save_version=0
rng=random.Random(943)
R=rng.uniform
iv=mat('白模 · 石膏','fffaf0',.78)
roof=mat('白模 · 浅砂','ede6d8',.82)
wall=mat('白模 · 陶土','f8efdd',.82)
wood=mat('白模 · 结构','c6beb1',.75)
pane=mat('白模 · 窗洞','82949c',.7)
turf=mat('白模 · 地形','d9dece',.89)
bud=mat('白模 · 叶','e9ecd9',.83)
tide=mat('白模 · 浅水','aed7de',.62)
rim=mat('白模 · 圆盘','83acb0',.72)
flag=mat('面积 · 四角','fbb343',.62)
jade=mat('面积 · 前院用地','37b9ab',.7)
aqua=mat('面积 · 砖','81e5cf',.7)
sea=mat('面积 · 砖缝','207e7d',.71)
under=mat('白模 · 天空蓝','b8d2ea',.93)
def pillar(g,name,x,y,z,r,h,m,r2=None,step=32,be=.03):
    vs=[];fs=[]
    for j,ra in enumerate([r,r if r2==None else r2]):
        for i in range(step):
            a=i*2*pi/step
            vs.append((ra*cos(a),ra*sin(a),j*h))
    for i in range(step):
        k=(i+1)%step;fs.append((i,k,step+k,step+i))
    fs.extend([tuple(range(step-1,-1,-1)),tuple(range(step,step*2))])
    return bevel(mesh(name,vs,fs,m,g,(x,y,z),False),be)
def bead(g,x,y,z,r,ma=iv,n=14):
    return egg('圆珠',(x,y,z),(r,r,r),ma,g,n=n)
def poly(g,name,coords,z,ma):
    return mesh(name,[(x,y,z) for x,y in coords],[tuple(range(len(coords)))],ma,g,smooth=False)
def strip(g,name,pts,w,z,ma):
    vs=[];fs=[]
    for i,p in enumerate(pts):
        d=Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)])
        v=Vector((-d.y,d.x)).normalized()
        for j in [-1,1]:
            x,y=Vector(p)+j*w*.5*v;vs.append((x,y,z))
        if i:fs.append((2*i-2,2*i,2*i+1,2*i-1))
    return mesh(name,vs,fs,ma,g,smooth=False)
def curve(g,points,r,col):
    return path('圆杆',points,r,col,g)
def pt(g,name,x,y,z=0,angle=0,size=1):
    ob=group(name,g,(x,y,z));ob.rotation_euler.z=rad(angle);ob.scale=(size,)*3;return ob
root=group('A  |  艾文小镇')
land=group('00  |  圆盘与六条支路',root)
base=pillar(land,'岛座',0,0,-1.25,16.35,1.14,rim,16.52,144,.27)
pillar(land,'草坪',0,0,-.28,16.46,.28,turf,16.32,144,.14)
box('背景台面',(0,0,-1.34),(170,170,.14),under,land)
# Ring and six access paths, south spur starts beyond the plaza.
strip(land,'环路',[(6.61*cos(i*pi/90),6.24*sin(i*pi/90)) for i in range(181)],.69,.021,iv)
for angle,L in [(30,10.2),(90,10.56),(150,10.6),(210,10.5),(270,10.4),(330,10.6)]:
    a=rad(angle)
    strip(land,'步行支路',[(6.6*cos(a),6.24*sin(a)),(L*cos(a),L*sin(a))],.64,.014,iv)
# Precise, independent parallelogram court
lot=group('A  |  广场 12 m × 6 m · 72 m²',root)
lot['math']='12 m × 6 m = 72 m² | 6 × 6 × 2 m²'
def uv(u,v):return (-3.3+.8*u+.3*v,-4.59+.4*v)
corners=[uv(0,0),uv(6,0),uv(6,6),uv(0,6)]
site=poly(lot,'平行四边形 · 建设中',corners,.055,jade)
tiles=group('36 块相似砖 | 2 m × 1 m',lot)
for j in range(6):
    for i in range(6):
        p=poly(tiles,'铺砖 %d · %d'%(j+1,i+1),[uv(i+x,j+y) for x,y in [(0,0),(1,0),(1,1),(0,1)]],.061,[jade,aqua][(i+j)%2])
        p['面积 m²']=2;p.hide_render=p.hide_viewport=False
for i,(x,y) in enumerate(corners):
    u,v=corners[(i+1)%4]
    strip(lot,'白边',[(x,y),(u,v)],.074,.075,iv)
    pillar(lot,'定位桩',x,y,.04,.104,.14,wood)
    pillar(lot,'旗杆',x,y,.12,.036,.7,iv,step=10,be=.004)
    bead(lot,x,y,.84,.068,flag)
    pennant=extrude('场地角旗',[(0,0),(.41,.16),(0,.32)],.045,flag,lot,.012)
    pennant.location=(x,y,.47)
for i in range(3):egg('踏石',(0,-1.34-i*.33,.05),(.44,.141,.047),iv,land,.82,n=16)
for i in range(3):egg('踏石',(0,-4.94-i*.37,.05),(.44,.152,.05),iv,land,.82,n=16)
def arch(g,x,y,z,w,h,door=False):
    fr=pt(g,'圆拱门' if door else '拱窗',x,y,z)
    def face(r,d,m,off):
        points=[(-r,0),(r,0)]+[(r*cos(i*pi/20),h-w*.5+r*sin(i*pi/20)) for i in range(21)]
        o=extrude('拱面',points,d,m,fr,.025);o.location.y=off
    face(w*.5+.097,.16,iv,0)
    face(w*.5,.114,pane,-.082)
    box('竖框',(0,-.162,h*.492),(.053,.052,h*.982),wood if door else iv,fr,.018)
    if door:
        bead(fr,w*.29,-.195,h*.43,.074,flag)
        box('台阶',(0,-.24,.06),(w+.49,.61,.12),iv,fr,.048)
    else:
        box('横框',(0,-.163,h*.48),(w,.055,.064),iv,fr,.02)
        box('窗台',(0,-.06,-.03),(w+.28,.35,.145),wood,fr,.046)
def hut(g,x,y,orientation,S,hero=False):
    f=pt(g,'星星主屋' if hero else '工坊小屋',x,y,0,orientation,S)
    box('屋身',(0,0,1.28),(5.4,4.08,2.55),wall,f,.095)
    box('基座',(0,0,.194),(5.51,4.14,.31),roof,f,.061)
    extrude('山墙',[(-2.7,2.48),(2.7,2.48),(0,4.55)],4.06,wall,f,.042)
    arch(f,0,-2.077,.02,1.22,1.99,True)
    for a in [-1,1]:
        arch(f,a*1.761,-2.076,.59,.95,1.23)
        side=pt(f,'侧边',a*2.7,0,0,a*90)
        arch(side,0,0,.61,1.4,1.28)
        pitch=pt(f,'斜屋面',a*1.535,0,3.51);pitch.rotation_euler.y=a*math.atan(.75)
        box('屋檐',(0,0,0),(3.934,4.79,.253),wood,pitch,.097)
        for j in range(5):
            box('瓦带',(a*(j-2)*.77,0,.135),(.799,4.81,.18),iv if j%2 else roof,pitch,.079)
    curve(f,[(0,-2.308,4.801),(0,2.308,4.801)],.165,roof)
    box('烟囱',(1.72,.64,4.1),(.664,.671,1.829),wall,f,.075)
    box('烟囱盖',(1.72,.64,5.02),(.804,.81,.21),iv,f,.06)
    box('烟道',(1.72,.64,5.131),(.516,.516,.025),pane,f,.008)
    if hero:
        star=[]
        for i in range(10):
            a=i*pi/5+pi/2;r=.502 if i%2==0 else .253
            star.append((r*cos(a),r*sin(a)))
        badge=extrude('星星门徽',star,.202,flag,f,.042);badge.location=(0,-2.144,2.926)
    return f
house=group('01  |  艾文之家',root)
cottage=hut(house,0,1.43,0,1.09,True)
cottage.scale.z=1.005
# Rose arbor
rose=pt(root,'02  |  测量花园',-10.08,6.742,0,27)
pillar(rose,'花园小径',0,0,0,2.787,.06,roof,step=52)
for a in [-1,1]:
    box('拱门支柱',(a*1.59,-.25,1.023),(.336,.309,2.024),iv,rose,.068)
arc=[(1.59*cos(i*pi/12),-.25,1.99+1.59*sin(i*pi/12)) for i in range(13)]
curve(rose,arc,.186,iv)
for j,p in enumerate(arc[::2]):
    x,y,z=p
    bead(rose,x,y-.23,z,.258,roof);bead(rose,x,y-.431,z,.128,iv)
for i in range(16):
    a=rad(-33+i*16.4);x=2.87*cos(a);y=2.87*sin(a)
    box('围栏柱',(x,y,.469),(.177,.177,.938),iv,rose,.047)
for h in [.322,.669]:curve(rose,[(2.87*cos(rad(-33+i*16.4)),2.87*sin(rad(-33+i*16.4)),h) for i in range(16)],.062,wood)
for i in range(5):egg('石径',(sin(i)*.17,-2.14+.935*i,.069),(.633,.321,.086),iv,rose,n=12)
box('信箱柱',(1.678,-2,.599),(.12,.13,1.198),wood,rose,.039)
box('信箱',(1.678,-2,1.24),(.807,.54,.531),iv,rose,.11)
box('信封口',(1.678,-2.278,1.334),(.543,.05,.08),pane,rose,.02)


observ=pt(root,'03  |  探索天文台',0,12.73)
pillar(observ,'基座',0,0,0,2.658,.34,iv)
pillar(observ,'圆形台身',0,0,.29,2.327,2.358,wall)
pillar(observ,'穹顶环',0,0,2.47,2.507,.265,iv)
arch(observ,0,-2.323,.18,1.,1.816,True)
for a in [-1,1]:
    wing=pt(observ,'侧窗',0,0,0,52*a)
    arch(wing,0,-2.31,.697,.768,1.12)
dome=pt(observ,'穹顶',0,0,2.663,42)
egg('内穹顶',(0,0,0),(2.22,2.22,2.22),pane,dome,n=48)
for side in (-1,1):
    vs=[];fs=[]
    for i in range(17):
        a=.248+(pi*.5-.25)*i/16
        for j in range(33):
            t=pi*j/32
            vs.append((side*2.382*sin(a),-2.382*cos(a)*cos(t),2.382*cos(a)*sin(t)))
            if i and j:
                k=33*i+j;f=(k-34,k-33,k,k-1);fs.append(f if side>0 else f[::-1])
    mesh('分瓣穹顶',vs,fs,roof,dome)
    curve(dome,[(side*.587,-2.306*cos(pi*j/16),2.306*sin(pi*j/16)) for j in range(17)],.099,iv)
barrel=pt(dome,'望远镜',0,0,.47);barrel.rotation_euler.x=rad(65)
pillar(barrel,'镜筒',0,0,1.36,.38,2.22,wood)
pillar(barrel,'镜头',0,0,3.456,.503,.36,iv)
pillar(barrel,'光学玻璃',0,0,3.814,.422,.067,pane)
farm=pt(root,'04  |  农田测算站',10.41,6.09,0,-22)
pillar(farm,'风车塔',0,0,0,2.031,3.694,wall,1.36)
arch(farm,0,-1.919,.032,.91,1.56,True)
pillar(farm,'塔帽',0,0,3.584,2.043,2.128,roof,.16,16,.083)
pillar(farm,'塔帽下沿',0,0,3.53,1.986,.181,wood)
bead(farm,0,0,5.751,.254)
wheel=pt(farm,'风轮',0,-2.206,3.549)
for i in range(4):
    arm=pt(wheel,'叶片',0,0);arm.rotation_euler.y=rad(i*90+15)
    box('支撑',(0,0,1.449),(.144,.143,2.977),wood,arm,.041)
    box('框架',(0,0,2.009),(.727,.188,2.226),iv,arm,.052)
    for q in range(4):box('格栅',(0,-.107,1.268+q*.499),(.49,.059,.382),wood,arm,.024)
bead(wheel,0,-.11,0,.416,wood)
bead(wheel,0,-.422,0,.245,iv)
for side in (-1,1):
    bed=pt(farm,'种植箱',side*2.075,-2.295,0,side*7)
    box('木框',(0,0,.18),(1.968,1.459,.358),roof,bed,.081)
    box('泥土',(0,0,.34),(1.872,1.339,.093),wood,bed,.039)
    for x in [-.56,0,.56]:
        for y in [-.338,.294]:
            bead(bed,x,y,.464,.201,iv)
            for a in (-1,1):egg('叶',(x+.09*a,y,.796),(.111,.123,.263),bud,bed,n=10).rotation_euler.y=.426*a
duo=group('05  |  拼图工坊与溪桥',root)
hut(duo,9.44,-3.169,-24,.604);hut(duo,12.621,-4.529,-20,.51)
stream=[(12.2,-5.206),(11.3,-5.463),(10.318,-6.204),(9.412,-7.376),(8.274,-8.541),(7.651,-10.038),(6.321,-11.616),(4.6,-12.314),(3.34,-13.47)]
strip(duo,'溪流',stream,1.798,.05,tide)
for (x,y),(xx,yy) in zip(stream,stream[1:]):
    dv=Vector((xx-x,yy-y));normal=Vector((-dv.y,dv.x)).normalized()
    for j in range(4):
        for a in [-1,1]:
            if x<5 and a>0:continue
            q=Vector((x,y))+dv*(j/4)+normal*a*.941
            egg('岸石',(*q,.098),(.28,.323,R(.15,.31)),iv,duo,n=10)
bridge=pt(duo,'拱桥',9.36,-7.413,0,-38)
for i in range(13):
    x=(i-6)*.325
    box('弧形桥板',(x,0,.504-.106*x*x),(.325,1.742,.179),roof,bridge,.037).rotation_euler.y=math.atan(.212*x)
for y in [-.811,.811]:
    points=[]
    for i in range(5):
        x=(i-2)*.979;h=.5-.106*x*x
        box('栏柱',(x,y,h+.395),(.128,.121,.886),wood,bridge,.038)
        points.append((x,y,h+.789))
    curve(bridge,points,.086,iv)
bay=group('06  |  保留沙滩海湾',root)
# clip sand and water to the round base
def patch(name,x,y,rx,ry,z,col):
    ps=[]
    for i in range(114):
        t=i*pi/57;v=Vector((x+rx*cos(t),y+ry*sin(t)))
        if v.length>16.279:v=v.normalized()*16.279
        ps.append(tuple(v))
    poly(bay,name,ps,z,col)
patch('沙滩',0,-12.35,6.197,3.649,.032,wall)
patch('港湾',.68,-14.574,5.473,2.057,.063,tide)
for i in range(25):
    a=rad(12+i*6.62);x=.68+5.35*cos(a);y=-14.574+2.018*sin(a)
    egg('碎浪',(x,y,.111),(.287,.075,.048),iv,bay,n=10).rotation_euler.z=a-pi*.5
umbrella=pt(bay,'遮阳伞',-3.285,-10.697)
pillar(umbrella,'伞杆',0,0,.05,.065,2.57,wood)
for i in range(12):
    a=i*pi/6;d=(i+1)*pi/6
    mesh('伞面',[(0,0,2.88),(1.837*cos(a),1.837*sin(a),2.152),(1.837*cos(d),1.837*sin(d),2.152)],[(0,1,2)],iv if i%2 else wood,umbrella,smooth=False)
bead(umbrella,0,0,2.881,.114)
chair=pt(bay,'折椅',-1.482,-11.128,0,24)
box('躺椅',(0,0,.405),(.954,1.48,.12),iv,chair,.036)
box('靠背',(0,.888,.89),(.954,.12,1.21),roof,chair,.036).rotation_euler.x=-.41
for x in [-.398,.398]:
    for a in [-1,1]:box('椅腿',(x,0,.219),(.083,1.252,.081),wood,chair,.019).rotation_euler.x=a*.353
bead(bay,.8,-11,.584,.5,iv)
boat=pt(bay,'帆船',2.063,-14.075,.132,-12)
egg('船身',(0,0,.185),(1.38,.612,.337),wood,boat,.77,n=20)
pillar(boat,'桅杆',0,0,.25,.048,2.031,wood)
extrude('主帆',[(-1.062,.601),(-.071,.601),(-.071,2.23)],.103,iv,boat,.026)
extrude('前帆',[(.084,.616),(.896,.616),(.084,1.758)],.096,roof,boat,.026)
art=pt(root,'07  |  密铺设计室',-10.773,-5.16,0,21)
for a in [-1,1]:
    box('画架',(a*1.39,0,1.723),(.188,.209,3.97),wood,art,.06).rotation_euler.y=-a*.258
box('画板',(0,-.16,2.33),(4.378,.218,2.926),iv,art,.064)
box('画框',(0,-.292,2.33),(4.1,.09,2.663),roof,art,.05)
box('托板',(0,-.412,.967),(4.72,.586,.18),wood,art,.047)
for i in range(4):
    r=.669+i*.208
    curve(art,[(r*cos(j*pi/18),-.38,1.621+r*sin(j*pi/18)) for j in range(19)],.11,[wood,iv,bud,iv][i])
for a in [-1,1]:
    for i in range(3):bead(art,(.73+i*.34)*a,-.49,1.594,.32 if i==1 else .25)
pillar(art,'笔筒',2.407,-.662,.04,.437,1.028,iv)
for i in range(-1,2):
    pen=pt(art,'画笔',2.407,-.662,.883);pen.rotation_euler.y=i*.396
    pillar(pen,'笔杆',0,0,0,.074,1.308,wood)
    egg('笔尖',(0,0,1.449),(.151,.148,.315),iv,pen,1,.29,n=12)
egg('调色盘',(-1.575,-2,.083),(1.151,.787,.135),roof,art,n=22)
for i in range(5):
    a=rad(34+i*52)
    bead(art,-1.575+.847*cos(a),-2+.582*sin(a),.191,.142,iv)
for i in range(7):box('木步道',(-8.05+i*.392,-7.641-.373*i,.078),(.505,1.152,.126),roof,art.parent,.047).rotation_euler.z=-.774


plants=group('08  |  景观体量',root)
def tree(x,y,h):
    t=pt(plants,'团簇树',x,y,0,0,h)
    pillar(t,'主干',0,0,0,.229,1.281,wood,.13,10,.02)
    for i in range(6):
        a=i*2*pi/5;r=.546 if i!=5 else 0
        ob=egg('树冠',(r*cos(a),r*sin(a),1.81+R(0,.24)+(.594 if i==5 else 0)),(.812,.812,.937),bud if i%2 else turf,t,n=12)
        for f in ob.data.polygons:f.use_smooth=False
for x,y,h in [(-14.378,2.726,1.043),(-13.943,-2.479,.826),(-7.55,11.263,1.287),(-4.63,13.423,.875),(5.031,13.54,1.019),(7.601,11.174,1.103),(14.056,3.663,.836),(14.512,-.154,1.051),(-7.476,-11.67,.692),(5.869,-10.35,.695),(-5.75,-7.16,.652)]:tree(x,y,h)
for i in range(107):
    a=rad(i*360/107)
    if -122<(i*360/107-360)<-39 or 72<i*360/107<105:continue
    r=R(14.71,15.681);k=R(.29,.631)
    egg('矮灌木',(r*cos(a),r*sin(a),k*.46),(k,k,k),bud if i%2 else turf,plants,n=10)
for x,y in [(-3.52,.12),(3.49,.32),(-2.412,-1.173),(2.586,-1.137),(-4.092,2.67),(4.433,2.279),(-7.184,1.125),(7.94,.637),(-5.68,5.423),(-4.174,8.667),(4.225,9.684),(-9.316,1.982),(-12,4.654),(-12.768,6.214),(-8.815,4.743),(-8.053,7.532),(9.3,8.625),(7.091,5.042),(-8.793,-5.9),(7.435,-4.819),(-4.33,-8.713),(4.725,-8.093),(-5.563,-11.56),(-6.39,-10.673),(-7.482,-2.162),(7.334,-1.65)]:
    for j in range(7):
        a=j*2*pi/7;r=R(.267,.585)
        bead(plants,x+cos(a)*.627,y+.35*sin(a),.212,r,iv if j%3==0 else bud,10)
for x,y in [(-4,12.12),(4.1,12.17),(-6.1,10.74),(5.874,10.067)]:
    egg('丘陵',(x,y,0),(2.02,2.11,.853),turf,plants,n=14)
studio(1600,1240,10)
sc.cycles.max_bounces=3
sc.world.color=(.53,.62,.76)
area((-13,-9,24),7450,9,(1,.896,.76),(0,0,0))
area((14,-1,16),2350,10,(.81,.919,1),(0,0,0))
sunlight=b.data.lights.new('暖阳','SUN');sunlight.energy=1.815;sunlight.angle=.122
sun=b.data.objects.new('暖阳',sunlight);sc.collection.objects.link(sun);sun.rotation_euler=(.538,-.685,-.118)
main=camera('01  |  主视角',(0,-31,28.3),(0,0,1.68),36.5)
top=camera('02  |  俯视图',(0,0,45),(0,0,0),35.45)
top.rotation_euler=(0,0,0)
sc.camera=main
# Layers arranged by distinct editable zone
for node in list(root.children):
    col=b.data.collections.new(node.name);sc.collection.children.link(col)
    for ob in [node]+list(node.children_recursive):
        col.objects.link(ob);sc.collection.objects.unlink(ob)
sc['说明']='白模 A · 中央屋前院。蓝绿色为建设用地，黄旗为四角。外圈六区，沙滩保留。'
sc['物件数']=len(sc.objects)
for obj in sc.objects:
    if obj.type=='EMPTY':obj.empty_display_size=.04
sc.frame_start=1;sc.frame_end=2
for fr,dz,label in [(1,-.3,'前院待建'),(2,0,'广场完工')]:
    tiles.location.z=dz
    tiles.keyframe_insert(data_path='location',index=2,frame=fr)
    sc.timeline_markers.new(label,frame=fr)
sc.frame_set(1)
project('Alvin-A')
snap('island')
sc.frame_set(2)
snap('built')
sc.camera=top;sc.render.resolution_x=1320;sc.render.resolution_y=1320
snap('plan')
print('Alvin A finished',len(sc.objects),len(tiles.children))
