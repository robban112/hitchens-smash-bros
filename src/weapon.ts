import { Vector3, type Object3D } from "three";
import { fx as c } from "./arena";
import { lightMoves, comboMove, type Fighter } from "./game";

// Angles in radians for the windup, contact and follow-through.
// Shoulder position and wrist rotation are independent so the cutting edge
// can lead the hand, especially during the rising and overhead strokes.
const strokes: Record<string, number[]> = {
  cut: [0.05, -1.3, -2.62],
  reverse: [-2.85, -1.65, -0.18],
  stab: [-1.42, -1.52, -1.5],
  spin: [0.95, -1.55, -4.75],
  sweep: [0.28, -1.47, -2.12],
  lift: [-2.8, -1.67, 0.43],
  chop: [0.52, -1.24, -2.34],
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export function animateLight(
  obj: Object3D,
  get: (id: string) => Object3D,
  origin: Vector3,
  f: Fighter,
  dir: number,
) {
  const move = lightMoves(f.hero)[f.lightIndex];
  const m = move.motion;
  const [start, impact, end] = strokes[m];
  const reverse = m === "reverse";
  const arm = get("Arm"),
    blade = get("Weapon");
  const elapsed = move.duration - f.anim;
  const contact = move.wind - 1;
  const finish = contact + (f.big ? 7 : 5);
  const spin = m === "spin";
  const center = obj.position.x,
    baseY = obj.position.y;
  function pose(frame: number) {
    const pull = clamp((frame + 1) / (contact + 1));
    const sweep = clamp((frame - contact) / (finish - contact));
    const recover = clamp((frame - finish) / (move.duration - finish - 1));
    const rest = recover * recover * (3 - 2 * recover);
    const extension =
      (frame < contact ? pull ** 3 : 1 - sweep * 0.55) * (1 - rest);
    const angle =
      frame < contact
        ? mix(start, impact, pull ** 3)
        : mix(impact, end, 1 - (1 - sweep) ** 2);
    const tilt =
      !f.big && f.lightIndex === 0
        ? 0.52
        : m === "lift"
          ? -0.15
          : m === "chop"
            ? 0.6
            : 0.27;
    obj.rotation.z = dir * ((1 - pull) * 0.23 - tilt * extension);
    obj.rotation.y = dir * (0.25 + (spin ? 2 * Math.PI * pull : 0));
    arm.position.copy(origin);
    obj.position.x =
      center + obj.scale.x * extension * (m === "stab" ? 0.52 : 0.16);
    arm.position.y +=
      (m === "lift" ? -1 : m === "chop" ? 1 : 0) * 0.24 * (1 - pull);
    arm.position.z += 0.28 * (1 - rest);
    arm.rotation.z = mix(mix(0.05, 1.04, pull) - sweep * 0.64, -0.18, rest);
    blade.rotation.z =
      mix(angle, -0.6, rest) - arm.rotation.z - obj.rotation.z * dir;
    get("Back").rotation.z = -0.5 - extension * 1.35;
    if (reverse) {
      get("Back").position.x = origin.x + 0.18;
      get("Back").rotation.z = 1.5 * extension;
      get("Second").rotation.z =
        angle - get("Back").rotation.z - obj.rotation.z * dir;
    }
    if (!f.big && f.lightIndex === 0) {
      obj.position.y = baseY - 0.22 * obj.scale.y * extension;
      get("Head").rotation.z = 0.34 * extension;
      get("L").rotation.z = -0.85 * extension;
      get("R").rotation.z = 0.68 * extension;
    }
    if (!f.big && m === "lift") {
      obj.position.y =
        baseY + obj.scale.y * (0.24 * sweep - 0.27 * (1 - sweep)) * (1 - rest);
      get("R").rotation.z = 1.27 * sweep * (1 - rest);
      arm.position.y += 0.36 * sweep * (1 - rest);
    }
    get("Head").rotation.x = extension * 0.13;
    get("L").rotation.x = -extension * 0.66;
    get("R").rotation.x = extension * 0.66;
  }
  // Sample the mesh in camera space so a fast swing still draws a continuous
  // ribbon when a browser skips a frame. The orthographic viewport is 1600×900.
  const point = (length: number) => {
    const p = (reverse ? get("Second") : blade).localToWorld(
      new Vector3(0, length, 0),
    );
    return [800 + p.x, 450 - p.y] as const;
  };
  if (
    !(f.big && f.lightIndex === 2) &&
    elapsed >= contact - 1 &&
    elapsed <= finish + 3
  ) {
    const outer = [],
      inner = [];
    for (let j = 0; j <= 12; j++) {
      pose(Math.max(0, elapsed - 4 + j / 3));
      outer.push(point(f.big ? 1.52 : 1.55));
      inner.push(point((f.big ? 1.52 : 1.55) - (0.56 * j) / 12));
    }
    c.save();
    c.globalAlpha = 0.78 * clamp((finish + 4 - elapsed) / 4);
    c.shadowBlur = 9;
    c.shadowColor = c.fillStyle =
      f.big || f.lightIndex < 2 ? "#ff8b23" : "#2aeaff";
    c.beginPath();
    for (const p of [...outer, ...inner.reverse()]) c.lineTo(...p);
    c.fill();
    c.beginPath();
    for (const p of outer) c.lineTo(...p);
    c.strokeStyle = f.big ? "#fff5b0" : "#edffff";
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  }
  pose(elapsed);
  if (reverse) {
    arm.rotation.z = -0.22;
    blade.rotation.z = -0.42;
  }
}

// Rotate around the airborne centre of mass rather than the rig's foot origin.
export function animateSpring(
  obj: Object3D,
  get: (id: string) => Object3D,
  f: Fighter,
) {
  const move = comboMove(f.action);
  if (
    f.hero !== 0 ||
    !move ||
    !f.anim ||
    !["wheel", "dropkick"].includes(f.action)
  )
    return;
  const frame = move.duration - f.anim;
  const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
  const wind = ease(frame / 4),
    rest = ease(f.anim / 10);
  const extend = wind * rest,
    coil = Math.sin(Math.PI * clamp((frame + 1) / 5));
  const wheel = f.action === "wheel";
  const angle = wheel ? -2 * Math.PI * ease((frame - 2) / 23) : 1.24 * extend;
  const radius = obj.scale.y * 1.14;
  obj.rotation.y = f.dir * 0.1;
  obj.rotation.z = f.dir * angle;
  obj.position.x += f.dir * radius * Math.sin(angle);
  obj.position.y += radius * (1 - Math.cos(angle)) - 0.32 * obj.scale.y * coil;
  get("Head").rotation.z = wheel ? -0.46 * extend : -0.95 * extend;
  get("Spine").rotation.z = wheel ? -0.36 * extend : 0.15 * extend;
  for (const s of [-1, 1]) {
    const leg = get(s === 1 ? "R" : "L"),
      knee = get(s === 1 ? "RKnee" : "LKnee");
    leg.rotation.x = 0;
    leg.rotation.z =
      coil * s * 0.91 + (wheel ? 1.52 + s * 0.44 : 0.34 + s * 0.24) * extend;
    knee.rotation.z = -(wheel ? 1.46 : 0.12) * extend;
    leg.scale.y = 1 + (wheel ? 0 : 0.48) * extend;
    const arm = get(s === 1 ? "Arm" : "Back"),
      blade = get(s === 1 ? "Weapon" : "Second");
    arm.rotation.z = wheel ? s * 1.04 * extend : (3.3 - s * 0.54) * extend;
    if (!wheel) {
      arm.position.x += s * 0.47 * extend;
      arm.position.y += 0.14 * extend;
      arm.position.z -= (s === 1 ? 0.6 : 0.23) * extend;
    }
    blade.rotation.z =
      (wheel ? -s * 1.6 + 0.34 : 0.18 + s * 0.25) * extend - arm.rotation.z;
  }
}
