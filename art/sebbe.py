"""Generate Sebbe with Blender in background mode."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from shapes import *

name = 'sebbe'
root_node = part(name, 0, 0, 0, None)
pine, jade, glow, bone = '143943', '00ad90', '91ffe3', 'ffeacd'
shape(root_node, pine, 0, 0, .97, .51, .42, .66)
shape(root_node, jade, 0, 0, .97, .54, .45, .47, 0, 'cone')
shape(root_node, brown, 0, 0, .81, .51, .42, .11)
shape(root_node, gold, 0, -.45, .81, .14, .04, .14, .78, 'box')
head = part(name+'Head', 0, 0, 2.06, root_node)
shape(head, skin, 0, 0, 0, .6, .54, .65)
shape(head, 'ffdbad', -.22, -.345, .412, .098, .032, .046, -.48)
shape(head, jade, 0, -.503, .29, .081, .033, .081, .78, 'box')
shape(head, brown, 0, -.401, -.34, .41, .18, .27)
shape(head, brown, 0, -.448, -.54, .175, .104, .25, 3.14, 'cone')
shape(head, gold, 0, -.448, -.56, .125, .085, .046)
shape(head, ink, 0, -.58, -.28, .12, .023, .032)
shape(head, skin, 0, -.56, -.112, .11, .079, .08)
for s in (-1, 1):
    x = s*.214
    shape(head, 'fffaff', x, -.49, .006, .174, .083, .16)
    shape(head, pine, x, -.555, .006, .105, .042, .114)
    shape(head, glow, x+.016, -.595, .041, .048, .022, .05)
    shape(head, brown, x, -.54, .195, .21, .046, .054, -s*.32, 'box')
    shape(head, jade, s*.36, -.455, -.145, .116, .03, .038, -s*.38, 'box')
    shape(head, gold, s*.556, -.129, -.23, .065, .072, .102)
    leg = part(name+('L' if s<0 else 'R'), s*.23, 0, .61, root_node)
    shape(leg, ink, 0, 0, -.235, .151, .158, .3)
    shape(leg, brown, .034, -.05, -.48, .19, .23, .14, 0, 'box')
    arm = part(name+('Back' if s<0 else 'Arm'), s*.38, -.12, 1.37, root_node)
    shape(arm, pine, s*.11, 0, -.2, .15, .16, .32, -s*.45)
    shape(arm, gold, s*.19, 0, -.31, .173, .167, .072, -s*.45)
    shape(arm, skin, s*.23, -.09, -.43, .165, .16, .17)
    for j in range(3):
        shape(arm, [jade, pine, glow][j], s*(.08+j*.08), .07, .081-j*.05,
              .12, .128, .36, s*(.41+j*.34), 'cone')
        shape(root_node, bone, s*(.16+j*.078), -.387, 1.17+j*.07,
              .061, .07, .109, 3.14+s*.29, 'cone')
hand = part(name+'Weapon', .22, -.19, -.4, arm)
part(name+'Alt', .22, -.19, -.4, arm)
shape(hand, brown, 0, 0, .125, .06, .06, .91, .095, 'box')
for z in (-.6, .53, .78):
    shape(hand, gold, z*.09, 0, z, .094, .093, .05, .095, 'box')
for s in (-1, 1):
    shape(hand, brown, .11+s*.17, 0, 1.04, .071, .09, .298, s*.48, 'box')
    shape(hand, bone, .11+s*.274, 0, 1.34, .088, .102, .215, -s*.2, 'cone')
shape(hand, jade, .11, 0, 1.32, .159, .137, .159, .785, 'box')
shape(hand, glow, .11, -.13, 1.32, .085, .055, .085, .785, 'box')
rig(root_node, name)
b.ops.export_scene.gltf(filepath=str(root/'public'/'sebbe.glb'), export_animations=False)
