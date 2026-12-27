import { Prediction } from "./prediction";
import { Game, type Fighter } from "./game";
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
  ack: number[];
  previous: string[][];
};

export interface Session {
  host: boolean;
  local: number;
  links: Map<number, Room>;
  send: (message: unknown, optional?: boolean) => void;
}
export class Duel {
  private signals: Signal[] = [];
  private inputs = new Map<
    number,
    { keys: Set<string>; presses: Set<string>; time: number; seq: number }
  >();
  private prediction?: Prediction;
  visual(i: number, f: Fighter) {
    if (this.game.tick < 0) return f;
    return this.prediction?.visual(i, f, performance.now()) ?? f;
  }
  get ping() {
    return Math.max(
      0,
      ...Array.from(this.room.links.values(), (link) => link.ping),
    );
  }
  constructor(
    private game: Game,
    private room: Session,
    private event: (f: Fighter, t: string) => void,
  ) {
    if (!room.host)
      this.prediction = new Prediction(room.local, () => new Game());
    if (room.host) {
      const relay = (f: Fighter, t: string, sound: boolean) => {
        if (room.links.size)
          this.signals.push([game.fighters.indexOf(f), t, sound, f.x, f.y]);
        if (sound) cue(f, t);
        else event(f, t);
      };
      game.emit = (f, t) => relay(f, t, false);
      game.sound = (f, t) => relay(f, t, true);
    }
  }
  receive(m: any, index: number) {
    const g = this.game;
    if (this.room.host) {
      if (m.type === "forfeit") {
        g.fighters[index].lives = 0;
        this.inputs.delete(index);
        return;
      }
      if (m.type !== "input" || !Array.isArray(m.keys) || m.keys.length > 22)
        return;
      const current = this.inputs.get(index) ?? {
        keys: new Set<string>(),
        presses: new Set<string>(),
        time: 0,
      };
      const keys = new Set<string>(m.keys);
      for (const key of keys)
        if (!current.keys.has(key)) current.presses.add(key);
      this.inputs.set(index, {
        keys,
        presses: current.presses,
        time: performance.now(),
        seq: Number.isSafeInteger(m.seq) ? m.seq : 0,
      });
    } else if (m.type === "frame" && m.tick >= g.tick) {
      const s = m as Snapshot;
      if (s.fighters?.length !== g.fighters.length || !Array.isArray(s.signals))
        return;
      const old = g.fighters;
      g.tick = s.tick;
      g.fighters = s.fighters;
      g.drop = s.drop;
      g.shots = s.shots;
      if (s.previous && s.ack)
        this.prediction?.rebase(
          g,
          s.ack[this.room.local],
          s.previous,
          performance.now(),
          old,
        );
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
      const seq = this.prediction!.push(keys);
      this.room.send({ type: "input", keys, seq });
      return;
    }
    const inputs = g.fighters.map((_, i) => {
      if (!i) return local;
      if (!this.room.links.get(i)?.connected) return undefined;
      const state = this.inputs.get(i);
      if (!state || now - state.time > 600) return new Set<string>();
      const keys = new Set([...state.keys, ...state.presses]);
      state.presses.clear();
      return keys;
    });
    g.advance(inputs);
    const over = g.over;
    if (g.tick % 2 === 0 || this.signals.length || over) {
      const frame = {
        type: "frame",
        fighters: g.fighters,
        previous: g.fighters.map((f) => [...f.prev]),
        ack: g.fighters.map((_, i) => this.inputs.get(i)?.seq ?? 0),
        tick: g.tick,
        shots: g.shots.map(({ x, y, kind, d, vy, style }) => ({
          x,
          y,
          kind,
          d,
          vy,
          style,
        })),
        drop: g.drop,
        signals: this.signals,
      };
      this.room.send(frame, !over && !this.signals.length);
      this.signals = [];
    }
  }
}
