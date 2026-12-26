import test from "node:test";
import assert from "node:assert/strict";
import { exchange } from "../api/room.js";
import { randomUUID } from "node:crypto";
const sdp = "v=0\r\nwebrtc-datachannel";
test("one game room allocates different offers, protects reserved seats and keeps its invite across changes", async () => {
  const store = new Map();
  const call = (body) => exchange(store, body);
  const a = await call({ op: "create", sdp }),
    b = await call({ op: "create", sdp });
  const room = await call({ op: "publish", links: [a, b] });
  const invite = (seat) => call({ op: "offer", code: room.code, seat });
  const one = randomUUID(),
    two = randomUUID();
  assert.equal((await invite(one)).channel, a.code);
  assert.equal((await invite(two)).channel, b.code);
  assert.equal((await invite(randomUUID())).error, "full");
  await call({
    op: "answer",
    code: a.code,
    version: a.version,
    sdp,
    seat: one,
  });
  await call({ op: "seal", ...a });
  await call({ op: "renew", ...a, sdp, reserve: true });
  assert.equal((await invite(randomUUID())).error, "full");
  assert.equal((await invite(one)).channel, a.code);
  assert.equal(
    (await call({ op: "publish", ...room, owner: "wrong", links: [] })).error,
    "busy",
  );
  assert.equal(
    (await call({ op: "publish", ...room, links: [{ ...b, owner: "wrong" }] }))
      .error,
    "busy",
  );
  assert.equal(
    (await call({ op: "publish", ...room, links: [a] })).code,
    room.code,
  );
  assert.equal((await invite(two)).error, "full");
  await call({ op: "close", ...room });
  assert.equal((await invite(one)).error, "expired");
});
