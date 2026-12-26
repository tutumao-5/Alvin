"""Alvin • Blender source for the offline demo. Run in Blender background factory startup."""
import bpy as b, math, os, random, sys
from math import sin, cos, pi, radians as rad
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parent
out=ROOT.parent/'assets'
out.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.name='Alvin • 角色工作室'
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

def robot():
    root=group('Alvin • 艾文')
    torso=group('身体',root)
    egg('机身',(0,0,1.18),(.786,.615,.792),cream,torso,.79,.17)
    for a in (-1,1):
        egg('腿',(.425*a,0,.52),(.24,.244,.37),cream,root,.81)
        egg('鞋底',(.44*a,-.107,.128),(.338,.436,.108),teal,root,.54)
        egg('鞋面',(.44*a,-.109,.254),(.337,.437,.211),cream,root,.72)
        path('背带',[(a*.49,.45,1.11),(a*.485,.2,1.8),(a*.46,-.29,1.7),(a*.65,-.391,1.23),(a*.73,.02,.96)],.066,cloth,torso)
    pack=group('我的书包',torso,(0,.655,1.13))
    egg('背包',(0,0,0),(.67,.31,.62),cloth,pack,.52)
    egg('翻盖',(0,.198,.231),(.655,.165,.386),teal,pack,.56)
    egg('搭扣',(0,.366,-.066),(.098,.038,.098),gold,pack)
    egg('围脖',(0,0,1.901),(.791,.659,.184),cloth,torso,.8)
    tail=box('围巾',( -.2,-.657,1.46),(.318,.104,.736),cloth,torso,.05);tail.rotation_euler.y=.241
    badge=extrude('三角徽章',[(-.135,-.1),(.135,-.1),(0,.135)],.075,gold,torso,.024);badge.location=(.336,-.59,1.373)
    for a in [-1,1]:
        arm=group('挥手' if a<0 else '持尺',torso,(a*.63,-.015,1.53))
        path('手臂',[(0,0,0),(a*.28,-.12,-.254),(a*.469,-.366,-.21)],.169,cream,arm)
        egg('手掌',(a*.509,-.415,-.188),(.226,.209,.24),cream,arm,.92)
        egg('拇指',(a*.397,-.515,-.05),(.095,.117,.138),cream,arm)
        if a<0:arm.rotation_euler.y=rad(66)
        else:
            sq=group('数学工具 • 三角尺',arm,(.537,-.26,-.205))
            sq.rotation_euler.y=rad(-13)
            vs=[(x,y,z) for y in (-.044,.044) for x,z in [(-.15,0),(.76,0),(-.15,.84),(.008,.144),(.377,.144),(.008,.493)]]
            fs=[]
            for i in range(3):
                j=(i+1)%3;fs.extend([(i,j,j+3,i+3),(i+6,i+9,j+9,j+6),(i,i+6,j+6,j),(i+3,j+3,j+9,i+9)])
            bevel(mesh('三角尺',vs,fs,gold,sq,smooth=False),.017)
            for i in range(11):box('刻度',(.11+i*.05,-.047,.036),(.009,.008,.052 if i%2 else .032),seam,sq)
    hd=group('头部',root,(0,0,2.871));hd.rotation_euler.y=rad(8)
    egg('奶油外壳',(0,0,0),(1.323,.945,.953),cream,hd,.71,n=80)
    egg('屏幕边框',(0,-.626,0),(1.159,.376,.791),seam,hd,.71,n=80)
    egg('玻璃面板',(0,-.639,0),(1.126,.395,.761),glass,hd,.71,n=80)
    path('问号天线',[(0,0,.89),(-.051,.02,1.166),(-.143,0,1.401),(.275,0,1.482)],.09,cloth,hd)
    egg('发光球',(.336,0,1.478),(.218,)*3,lamp,hd)
    for a in [-1,1]:
        egg('耳罩基座',(a*1.281,0,0),(.153,.532,.537),deep,hd,.77)
        egg('耳罩',(a*1.365,0,0),(.168,.491,.492),teal,hd,.78)
        egg('耳罩盖',(a*1.48,0,0),(.071,.374,.375),cloth,hd,.78)
        for x,z in [(0,.052),(.064,0),(-.064,0),(0,-.052)]:
            px=.786+x;py=-.981+.195*x
            ob=box('像素红晕',(a*px,py,z-.198),(.057,.024,.056),pink,hd,.007);ob.rotation_euler.z=a*.19
    faces=[]
    for k in range(3):
        fg=group(['微笑','疑惑','开心'][k],hd);faces.append(fg)
        for a in [-1,1]:
            x=.466*a
            if k==2:path('笑眼',[(x-.131,-1.024,.035),(x,-1.046,.16),(x+.131,-1.024,.035)],.049,eye,fg)
            else:
                egg('眼睛',(x,-1.021,.055),(.088,.055,.21 if k==0 else .152),eye,fg,.82)
                if k==1:path('眉毛',[(x-.1,-.995,.3-a*.046),(x+.1,-.995,.3+a*.046)],.024,eye,fg)
        if k==1:egg('惊讶',(0,-1.04,-.162),(.06,.028,.081),eye,fg)
        else:path('笑容',[(-.135,-1.047,-.119),(0,-1.047,-.188-k*.018),(.135,-1.047,-.119)],.028,eye,fg)
    def pose(n):
        for i,fg in enumerate(faces):
            for ob in fg.children:ob.hide_render=ob.hide_viewport=(i!=n)
        hd.rotation_euler.y=rad([8,-12,3][n])
    studio(720,800,12);cam=camera('角色镜头',(3.55,-13,4.1),(0,0,2.29),5.15)
    area((-5,-5,8),790,5,(1,.83,.68),(0,0,2))
    area((4,-4,4.7),363,4,(.72,.91,1),(0,0,2))
    area((0,3,7),1030,3,(1,.81,.56),(0,0,2))
    pose(0);project('Alvin')
    for i,label in enumerate(['alvin','puzzle','happy']):
        pose(i);snap(label)
    pose(0);cam.location=(-5,10,4);aim(cam,(0,0,2.26));snap('back')
