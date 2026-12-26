import type { Object3D } from "three";
import { heavyMove, lightMoves, type Fighter } from "./game";
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

// Bind once per rig. Restore local transforms before each frame so menu poses,
// mirrored players and interrupted attacks never inherit the previous pose.
export function rigPose(name: string, get: (id: string) => Object3D) {
  const spine = get("Spine"),
    head = get("Head"),
    arm = get("Arm"),
    back = get("Back"),
    blade = get("Weapon"),
    second = get("Second"),
    jaw = get("Jaw"),
    tail = get("Tail");
  const right = get("ArmElbow"),
    left = get("BackElbow"),
    knees = [get("LKnee"), get("RKnee")];
  const brows = [get("BrowL"), get("BrowR")].filter(Boolean);
  const angles = brows.map((n) => n.rotation.z);
  const cape = get("Cape");
  const nodes = [
    spine,
    head,
    arm,
    back,
    blade,
    second,
    jaw,
    tail,
    right,
    left,
    ...knees,
  ].filter(Boolean);
  const rest = nodes.map((n) => n.position.clone());
  return {
    reset() {
      nodes.forEach((n, i) => {
        n.position.copy(rest[i]);
        n.rotation.set(0, 0, 0);
      });
    },
    pose(f: Fighter | undefined, time: number, walk: number) {
      const wave = Math.sin(time * 3);
      if (second) {
        second.visible = blade.visible;
        second.rotation.z = 1.1;
      }
      brows.forEach(
        (b, i) =>
          (b.rotation.z = angles[i] * (f?.stun ? -0.65 : f?.wind ? 1.7 : 1)),
      );
      if (cape)
        cape.rotation.z =
          -0.09 + 0.08 * wave - Math.min(0.62, Math.abs(f?.vx ?? 0) * 0.08);
      if (tail) tail.rotation.z = 0.28 * Math.sin(time * 5);
      if (!f) return;
      const cat = name === "thiccel",
        mage = name === "bobbo",
        rogue = name === "bobban";
      const bend = Math.sin((Math.PI * f.landing) / 10);
      spine.position.y -= 0.24 * bend;
      knees.forEach(
        (n, i) => (n.rotation.z = (i ? 1 : -1) * (0.5 * bend + walk * 0.45)),
      );
      if (f.stun) {
        spine.rotation.z =
          Math.sign(f.vx) * f.dir * Math.min(0.65, f.stun * 0.035);
        head.rotation.z = 0.32 * spine.rotation.z;
        return;
      }
      if (f.roll || f.flip) return;
      if (!f.anim) {
        if (f.blocking) return;
        spine.rotation.z =
          (rogue ? -0.22 : cat ? -0.29 : f.big ? 0.08 : 0) + wave * 0.04;
        if (mage) {
          blade.position.y += 0.16 + 0.1 * wave;
          blade.rotation.z = -0.2;
          left.rotation.z = -0.8;
        }
        if (f.big) right.rotation.z = 0.4 + wave * 0.1;
        if (rogue) {
          right.rotation.z = 0.5;
          left.rotation.z = -0.35;
        }
        if (cat && Math.abs(f.vx) > 1 && f.ground >= 0) {
          spine.rotation.z = -1.42;
          head.rotation.z = 1.1;
          arm.rotation.z = 0.98 + walk * 0.72;
          back.rotation.z = 1.85 - walk * 0.72;
          arm.position.x -= 0.4;
          arm.position.y += 0.23;
          back.position.x += 0.56;
          back.position.y += 0.05;
        }
        return;
      }
      const m = f.action;
      if (m === "pounce" || m === "dive") {
        const air = f.wind ? 1 : smooth(f.anim / 10);
        spine.rotation.z = -(f.owl ? (f.wind > 10 ? 0.35 : 1.12) : 0.9) * air;
        head.rotation.z = 0.72 * air;
        arm.rotation.z = 1.48 * air;
        back.rotation.z = f.owl ? -1.35 : 1.75 * air;
        if (jaw) jaw.rotation.x = 0.58 * air;
        return;
      }
      if (m === "rise" && f.hero === 3) {
        arm.rotation.z = 1.9;
        back.rotation.z = f.owl ? -1.9 : 1.5;
        return;
      }
      if (m !== "heavy" && m !== "hit") return;
      const heavy = m === "heavy",
        index = f.lightIndex;
      const move = heavy ? heavyMove(f) : lightMoves(f.hero, f.owl)[index];
      const wind = move.wind;
      const duration = heavy
        ? heavyMove(f).recovery
        : lightMoves(f.hero, f.owl)[index].duration - wind;
      const recover = smooth(f.anim / duration);
      const draw = smooth((wind - f.wind) / (wind * 0.68)) * recover;
      const swing = smooth(1 - f.wind / (heavy ? 6 : 3)) * recover;
      const pull = draw - swing;
      if (rogue) {
        if (!heavy) {
          if (index === 1) {
            back.rotation.z = -1.7 * swing;
            second.rotation.z = 2.7 * pull - 1.6 * swing;
          }
          if (index === 2) {
            back.position.x += 1.05 * swing;
            second.rotation.z = -1.5 - back.rotation.z;
          }
          return;
        }
        spine.rotation.z = 0.35 * pull - 0.46 * swing;
        arm.rotation.z = 1.95 * pull + 0.95 * swing;
        back.rotation.z = -1.65 * pull + 1.6 * swing;
        back.position.x += 1.1 * swing;
        back.position.z += 0.45 * draw;
        blade.rotation.z = -0.58 * pull - 2.41 * swing;
        second.rotation.z = 0.42 * pull - 1.94 * swing;
      } else if (f.big) {
        if (!heavy) {
          if (index === 2) {
            arm.position.x += 0.6 * swing;
            blade.rotation.z = 1.52 - arm.rotation.z;
            spine.rotation.z = -0.32 * swing;
          }
          return;
        }
        spine.rotation.z = 0.45 * pull - 0.56 * swing;
        arm.rotation.z = 2.25 * pull + 0.91 * swing;
        arm.position.y += 0.46 * pull;
        blade.rotation.z = -2.58 * pull - 2.13 * swing;
        back.position.x += 1.15 * draw;
        back.position.z += 0.32 * draw;
        back.position.y += 0.53 * pull;
        back.rotation.z = 2.92 * pull + 1.68 * swing;
        right.rotation.z = 0.44 * pull;
        head.rotation.x = 0.3 * swing;
      } else if (mage) {
        spine.rotation.z = 0.19 * pull - 0.17 * swing;
        back.rotation.z = -2.4 * pull - 1.3 * swing;
        back.position.z += 0.45 * draw;
        arm.rotation.z = (heavy ? 1.9 : 1.35) * pull + 0.59 * swing;
        blade.position.y += heavy ? 0.9 * draw : 0.25 * draw;
        blade.rotation.z = -arm.rotation.z - (heavy ? 0.16 : 1.26 * swing);
        if (!heavy && index === 0) {
          back.position.x += 1.6 * swing;
          arm.rotation.z = -0.2;
          blade.rotation.z = -0.23;
        }
      } else if (f.owl) {
        arm.rotation.z = 1.16 * pull - 0.47 * swing;
        back.rotation.z = -arm.rotation.z;
        if (!heavy && index < 2) (index ? arm : back).rotation.z = 0;
        if (!heavy && index === 2) {
          spine.rotation.z = 0.62 * swing;
          knees.forEach((n) => (n.rotation.z = 1.35 * swing));
        }
      } else {
        const bite = heavy || index === 2;
        spine.rotation.z = bite ? -0.45 * pull - 0.96 * swing : -0.32 * swing;
        head.rotation.z = -spine.rotation.z;
        jaw.rotation.x = bite ? 0.94 * pull + 0.14 * swing : 0;
        head.position.x += bite ? 0.27 * swing : 0;
        spine.position.y -= heavy ? 0.34 * pull : 0;
        arm.rotation.z = 1.86 * pull + 0.78 * swing;
        back.rotation.z = bite ? 1.35 * swing : -0.5;
        if (!bite && index === 1) {
          back.rotation.z = 1.94 * pull + 1.1 * swing;
          back.position.x += 1.12 * swing;
          arm.rotation.z = 0;
        }
      }
    },
  };
}
