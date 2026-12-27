import type { Object3D } from "three";
import {
  comboMove,
  arc,
  arcAngle,
  heavyMove,
  lightMoves,
  type Fighter,
} from "./game";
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
      if (f.reflect && name === "hitchen" && f.action !== "aegis") {
        back.position.x += 1.13;
        back.position.z += 0.58;
        back.rotation.z = 0.05;
        spine.rotation.z = 0.11;
        return;
      }
      if (f.shiftFx) {
        spine.rotation.y = (Math.PI * 2 * f.shiftFx) / 12;
      }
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
      const signature = comboMove(m);
      if (signature && (m === "volley" || m === "breaker")) {
        const release = smooth((4 - f.wind) / 4),
          fade = smooth(f.anim / 11);
        const heavy = m === "breaker";
        spine.rotation.z =
          ((heavy ? 0.44 : 0.17) - release * (heavy ? 0.98 : 0.32)) * fade;
        arm.rotation.z =
          fade *
            ((heavy ? 3.2 : 0.32) * (1 - release) +
              release * (1.55 + f.finishPitch)) -
          spine.rotation.z;
        back.rotation.z = fade * (1.2 - release * 2.35);
        if (blade)
          blade.rotation.z =
            fade * (f.finishPitch - 1.54) - arm.rotation.z - spine.rotation.z;
        head.rotation.z = -spine.rotation.z + 0.32 * f.finishPitch * fade;
        knees[0].rotation.z = 0.74 * fade;
        return;
      }
      if (signature && f.hero) {
        const age = signature.duration - f.anim,
          load = smooth((age + 1) / signature.wind),
          strike = smooth((age - signature.wind + 4) / 6),
          fade = smooth(
            f.anim / (signature.duration - signature.wind - signature.active),
          ),
          swing = (from: number, to: number) =>
            load * fade * (from + (to - from) * strike);
        const pose = (lean: number, front: number, rear: number, angle = 0) => {
          spine.rotation.z = lean;
          head.rotation.z = -lean * 0.5;
          arm.rotation.z = front;
          back.rotation.z = rear;
          if (blade) blade.rotation.z = angle - front - lean;
        };
        const reach = fade * strike;
        switch (m) {
          case "quake":
            pose(
              swing(0.45, -0.76),
              swing(3.2, 0.83),
              swing(2.6, 0.6),
              swing(0.5, -2.36),
            );
            spine.position.y -= reach * 0.36;
            break;
          case "keg":
            pose(
              swing(-0.6, 0.26),
              swing(0.3, -1.3),
              swing(1.7, -0.9),
              -0.6 * fade,
            );
            spine.position.x += reach * 0.62;
            break;
          case "rift":
            pose(0.26 * load * fade, swing(1, 2.7), swing(1, -2.4));
            spine.rotation.y = 1.2 * reach;
            break;
          case "prism":
            pose(
              swing(0.42, -0.34),
              swing(2.8, 1.9),
              swing(0.7, 1.7),
              swing(0.2, -1.55),
            );
            break;
          case "rake":
            pose(swing(-0.92, -0.52), swing(3.4, 0.75), swing(0.1, 2.3));
            spine.rotation.y = swing(-0.9, 0.8);
            break;
          case "fang":
            pose(swing(-0.32, -1.38), swing(0.4, 2.86), swing(0.4, 2.65));
            if (jaw)
              jaw.rotation.z = -0.66 * Math.sin((Math.PI * load) / 2) * fade;
            break;
          case "aegis":
            pose(swing(0.3, -0.48), swing(1, -1), 0.3 * reach);
            back.position.x += 1.38 * reach;
            back.position.z += 0.77 * reach;
            break;
          case "verdict":
            pose(
              swing(-0.7, 0.3),
              swing(0.2, 2.54),
              swing(0.7, -0.7),
              swing(-2.2, -0.4),
            );
            break;
          case "fizz":
            pose(
              swing(-0.25, 0.25),
              swing(1.4, 2.8),
              swing(1.1, 2.6),
              0.5 * Math.sin(age * 1.6) * fade,
            );
            break;
          case "cork":
            pose(
              swing(-0.18, 0.52),
              swing(0.6, 1.14),
              swing(1.5, -1.4),
              -1.54 * load * fade,
            );
            break;
          case "reap":
            pose(-0.22 * reach, 1.8 * load * fade, -1.3 * reach, -1.6 * reach);
            spine.rotation.y = Math.PI * 2 * smooth((age - 5) / 18);
            break;
          case "glacier":
            pose(
              swing(0.15, -0.7),
              swing(2.8, 1.3),
              swing(2.4, 1.1),
              -Math.PI * load * fade,
            );
            break;
          case "roots":
            pose(swing(0.2, -0.56), 1.2 * load * fade, 0.7 * reach);
            spine.position.y -= 0.53 * reach;
            knees[0].rotation.z = 1.3 * reach;
            break;
          case "thunder":
            pose(
              swing(0.36, -0.16),
              2.95 * load * fade,
              swing(0.3, 1.8),
              -0.4 * reach,
            );
            break;
          case "gale":
            pose(0.12 * reach, swing(2.7, -1), swing(-2.7, 1));
            spine.rotation.y = 1.5 * reach;
            break;
          case "talon":
            pose(swing(-0.45, 0.64), -2 * reach, 2.5 * reach);
            knees.forEach((k) => (k.rotation.z = 1.7 * reach));
            break;
        }
        return;
      }
      const stroke = arc(f);
      if (stroke) {
        const age = stroke.frames + stroke.rest - f.anim;
        const theta = arcAngle(stroke, age);
        const pull = smooth(1 - f.wind / stroke.wind),
          extend = pull * smooth(f.anim / stroke.rest);
        const aim = Math.atan2(Math.sin(theta), Math.cos(theta));
        const low = m === "sweep",
          above = m === "upper" || m === "juggle";
        spine.rotation.z =
          extend *
          (low
            ? -0.42
            : above
              ? 0.26
              : m === "spike"
                ? -0.91
                : m === "back"
                  ? 0.63
                  : -0.22);
        spine.position.y -= low ? 0.29 * extend : 0;
        head.rotation.z = -spine.rotation.z * 0.7;
        const attackingBack = m === "back";
        const hand = attackingBack && second ? back : arm;
        const weapon = attackingBack && second ? second : blade;
        const shoulderAngle =
          aim + (attackingBack && second ? 2.16 : 1.04) - spine.rotation.z;
        hand.rotation.z = shoulderAngle * extend;
        hand.position.x +=
          Math.cos(theta) * extend * (attackingBack ? 0.9 : 0.34);
        hand.position.z += 0.45 * extend;
        weapon.rotation.z =
          (aim - Math.PI / 2) * extend - hand.rotation.z - spine.rotation.z;
        if (mage) {
          blade.position.y += 0.4 * extend;
          left.rotation.z = -1.24 * extend;
        }
        if (cat) {
          jaw.rotation.x = 0.46 * extend;
          right.rotation.z = 0.4 * extend;
        }
        if (f.owl) {
          back.rotation.z = -hand.rotation.z;
          left.rotation.z = -0.42 * extend;
        }
        if (f.big) {
          back.position.x += 0.85 * extend;
          back.rotation.z = hand.rotation.z + 0.54 * extend;
        }
        if (m === "air") {
          spine.rotation.y =
            2 *
            Math.PI *
            clamp(age / stroke.frames) *
            smooth(f.anim / stroke.rest);
        }
        knees[0].rotation.z = 0.62 * extend;
        knees[1].rotation.z = -0.41 * extend;
        return;
      }
      if (
        name === "sebbe" &&
        ["storm", "special", "dash", "down", "rise"].includes(m)
      ) {
        const channel = m === "storm" || m === "rise";
        const cast = f.wind ? 1 : smooth(f.anim / 12);
        arm.rotation.z = channel ? 2.45 * cast : 1.28 * cast;
        blade.rotation.z =
          -arm.rotation.z +
          (m === "dash" ? -1.12 : m === "down" ? -0.58 : 0.18) * cast;
        back.rotation.z = (channel ? -2.25 : -0.9) * cast;
        spine.rotation.z = (m === "down" ? -0.62 : 0.16) * cast;
        head.rotation.x = (channel ? -0.28 : 0.16) * cast;
        return;
      }
      if (m === "special" && rogue) {
        arm.rotation.z = 1.2;
        back.rotation.z = -1.42;
        spine.rotation.z = -0.29;
        return;
      }
      if (m === "down" && name === "ralle") {
        arm.rotation.z = 2.2;
        blade.rotation.z = -0.45;
        head.rotation.x = -0.3;
        return;
      }
      if (m === "special" && name === "erik") {
        back.position.x += 1.2;
        back.rotation.z = -1.1;
        blade.rotation.z = -0.55;
        return;
      }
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
            left.rotation.z = -0.75 * swing;
            second.rotation.z = 1.65 + swing;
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
      } else if (f.hero >= 4) {
        const long = f.hero === 6 || f.hero === 7;
        spine.rotation.z = 0.35 * pull - 0.52 * swing;
        arm.rotation.z = (heavy ? 2.36 : 1.55) * pull + 0.96 * swing;
        blade.rotation.z =
          -arm.rotation.z + 0.4 * pull - (long ? 1.8 : 1.35) * swing;
        if (f.hero === 4) {
          back.position.x += 0.6 * draw;
          back.position.z += 0.36 * draw;
        }
        if (f.hero === 5) {
          arm.position.x += 0.45 * swing;
          spine.rotation.y = 0.72 * draw;
          head.rotation.z = -spine.rotation.z;
        }
        if (name === "sebbe" && !heavy) {
          arm.position.x += (index === 0 ? 0.73 : 0.24) * swing;
          blade.rotation.z =
            -arm.rotation.z + 0.35 * pull - [1.55, 0.14, 2.1][index] * swing;
          spine.rotation.y = (index === 2 ? 1.18 : 0.25) * swing;
        }
        if (long) {
          left.rotation.z = -1.24 * draw;
          head.rotation.x = 0.22 * pull;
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
