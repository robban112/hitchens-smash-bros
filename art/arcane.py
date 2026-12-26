"""Generate the three new rigs with blender -b --factory-startup --python art/arcane.py."""
import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from shapes import *

for name in ['bobbo','thiccel','owl']:
    mage, owl = name=='bobbo', name=='owl'
    coat = '6631bc' if mage else '202042'
    accent = 'dc67ff' if mage else '27e7ab'
    fur = 'eee2c9' if owl else '47436a'
    t=part(name,0,0,0,None)
    shape(t,coat,0,0,1,.46,.39,.69)
    shape(t,fur if owl else ink,0,-.26,1,.31,.16,.51)
    shape(t,accent,0,0,1.53,.56,.47,.16)
    shape(t,gold,0,-.46,1.42,.15,.06,.15,.78,'box')
    head=part(name+'Head',0,0,2.1,t)
    shape(head,skin if mage else coat,0,0,0,.65,.55,.61)
    for s in [-1,1]:
        leg=part(name+('L' if s<0 else 'R'),s*.24,0,.57,t)
        shape(leg,ink,0,0,-.22,.19,.205,.29)
        shape(leg,brown if mage else gold if owl else fur,.04,-.06,-.44,.22,.28,.145,0,'box')
        arm=part(name+('Back' if s<0 else 'Arm'),s*.4,-.17,1.32,t)
        if owl:
            for j in range(5):
                shape(arm,fur if j%2 else coat,s*(.16+j*.16),0,-.27+j*.08,.16,.14,.56,s*(.18+j*.21))
        else:
            shape(arm,skin if mage else coat,s*.1,0,-.19,.18,.18,.36,-s*.48)
            shape(arm,coat,0,0,0,.26,.25,.24)
            shape(arm,gold,0,0,-.08,.27,.25,.055)
            shape(arm,ink,s*.22,-.1,-.38,.22,.22,.22)
        x=s*.25
        if not mage:
            shape(head,coat,s*.45,0,.48,.25,.22,.37,s*.39,'cone')
            shape(head,accent,s*.46,-.14,.49,.13,.09,.23,s*.39,'cone')
            shape(head,fur,s*.19,-.45,-.18,.245,.15,.185)
            if owl: shape(head,fur,x,-.4,.03,.35,.15,.34)
            else: shape(head,'fffcea',s*.165,-.56,-.31,.055,.05,.14,3.14,'cone')
        shape(head,'fff6dd' if mage else gold if owl else accent,x,-.51,.02,.22 if owl else .18,.065,.22 if owl else .165)
        shape(head,ink,x,-.57,.02,.105 if owl else .07,.04,.13)
        shape(head,'ffffff',x+.03,-.61,.08,.033,.02,.038)
        shape(head,'492125' if mage else ink,x,-.565,.2,.24,.046,.054,-s*.32,'box')
    weapon=part(name+'Weapon',.23,-.19,-.39,arm)
    part(name+'Alt',0,0,0,arm)
    if mage:
        shape(head,'48231c',0,.06,.37,.69,.56,.36)
        for j in range(5):
            shape(head,'69321c',-.46+j*.21,-.31,.46,.18,.18,.29,.85)
        shape(head,skin,0,-.55,-.094,.11,.08,.08)
        shape(head,brown,0,-.48,-.25,.13,.05,.026,-.12)
        shape(t,coat,0,.25,.98,.69,.31,.77,0,'cone')
        shape(t,gold,0,0,.78,.47,.41,.068)
        shape(weapon,brown,0,0,.31,.062,.062,1.19,0,'box')
        for z in [-.84,1.24,1.4]: shape(weapon,gold,0,0,z,.115,.1,.07)
        for s in [-1,1]:
            shape(weapon,gold,s*.19,0,1.58,.11,.1,.33,s*.5,'cone')
        shape(weapon,accent,0,0,1.83,.21,.17,.21,.78,'box')
        shape(weapon,'fff0ff',0,-.17,1.83,.1,.04,.1,.78,'box')
    else:
        shape(head,gold if owl else ink,0,-.59,-.13,.14,.1,.19 if owl else .09,3.14,'cone')
        for j in range(3):
            shape(weapon,'eaffff',.09*j,0,.17,.042,.05,.26,.38,'cone')
        if not owl:
            for j in range(14):
                a=j*.19
                shape(t,coat if j<11 else accent,-.35-.74*math.sin(a),.22,.63+.51*(1-math.cos(a)),.119,.1,.115)
    rig(t,name)
    b.ops.object.select_all(action='DESELECT')
    for o in [t,*t.children_recursive]:o.select_set(True)
    b.ops.export_scene.gltf(filepath=str(root/'public'/(name+'.glb')),use_selection=True,export_animations=False)
