// The server only introduces peers. All match traffic uses the encrypted RTC channel.
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const messages: Record<string, string> = {
  code: "Kontrollera rumskoden.",
  expired: "Rummet har gått ut. Skapa ett nytt rum.",
  full: "Rummet är fullt.",
  busy: "Rummet är upptaget. Försök igen.",
  service: "Kunde inte nå rumstjänsten. Försök igen.",
  direct: "Direktanslutning misslyckades. Försök igen eller byt nätverk.",
};
export class Room {
  index = 0;
  code = "";
  private owner = "";
  private version = "";
  private pc?: RTCPeerConnection;
  private channel?: RTCDataChannel;
  private closed = false;
  private seat = "";
  private timer = 0;
  constructor(
    public host: boolean,
    private status: (s: string) => void,
    private opened: () => void,
    private lost: () => void,
    private receive: (data: any) => void,
  ) {}
  get registration() {
    return { code: this.code, owner: this.owner };
  }
  get connected() {
    return this.channel?.readyState === "open";
  }
  send(message: unknown, optional = false) {
    if (
      this.channel?.readyState === "open" &&
      (!optional || this.channel.bufferedAmount < 16000)
    )
      this.channel.send(JSON.stringify(message));
  }
  private async signal(op: string, extra: Record<string, unknown> = {}) {
    const response = await fetch("/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        op,
        code: this.code,
        owner: this.owner,
        version: this.version,
        seat: this.seat,
        ...extra,
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) throw Error("service");
    const data = await response.json();
    if (data.error) throw Error(data.error);
    return data;
  }
  ping = 0;
  private pulse?: number;
  private reset() {
    window.clearInterval(this.pulse);
    this.ping = 0;
    clearTimeout(this.timer);
    const pc = this.pc;
    this.pc = undefined;
    this.channel = undefined;
    pc?.close();
  }
  close() {
    this.closed = true;
    this.reset();
    if (this.owner) void this.signal("close").catch(() => {});
  }
  async connect(code = this.code, reserve = false): Promise<void> {
    if (this.closed) return;
    this.reset();
    this.code = code;
    const pc = (this.pc = new RTCPeerConnection({
      iceServers: [
        {
          urls: [
            "stun:stun.l.google.com:19302",
            "stun:stun.cloudflare.com:3478",
          ],
        },
      ],
    }));
    const current = () => this.pc === pc && !this.closed;
    let live = false;
    const fail = (reason = "direct") => {
      if (!current()) return;
      this.reset();
      if (live) this.lost();
      else this.status(messages[reason] || messages.service);
    };
    const bind = (channel: RTCDataChannel) => {
      if (!current()) return;
      this.channel = channel;
      channel.onopen = () => {
        if (!current()) return;
        clearTimeout(this.timer);
        live = true;
        if (this.host) void this.signal("seal").catch(() => {});
        this.opened();
        const probe = () =>
          this.send({ type: "ping", at: performance.now() }, true);
        this.pulse = window.setInterval(probe, 1500);
        probe();
      };
      channel.onmessage = (e) => {
        if (!current() || typeof e.data !== "string" || e.data.length > 32000)
          return;
        try {
          const m = JSON.parse(e.data);
          if (m.type === "ping" && Number.isFinite(m.at))
            this.send({ type: "pong", at: m.at }, true);
          else if (m.type === "pong" && Number.isFinite(m.at))
            this.ping = Math.max(1, Math.round(performance.now() - m.at));
          else this.receive(m);
        } catch {
          fail();
        }
      };
      channel.onclose = () => fail();
    };
    pc.onconnectionstatechange = () => {
      if (!current()) return;
      if (pc.connectionState === "failed") fail();
      if (pc.connectionState === "disconnected" && live)
        this.timer = window.setTimeout(() => {
          if (pc.connectionState === "disconnected") fail();
        }, 2000);
    };
    async function gather() {
      await pc.setLocalDescription();
      if (pc.iceGatheringState !== "complete")
        await Promise.race([
          delay(3200),
          new Promise<void>(
            (done) =>
              (pc.onicegatheringstatechange = () => {
                if (pc.iceGatheringState === "complete") done();
              }),
          ),
        ]);
      return pc.localDescription!.sdp;
    }
    try {
      let remote: string;
      if (this.host) {
        bind(pc.createDataChannel("duel-v1"));
        const sdp = await gather();
        if (!current()) return;
        const info = await this.signal(this.owner ? "renew" : "create", {
          sdp,
          reserve,
        });
        if (!current()) return;
        if (info.owner) {
          this.owner = info.owner;
          this.code = info.code;
        }
        this.version = info.version;
        this.status("Väntar på spelare 2 …");
        const until = Date.now() + 285000;
        do {
          await delay(1100);
          if (!current()) return;
          if (Date.now() > until) return this.connect(this.code, reserve);
          remote = (await this.signal("poll")).answer;
        } while (!remote);
        if (!current()) return;
        await pc.setRemoteDescription({ type: "answer", sdp: remote });
      } else {
        pc.ondatachannel = (e) => bind(e.channel);
        this.seat =
          sessionStorage.getItem("seat:" + code) || crypto.randomUUID();
        sessionStorage.setItem("seat:" + code, this.seat);
        const offer = await this.signal("offer");
        if (!current()) return;
        await pc.setRemoteDescription({ type: "offer", sdp: offer.offer });
        const sdp = await gather();
        if (!current()) return;
        await this.signal("answer", {
          code: offer.channel ?? code,
          version: offer.version,
          sdp,
        });
      }
      if (current() && !live)
        this.timer = window.setTimeout(() => fail(), 14000);
    } catch (e) {
      if (!live) fail(e instanceof Error ? e.message : "service");
    }
  }
}

// Serialize updates so a slower request cannot overwrite a newer room layout.
export class Invitation {
  code = "";
  private owner = "";
  private queue = Promise.resolve();
  private last = "";
  private published = "";
  available = false;
  private closed = false;
  update(links: Map<number, Room>, notify: (error: boolean) => void) {
    const current = [...links.values()].map((l) => l.registration);
    this.available = false;
    if (current.some((l) => !l.owner)) return;
    const signature = JSON.stringify(current);
    this.available = signature === this.published;
    if (signature === this.last) return;
    this.last = signature;
    this.queue = this.queue
      .then(async () => {
        if (this.closed) return;
        const info = await this.request("publish", current);
        if (!info.code) throw Error();
        this.code = info.code;
        this.owner = info.owner;
        this.published = signature;
        if (!this.closed) notify(false);
      })
      .catch(() => {
        this.last = "";
        if (!this.closed) notify(true);
      });
  }
  private async request(op: string, links?: Room["registration"][]) {
    const r = await fetch("/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op, code: this.code, owner: this.owner, links }),
      signal: AbortSignal.timeout(9000),
    });
    return r.json();
  }
  close() {
    this.closed = true;
    void this.queue
      .then(() => this.code && this.request("close"))
      .catch(() => {});
  }
}
