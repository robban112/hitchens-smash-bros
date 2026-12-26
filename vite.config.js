import { defineConfig } from "vite";
import { exchange } from "./api/room.js";
const rooms = new Map();
const store = {
  get(key) {
    const entry = rooms.get(key);
    if (entry?.until > Date.now()) return entry.value;
    rooms.delete(key);
  },
  set(key, value, { ttl }) {
    rooms.set(key, { value, until: Date.now() + ttl * 1000 });
  },
  delete(key) {
    rooms.delete(key);
  },
};
export default defineConfig({
  plugins: [
    {
      name: "local-duel-lobby",
      configureServer(server) {
        server.middlewares.use("/api/room", async (req, res) => {
          res.setHeader("Content-Type", "application/json");
          if (
            req.method !== "POST" ||
            !req.headers["content-type"]?.startsWith("application/json")
          )
            return res.end("{}");
          try {
            let data = "";
            for await (const part of req) {
              data += part;
              if (data.length > 14000) throw Error();
            }
            res.end(JSON.stringify(await exchange(store, JSON.parse(data))));
          } catch {
            res.statusCode = 400;
            res.end("{}");
          }
        });
      },
    },
  ],
});
