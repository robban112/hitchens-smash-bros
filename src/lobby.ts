import { Room } from "./network";
import { resumeSound } from "./audio";
const btn = (id: string) => document.getElementById(id) as HTMLButtonElement;
const field = (id: string) => document.getElementById(id) as HTMLSelectElement;
const panel = document.getElementById("lobby") as HTMLDialogElement;
const code = document.getElementById("code") as HTMLInputElement;
const count = field("count"),
  ready = btn("ready"),
  status = btn("status");
import { roster, names as roles } from "./roster";
const validHero = (i: number) => (Number.isInteger(i) && roles[i] ? i : 0);
const normalize = (s: string) => s.toUpperCase().replace(/\s/g, "");
export function lobby(
  start: (a: number, b: number, lives: number) => void,
  home: () => void,
  packet: (msg: any) => void,
) {
  let room: Room | undefined,
    guestReady = false,
    other = 0,
    active = false;
  let deadline = 0,
    expiry = 0;
  const pick = roster(sync);
  count.innerHTML = field("stocks").innerHTML;
  function refresh() {
    if (!room) return;
    const host = room.host;
    ready.disabled = !room.connected || (host && !guestReady);
    ready.textContent = host
      ? "Starta duell"
      : guestReady
        ? "Ångra redo"
        : "Redo";
    pick.disabled = !host && guestReady;
    count.disabled = !host;
    if (room.connected)
      status.textContent = host
        ? guestReady
          ? "Din vän är redo. Starta när du vill."
          : "Väntar på att din vän ska bli redo."
        : guestReady
          ? "Väntar på att värden ska starta."
          : "Välj hjälte och tryck på Redo.";
    btn("peer").textContent = room.connected
      ? "Motståndare: " + roles[other] + (host && guestReady ? " • Redo" : "")
      : "";
  }
  function sync() {
    room?.send({
      type: "pick",
      hero: pick.selectedIndex,
      lives: +count.value,
      ready: guestReady,
    });
    refresh();
  }
  function reset() {
    clearTimeout(expiry);
    deadline = 0;
    guestReady = false;
    active = false;
  }
  function show() {
    home();
    btn("entry").hidden = true;
    btn("waiting").hidden = false;
    if (!panel.open) panel.showModal();
    refresh();
  }
  function begin() {
    if (!room) return;
    const a = room.host ? pick.selectedIndex : other,
      b = room.host ? other : pick.selectedIndex;
    if (room.host) room.send({ type: "start", a, b, lives: +count.value });
    reset();
    active = true;
    panel.close();
    start(a, b, +count.value);
  }
  function receive(m: any) {
    if (!room || !m || typeof m !== "object") return;
    if (m.type === "pick" && !active) {
      other = validHero(m.hero);
      if (room.host) guestReady = m.ready === true;
      else if (Number.isInteger(m.lives) && m.lives >= 1 && m.lives <= 9)
        count.value = String(m.lives);
      refresh();
    } else if (
      m.type === "start" &&
      !room.host &&
      Number.isInteger(m.lives) &&
      m.lives >= 1 &&
      m.lives <= 9
    ) {
      other = validHero(m.a);
      pick.selectedIndex = validHero(m.b);
      count.value = String(m.lives);
      begin();
    } else if (m.type === "lobby") {
      back(false);
    } else if (active) packet(m);
  }
  function info(msg: string) {
    status.textContent = msg;
    btn("invite").hidden = !room?.code;
    btn("roomCode").textContent = room?.code ?? "";
    btn("retry").hidden = msg.includes("…") || !!room?.connected;
    refresh();
  }
  function connect() {
    if (!room) return;
    info("Ansluter …");
    void room.connect(room.code, !!deadline);
  }
  function open() {
    if (!room) return;
    if (room.host && deadline) {
      clearTimeout(expiry);
      deadline = 0;
      room.send({
        type: "start",
        a: pick.selectedIndex,
        b: other,
        lives: +count.value,
      });
    } else if (room.host && active) {
      back();
    } else {
      info(
        room.host
          ? "Ansluten. Vänta tills din vän är redo."
          : "Ansluten. Välj hjälte och tryck på Redo.",
      );
      sync();
    }
  }
  function lost() {
    if (!room) return;
    if (room.host && active) {
      deadline = Date.now() + 30000;
      connect();
      expiry = window.setTimeout(() => {
        if (deadline) {
          deadline = 0;
          packet({ type: "forfeit" });
        }
      }, 30000);
    } else {
      const wasHost = room.host;
      reset();
      show();
      if (wasHost) connect();
      else info("Anslutningen bröts. Försök igen om några sekunder.");
    }
  }
  function enter(host: boolean) {
    if (!host && !/^[A-F0-9]{12}$/.test(normalize(code.value))) {
      status.textContent = "Ange koden med 12 tecken.";
      return;
    }
    resumeSound();
    reset();
    room = new Room(host, info, open, lost, receive);
    if (!host) room.code = normalize(code.value);
    show();
    connect();
  }
  function leave() {
    room?.close();
    room = undefined;
    reset();
    panel.close();
    home();
    history.replaceState(null, "", location.pathname);
  }
  function back(notify = true) {
    if (!room) return;
    if (notify) room.send({ type: "lobby" });
    reset();
    show();
    if (!room.connected && room.host) connect();
    else {
      info("Välj hjälte inför nästa duell.");
      sync();
    }
  }
  function menu() {
    btn("entry").hidden = false;
    btn("waiting").hidden = true;
    pick.selectedIndex = Array.from(
      document.querySelectorAll(".hero"),
    ).findIndex((e) => e.classList.contains("on"));
    count.value = field("stocks").value;
    status.textContent =
      "Dela länken med en vän. Spelet kräver en direktanslutning.";
    panel.showModal();
  }
  btn("online").disabled = false;
  btn("online").onclick = menu;
  btn("create").onclick = () => enter(true);
  btn("join").onclick = () => enter(false);
  btn("retry").onclick = connect;
  btn("leave").onclick = leave;
  panel.oncancel = (e) => {
    e.preventDefault();
    leave();
  };
  count.onchange = sync;
  ready.onclick = () => {
    resumeSound();
    if (room?.host) {
      if (guestReady) begin();
    } else {
      guestReady = !guestReady;
      sync();
    }
  };
  btn("copy").onclick = async () => {
    if (!room) return;
    const url = location.origin + location.pathname + "#rum=" + room.code;
    try {
      await navigator.clipboard.writeText(url);
      btn("copy").textContent = "Kopierad!";
      setTimeout(() => (btn("copy").textContent = "Kopiera länk"), 1600);
    } catch {
      status.textContent = url;
    }
  };
  const invite = location.hash.match(/^#rum=([A-F0-9]{12})$/i);
  if (invite) {
    menu();
    code.value = invite[1];
    status.textContent = "Du har blivit inbjuden. Tryck på Anslut.";
  }
  return {
    get room() {
      return room;
    },
    get active() {
      return active;
    },
    get seconds() {
      return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    },
    back,
    leave,
  };
}
