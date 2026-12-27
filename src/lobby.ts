import { Invitation, Room } from "./network";
import type { Session } from "./duel";
import type { Seat } from "./game";
import { resumeSound } from "./audio";
import { portrait, names } from "./roster";
const btn = (id: string) => document.getElementById(id) as HTMLButtonElement;
const field = (id: string) => document.getElementById(id) as HTMLSelectElement;
const panel = document.getElementById("lobby") as HTMLDivElement;
const code = document.getElementById("code") as HTMLInputElement;
import { map } from "./maps";
const count = field("count"),
  ready = btn("ready"),
  status = btn("status");
export function lobby(
  pick: { resetSlot(): void; selectedIndex: number; disabled: boolean },
  start: (seats: Seat[], lives: number) => void,
  home: () => void,
  packet: (msg: any, index: number) => void,
  finished: () => boolean,
) {
  let waitingForHost = false,
    room: Session | undefined,
    active = false,
    seats: Seat[] = [],
    locked = false,
    abilities = false;
  const deadlines = new Map<number, number>(),
    timers = new Map<number, number>(),
    errors = new Map<number, string>();
  function visible(open: boolean) {
    panel.hidden = !open;
    pick.resetSlot();
    document.getElementById("stage")!.classList.toggle("networkMenu", open);
    btn("online").textContent = open
      ? room
        ? "Lämna rum"
        : "Spela lokalt"
      : "Spela online";
    map.disabled = !!room && !room.host;
    btn("teamPanel").hidden = !open || !room;
    pick.disabled = false;
    abilities = false;
    showDetails();
  }
  function showDetails() {
    btn("details").hidden = !abilities;
    btn("toggleTeams").setAttribute("aria-expanded", String(abilities));
    btn("toggleTeams").textContent = abilities ? "Tillbaka" : "Förmågor";
  }
  const formatControl = field("roomFormat");
  formatControl.innerHTML = field("format").innerHTML;
  let invitation: Invitation | undefined,
    revision = 0;
  const capacity = (format: string) =>
    format === "ffa" ? 3 : 2 * Number(format);
  function changed() {
    if (!room?.host || active) return;
    revision++;
    for (const seat of seats) seat.ready = false;
    sync();
  }
  function arrange(next: Seat[]) {
    if (!room?.host || active) return;
    const previous = seats;
    const links = [...room.links],
      issues = new Map(errors);
    room.links.clear();
    errors.clear();
    seats = next;
    for (const [old, channel] of links) {
      const index = next.indexOf(previous[old]);
      if (index < 0) {
        channel.close();
        continue;
      }
      channel.index = index;
      room.links.set(index, channel);
      if (issues.has(old)) errors.set(index, issues.get(old)!);
    }
    abilities = false;
    changed();
  }
  formatControl.onchange = () => {
    if (!room?.host || active) return;
    const n = capacity(formatControl.value);
    const humans = seats.filter((s) => s.connected);
    if (n < humans.length) return refresh();
    const next = [
      ...humans,
      ...seats.filter((s) => !s.connected && !s.cpu),
      ...seats.filter((s) => s.cpu),
    ].slice(0, n);
    while (next.length < n)
      next.push({
        hero: next.length % names.length,
        cpu: true,
        level: 1,
        ready: false,
        connected: false,
      });
    // Duels have no bot editor, so the second slot must accept a friend.
    if (n === 2 && next[1].cpu) {
      next[1].cpu = false;
      arrange(next);
      link(1);
    } else arrange(next);
  };
  count.innerHTML = field("stocks").innerHTML;
  const votes = new Set<number>();
  function clearVotes() {
    votes.clear();
    btn("again").disabled = false;
    btn("voteStatus").textContent = "";
  }
  function showVotes(count: number) {
    const total = seats.filter((s) => !s.cpu).length;
    btn("voteStatus").textContent =
      "Revansch · " + count + " av " + total + " redo";
  }
  function vote(i: number) {
    if (
      !room?.host ||
      !active ||
      !finished() ||
      !seats[i]?.connected ||
      seats[i].cpu
    )
      return;
    // A disconnected seat cannot confirm a rematch. Reopen the room to refill it.
    if (seats.some((s) => !s.cpu && !s.connected)) return back();
    votes.add(i);
    if (seats.every((s, j) => s.cpu || (s.connected && votes.has(j)))) {
      begin();
      return;
    }
    showVotes(votes.size);
    room.send({ type: "votes", count: votes.size });
  }
  function rematch() {
    if (!room || !active || !finished()) return;
    btn("again").disabled = true;
    if (room.host) vote(0);
    else room.send({ type: "rematch" });
  }
  function reset() {
    clearVotes();
    for (const timer of timers.values()) clearTimeout(timer);
    waitingForHost = false;
    timers.clear();
    deadlines.clear();
    locked = false;
    active = false;
    for (const s of seats) s.ready = false;
  }
  function show() {
    home();
    btn("entry").hidden = true;
    btn("waiting").hidden = false;
    visible(true);
    refresh();
  }
  function copy(button: HTMLButtonElement) {
    const id = invitation?.code;
    if (!id) return;
    const url = location.origin + location.pathname + "#rum=" + id;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        const label = button.textContent;
        button.textContent = "Kopierad!";
        setTimeout(() => (button.textContent = label), 1500);
      })
      .catch(() => (status.textContent = url));
  }
  const seatName = (i: number) =>
    seats.length <= 3
      ? "P" + (i + 1)
      : (i % 2 ? "R" : "B") + (Math.floor(i / 2) + 1);
  function teamRows() {
    const list = btn("teams");
    list.replaceChildren();
    const free = seats.length <= 3;
    const people = btn("connected");
    people.replaceChildren();
    btn("population").textContent =
      "ANSLUTNA · " +
      seats.filter((s) => s.connected).length +
      " / " +
      seats.length;
    for (const team of free ? [0] : [0, 1]) {
      seats.forEach((s, i) => {
        if (!free && i % 2 !== team) return;
        const row = document.createElement("div");
        row.className =
          "seat " + (free ? ["blue", "red", "gold"][i] : team ? "red" : "blue");
        row.dataset.seat = String(i);
        const mine = i === room!.local;
        if (s.connected || s.cpu) row.append(portrait(s.hero));
        if (s.connected) {
          const person = document.createElement("div");
          person.className = row.className.replace("seat", "person");
          person.innerHTML =
            "<span>" +
            seatName(i) +
            " · " +
            (mine ? "Du" : !i ? "Värd" : "Spelare") +
            "</span><span>" +
            names[s.hero] +
            "</span><span>" +
            (!i || s.ready ? "✓" : "…") +
            "</span>";
          people.append(person);
        }
        function label(value: string) {
          const span = document.createElement("span");
          span.textContent = value;
          row.append(span);
        }
        function select(
          title: string,
          options: string[],
          value: number,
          change: (v: number) => void,
        ) {
          const el = document.createElement("select");
          el.setAttribute("aria-label", seatName(i) + " " + title);
          options.forEach((o) => el.add(new Option(o)));
          el.selectedIndex = value;
          el.onchange = () => change(el.selectedIndex);
          row.append(el);
        }
        label(seatName(i));
        if (room!.host && i && !s.connected && seats.length > 2) {
          select("spelartyp", ["Spelare", "Dator"], +s.cpu, (v) => {
            s.cpu = !!v;
            errors.delete(i);
            if (s.cpu) {
              room!.links.get(i)?.close();
              room!.links.delete(i);
            } else link(i);
            changed();
          });
        } else if (room!.host && i && s.connected && !free) {
          select(
            "plats",
            seats.slice(1).map((_, j) => "Till " + seatName(j + 1)),
            i - 1,
            (v) => {
              const next = [...seats];
              [next[i], next[v + 1]] = [next[v + 1], next[i]];
              arrange(next);
            },
          );
          (row.lastChild as HTMLSelectElement).options[i - 1].text = "Spelare";
        } else label(mine ? "Du" : !i ? "Värd" : s.cpu ? "Dator" : "Spelare");
        if (s.cpu && room!.host) {
          select("hjälte", names, s.hero, (v) => {
            s.hero = v;
            changed();
          });
          select("nivå", ["Lätt", "Medel", "Svår", "Expert"], s.level, (v) => {
            s.level = v;
            changed();
          });
        } else if (!s.connected && !s.cpu && room!.host) {
          label("Ledig");
          if (errors.has(i)) {
            const button = document.createElement("button");
            button.textContent = "Försök igen";
            button.onclick = () => connect(i);
            row.append(button);
          } else label("Väntar");
        } else {
          label(s.cpu || s.connected ? names[s.hero] : "Ledig");
          label(
            s.cpu
              ? ["Lätt", "Medel", "Svår", "Expert"][s.level]
              : !s.connected
                ? "Väntar"
                : !i || s.ready
                  ? "✓ Redo"
                  : "Väljer",
          );
        }
        list.append(row);
      });
    }
  }
  function refresh() {
    if (!room || active) return;
    const host = room.host,
      team = seats.length > 2,
      guest = room.links.get(0);
    const allowed = host
      ? seats.slice(1).every((s) => s.cpu || (s.connected && s.ready))
      : !!guest?.connected && room.local > 0;
    ready.disabled = !allowed || waitingForHost;
    ready.textContent = host
      ? team
        ? "Starta match"
        : "Starta duell"
      : locked
        ? "Ångra redo"
        : "Redo";
    pick.disabled = locked || waitingForHost;
    map.disabled = count.disabled = formatControl.disabled = !host;
    formatControl.value = seats.length === 3 ? "ffa" : String(seats.length / 2);
    for (const option of formatControl.options)
      option.disabled =
        capacity(option.value) < seats.filter((s) => s.connected).length;
    showDetails();
    invitation?.update(room.links, (error) => {
      if (error) {
        status.textContent = "Kunde inte skapa länken. Försök igen.";
        btn("retry").hidden = false;
        return;
      }
      refresh();
    });
    btn("invite").hidden = !host || !invitation?.available;
    btn("copy").title = "Kopiera länken till spelrummet";
    btn("roomCode").textContent = invitation?.code || "";
    btn("retry").hidden = (team && host) || !errors.size;
    const peer = seats[host ? 1 : 0];
    btn("peer").textContent =
      room.local < 0
        ? "Ansluter …"
        : team
          ? (seats.length === 3
              ? "Alla mot alla"
              : seats.length / 2 + " mot " + seats.length / 2) +
            " · Du är " +
            seatName(room.local)
          : peer?.connected
            ? "Motståndare: " +
              names[peer.hero] +
              (host && peer.ready ? " • Redo" : "")
            : "";
    teamRows();
    status.textContent = waitingForHost
      ? "Väntar på att värden återvänder till lobbyn."
      : (errors.values().next().value ??
        (host
          ? allowed
            ? "Alla är redo."
            : seats.some((s, i) => i && !s.cpu && !s.connected)
              ? team
                ? "Dela rumslänken eller välj Dator för lediga platser."
                : "Dela länken med din vän."
              : "Väntar på spelare som väljer hjälte."
          : !guest?.connected
            ? "Ansluter …"
            : locked
              ? "Väntar på värden."
              : "Välj hjälte och tryck på Redo."));
  }
  function sendState(i: number, type = "state") {
    room!.links.get(i)?.send({
      type,
      seats,
      index: i,
      lives: +count.value,
      stage: map.value,
      revision,
    });
  }
  function sync() {
    if (!room || active) return;
    if (room.host) {
      seats[0].hero = pick.selectedIndex;
      for (const i of room.links.keys()) sendState(i);
    } else {
      if (room.local > 0) {
        seats[room.local].hero = pick.selectedIndex;
        seats[room.local].ready = locked;
      }
      room.send({
        type: "pick",
        revision,
        hero: pick.selectedIndex,
        ready: locked,
      });
    }
    refresh();
  }
  function begin() {
    if (!room) return;
    clearVotes();
    if (room.host) for (const i of room.links.keys()) sendState(i, "start");
    active = true;
    visible(false);
    start(
      seats.map((s) => ({ ...s })),
      +count.value,
    );
  }
  function receive(i: number, m: any) {
    if (!room || !m || typeof m !== "object") return;
    if (room.host) {
      if (
        !active &&
        m.type === "pick" &&
        Number.isInteger(m.hero) &&
        names[m.hero]
      ) {
        seats[i].hero = m.hero;
        seats[i].ready = m.ready === true && m.revision === revision;
        sync();
      } else if (active && m.type === "input") packet(m, i);
      else if (active && m.type === "rematch") vote(i);
      else if (
        active &&
        m.type === "lobby" &&
        (finished() || seats.length === 2)
      )
        back();
    } else if (m.type === "state" || m.type === "start") {
      if (
        !Array.isArray(m.seats) ||
        ![2, 3, 4, 6].includes(m.seats.length) ||
        !Number.isInteger(m.index) ||
        m.index < 1 ||
        m.index >= m.seats.length ||
        !m.seats.every(
          (s: Seat) => Number.isInteger(s.hero) && names[s.hero],
        ) ||
        !Number.isInteger(m.lives) ||
        m.lives < 1 ||
        m.lives > 9
      )
        return;
      if (revision !== m.revision) locked = false;
      revision = m.revision;
      room.local = m.index;
      seats = m.seats;
      count.value = String(m.lives);
      map.value = m.stage === "ship" || m.stage === "farm" ? m.stage : "arena";
      if (m.type === "start") {
        pick.selectedIndex = seats[m.index].hero;
        begin();
      } else {
        if (active) {
          reset();
          show();
        }
        waitingForHost = false;
        refresh();
      }
    } else if (active && m.type === "frame") packet(m, i);
    else if (active && m.type === "votes" && Number.isInteger(m.count))
      showVotes(m.count);
  }
  function connect(i: number) {
    if (room!.host && errors.has(i)) {
      room!.links.get(i)?.close();
      errors.delete(i);
      link(i);
      return;
    }
    errors.delete(i);
    const channel = room!.links.get(i)!;
    void channel.connect(channel.code, deadlines.has(i));
    refresh();
  }
  function link(i: number, id = "") {
    const channel: Room = new Room(
      room!.host,
      (msg) => {
        i = channel.index;
        if (!msg.includes("…")) errors.set(i, msg);
        refresh();
      },
      () => {
        i = channel.index;
        errors.delete(i);
        if (room!.host) {
          seats[i].connected = true;
          clearTimeout(timers.get(i));
          deadlines.delete(i);
          if (active) {
            sendState(i, "start");
            return;
          }
        }
        sync();
      },
      () => {
        if (!room) return;
        i = channel.index;
        if (!room.host) {
          reset();
          seats[0].connected = false;
          errors.set(i, "Anslutningen bröts. Försök igen om några sekunder.");
          show();
          return;
        }
        if (active && finished()) {
          seats[i].connected = false;
          back();
          return;
        }
        seats[i].connected = false;
        seats[i].ready = false;
        if (active) {
          deadlines.set(i, Date.now() + 30000);
          timers.set(
            i,
            window.setTimeout(() => {
              deadlines.delete(i);
              packet({ type: "forfeit" }, i);
              channel.close();
              room?.links.delete(i);
            }, 30000),
          );
        }
        connect(i);
        sync();
      },
      (m) => receive(channel.index, m),
    );
    channel.index = i;
    channel.code = id;
    room!.links.set(i, channel);
    connect(i);
  }
  function enter(host: boolean) {
    const id = code.value.toUpperCase().replace(/\s/g, "");
    if (!host && !/^[A-F0-9]{12}$/.test(id)) {
      status.textContent = "Ange koden med 12 tecken.";
      return;
    }
    resumeSound();
    reset();
    errors.clear();
    abilities = false;
    revision = 0;
    invitation = host ? new Invitation() : undefined;
    const links = new Map<number, Room>();
    room = {
      host,
      links,
      local: host ? 0 : -1,
      send: (m, optional) => links.forEach((l) => l.send(m, optional)),
    };
    const format = host ? field("format").value : "1";
    const free = format === "ffa";
    const size = free ? 1 : Number(format);
    seats = Array.from({ length: free ? 3 : size * 2 }, (_, i) => ({
      hero: i ? i % names.length : pick.selectedIndex,
      cpu: !free && i > 0 && i !== (size === 1 ? 1 : 2),
      level: 1,
      ready: false,
      connected: host && i === 0,
    }));
    if (free) {
      link(1);
      link(2);
    } else if (host) link(size === 1 ? 1 : 2);
    else link(0, id);
    show();
  }
  function leave() {
    invitation?.close();
    invitation = undefined;
    room?.links.forEach((l) => l.close());
    room = undefined;
    reset();
    visible(false);
    home();
    history.replaceState(null, "", location.pathname);
  }
  function back() {
    if (!room) return;
    if (!room.host) {
      room.send({ type: "lobby" });
      reset();
      waitingForHost = true;
      show();
      return;
    }
    reset();
    for (let i = 1; i < seats.length; i++)
      if (!seats[i].cpu && !seats[i].connected) {
        if (!room.links.has(i)) link(i);
        else connect(i);
      }
    show();
    sync();
  }
  function menu() {
    btn("entry").hidden = false;
    btn("waiting").hidden = true;

    count.value = field("stocks").value;
    status.textContent =
      "Du kan ändra matchtyp i rummet. Bjud in vänner med samma länk.";
    visible(true);
  }
  btn("online").disabled = false;
  btn("online").onclick = () => (panel.hidden ? menu() : leave());
  btn("create").onclick = () => enter(true);
  btn("join").onclick = () => enter(false);
  btn("retry").onclick = () =>
    room!.host && !errors.size ? refresh() : connect(room!.host ? 1 : 0);
  function escape() {
    if (abilities) {
      abilities = false;
      showDetails();
    } else if (!room) leave();
  }
  count.onchange = changed;
  map.onchange = changed;
  ready.onclick = () => {
    resumeSound();
    if (room?.host) begin();
    else {
      locked = !locked;
      sync();
    }
  };
  btn("toggleTeams").onclick = () => {
    abilities = !abilities;
    showDetails();
  };
  btn("copy").onclick = () => copy(btn("copy"));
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
    get seconds() {
      return Math.max(
        0,
        ...Array.from(deadlines.values(), (d) =>
          Math.ceil((d - Date.now()) / 1000),
        ),
      );
    },
    back,
    rematch,
    leave,
    escape,
    sync,
  };
}
