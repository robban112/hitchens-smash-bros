import type { Game, Fighter } from "./game";

// Replay only on a silent copy. Damage, attacks and eliminations always come from the host.
export class Prediction {
  local: number;
  factory: () => Game;
  private sim?: Game;
  private pending: { seq: number; keys: string[] }[] = [];
  private seq = 0;
  private from: Fighter[] = [];
  private received = 0;
  constructor(local: number, factory: () => Game) {
    this.local = local;
    this.factory = factory;
  }
  push(keys: string[]) {
    const entry = { seq: ++this.seq, keys };
    this.pending.push(entry);
    if (this.pending.length > 12) {
      this.pending.shift();
      this.sim = undefined;
    }
    this.advance(keys);
    return entry.seq;
  }
  private advance(keys: string[]) {
    const g = this.sim;
    if (g)
      g.advance(
        g.fighters.map((f, i) => new Set(i === this.local ? keys : f.prev)),
      );
  }
  rebase(
    g: Game,
    ack: number,
    previous: string[][],
    now: number,
    old = g.fighters,
  ) {
    this.from = old.map((f, i) => this.visual(i, f, now));
    this.received = now;
    this.pending = this.pending.filter((p) => p.seq > ack);
    this.sim = undefined;
    if (this.seq - ack > 12) return;
    const sim = (this.sim = this.factory());
    sim.practice = true;
    sim.tick = g.tick;
    sim.stage = g.stage;
    sim.lives = g.lives;
    sim.drop = [...g.drop];
    sim.fighters = g.fighters.map((f, i) => ({
      ...f,
      stats: { ...f.stats },
      prev: new Set(previous[i]),
    }));
    for (const p of this.pending) this.advance(p.keys);
  }
  visual(i: number, f: Fighter, now: number) {
    const own = i === this.local;
    const p = own ? this.sim?.fighters[i] : this.from[i];
    if (
      !p ||
      p.lives !== f.lives ||
      f.respawn ||
      p.respawn ||
      f.stun ||
      f.hang ||
      Math.hypot(p.x - f.x, p.y - f.y) > 140
    )
      return f;
    if (own)
      return {
        ...f,
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        ground: p.ground,
        dir: f.anim ? f.dir : p.dir,
      };
    const t = Math.min(1, Math.max(0, (now - this.received) * 0.03));
    return { ...f, x: p.x + (f.x - p.x) * t, y: p.y + (f.y - p.y) * t };
  }
}
