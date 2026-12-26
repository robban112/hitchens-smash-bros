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

def joint(parent,name,origin,children):
    pivot=part(name,*origin,parent)
    for child in children:
        child.parent=pivot
        child.location-=pivot.location
    return pivot

def rig(t,name):
    get=lambda suffix:b.data.objects[name+suffix]
    for brow in get('Head').children:
        if brow.location.y < -.5 and brow.location.z > .15 and brow.scale.x > .2:
            brow.name=name+('BrowL' if brow.location.x<0 else 'BrowR')
    if name=='bobbo':
        joint(t,name+'Cape',(0,.25,1.53),[o for o in t.children if o.location.y>.2])
    if name=='bobban':
        left=part(name+'Second',-.23,-.19,-.39,get('Back'))
        for mesh in get('Weapon').children:
            copy=mesh.copy()
            b.context.scene.collection.objects.link(copy)
            copy.parent=left
    if name=='thiccel':
        for j in range(3):
            shape(get('Back'),'eaffff',-.25-.09*j,-.19,-.25,.04,.05,.22,-.38,'cone')
        jaw=part(name+'Jaw',0,-.38,-.24,get('Head'))
        shape(jaw,ink,0,-.08,-.09,.34,.19,.15)
        shape(jaw,'e04b68',0,-.18,-.07,.21,.115,.08)
        for side in [-1,1]:
            shape(jaw,'fffbea',side*.19,-.17,.01,.05,.05,.12,0,'cone')
        joint(t,name+'Tail',(-.35,.22,.63),[m for m in t.children if m.location.y>.2])
    if name=='owl':
        for side in ['L','R']:
            for j in range(3):
                shape(get(side),'fff6ce',-.08+.13*j,-.32,-.46,.045,.065,.09,2.85,'cone')
    for suffix,sign in [('Arm',1),('Back',-1)]:
        arm=get(suffix)
        lower=[o for o in arm.children if o.location.z<-.3 or (name=='owl' and abs(o.location.x)>.4)]
        joint(arm,name+suffix+'Elbow',(.16*sign,0,-.21),lower)
    for suffix in ['L','R']:
        leg=get(suffix)
        joint(leg,name+suffix+'Knee',(0,0,-.23),[o for o in leg.children if o.location.z<-.28])
    joint(t,name+'Spine',(0,0,.65),[o for o in t.children if o.location.z>.65])
