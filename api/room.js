import { getCache } from "@vercel/functions";
import { randomBytes } from "node:crypto";

// Only handshake data is short-lived server state. No input or match frames here.
const cache = getCache({ namespace: "hitchens-duel-v1" });
const ttl = 300;
export async function exchange(store, body) {
  const { op, code, owner, sdp, version, seat } = body;
  const validSDP =
    typeof sdp === "string" &&
    sdp.length < 12000 &&
    sdp.startsWith("v=0") &&
    sdp.includes("webrtc-datachannel");
  if (op === "create" && validSDP) {
    const id = randomBytes(6).toString("hex").toUpperCase();
    const room = {
      owner: randomBytes(24).toString("hex"),
      offer: sdp,
      version: randomBytes(10).toString("hex"),
    };
    await store.set(id, room, { ttl });
    return { code: id, owner: room.owner, version: room.version };
  }
  if (typeof code !== "string" || !/^[A-F0-9]{12}$/.test(code))
    return { error: "code" };
  const room = await store.get(code);
  if (!room) return { error: "expired" };
  if (op === "offer") {
    if (room.seat && room.seat !== seat) return { error: "full" };
    if (!room.offer || room.answer) return { error: "busy" };
    return { offer: room.offer, version: room.version };
  }
  if (
    op === "answer" &&
    validSDP &&
    room.version === version &&
    room.offer &&
    !room.answer &&
    (!room.seat || room.seat === seat) &&
    typeof seat === "string" &&
    /^[a-f0-9-]{36}$/.test(seat)
  ) {
    await store.set(code, { ...room, seat, answer: sdp }, { ttl });
    return { ok: true };
  }
  if (!owner || owner !== room.owner) return { error: "busy" };
  if (op === "renew" && validSDP) {
    const next = randomBytes(10).toString("hex");
    await store.set(
      code,
      {
        owner,
        offer: sdp,
        version: next,
        ...(body.reserve ? { seat: room.seat } : {}),
      },
      { ttl },
    );
    return { version: next };
  }
  if (room.version !== version) return { error: "expired" };
  if (op === "poll") return { answer: room.answer || "" };
  if (op === "seal") {
    await store.set(code, { owner, version, seat: room.seat }, { ttl: 3600 });
    return { ok: true };
  }
  if (op === "close") {
    await store.delete(code);
    return { ok: true };
  }
  return { error: "invalid" };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json") ||
    req.headers["sec-fetch-site"] === "cross-site"
  )
    return res.status(403).json({ error: "invalid" });
  if (!req.body || JSON.stringify(req.body).length > 14000)
    return res.status(400).json({ error: "invalid" });
  try {
    res.status(200).json(await exchange(cache, req.body));
  } catch {
    res.status(503).json({ error: "service" });
  }
}
