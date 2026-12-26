import type { Game, Fighter } from "./game";
import type { Room } from "./network";
import { cue } from "./audio";
type Signal = [number, string, boolean, number, number];
type Snapshot = {
  type: "frame";
  tick: number;
  fighters: Fighter[];
  shots: Game["shots"];
  drop: number[];
  signals: Signal[];
};

export class Duel {
  private signals: Signal[] = [];
  private remote = new Set<string>();
  private presses = new Set<string>();
  private lastKeys = "";
  private lastTime = 0;
  constructor(
    private game: Game,
    private room: Room,
    private event: (f: Fighter, t: string) => void,
  ) {
    if (room.host) {
      const relay = (f: Fighter, t: string, sound: boolean) => {
        if (room.connected)
          this.signals.push([game.fighters.indexOf(f), t, sound, f.x, f.y]);
        if (sound) cue(f, t);
        else event(f, t);
      };
      game.emit = (f, t) => relay(f, t, false);
      game.sound = (f, t) => relay(f, t, true);
    }
  }
  receive(m: any) {
    const g = this.game;
    if (this.room.host) {
      if (m.type === "forfeit") {
        g.fighters[1].lives = 0;
        return;
      }
      if (m.type !== "input" || !Array.isArray(m.keys) || m.keys.length > 22)
        return;
      const next = new Set<string>(m.keys);
      for (const key of next) if (!this.remote.has(key)) this.presses.add(key);
      this.remote = next;
      this.lastTime = performance.now();
    } else if (m.type === "frame" && m.tick >= g.tick) {
      const s = m as Snapshot;
      if (s.fighters?.length !== 2 || !Array.isArray(s.signals)) return;
      g.tick = s.tick;
      g.fighters = s.fighters;
      g.drop = s.drop;
      g.shots = s.shots;
      for (const [index, t, sound, x, y] of s.signals) {
        const f = { ...g.fighters[index], x, y };
        if (sound) cue(f, t);
        else this.event(f, t);
      }
    }
  }
  step(local: Set<string>) {
    const g = this.game,
      now = performance.now();
    if (!this.room.host) {
      const keys = [...local].sort();
      const signature = keys.join(",");
      if (signature !== this.lastKeys || now - this.lastTime > 150) {
        this.room.send({ type: "input", keys });
        this.lastTime = now;
        this.lastKeys = signature;
      }
      return;
    }
    if (now - this.lastTime > 600) this.remote.clear();
    g.step(
      local,
      this.room.connected
        ? new Set([...this.remote, ...this.presses])
        : undefined,
    );
    this.presses.clear();
    if (!this.room.connected) return;
    const over = g.fighters.some((f) => !f.lives);
    if (g.tick % 2 === 0 || this.signals.length || over) {
      const frame = {
        type: "frame",
        fighters: g.fighters,
        tick: g.tick,
        shots: g.shots.map(({ x, y, kind, d }) => ({ x, y, kind, d })),
        drop: g.drop,
        signals: this.signals,
      };
      this.room.send(frame, !over && !this.signals.length);
      this.signals = [];
    }
  }
}
