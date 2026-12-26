"""Run with blender -b --factory-startup --python art/trio.py."""
import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from shapes import *

for name,coat,accent,w in [('hitchen','2653ac','ffd344',.61),('ralle','087066','f34978',.31),('erik','252139','8eeaff',.49)]:
    pal,bar,dead=name=='hitchen',name=='ralle',name=='erik'
    t=part(name,0,0,0,None)
    face='a4a8cc' if dead else skin
    metal='555077' if dead else steel
    waist=.84 if bar else .58
    shape(t,coat,0,0,1.14,w,w*.89,.61)
    shape(t,'fff6dd' if bar else metal,0,-w*.49,1.22,w*.8,w*.51,.47)
    shape(t,ink,0,0,waist+.12,w*1.03,w*.94,.12)
    shape(t,accent,0,-w*.94,waist+.12,.14,.045,.1,.78,'box')
    head=part(name+'Head',0,0,2.29 if bar else 2.04,t)
    shape(head,face,0,0,0,.52 if bar else .63,.52,.62)
    for s in [-1,1]:
        x=s*.215
        shape(head,ink if dead else 'fff9ec',x,-.477,.01,.17,.082,.163)
        shape(head,accent if dead else ink,x,-.553,.01,.103,.038,.105)
        shape(head,'ffffff',x+.033,-.584,.058,.032,.018,.038)
        shape(head,ink,x,-.54,.195,.214,.046,.054,-s*.36,'box')
        leg=part(name+('L' if s<0 else 'R'),s*w*.54,0,waist,t)
        shape(leg,ink,0,0,-waist*.42,.16,.17,waist*.53)
        shape(leg,brown if bar else metal,.035,-.05,-waist+.13,.215,.265,.14,0,'box')
        arm=part(name+('Back' if s<0 else 'Arm'),s*w*.9,-.15,1.59 if bar else 1.37,t)
        shape(arm,'fff6dd' if bar else coat,s*.1,0,-.21,.145,.16,.35,-s*.48)
        shape(arm,face if bar else ink,s*.22,-.1,-.4,.175,.18,.18)
        if not bar:
            shape(arm,metal,0,0,0,.33,.32,.27)
            shape(arm,accent,0,0,-.07,.34,.33,.06)
            if dead:shape(arm,steel,s*.12,0,.24,.135,.14,.35,s*.47,'cone')
        else:
            shape(t,accent,s*.108,-.35,1.67,.135,.065,.09,-s*.21,'box')
    shape(head,face,0,-.54,-.11,.095,.09,.08)
    shape(head,ink,0,-.48,-.25,.16,.05,.028,.14 if bar else 0)
    hand=part(name+'Weapon',.23,-.19,-.4,arm)
    alt=part(name+'Alt',.23,-.19,-.4,arm)
    if pal:
        shape(t,gold,0,-.56,1.25,.11,.08,.28,0,'box')
        shape(t,gold,0,-.56,1.31,.24,.08,.072,0,'box')
        shape(hand,brown,0,0,.29,.07,.07,.66,0,'box')
        shape(hand,gold,0,0,1,.41,.19,.25,0,'box')
        shape(hand,steel,0,-.04,1,.22,.21,.31,0,'box')
        shield=part(name+'Shield',-.26,-.46,-.26,b.data.objects[name+'Back'])
        for size,c,d in [(1,gold,0),(.84,coat,-.065)]:
            blade(shield,[(x*size,z*size) for x,z in [(0,-.73),(.49,-.19),(.5,.46),(0,.63),(-.5,.46),(-.49,-.19)]],c,.054,d)
        shape(shield,gold,0,-.14,.02,.08,.04,.4,0,'box')
        shape(shield,gold,0,-.14,.13,.29,.04,.075,0,'box')
    elif bar:
        shape(head,'542521',0,.03,.38,.59,.56,.37)
        for j in range(5):shape(head,'7b3821',-.41+.18*j,-.27,.49,.18,.21,.31,.8)
        for j in [-1,1]:shape(head,brown,j*.13,-.54,-.17,.16,.06,.05,j*.23)
        shape(hand,'15ad83',0,0,.29,.16,.17,.46)
        shape(hand,accent,0,0,.28,.18,.18,.14,0,'box')
        shape(hand,'15ad83',0,0,.78,.075,.075,.27,0,'box')
        shape(hand,gold,0,0,1.02,.1,.1,.047,0,'box')
    else:
        shape(t,ink,0,.24,1.02,.75,.22,.74,0,'cone')
        shape(hand,ink,0,0,0,.062,.07,.38,0,'box')
        shape(hand,accent,0,0,.28,.38,.08,.066,0,'box')
        blade(hand,[(-.165,.32),(.165,.32),(.25,1.38),(0,1.83),(-.25,1.38)],metal,.09)
        blade(hand,[(-.035,.34),(.035,.34),(.08,1.34),(0,1.82),(-.08,1.34)],accent,.1)
        for j in range(3):shape(hand,accent,0,-.11,.56+j*.29,.11,.036,.11,.78,'box')
    rig(t,name)
    b.ops.object.select_all(action='DESELECT')
    for o in [t,*t.children_recursive]:o.select_set(True)
    b.ops.export_scene.gltf(filepath=str(root/'public'/(name+'.glb')),use_selection=True,export_animations=False)