if 'robot' in sys.argv:robot()

def village():
    sc.name='梦想广场 • 大地课堂'
    rng=random.Random(235);rnd=rng.random
    ground=mat('草地','9fcc54');lime=mat('春草','beda5f')
    leaf=[mat('树冠'+str(i),c) for i,c in enumerate(['589d4c','7fba46','438d63','9ac346','498656'])]
    clay=mat('土地','c68c50');sand=mat('沙地','f2c684');sand2=mat('道路','ffdb9c')
    sea=mat('溪水','42bdc7',.23);foam=mat('浪花','c4fff8')
    trim=mat('胡桃木','835037');wood=mat('栅栏','c78a50')
    sky=mat('窗户','2a7389',.22);straw=mat('奶油墙面','ffe4ad')
    red=mat('顶瓦','e15f38');apricot=mat('屋脊','ff8e46');slate=mat('青瓦','14867e')
    rose=mat('杜鹃','f56787');stone=mat('卵石','b4b7a2')
    world=group('小镇');flora=group('草木',world);road=group('小径',world)
    box('地形',(0,0,-.68),(42,34,1.18),ground,world,.44)
    for i in range(14):egg('山坡',(i*3-20,12+rnd()*3,-.5),(4+rnd()*2,2+rnd()*2,1.5+rnd()*3),leaf[i%5],flora,n=24)
    def ribbon(name,pts,width,z,ma,pa,axis=0):
        vs=[];fs=[]
        for i,(x,y) in enumerate(pts):
            d=Vector(pts[min(len(pts)-1,i+1)])-Vector(pts[max(i-1,0)])
            norm=Vector((-d.y,d.x)).normalized()*(width/2)
            for a in (1,-1):vs.append((x+a*norm.x,y+a*norm.y,z))
            j=i*2
            if i:fs.append((j-2,j-1,j+1,j))
        mesh(name,vs,fs,ma,pa,smooth=False)
    river=lambda y:11.2+1.62*sin(y*.47+.85)+y*.24
    stream=[(river(y/5),y/5) for y in range(-85,86)]
    ribbon('河堤',stream,3.45,-.073,sand,world)
    ribbon('溪水',stream,2.96,-.054,sea,world)
    for i in range(115):
        y=21*rnd()-11;x=river(y)
        if i%3:egg('河滩石',(x+(1.37+rnd()*.27)*rng.choice([-1,1]),y,-.09),(.13+.25*rnd(),.26,.1+rnd()*.23),stone,world,n=12)
        else:egg('波纹',(x+rnd()*1.66-.83,y,-.05),(.14+.28*rnd(),.035,.015),foam,world,n=12)
    for coords in [[(-18,-6),(-11,-4),(-7,-3),(0,-4.6),(6,-3.8),(10,-2),(17,-2)],[(-13,6),(-5,4.1),(2,4.5),(8,4.1),(9,6)],[(-4,-16),(-3,-7),(1,-4.25)]]:
        ribbon('砂石路',coords,1.11,-.063 if coords[0][0]!=-4 else -.077,sand2,road)
    plaza=group('广场 · 底12 高6',world)
    def slab(name,x,y,w,h,z,ma):
        vs=[(x,y,z),(x+w,y,z),(x+w+h*.75,y+h,z),(x+h*.75,y+h,z)]
        return mesh(name,vs,[(0,1,2,3)],ma,plaza,smooth=False)
    slab('建设用地',-8.25,-3,12,6,0,sand)
    for y in [-3,3]:
        x=-8.25+(y+3)*.75
        for i in range(24):box('底边',(x+.25+i*.5,y,.024),(.34,.08,.046),cream,plaza,.02)
        for j in (0,12):
            pole=group('角旗',plaza,(x+j,y,0))
            box('支架',(0,0,.46),(.08,.08,.92),trim,pole,.03)
            box('底座',(0,0,.08),(.24,.24,.16),wood,pole,.038)
            extrude('小旗',[(0,.55),(.5,.734),(0,.9)],.041,red,pole,.01)
            egg('金球',(0,0,.95),(.08,)*3,gold,pole,n=16)
    for j in (0,12):
        for i in range(15):
            box('侧边',(-8.25+j+.3*(i+.5),-3+.4*(i+.5),.024),(.32,.08,.046),cream,plaza,.02).rotation_euler.z=math.atan2(4,3)
    for i in range(36):
        x,y=i%6,i//6
        tile=slab('地砖_%02d'%i,-8.25+2*x+.75*y,y-3,2,1,.035,[teal,cream][(x+y)%2])
        tile.hide_render=tile.hide_viewport=True
    def tree(x,y,S):
        tr=group('阔叶树',flora,(x,y,-.12));tr.scale=(S,)*3
        box('树干',(0,0,.88),(.27,.28,1.86),trim,tr,.11)
        ma=rng.choice(leaf)
        for j in range(6):
            a=j*pi*.4;r=.49 if j!=5 else 0
            egg('叶簇',(r*cos(a),r*sin(a),1.68+rnd()*.4+(.54 if j==5 else 0)),(.67,.68,.8),ma,tr,n=16)
    for i in range(43):tree(-17+i*.82,9+rnd()*4,.66+rnd()*.9)
    for x,y in [(-13,3),(-5.5,5.5),(5.2,5.8),(11.4,5.3),(-12,-4),(-11,-6.7),(14,1),(15,2),(-6,-8),(-12,-8),(7,-6),(12,-6),(4.7,-9.3),(-16,1),(-5.8,3.8),(-13,7),(-10,-7.8),(14,4.5)]:
        tree(x,y,.85+rnd()*.57)
    def flower(x,y):
        for j in range(6):
            a=j*1.05
            egg('灌木',(x+.42*cos(a),y+.38*sin(a),.104),(.385,.343,.31+rnd()*.26),leaf[j%4],flora,n=12)
        for j in range(15):
            dx=x+rnd()*1.08-.54;dy=y+rnd()*.86-.43
            egg('花朵',(dx,dy,.485+rnd()*.16),(.124,)*3,rng.choice([cream,rose,gold]),flora,n=10)
    for x,y in [(-6,1.7),(-5.4,3.1),(5,-2.83),(6,-1.62),(7.5,-.3),(-10,-2.5),(-10,-5.63),(9,3.8),(3,5.25),(-3,5.72),(-11,3.21),(-12,3),(-5.8,-6),(6,-6.45),(-8,-6.36),(-4,-7.6),(-10.5,3.61),(2,-6.68),(8,1.52),(4.3,-4.93),(11,1.85),(1,-8.5)]:flower(x,y)
    for j in range(560):
        x=rnd()*30-15;y=rnd()*17-8.5
        if abs(y)<4.15 and abs(x-y*.75)<7.5 or abs(x-river(y))<1.68:continue
        egg('碎花',(x,y,-.07),(.08,.066,.095),rng.choice([lime,cream,gold,ground]),flora,n=8)


    def cottage(x,y,angle,school):
        g=group('数学学校' if school else '木工坊',world,(x,y,-.1));g.rotation_euler.z=rad(angle)
        roof=red if school else slate
        width=5.7 if school else 3.4
        box('墙壁',(0,0,1.14),(width,2.88,2.28),straw,g,.095)
        for side in (-1,1):
            tri=extrude('山墙',[(-1.44,2.22),(1.44,2.22),(0,3.57)],.12,straw,g,.033)
            tri.rotation_euler.z=pi/2;tri.location.x=(width/2-.06)*side
            def pane(pa):
                box('窗框',(0,0,1.18),(.76,.12,1.13),cream,pa,.056)
                box('窗玻璃',(0,-.08,1.18),(.61,.055,.97),sky,pa,.022)
                box('窗格',(0,-.12,1.18),(.059,.05,.98),wood,pa,.018)
                box('窗格',(0,-.12,1.23),(.62,.05,.058),wood,pa,.018)
                box('窗台',(0,-.081,.587),(.87,.226,.16),wood,pa,.036)
            for j in range(2 if school else 1):pane(group('窗',g,(side*(1.11+j*1.085),-1.45,0)))
            wing=group('侧窗',g,(side*width*.5,0,0));wing.rotation_euler.z=side*pi/2;pane(wing)
            sl=group('屋瓦',g,(0,side*.86,2.88));sl.rotation_euler.x=-side*.714
            box('屋顶',(0,0,0),(width+.46,2.34,.18),roof,sl,.068)
            n=int(width/.33)+2
            for i in range(n):box('瓦楞',((i-(n-1)/2)*.335,0,.063),(.145,2.38,.164),roof,sl,.068)
            for j in (-1,0,1):box('瓦缝',(0,j*.56,.106),(width+.46,.049,.061),roof,sl,.022)
        box('正门',(0,-1.487,.93),(1,.174,1.86),trim,g,.085)
        for i in range(6):box('门板',((i-2.5)*.138,-1.583,.89),(.131,.05,1.67),wood,g,.021)
        egg('把手',(.22,-1.666,.87),(.067,)*3,gold,g,n=16)
        for j in (0,1):box('台阶',(0,-1.81+j*.15,.07+j*.126),(1.77-j*.16,.79-j*.26,.136),seam,g,.04)
        if school:
            box('钟楼',(0,-.874,3.28),(1.45,1.46,2.15),straw,g,.094)
            egg('钟框',(0,-1.62,3.51),(.539,.056,.539),trim,g)
            egg('钟盘',(0,-1.683,3.51),(.463,.038,.463),cream,g)
            for a in (0,pi*.5,pi,pi*1.5):egg('时间刻度',(.38*sin(a),-1.725,3.51+.38*cos(a)),(.031,)*3,trim,g,n=10)
            path('时针',[(0,-1.747,3.51),(-.22,-1.747,3.58)],.032,trim,g)
            path('分针',[(0,-1.747,3.51),(0,-1.747,3.81)],.031,trim,g)
            bevel(mesh('塔顶',[(-.98,-1.85,4.26),(.98,-1.85,4.26),(.98,.12,4.26),(-.98,.12,4.26),(0,-.87,5.32)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(3,2,1,0)],red,g,smooth=False),.053)
            egg('塔尖',(0,-.87,5.32),(.136,)*3,gold,g,n=16)
        else:
            for j in range(3):
                a=j*2*pi/3;mid=(j+.5)*2*pi/3
                box('三角招牌',(.276*sin(mid),-1.79,2.72+.276*cos(mid)),(.976,.108,.118),gold,g,.039).rotation_euler.y=mid
    cottage(-8.65,5.29,10,True);cottage(-11.04,-.82,26,False)
    g=group('风车',world,(8.53,5.38,0));g.rotation_euler.z=-.32
    def cone(name,z,h,r,top,ma):
        vs=[];fs=[];n=40
        for j in range(2):
            for i in range(n):
                a=i*2*pi/n;v=top if j else r
                vs.append((v*cos(a),v*sin(a),z+h*j))
        for i in range(n):k=(i+1)%n;fs.append((i,k,n+k,n+i))
        fs.extend([tuple(range(n-1,-1,-1)),tuple(range(n,n*2))])
        bevel(mesh(name,vs,fs,ma,g,smooth=False),.066)
    cone('风车塔',-.12,3.5,1.51,1,straw);cone('锥顶',3.29,1.34,1.37,.136,red)
    egg('金顶',(0,0,4.69),(.156,)*3,gold,g)
    box('木门',(0,-1.37,.56),(.78,.21,1.36),wood,g,.1)
    blades=group('风轮',g,(0,-1.5,3.24))
    for i in range(4):
        wing=group('风帆',blades);wing.rotation_euler.y=i*pi/2+.72
        box('风叶',(0,0,1.59),(.61,.12,1.78),wood,wing,.038)
        box('帆布',(0,-.066,1.59),(.48,.055,1.64),cream,wing,.026)
        box('撑杆',(.228,-.084,1.245),(.097,.093,2.49),trim,wing,.024)
        for j in range(3):box('横杆',(0,-.107,1.12+j*.47),(.57,.055,.056),wood,wing,.019)
    egg('轴心',(0,-.167,0),(.309,.219,.309),trim,blades)
    egg('轴盖',(0,-.378,0),(.126,)*3,gold,blades)
    bridge=group('小木桥',world,(river(-2),-2,0));bridge.rotation_euler.z=-.35
    for i in range(18):
        x=(i-8.5)*.24;z=.392-.093*x*x
        box('桥面',(x,0,z),(.234,1.71,.164),wood,bridge,.038).rotation_euler.y=.18*x
    for a in (-1,1):
        pts=[]
        for x in (-2,-1,0,1,2):
            z=.392-.093*x*x
            box('桥柱',(x,a*.811,z+.319),(.143,.143,.89),trim,bridge,.042)
            pts.append((x,a*.811,z+.62))
        path('扶手',pts,.071,wood,bridge)
    for x,y,n in [(-2.4,6.38,8),(-6.8,-5.3,5),(3.2,-5.75,5)]:
        for j in range(n):box('围栏',(x+j*.46,y,.277),(.157,.157,.83),cream,world,.05)
        for z in (.18,.493):box('横梁',(x+.23*(n-1),y+.061,z),(.46*n,.085,.088),cream,world,.024)
    studio(1600,980,12)
    camera('小镇镜头',(0,-24,18),(0,0,0),28)
    area((-12,-6,18),4800,9,(1,.83,.62),(0,0,0))
    area((10,-2,16),2000,12,(.88,.93,1),(0,0,0))
    data=b.data.lights.new('阳光','SUN');data.energy=2.35;data.angle=.16;data.color=(1,.91,.77)
    sun=b.data.objects.new('阳光',data);sc.collection.objects.link(sun);sun.rotation_euler=(.36,-.6,-.3)
    project('Town');snap('village')
if 'village' in sys.argv:village()

