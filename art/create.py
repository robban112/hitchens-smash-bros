"""Run with blender -b --factory-startup --python art/create.py."""
import bpy as b, math, pathlib
root=pathlib.Path(__file__).resolve().parents[1]
b.ops.wm.read_factory_settings(use_empty=True)
def mat(hex):
    if hex in b.data.materials: return b.data.materials[hex]
    m=b.data.materials.new(hex)
    m.diffuse_color=[(int(hex[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1]
    m.use_nodes=True
    shader=m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=m.diffuse_color
    shader.inputs["Roughness"].default_value=.65
    return m
def part(name,x,y,z,parent):
    obj=b.data.objects.new(name,None)
    b.context.scene.collection.objects.link(obj)
    obj.parent=parent
    obj.location=(x,y,z)
    return obj
def shape(p,c,x,y,z,w,d,h,tilt=0,kind='ball'):
    if kind=='box': b.ops.mesh.primitive_cube_add(size=2)
    elif kind=='cone': b.ops.mesh.primitive_cone_add(vertices=10,radius1=1,depth=2)
    else: b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10)
    o=b.context.object
    o.parent=p
    o.location=x,y,z
    o.scale=w,d,h
    o.rotation_euler.y=tilt
    o.data.materials.append(mat(c))
    if kind=='ball':
        for f in o.data.polygons: f.use_smooth=True
    if kind=='box':
        mod=o.modifiers.new('Round','BEVEL')
        mod.width=.14
        mod.segments=2
    return o
def blade(parent, points, color, depth, offset=0):
    """Extrude a weapon silhouette in its local XZ plane."""
    n=len(points)
    verts=[(x,y,z) for y in (offset-depth,offset+depth) for x,z in points]
    faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
    faces.extend((i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n))
    mesh=b.data.meshes.new("Edge")
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=b.data.objects.new("Blade",mesh)
    b.context.scene.collection.objects.link(obj)
    obj.parent=parent
    mesh.materials.append(mat(color))
ink='15132a'
gold='ffb72b'
skin='ffad76'
steel='b8e3ff'
brown='57233a'
for big in [False,True]:
    name='phille' if big else 'bobban'
    t=part(name,0,0,0,None)
    coat='df342c' if big else '1564db'
    accent='ff7729' if big else '30edff'
    w=.68 if big else .4
    shape(t,coat,0,0,1,w,w*.85,.68)
    shape(t,ink,0,0,.68,w*.98,w*.88,.16)
    shape(t,gold,0,-w*.88,.7,.15,.045,.12,0,'box')
    if big: shape(t,skin,0,-.32,1,.54,.35,.37)
    shape(t,accent,0,0,1.51,w+.09,w,.17)
    if not big:
        for i in range(2):shape(t,accent,-.75,.2,1.4-i*.2,.65,.07,.095,-.16+i*-.22,'box')
    head=part(name+'Head',0,0,2.01,t)
    shape(head,skin,0,0,0,.64,.53,.63)
    for sign in [-1,1]:
        shape(head,skin,sign*.59,0,-.02,.15,.09,.18)
        x=sign*.23
        shape(head,'fff6dd',x,-.48,.01,.17,.065,.185)
        shape(head,ink,x+.04,-.54,.02,.08,.04,.125)
        shape(head,'ffffff',x+.066,-.58,.08,.026,.014,.036)
        shape(head,ink,x,-.535,.18,.23,.04,.055,-sign*.29,'box')
        leg=part(name+('L' if sign<0 else 'R'),sign*w*.53,0,.57,t)
        shape(leg,ink,0,0,-.22,.19,.205,.29)
        shape(leg,brown,.045,-.06,-.44,.24,.28,.145,0,'box')
        shape(leg,gold,0,0,-.33,.205,.22,.05)
        arm=part(name+('Back' if sign<0 else 'Arm'),sign*w*.86,-.18,1.31,t)
        shape(arm,skin,sign*.1,0,-.19,.17,.18,.33,-sign*.48)
        shape(arm,steel if big else coat,0,0,0,.27,.25,.23)
        shape(arm,gold,0,-.01,-.07,.27,.26,.055)
        shape(arm,ink,sign*.22,-.1,-.38,.2,.2,.21)
    shape(head,skin,0,-.55,-.105,.105,.09,.085)
    if big:
        shape(head,'8c2922',0,-.18,-.34,.62,.44,.39)
        for i in [-1,1]:
            shape(head,'bf4720',i*.19,-.59,-.19,.26,.12,.1,i*.22)
            shape(head,steel,i*.55,.01,.49,.14,.15,.38,i*.76,'cone')
        shape(head,ink,0,0,.38,.69,.59,.42)
        shape(head,gold,0,0,.28,.69,.61,.09)
        shape(head,gold,0,-.585,.44,.085,.045,.21,0,'box')
    else:
        shape(head,ink,0,-.17,-.28,.6,.43,.32)
        shape(head,gold,0,.04,.42,.71,.58,.36)
        for i in range(6):
            shape(head,'ffdc4a',-.52+.2*i,-.26,.62,.235,.29,.39,-.9+i*.24,'cone')
        shape(head,gold,-.43,-.41,.4,.19,.13,.32,.6)
    hand=part(name+'Weapon',.23,-.19,-.39,arm)
    shape(hand,brown,0,0,.36 if big else 0,.064,.064,.86 if big else .32,0,'box')
    shape(hand,gold,0,0,-.48 if big else -.31,.11,.09,.095)
    if big:
        shape(hand,ink,0,0,1.08,.24,.14,.24,0,'box')
        for side in [-1,1]:
            def wing(points,c,d):
                blade(hand,[(side*x,z) for x,z in points[::side]],c,d)
            wing([(.1,.94),(.28,.85),(.53,.50),(.73,.80),(.8,1.14),(.71,1.44),(.49,1.69),(.29,1.35),(.1,1.24)],'445578',.095)
            wing([(.53,.50),(.73,.80),(.8,1.14),(.71,1.44),(.49,1.69),(.57,1.32),(.59,1.04)],'e4fbff',.105)
        shape(hand,gold,0,-.15,1.08,.19,.05,.19,.78,'box')
        shape(hand,'e52d19',0,-.21,1.08,.1,.04,.1,.78,'box')
    else:
        blade(hand,[(-.13,.19),(.13,.19),(.21,.56),(.20,1.04),(.07,1.57),(-.13,1.16),(-.18,.54)],'57b5ed',.06)
        blade(hand,[(0,.2),(.13,.19),(.21,.56),(.20,1.04),(.07,1.57)],'eeffff',.068)
        shape(hand,gold,0,0,.2,.34,.09,.066,0,'box')
        shape(hand,'0fdfff',0,-.1,.2,.105,.05,.105,.78,'box')
    club=part(name+'Alt',.23,-.2,-.39,arm)
    if big:
        shape(club,gold,0,0,.12,.22,.22,.34,0,'box')
        shape(club,'fff8df',0,0,.46,.29,.28,.13)
    else:
        shape(club,steel,0,0,.51,.04,.04,.76,0,'box')
        shape(club,ink,.12,0,1.28,.22,.09,.115,0,'box')
    b.ops.object.select_all(action='DESELECT')
    for o in [t,*t.children_recursive]:o.select_set(True)
    b.ops.export_scene.gltf(filepath=str(root/'public'/(name+'.glb')),use_selection=True,export_animations=False)
b.data.objects['phille'].location.x=3
for n in ['bobban','phille']:b.data.objects[n+'Alt'].hide_set(True)
b.ops.wm.save_as_mainfile(filepath=str(root/'art'/'duel.blend'),compress=True)

