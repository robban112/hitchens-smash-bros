import type { Fighter } from "./game";
const names = [
  "arena",
  "axe",
  "sword",
  "impact",
  "guard",
  "magic",
  "blast",
  "cheer",
  "brew",
  "golf",
] as const;
type Sample = (typeof names)[number];
const context = new AudioContext();
const music = context.createGain(),
  effects = context.createGain(),
  duck = context.createGain(),
  limiter = context.createDynamicsCompressor();
limiter.threshold.value = -8;
limiter.ratio.value = 8;
limiter.knee.value = 6;
limiter.attack.value = 0.003;
limiter.release.value = 0.15;
music.connect(duck).connect(limiter);
effects.connect(limiter);
limiter.connect(context.destination);

for (const [id, bus] of [
  ["music", music],
  ["effectsVolume", effects],
] as const) {
  const slider = document.getElementById(id) as HTMLInputElement;
  const key = "kolosseum." + id;
  try {
    slider.value = localStorage.getItem(key) ?? slider.value;
  } catch {}
  bus.gain.value = slider.valueAsNumber / 100;
  slider.oninput = () => {
    bus.gain.setTargetAtTime(
      slider.valueAsNumber / 100,
      context.currentTime,
      0.02,
    );
    try {
      localStorage.setItem(key, slider.value);
    } catch {}
  };
}
const buffers = new Map<Sample, AudioBuffer>();
let session = 0;
let playing = new Set<AudioBufferSourceNode>();
const ready = Promise.all(
  names.map(async (name) => {
    try {
      const response = await fetch("/audio/" + name + ".mp3");
      if (!response.ok) throw Error(String(response.status));
      buffers.set(
        name,
        await context.decodeAudioData(await response.arrayBuffer()),
      );
    } catch (error) {
      console.warn("Ljud saknas", name, error);
    }
  }),
);
function sample(name: Sample, gain: number, rate = 1, pan = 0, delay = 0) {
  const data = buffers.get(name);
  if (!data) return;
  const source = context.createBufferSource(),
    volume = context.createGain(),
    stereo = context.createStereoPanner();
  source.buffer = data;
  source.loop = name === "arena";
  source.playbackRate.value = rate;
  volume.gain.value = gain;
  stereo.pan.value = Math.max(-0.72, Math.min(0.72, pan));
  source
    .connect(volume)
    .connect(stereo)
    .connect(source.loop ? music : effects);
  playing.add(source);
  source.onended = () => playing.delete(source);
  source.start(context.currentTime + delay);
}
function accent() {
  const now = context.currentTime,
    g = duck.gain;
  g.cancelScheduledValues(now);
  g.setTargetAtTime(0.45, now, 0.012);
  g.setTargetAtTime(1, now + 0.095, 0.105);
}
export function stopSound() {
  session++;
  for (const s of playing) s.stop();
  playing.clear();
  duck.gain.cancelScheduledValues(context.currentTime);
  duck.gain.value = 1;
}
export function resumeSound() {
  void context.resume();
}
export function startSound() {
  stopSound();
  resumeSound();
  const id = session;
  void ready.then(() => {
    if (id !== session) return;
    sample("arena", 1.16);
    sample("cheer", 0.32, 1.05);
  });
}
export function pauseSound(over: boolean) {
  if (!over) {
    void context.suspend();
    return;
  }
  stopSound();
  sample("cheer", 0.86);
  sample("guard", 0.42, 1.08);
}
const signatures: Record<string, [Sample, number, Sample, number]> = {
  needle: ["sword", 2.05, "golf", 1.58],
  ambush: ["sword", 1.44, "sword", 0.74],
  cask: ["brew", 0.68, "golf", 0.61],
  cleaver: ["axe", 0.54, "impact", 0.69],
  comet: ["magic", 1.53, "guard", 2.1],
  collapse: ["magic", 0.49, "blast", 1.24],
  snare: ["axe", 1.89, "sword", 0.69],
  maul: ["sword", 0.62, "impact", 1.44],
  disc: ["guard", 1.68, "sword", 1.24],
  bastion: ["guard", 0.64, "magic", 1.35],
  spritz: ["brew", 2.08, "brew", 1.57],
  shaker: ["brew", 1.27, "blast", 1.62],
  leech: ["magic", 0.61, "brew", 0.48],
  execute: ["sword", 0.46, "axe", 0.72],
  wisp: ["magic", 1.34, "magic", 1.89],
  stampede: ["impact", 0.48, "guard", 0.78],
  plume: ["sword", 1.94, "magic", 2.02],
  typhoon: ["sword", 0.89, "blast", 1.19],
  quake: ["axe", 0.61, "blast", 0.67],
  keg: ["brew", 0.91, "impact", 0.71],
  rift: ["magic", 0.51, "guard", 0.74],
  prism: ["magic", 1.82, "sword", 1.38],
  rake: ["sword", 1.88, "sword", 1.45],
  fang: ["axe", 1.38, "impact", 1.22],
  aegis: ["guard", 0.85, "guard", 1.3],
  verdict: ["axe", 0.95, "magic", 1.18],
  fizz: ["brew", 1.64, "magic", 1.89],
  cork: ["golf", 1.47, "brew", 1.12],
  reap: ["sword", 0.56, "magic", 0.66],
  glacier: ["guard", 1.58, "blast", 0.91],
  roots: ["brew", 0.56, "axe", 0.86],
  thunder: ["blast", 1.47, "blast", 0.55],
  gale: ["sword", 0.81, "sword", 1.27],
  talon: ["sword", 1.67, "guard", 1.82],
};
export function cue(f: Fighter, kind: string) {
  const p = f.x / 850,
    big = f.big,
    weapon = big ? "axe" : "sword",
    v = 0.97 + Math.random() * 0.06;
  const sound = signatures[f.action];
  if (sound && kind === "swing") {
    sample(sound[0], 0.52, sound[1] * v, p);
    sample(sound[2], 0.38, sound[3] * v, p, 0.082);
    if (f.action === "disc" || f.action === "typhoon")
      for (let j = 1; j <= 3; j++)
        sample("sword", 0.23 / j, v * (1.4 - j * 0.2), p, j * 0.105);
    if (f.action === "spritz" || f.action === "stampede")
      for (let j = 1; j <= 2; j++)
        sample(sound[0], 0.26, v * sound[1] * (1 + j * 0.14), p, j * 0.065);
    if (f.action === "wisp" && f.totem)
      sample("magic", 0.24, 1.6, f.totemX / 850, 0.12);
    return;
  }
  if (sound && (kind === "hit" || kind === "smash"))
    sample(sound[2], 0.36, sound[3] * 0.86, p, 0.035);
  switch (kind) {
    case "AH": {
      // A descending voiced cry through the three formants of an open vowel.
      const now = context.currentTime,
        g = context.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.48, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      g.connect(effects);
      for (const hz of [188, 193]) {
        const voice = context.createOscillator();
        voice.type = "sawtooth";
        voice.frequency.setValueAtTime(hz, now);
        voice.frequency.exponentialRampToValueAtTime(92, now + 0.6);
        for (const freq of [760, 1140, 2450]) {
          const band = context.createBiquadFilter();
          band.type = "bandpass";
          band.frequency.value = freq;
          band.Q.value = 5;
          voice.connect(band).connect(g);
        }
        voice.start();
        voice.stop(now + 0.7);
      }
      break;
    }
    case "shift":
      sample("magic", 0.52, f.hero === 2 ? 0.76 : 1.55, p);
      break;
    case "swing": {
      if (f.action === "wheel") {
        for (let i = 0; i < 3; i++)
          sample("sword", 0.33, 1.52 - 0.26 * i, p, i * 0.082);
        sample("magic", 0.24, 0.72, p);
        break;
      }
      if (f.action === "dropkick") {
        sample("axe", 0.41, 0.84, p);
        break;
      }
      if (f.hero === 0 && f.action === "hit" && f.lightIndex < 2) {
        sample("sword", 0.39, f.lightIndex ? 1.08 : 1.75, p);
        if (f.lightIndex) sample("sword", 0.19, 1.57, p, 0.045);
        break;
      }
      if (f.hero === 7) {
        sample("magic", 0.46, f.action === "heavy" ? 0.45 : 0.88, p);
        sample("impact", 0.23, 0.7, p, 0.06);
        break;
      }
      if (f.hero === 2) {
        sample("magic", 0.49, f.action === "heavy" ? 0.6 : 1.14, p);
        break;
      }
      if (f.hero === 3) {
        sample("sword", 0.33, f.owl ? 0.72 : 1.65, p);
        if (f.action === "heavy")
          sample(f.owl ? "magic" : "impact", 0.51, 0.7, p, 0.06);
        break;
      }
      const n = f.action === "hit" ? f.lightIndex : 0;
      const heavy = f.action === "heavy";
      sample(weapon, heavy ? 0.49 : 0.31, v * (heavy ? 0.8 : 1 + n * 0.09), p);
      if (f.action === "special" || f.action === "rise")
        sample(weapon, 0.25, big ? 0.72 : 1.55, p, 0.08);
      if (f.action === "dash" || f.action === "rise")
        sample(big ? "impact" : "magic", 0.31, big ? 0.85 : 1.45, p);
      break;
    }
    case "hit":
    case "smash": {
      if (f.action === "dropkick") {
        sample("impact", 1, 0.57, p);
        sample("guard", 0.55, 1.42, p, 0.012);
        sample("blast", 0.52, 0.88, p, 0.024);
        accent();
        break;
      }
      if (f.action === "wheel") {
        sample("impact", 0.69, 0.97, p);
        sample("sword", 0.47, 1.81, p);
        sample("guard", 0.4, 1.46, p, 0.032);
        break;
      }
      if (f.hero === 0 && f.action === "hit" && f.lightIndex < 2) {
        sample("impact", 0.72, f.lightIndex ? 0.97 : 1.57, p);
        sample("guard", 0.28, f.lightIndex ? 1.65 : 1.16, p);
        break;
      }
      const hard = kind === "smash";
      sample(
        "impact",
        hard ? 0.99 : 0.78,
        v * (hard ? 0.78 : big ? 0.95 : 1.22),
        p,
      );
      sample("guard", hard ? 0.36 : 0.18, v * (big ? 0.67 : 1.32), p);
      if (hard) {
        sample("blast", 0.4, 1.5, p);
        accent();
      }
      break;
    }
    case "charge":
      sample("magic", 0.62, 0.65, p);
      break;
    case "golf":
      sample("golf", 1.05, 1, p);
      sample("sword", 0.46, 0.75, p);
      accent();
      break;
    case "Skål!":
      sample("blast", 0.49, 1.14, p);
      sample("brew", 0.55, 1.68, p, 0.046);
      break;
    case "slam":
      sample("blast", 0.84, 0.93, p);
      sample("brew", 0.36, 1.28, p, 0.09);
      accent();
      break;
    case "−9%":
    case "100%!!":
      sample("brew", 0.9, v, p);
      break;
    case "Dimma!":
      sample("magic", 0.8, 0.78, p);
      break;
    case "roll":
      sample("axe", 0.25, 1.69, p);
      break;
    case "jump":
      sample("axe", 0.13, 1.8, p);
      break;
    case "Dubbelhopp":
      sample("magic", 0.42, 1.72, p);
      break;
    case "Block!":
      sample("guard", 0.73, 0.81 * v, p);
      break;
    case "Parering!":
      sample("guard", 0.82, 1.17, p);
      sample("magic", 0.75, 1.3, p);
      accent();
      break;
    case "Sköldbrott!":
      sample("guard", 0.8, 0.57, p);
      sample("blast", 0.53, 1.6, p);
      break;
    case "Utslagen!":
      sample("blast", 1, 0.84, p);
      sample("cheer", 0.51, 1.14, 0, 0.14);
      accent();
      break;
    case "throw":
      sample("axe", 0.38, 1.18, p);
      break;
    default:
      sample("magic", 0.72, 1.1, p);
  }
}
