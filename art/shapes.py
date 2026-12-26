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
